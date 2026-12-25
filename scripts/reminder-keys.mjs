// A key pair for dose reminders: Web Push identifies the sending server by it
// (VAPID, RFC 8292). Make it once and keep it. Browsers are subscribed to the
// public key, so a new pair stops the reminders of every device until the app
// is next opened on it. Every run makes another pair, and the two halves only
// work together: take both lines from the same run.
//
//   npm run reminders:keys                  prints both lines
//   node scripts/reminder-keys.mjs <file>   writes them to a new file, mode 0600
//   node scripts/reminder-keys.mjs --check  exits with 1 unless VAPID_PUBLIC_KEY and
//                                           VAPID_PRIVATE_KEY in the environment are a pair
import { createECDH, generateKeyPairSync } from 'node:crypto';
import { existsSync, renameSync, statSync, writeFileSync } from 'node:fs';

/** Whether the public key is the private one's, and both are written as the worker reads them. */
function isPair(publicKey, privateKey) {
    if (!/^[A-Za-z0-9_-]{43}$/.test(privateKey)) return false;
    try {
        const ecdh = createECDH('prime256v1');
        ecdh.setPrivateKey(privateKey, 'base64url');
        return ecdh.getPublicKey('base64url') === publicKey;
    } catch {
        return false;
    }
}

function newPair() {
    const { x, y, d } = generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ format: 'jwk' });
    const point = Buffer.concat([Buffer.from([4]), Buffer.from(x, 'base64url'), Buffer.from(y, 'base64url')]);
    return `VAPID_PUBLIC_KEY=${point.toString('base64url')}\nVAPID_PRIVATE_KEY=${d}\n`;
}

const target = process.argv[2];
if (target === '--check') {
    const { VAPID_PUBLIC_KEY = '', VAPID_PRIVATE_KEY = '' } = process.env;
    process.exitCode = isPair(VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY) ? 0 : 1;
} else if (!target) {
    process.stdout.write(newPair());
} else if (existsSync(target) && statSync(target).size > 0) {
    console.error(`${target} already holds something. Delete it first if the pair in it is no longer needed.`);
    process.exitCode = 1;
} else {
    // Under another name until it is complete: a write cut short by a full disk
    // must not leave half a pair to be kept for good.
    writeFileSync(`${target}.new`, newPair(), { mode: 0o600 });
    renameSync(`${target}.new`, target);
}
