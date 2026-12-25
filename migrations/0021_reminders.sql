-- Dose reminders by Web Push, for devices that switch them on.
--
-- Nothing here says whose reminders they are or what they are for: `id` is the
-- SHA-256 of a random key only the device holds, `times` is a JSON array of
-- Unix seconds, and `next_at` is the first of them, which the sender looks up.
-- A row is deleted when its times run out, when the device switches reminders
-- off, and when the push service says the subscription is gone.
CREATE TABLE IF NOT EXISTS reminder_devices (
    id TEXT PRIMARY KEY,
    endpoint TEXT NOT NULL UNIQUE,
    times TEXT NOT NULL,
    next_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reminder_devices_next ON reminder_devices (next_at);
