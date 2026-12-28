# Security

This app stores health information. Treat a deployment as sensitive even when
the data is encrypted, and keep the server and its database private.

## Reporting a vulnerability

Do **not** open a public issue, discussion, or pull request for a security
problem. Use GitHub's private advisory form:

<https://github.com/fantuanmtf/Transgender-HRT-Tracker/security/advisories/new>

Include the version or deployment, reproduction steps, and what an attacker
could do. Use test accounts and sample data; never access data that is not
yours. Reports can be written in English or Chinese.

The maintainers aim to acknowledge a report within seven days, fix confirmed
problems with a regression test, and publish an advisory once users can
update. Please allow a reasonable window before public disclosure. The full
policy, scope, and supported versions are in
[`SECURITY.md`](https://github.com/fantuanmtf/Transgender-HRT-Tracker/blob/main/.github/SECURITY.md).
Use [Security-Reporting](Security-Reporting) to pick a template for a low,
medium, high, RCE, information-disclosure, or other finding.

For the command-line tools, use the Tools repository's advisory form; its
security model is documented in the Tools wiki.

## Release signing

The former release signing key is **revoked**. Its fingerprint is:

`D8673DAE5E8222E597564DC20BAE60175E7820DB`

That key (`xunxunProjects`, from the `v1.6.0` asset
`oyama-release-key.asc`; older docs mentioned a differently named
`xunxunProjects-public.asc`) must no longer be trusted, even if an old
signature verifies against it. Do not treat artifacts signed with it as
proof of origin.

The expected fingerprint of the replacement key is:

`74E9A1F9139AE1037205C2C97F48C5124D0D5298E1869D676960F8D2ACE56096`

At the time of the rename, no verified URL, keyserver entry, public-key file,
or signed artifact for the replacement key had been published. Verify any
future published key before trusting a signature:

```bash
gpg --show-keys --with-fingerprint <keyfile>
gpg --verify <signature> <artifact>
```

Confirm the fingerprint matches exactly. If it does not match, stop and report
it privately through the advisory form above. Never use a fingerprint or key
download from an unverified mirror.

## What the server can see

- **Accounts and sessions.** Usernames, password hashes, session records, and
  login metadata are stored server-side. Paired HRT devices store a certificate
  fingerprint, the device name, and (when hybrid authentication is used) an
  ML-DSA-65 public key; a token is bound to the device fingerprint and limited
  to the tool API.
- **Encrypted backups and shares.** The browser encrypts them before upload,
  and the key is kept by the user or carried in the share link. The server
  stores ciphertext it is not designed to read. The share API rejects plaintext
  snapshots; migration 0018 expired and blanked the legacy plaintext rows.
  Cloud backup uploads from the current web app are always encrypted. During
  the 1.6 compatibility window the API still accepts a plaintext backup from an
  older client or the tool API, returns a `PLAINTEXT_BACKUP` warning, and stores
  it. Set `ENFORCE_ENCRYPTED_BACKUPS=1` to reject those writes.
- **Avatars.** Stored in R2 and served as content.
- **Optional dose reminders.** When enabled, `reminder_devices` stores each
  browser's push endpoint, a hash of its key, and the reminder times. It is not
  linked to an account and holds no dose records, medicine names, or
  notification payload; notifications are payload-free. See
  [PRIVACY.md](../docs/PRIVACY.md#dose-reminders).
- **Optional F2F material.** Cohort and escrow records exist only when the
  operator enables F2F; escrow private keys are encrypted with an operator key.
- **Metadata.** The server still learns who has an account, when they sign in,
  and how large their encrypted payloads are. Encryption does not hide that.

Dose records, labs, weight, and the model run in the browser by default. If a
user exports a backup, the file is their responsibility.

## Account protections

- **WebAuthn user verification.** Passkey registration and authentication
  require the authenticator's user-verification flag. An assertion with user
  presence but no user verification is rejected, so a stolen non-UV
  authenticator cannot complete sign-in. Challenges are single-use and are
  consumed only after the password and step-up checks pass, so a retry works
  while a completed challenge cannot be replayed.
- **Step-up for credential changes.** When an account has a second factor,
  changing the password, enrolling or deleting a passkey, or regenerating
  recovery codes requires the password plus a passkey confirmation, the current
  TOTP code, or a backup code. Accounts without a second factor keep the
  password-only flow. On an account with a passkey, security changes (including
  enabling an authenticator, account deletion, and approving a new device) can
  be confirmed by the passkey itself; backup codes remain accepted.
- **Step-up for account deletion.** A passkey-only account can confirm with its
  passkey or a backup code; a TOTP account can use its passkey, a current TOTP
  code, or a backup code. Deletion is not a password-only action once a second
  factor exists.
- **Admin re-authentication.** Destructive admin writes need a short-lived
  `X-Admin-Reauth` token, bound to the admin session, that is issued only after
  the administrator re-enters the admin password. Admin sessions are revocable
  like user sessions.
- **Device revocation.** Revoking an HRT device deletes its paired session; a
  paired token also has to present the matching device fingerprint and cannot
  be used as a full web session.
- **Hybrid device authentication.** A paired device may add an ML-DSA-65
  signature on top of its P-256 certificate. A device that paired that way
  cannot silently fall back to P-256; the raw adapter rejects a missing or
  invalid PQ signature. This protects device proof-of-possession, not passkeys
  or the TLS certificate chain.
- **Storage budget.** A global D1 ceiling (9 GiB by default) is checked before
  backup and share writes, so open registration and per-account quotas cannot
  fill the database and deny every user. Operators can tune it with
  `MAX_STORED_CONTENT_BYTES`.

## Hardening a self-hosted deployment

The deployment pages carry the exact commands; this is the checklist.

- [ ] Generate `JWT_SECRET` with `openssl rand -base64 48`, store it as a
      secret, and never commit it. Changing it invalidates every session.
- [ ] Set `ADMIN_USERNAME` and `ADMIN_PASSWORD` together or not at all, with a
      unique password. A username alone only reserves the name.
- [ ] Serve the app over HTTPS. Passkeys, installation, and offline use require
      a secure context.
- [ ] Keep the app port on loopback and put a TLS-terminating proxy (or a
      Tor/I2P daemon) in front. Do not expose `:8787` directly.
- [ ] Leave `TRUSTED_IP_SOURCE` at `none` unless a trusted edge/proxy is
      actually in front. Set `cf` only behind Cloudflare or `x-forwarded-for`
      only behind exactly one trusted proxy, and make that layer overwrite or
      append the client-address header. Otherwise clients can choose their own
      address, or every visitor shares one rate-limit bucket.
- [ ] Set `PUBLIC_APP_ORIGIN` when the proxy changes the `Host` header.
- [ ] Set a unique admin password. Non-GET admin writes then require a fresh
      password confirmation and a short-lived, session-bound step-up token.
- [ ] Apply every migration, including `0014_storage_budget` (the `storage_usage`
      counter), `0018_purge_plaintext_shares`, `0020_hrt_device_pq`, and
      `0021_reminders` (dose-reminder subscriptions). Until 0014 is applied, the
      Worker logs a warning and writes without the budget check; until 0018 is
      applied, old plaintext share rows may remain; until 0020 is applied, hybrid
      device pairing is unavailable; until 0021 is applied, reminder endpoints
      cannot store subscriptions.
- [ ] If dose reminders are enabled (`REMINDERS_ENABLED=1`), keep the VAPID
      private key secret, use the same generated pair consistently (a new pair
      stops existing reminders), and set `VAPID_SUBJECT` to a real `mailto:` or
      `https:` contact if you do not want the placeholder.
- [ ] If `hrt://` is enabled, keep the certificate, key, and service token at
      mode `600`, publish the raw port only where clients need it, and use a
      long random token.
- [ ] If F2F escrow is enabled, back up the escrow key. Without it, stored
      escrow private keys cannot be recovered.
- [ ] Own `./data` with uid 1000, keep it readable only by the operator, and
      back it up with the container stopped.
- [ ] Do not run with `ENVIRONMENT=development` on a public instance.
- [ ] Treat backups and exports as medical data even though they are encrypted.
- [ ] Keep up with releases. Dependabot and CodeQL watch the repository, and
      fixes ship in new versions. The latest release is `v1.6.0` (2026-12-07);
      security work merged after a tag stays unreleased until the next version.

The Worker sends a strict Content-Security-Policy with `script-src 'self'`.
Cloudflare features that inject scripts (Web Analytics, the JS
detection/challenge bootstrap) are blocked by it; disable them for the zone or
add a nonce/hash. Do not weaken the policy with `'unsafe-inline'`.

## Rate limiting and abuse

The Worker declares per-minute rate-limit classes and applies them per endpoint
and, where possible, per account and client address. If a rate-limit binding is
missing, the Worker logs once and falls back to a per-isolate in-memory limiter;
if the binding's `limit()` throws, the request is denied. In Docker and native
deployments the binding depends on the local runtime, so enforcement can be
weaker than on Cloudflare; put connection limits at the proxy as well. Rate
limits reduce brute force and bulk abuse; they are not an authorization boundary.

## If something goes wrong

1. Rotate `JWT_SECRET` to invalidate sessions, then rotate the administrator
   password and any `hrt://` service token. Revoke paired HRT devices and admin
   sessions explicitly as well.
2. If a backup or share key may have leaked, tell affected users to rotate the
   share and re-create the backup; rotating the server secret does not re-encrypt
   payloads.
3. Preserve logs and the affected database before cleaning up, and follow the
   private advisory process above.
4. Restore from a known-good backup if data was modified. Do not delete
   evidence before the impact is understood.

## Scope and honesty

There has been no independent third-party security audit of this project.
The absence of a published advisory is not proof that the code is free of
problems. Dependency alerts cover known CVEs in libraries, not logic flaws in
this application. The security model is described in the code and in the Tools
wiki; treat claims there as design intent, and verify them for your deployment.

Related pages: [Deployment](Deployment),
[Docker](Deployment-Docker),
[Cloudflare Workers](Deployment-Cloudflare),
[Local development](Deployment-Local).
