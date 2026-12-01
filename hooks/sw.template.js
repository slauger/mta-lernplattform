// Service Worker der MTA-Lernplattform (Vorlage; VERSION, BASE, PRECACHE und EXTERNAL ergänzt hooks/pwa.py)
//
// - Im Browser werden besuchte Seiten nur nebenbei zwischengespeichert (Netz zuerst).
// - In der installierten App lädt die Seite den kompletten Inhalt der App-Sprache
//   in den Offline-Cache (Nachricht "precache"). Bei einer neuen Version lädt der neue
//   Service Worker nur geänderte Dateien nach und wartet, bis die App ihn aktiviert.

const CACHE = `mta-${VERSION}`;
const RUNTIME_CACHE = 'mta-runtime';
const META_CACHE = 'mta-meta';
const META_LANGS = `${BASE}__pwa/langs`;
const META_HASHES = `${BASE}__pwa/hashes`;
const EXTERNAL_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'unpkg.com'];

// --- Hilfsfunktionen ---

async function readMeta(key, fallback) {
    const response = await (await caches.open(META_CACHE)).match(key);
    return response ? response.json() : fallback;
}

async function writeMeta(key, value) {
    const cache = await caches.open(META_CACHE);
    await cache.put(key, new Response(JSON.stringify(value), { headers: { 'Content-Type': 'application/json' } }));
}

// Dateien (relativ zu BASE mit Hash) für die gewünschten Sprachen
function entriesFor(langs) {
    const entries = { ...PRECACHE.common };
    langs.forEach(lang => Object.assign(entries, PRECACHE[lang] || {}));
    return entries;
}

// URL-Pfad → Schlüssel im Cache (Ordner-URLs zeigen auf index.html)
function cacheKey(url) {
    const path = new URL(url).pathname;
    return new URL(path.endsWith('/') ? `${path}index.html` : path, self.location.origin).href;
}

async function matchIn(cacheNames, key) {
    for (const name of cacheNames) {
        const response = await (await caches.open(name)).match(key);
        if (response) return response;
    }
    return null;
}

async function broadcast(message) {
    const clients = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
    clients.forEach(client => client.postMessage(message));
}

// Lädt fehlende oder geänderte Dateien in den Cache dieser Version.
// Unveränderte Dateien werden aus dem Cache der vorherigen Version übernommen.
// Ergebnis: Anzahl fehlender Dateien zu Beginn und Anzahl der Fehler.
async function fillCache(langs, notify) {
    const cache = await caches.open(CACHE);
    const oldHashes = await readMeta(META_HASHES, {});
    const oldCaches = (await caches.keys()).filter(key => /^mta-[0-9a-f]+$/.test(key) && key !== CACHE);
    const missing = [];
    for (const [rel, hash] of Object.entries(entriesFor(langs))) {
        const key = new URL(BASE + rel, self.location.origin).href;
        if (!(await cache.match(key))) missing.push([rel, hash, key]);
    }
    const total = missing.length;
    let done = 0;
    let failed = 0;
    if (notify && total) broadcast({ type: 'precache-progress', done, total });

    const queue = [...missing];
    async function worker() {
        while (queue.length) {
            const [rel, hash, key] = queue.shift();
            try {
                const old = oldHashes[rel] === hash ? await matchIn(oldCaches, key) : null;
                if (old) {
                    await cache.put(key, old);
                } else {
                    // Versionsparameter umgeht den HTTP-Cache des Servers
                    const response = await fetch(`${key}?v=${hash}`, { cache: 'no-cache' });
                    if (!response.ok) throw new Error(`${response.status} ${rel}`);
                    await cache.put(key, response);
                }
            } catch (err) {
                failed++;
            }
            done++;
            if (notify && (done % 5 === 0 || done === total)) {
                broadcast({ type: 'precache-progress', done, total });
            }
        }
    }
    await Promise.all(Array.from({ length: 6 }, worker));

    // Externe Skripte (Mermaid) für Diagramme ohne Internet
    const runtime = await caches.open(RUNTIME_CACHE);
    for (const url of EXTERNAL) {
        try {
            if (!(await runtime.match(url))) {
                const response = await fetch(url, { mode: 'cors' });
                if (response.ok) await runtime.put(url, response);
            }
        } catch (err) { /* beim nächsten Start erneut */ }
    }
    return { total, failed };
}

