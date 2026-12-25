// Keeps the whole game on the device, so it opens without internet. Each version
// has a cache of its own: the new one is downloaded entirely before it replaces
// the old one, so a page never mixes files of two versions.
// Change VERSION in every release, or who already played won't get it.
const VERSION = '1.13.0';
importScripts(`app-files.js?v=${VERSION}`);

// Other projects may share this address, so only caches with the prefix are ours.
const PREFIX = 'bestiario-de-brisalume:';
const CACHE = PREFIX + VERSION;
// While developing, the files on the disk come first and the cache is the fallback.
const IS_LOCAL = ['localhost', '127.0.0.1'].includes(self.location.hostname);

async function download() {
    const cache = await caches.open(CACHE);
    await Promise.all(self.APP_FILES.map(async file => {
        // The version in the address skips copies of the old file kept on the way.
        const response = await fetch(`${file}?v=${VERSION}`, { cache: 'reload' });
        if (!response.ok) throw new Error(`${file}: ${response.status}`);
        await cache.put(file, response);
    }));
}

async function removeOldVersions() {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(PREFIX) && name !== CACHE).map(name => caches.delete(name)));
}

async function findInCache(request) {
    const cache = await caches.open(CACHE);
    return cache.match(request, { ignoreSearch: true });
}

async function respond(request) {
    if (!IS_LOCAL) return await findInCache(request) ?? fetch(request);
    try {
        return await fetch(request);
    } catch (error) {
        const saved = await findInCache(request);
        if (saved) return saved;
        throw error;
    }
}

self.addEventListener('install', event => event.waitUntil(download()));
self.addEventListener('activate', event => event.waitUntil(removeOldVersions()));
self.addEventListener('fetch', event => {
    const { request } = event;
    if (request.method === 'GET' && request.url.startsWith(self.registration.scope)) event.respondWith(respond(request));
});
// Sent by js/ui/update.js: 'activate' when changing versions doesn't get in the
// player's way, and 'version' to find out if the page is older than the files here.
self.addEventListener('message', event => {
    if (event.data === 'activate') self.skipWaiting();
    if (event.data === 'version') event.ports[0].postMessage(VERSION);
});
