const scope = self.registration.scope
const prefix = 'filo-t31:' + scope + ':'
const version = prefix + 'v2'
const assets = [
  'index.html', 'manifest.webmanifest', 'filo-180.png', 'ui.js', 'evaluate.js', 'card.js', 'categories.json', 'claims.json', 'fibers.json', 'sources.json'
].map(path => new URL(path, scope).href)

self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache =>
    cache.addAll(assets.map(url => new Request(url, { cache: 'reload' })))
  ))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== version) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = request.url === scope ? assets[0] : request.url
  if (!assets.includes(url)) return
  event.respondWith(caches.open(version).then(async cache =>
    (await cache.match(url)) || fetch(request)
  ))
})