async function saveHashes(langs) {
    const hashes = await readMeta(META_HASHES, {});
    Object.assign(hashes, entriesFor(langs));
    await writeMeta(META_HASHES, hashes);
}

// --- Lebenszyklus ---

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const langs = await readMeta(META_LANGS, []);
        if (langs.length) {
            const { failed } = await fillCache(langs, false);
            if (failed) throw new Error('Offline-Inhalte unvollständig');
        }
        // Erste Installation: sofort aktiv. Bei Updates wartet der neue Worker,
        // bis die Seite ihn per "skip-waiting" aktiviert (Hinweis "Update verfügbar").
        if (!self.registration.active) await self.skipWaiting();
    })());
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const langs = await readMeta(META_LANGS, []);
        // Hashes erst jetzt übernehmen, damit der alte Worker bis hierhin konsistent bleibt
        await writeMeta(META_HASHES, entriesFor(langs));
        const keys = await caches.keys();
        await Promise.all(keys
            .filter(key => key.startsWith('mta-') && ![CACHE, RUNTIME_CACHE, META_CACHE].includes(key))
            .map(key => caches.delete(key)));
        await self.clients.claim();
    })());
});

self.addEventListener('message', event => {
    const data = event.data || {};
    if (data.type === 'skip-waiting') {
        self.skipWaiting();
    } else if (data.type === 'get-version') {
        event.ports[0]?.postMessage({ version: VERSION });
    } else if (data.type === 'precache' && PRECACHE[data.lang]) {
        event.waitUntil((async () => {
            const langs = await readMeta(META_LANGS, []);
            if (!langs.includes(data.lang)) {
                langs.push(data.lang);
                await writeMeta(META_LANGS, langs);
            }
            const { total, failed } = await fillCache([data.lang], true);
            if (!failed) await saveHashes([data.lang]);
            if (total) broadcast({ type: 'precache-done', lang: data.lang, failed });
        })());
    }
});

// --- Anfragen ---

async function fromNetwork(request) {
    const response = await fetch(request);
    if (response.ok && request.method === 'GET') {
        const cache = await caches.open(RUNTIME_CACHE);
        cache.put(cacheKey(request.url), response.clone());
    }
    return response;
}

async function handle(request) {
    const url = new URL(request.url);
    const key = cacheKey(request.url);
    // Offline-Inhalte der installierten App: immer der Stand dieser Version
    const precached = await (await caches.open(CACHE)).match(key);
    if (precached) return precached;
    try {
        return await fromNetwork(request);
    } catch (err) {
        const cached = await caches.match(key, { ignoreSearch: true });
        if (cached) return cached;
        if (request.mode === 'navigate') {
            // Offline und Seite nicht gespeichert: Startseite der Sprache, sonst 404-Seite
            const lang = url.pathname.slice(BASE.length).split('/')[0];
            const start = ['uk', 'ru'].includes(lang) ? `${lang}/index.html` : 'index.html';
            for (const rel of [start, '404.html']) {
                const fallback = await caches.match(new URL(BASE + rel, self.location.origin).href);
                if (fallback) return fallback;
            }
        }
        throw err;
    }
}

// Schriften von Google und Mermaid: aus dem Cache, im Hintergrund aktualisieren
async function handleExternal(request) {
    const cache = await caches.open(RUNTIME_CACHE);
    const cached = await cache.match(request);
    const update = fetch(request).then(response => {
        if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
        return response;
    }).catch(() => cached);
    return cached || update;
}

self.addEventListener('fetch', event => {
    const { request } = event;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    if (EXTERNAL_HOSTS.includes(url.hostname)) {
        event.respondWith(handleExternal(request));
    } else if (url.origin === self.location.origin && url.pathname.startsWith(BASE)
               && !url.pathname.endsWith('/sw.js')) {
        event.respondWith(handle(request));
    }
});
