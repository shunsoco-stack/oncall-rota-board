const CACHE_PREFIX = "orb-static-";
const CACHE_NAME = `${CACHE_PREFIX}v1`;

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then(async (keys) => {
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    }),
  );
});

async function getStaticAsset(request) {
  const cache = await caches.open(CACHE_NAME).catch(() => null);
  const cached = await cache?.match(request);
  if (cached) {
    return cached;
  }

  const response = await fetch(request);
  if (cache && response.ok) {
    await cache.put(request, response.clone()).catch(() => undefined);
  }
  return response;
}

function offlinePage() {
  const html = [
    '<!doctype html><html lang="ja">',
    '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width">',
    "<title>オフライン</title></head>",
    "<body><main><h1>オフラインです</h1>",
    "<p>接続が戻ったら、ページを再読み込みしてください。</p></main></body></html>",
  ].join("");
  return new Response(html, {
    status: 503,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(offlinePage));
  } else if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(getStaticAsset(request));
  }
});
