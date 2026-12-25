// The service worker's part of dose reminders, loaded by the generated sw.js
// (importScripts in vite.config.ts). A push arrives empty; the words were left
// in this browser's cache by src/services/reminders.ts, in the reader's
// language, and never pass through the server or the push service.

const REMINDER_FALLBACK = { title: 'Reminder', body: 'You have something scheduled in your plan', lang: 'en' };

const reminderText = async () => {
    try {
        const cache = await caches.open('reminder-text-v1');
        const kept = await cache.match('/reminder-text');
        return kept ? await kept.json() : REMINDER_FALLBACK;
    } catch {
        return REMINDER_FALLBACK;
    }
};

self.addEventListener('push', event => {
    event.waitUntil(
        reminderText().then(text => {
            const isLast = text.end && text.lastAt && Date.now() / 1000 >= text.lastAt;
            return self.registration.showNotification(text.title, {
                body: isLast ? text.end : text.body,
                lang: text.lang,
                icon: '/pwa-192x192.png',
                // One reminder on screen at a time; a new one still makes itself known.
                tag: 'reminder',
                renotify: true,
            });
        }),
    );
});

self.addEventListener('notificationclick', event => {
    event.notification.close();
    event.waitUntil(
        self.clients.matchAll({ type: 'window' }).then(open => {
            // A page showing someone else's shared link is not the app.
            const app = open.find(client => !new URL(client.url).pathname.startsWith('/share'));
            return app ? app.focus() : self.clients.openWindow('/');
        }),
    );
});
