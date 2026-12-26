const CACHE = 'rm-v31';
const FILES = [
  './', './index.html', './news.js', './awards.js', './stats.js', './app.js', './voice.js', './manifest.json', './icon.svg',
  './assets/icon-192.png', './assets/icon-512.png', './assets/icon-180.png',
  './pics/tunnel-word.jpg', './pics/tunnel-garden.jpg', './pics/tunnel-order.jpg', './pics/tunnel-sum.jpg', './pics/crane.jpg', './pics/crane2.jpg', './pics/crane3-feed.jpg', './pics/crane4-city.jpg', './pics/crane4-rocket.jpg', './pics/crane2-smash.jpg', './pics/farm-count.jpg', './pics/farm-gift.jpg', './pics/farm-parade.jpg', './pics/farm.jpg', './pics/game-balloon.jpg', './pics/game-choose.jpg', './pics/game-salute.jpg', './pics/game.jpg', './pics/racing-dogs.jpg', './pics/racing-gift.jpg', './pics/racing-night.jpg', './pics/racing-ramp.jpg', './pics/racing-space.jpg', './pics/racing-train.jpg', './pics/racing-winter.jpg', './pics/racing.jpg', './pics/road-castle.jpg', './pics/road-peak.jpg', './pics/road-van.jpg', './pics/road-word.jpg', './pics/road.jpg', './pics/train-build.jpg', './pics/train-cargo.jpg', './pics/train.jpg', './pics/train5-home.jpg', './pics/train4-riders.jpg', './pics/train4-wash.jpg', './pics/train3-count.jpg', './pics/train3-way.jpg', './pics/train3-word.jpg', './pics/road3-word.jpg', './pics/road3-pencils.jpg', './pics/road4-paint.jpg', './pics/road4-bells.jpg', './pics/game4-loop.jpg', './pics/game4-fire.jpg', './pics/game4-bus.jpg', './pics/racing3-word.jpg', './pics/racing3-sum.jpg', './pics/racing2-finish.jpg', './pics/game3-jump.jpg', './pics/game3-word.jpg', './pics/farm2-order.jpg', './pics/farm2-lineup.jpg', './pics/farm2-word.jpg', './pics/farm3-village.jpg', './pics/farm3-market.jpg', './pics/farm3-word.jpg', './pics/farm4-road.jpg', './pics/farm4-taxi.jpg'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(FILES.map(function (f) {
        return new Request(f, { cache: 'no-cache' }); // питаємо сервер про кожен файл: старе не потрапить, а незмінене не качаємо вдруге
      })); })
      .then(function () { return self.skipWaiting(); })
  );
});

// Сусідні ігри живуть на тій самій адресі, тож чистимо лише свої старі кеші.
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('rm-') === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  if (/\/(crane|tunnel)\//.test(url.pathname)) return; // у крана й тунелю свій sw.js і свій кеш
  e.respondWith(
    caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }).then(function (cached) {
      if (cached) return cached;
      // no-cache: інакше щойно замінений voice-album.js ліг би сюди старим із пам'яті браузера.
      return fetch(e.request, { cache: 'no-cache' }).then(function (res) {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(e.request, copy); });
        }
        return res;
      });
    })
  );
});
