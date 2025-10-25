// Service Worker para cache básico
const CACHE_NAME = 'ifmine-v1';
const urlsToCache = [
    '/',
    '/index.html',
    '/login.html',
    '/register.html',
    '/payment.html',
    '/admin.html',
    '/css/style.css',
    '/js/auth.js',
    '/js/main.js',
    '/js/vip.js',
    '/js/payment.js',
    '/js/admin.js',
    '/js/sync.js',
    '/js/config.js',
    '/assets/ifmine-logo.png',
    '/assets/ifmine-icon.png'
];

self.addEventListener('install', function(event) {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(function(cache) {
                return cache.addAll(urlsToCache);
            })
    );
});

self.addEventListener('fetch', function(event) {
    event.respondWith(
        caches.match(event.request)
            .then(function(response) {
                // Retorna do cache ou faz requisição
                return response || fetch(event.request);
            }
        )
    );
});