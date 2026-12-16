import { createHash, createSign, X509Certificate } from 'node:crypto';
import { readFileSync } from 'node:fs';
import tls from 'node:tls';
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';
import { decodeFrame, encodeFrame, pairPqSigningString, requestPqSigningString } from '../../hrt-server/server.mjs';

const WEB = process.env.HRT_SMOKE_WEB ?? 'http://127.0.0.1:8788';
const RAW_PORT = Number(process.env.HRT_SMOKE_RAW_PORT ?? '9443');
const CERT_DIR = process.env.HRT_SMOKE_CERT_DIR ?? '/tmp/opencode/hrt-pq-smoke/hrt-raw';
const USERNAME = process.env.HRT_SMOKE_USERNAME ?? 'smoke';
const PASSWORD = process.env.HRT_SMOKE_PASSWORD ?? 'Smoke-Password-123!';
const CODE = process.env.HRT_SMOKE_CODE ?? 'e'.repeat(128);
const CODE_HASH = createHash('sha256').update(CODE).digest('hex');

const serverCert = readFileSync(`${CERT_DIR}/server-cert.pem`);
const deviceCert = readFileSync(`${CERT_DIR}/device-cert.pem`);
const deviceKey = readFileSync(`${CERT_DIR}/device-key.pem`);
const deviceFingerprint = createHash('sha256').update(new X509Certificate(deviceCert).raw).digest('hex');
const pqKeys = ml_dsa65.keygen();
const pqPublicKey = Buffer.from(pqKeys.publicKey).toString('base64');
const pqKeyFingerprint = createHash('sha256').update(pqKeys.publicKey).digest('hex');

class FrameClient {
    constructor(socket) {
        this.socket = socket;
        this.buffer = Buffer.alloc(0);
        this.messages = [];
        this.waiters = [];
        socket.on('data', chunk => {
            this.buffer = Buffer.concat([this.buffer, chunk]);
            while (this.buffer.length >= 4) {
                const length = this.buffer.readUInt32BE(0);
                if (this.buffer.length < 4 + length) break;
                const message = decodeFrame(this.buffer.subarray(0, 4 + length));
                this.buffer = this.buffer.subarray(4 + length);
                const waiter = this.waiters.shift();
                if (waiter) waiter(message);
                else this.messages.push(message);
            }
        });
    }

    send(message) {
        const response =
            this.messages.length > 0
                ? Promise.resolve(this.messages.shift())
                : new Promise((resolve, reject) => {
                      const timer = setTimeout(() => reject(new Error('frame timeout')), 8000);
                      this.waiters.push(value => {
                          clearTimeout(timer);
                          resolve(value);
                      });
                  });
        this.socket.write(encodeFrame(message));
        return response;
    }
}

const mailbox = await new Promise((resolve, reject) => {
    const socket = tls.connect({
        host: '127.0.0.1',
        port: RAW_PORT,
        servername: 'localhost',
        ca: serverCert,
        ALPNProtocols: ['hrt/1'],
        rejectUnauthorized: true,
    });
    socket.once('secureConnect', () => resolve(new FrameClient(socket)));
    socket.once('error', reject);
});

const proof = ml_dsa65.sign(
    Buffer.from(
        pairPqSigningString({
            fingerprint: deviceFingerprint,
            pqKeyFingerprint,
            usernameKey: USERNAME.toLowerCase(),
            codeHash: CODE_HASH,
        }),
        'utf8',
    ),
    pqKeys.secretKey,
);

const started = await mailbox.send({
    id: 'pair-start',
    op: 'pair.start',
    body_base64: Buffer.from(
        JSON.stringify({
            username: USERNAME,
            code_hash: CODE_HASH,
            device_certificate: deviceCert.toString('utf8'),
            device_name: 'smoke hybrid device',
            client_version: 'pq-smoke/1',
            device_pq_public_key: pqPublicKey,
            device_pq_proof: Buffer.from(proof).toString('base64'),
        }),
    ).toString('base64'),
});
if (started.status !== 200) throw new Error(`pair.start failed: ${JSON.stringify(started)}`);
const startBody = JSON.parse(Buffer.from(started.body_base64, 'base64').toString('utf8'));

const loginResponse = await fetch(`${WEB}/api/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: USERNAME, password: PASSWORD }),
});
if (!loginResponse.ok) throw new Error(`login failed: ${loginResponse.status}`);
const webToken = (await loginResponse.json()).token;

const approveResponse = await fetch(`${WEB}/api/hrt/requests/${startBody.request_id}/approve`, {
    method: 'POST',
    headers: {
        authorization: `Bearer ${webToken}`,
        'content-type': 'application/json',
    },
    body: JSON.stringify({ code: CODE, password: PASSWORD }),
});
if (!approveResponse.ok) throw new Error(`approve failed: ${approveResponse.status} ${await approveResponse.text()}`);

const polled = await mailbox.send({
    id: 'pair-poll',
    op: 'pair.poll',
    body_base64: Buffer.from(
        JSON.stringify({ request_id: startBody.request_id, poll_secret: startBody.poll_secret }),
    ).toString('base64'),
});
if (polled.status !== 200) throw new Error(`pair.poll failed: ${JSON.stringify(polled)}`);
const pollBody = JSON.parse(Buffer.from(polled.body_base64, 'base64').toString('utf8'));
if (pollBody.status !== 'approved' || !pollBody.token)
    throw new Error(`pair not approved: ${JSON.stringify(pollBody)}`);
const token = pollBody.token;

function requestFrame(id, withPq) {
    const path = '/api/tool/v1/me';
    const headers = { authorization: `Bearer ${token}` };
    const body = '';
    const canonical =
        `hrt-request-v1\nGET\n${path}\n` +
        `${createHash('sha256').update(body).digest('hex')}\n` +
        `${headers.authorization}\n`;
    const signer = createSign('SHA256');
    signer.update(canonical);
    signer.end();
    return {
        id,
        op: 'request',
        method: 'GET',
        path,
        headers,
        body_base64: '',
        device_certificate: deviceCert.toString('utf8'),
        device_signature: signer.sign(deviceKey).toString('base64'),
        ...(withPq
            ? {
                  device_pq_signature: Buffer.from(
                      ml_dsa65.sign(Buffer.from(requestPqSigningString(canonical), 'utf8'), pqKeys.secretKey),
                  ).toString('base64'),
              }
            : {}),
    };
}

const me = await mailbox.send(requestFrame('me-pq', true));
if (me.status !== 200) throw new Error(`hybrid request failed: ${JSON.stringify(me)}`);
const meBody = JSON.parse(Buffer.from(me.body_base64, 'base64').toString('utf8'));
const missing = await mailbox.send(requestFrame('me-no-pq', false));
if (missing.error?.code !== 'PQ_SIGNATURE_REQUIRED') {
    throw new Error(`missing PQ was not rejected: ${JSON.stringify(missing)}`);
}

console.log(
    JSON.stringify(
        {
            ok: true,
            requestId: startBody.request_id,
            deviceFingerprint,
            pqKeyFingerprint,
            user: meBody.user,
            missingPqError: missing.error.code,
        },
        null,
        2,
    ),
);
mailbox.socket.destroy();
