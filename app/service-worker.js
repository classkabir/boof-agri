const CACHE_NAME = "wheatpi-agro-v27";

const APP_FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.svg",
  "./assets/BoofAgri.png",
  "./dashboard.css",
  "./js/auth.js",
  "./js/data-events.js",
  "./js/user-menu.js",
  "./js/theme.js",
  "./js/date-widget.js",
  "./js/assistant.js",
  "./js/app.js",
  "./js/operations.js",
  "./js/irrigation.js",
  "./js/inventory.js",
  "./js/dashboard.js",
  "./js/crops.js",
  "./js/profiles.js",
  "./js/disease.js",
  "./js/finance.js",
  "./js/livestock.js",
  "./js/varieties.js",
  "./js/supabase-config.js",
  "./js/weather.js",
  "./js/language.js",
  "./js/page-nav.js",
  "./vendor/chart.umd.min.js",
  "./js/analytics.js",
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  if (/\/(rest|auth|storage|functions)\/v1\//.test(url.pathname)) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache =>
            cache.put("./index.html", copy)
          );
          return response;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;

      return fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache =>
            cache.put(request, copy)
          );
        }
        return response;
      });
    })
  );
});
