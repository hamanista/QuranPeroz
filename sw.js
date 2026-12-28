const CACHE_NAME = 'quran-app-v2';
const AUDIO_CACHE_NAME = 'quran-audio-v1';
const ASSETS = [
    './',
    './index.html',
    './style.css',
    './script.js',
    './manifest.json',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(async (cache) => {
            // هەر فایلێک شکستی هێنا، ئەوانی تر بەردەوام بن
            await Promise.allSettled(ASSETS.map(url => cache.add(url)));
        }).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys.filter(k => k !== CACHE_NAME && k !== AUDIO_CACHE_NAME)
                    .map(k => caches.delete(k))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const url = event.request.url;

    // API: تۆڕی سەرەکی، ئەگەر شکست هێنا کەشی کۆن
    if (url.includes('api.alquran.cloud')) {
        event.respondWith(
            fetch(event.request)
                .then(res => {
                    const copy = res.clone();
                    caches.open(CACHE_NAME).then(c => c.put(event.request, copy));
                    return res;
                })
                .catch(() => caches.match(event.request))
        );
        return;
    }

    // دەنگ: کەش، ئەگەر نەبوو داونلۆد و هەڵگرتن
    if (url.includes('cdn.islamic.network/quran/audio')) {
        event.respondWith(
            caches.open(AUDIO_CACHE_NAME).then(cache =>
                cache.match(event.request).then(cached => {
                    if (cached) return cached;
                    return fetch(event.request).then(res => {
                        if (res.ok) cache.put(event.request, res.clone());
                        return res;
                    });
                })
            )
        );
        return;
    }

    // فایلەکانی تر: تۆڕی سەرەکی، ئەگەر شکست هێنا کەش
    event.respondWith(
        fetch(event.request)
            .catch(() => caches.match(event.request))
    );
});
