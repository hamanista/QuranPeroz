const CACHE_NAME = 'quran-app-v1';
const AUDIO_CACHE_NAME = 'quran-audio-v1';
const ASSETS = [
    'index.html',
    'style.css',
    'script.js',
    'manifest.json',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'
];

// Install Service Worker
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(ASSETS);
        })
    );
});

// Fetch Assets with Audio Caching
self.addEventListener('fetch', (event) => {
    const url = event.request.url;

    // Handle Audio files specially
    if (url.includes('cdn.islamic.network/quran/audio')) {
        event.respondWith(
            caches.open(AUDIO_CACHE_NAME).then((cache) => {
                return cache.match(event.request).then((response) => {
                    if (response) return response; // Return from cache if exists
                    
                    return fetch(event.request).then((networkResponse) => {
                        cache.put(event.request, networkResponse.clone()); // Save to cache
                        return networkResponse;
                    });
                });
            })
        );
    } else {
        // Handle other assets
        event.respondWith(
            caches.match(event.request).then((response) => {
                return response || fetch(event.request);
            })
        );
    }
});
