const cacheName = 'training-diary-v3';
const shell = ['./', './index.html', './manifest.json', './logo.png', './texas.js', './texas.css'];
const chartUrl = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js';

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(cacheName);
        await cache.addAll(shell);
        try { await cache.add(chartUrl); } catch (error) { console.warn('Chart cache unavailable', error); }
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', event => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    const url = new URL(event.request.url);
    if (!url.href.startsWith(self.registration.scope) && url.href !== chartUrl) return;
    event.respondWith((async () => {
        const cache = await caches.open(cacheName);
        try {
            const response = await fetch(event.request);
            if (response.ok) await cache.put(event.request, response.clone());
            return response;
        } catch (error) {
            return await cache.match(event.request) ||
                (event.request.mode === 'navigate' ? await cache.match('./index.html') : null) ||
                Response.error();
        }
    })());
});

self.addEventListener('message', event => {
    if (event.data && event.data.type === 'showNotification') {
        event.waitUntil(self.registration.showNotification(event.data.title, {
            body: event.data.body,
            icon: './logo.png'
        }));
    }
});
