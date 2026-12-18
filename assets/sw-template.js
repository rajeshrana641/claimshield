/* ClaimShield offline support and the Android "Share to" target.
   Pages: network first, saved copy when offline. Scripts/styles: saved copy first (versioned).
   The text reader (OCR) and PDF reader are saved the first time they're used.
   A shared letter is kept in this browser's cache only until the checker reads it, then deleted. */
const VERSION = '__VERSION__';
const BASE = '/claimshield/';
const CORE = __CORE__;
const PAGES = 'cs-pages-' + VERSION, LIBS = 'cs-libs', SHARE = 'cs-share';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(PAGES).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('cs-pages-') && k !== PAGES).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function shareTarget(req) {
  try {
    const form = await req.formData();
    const files = form.getAll('files').filter(f => f && f.size);
    const text = ['title', 'text', 'url'].map(k => String(form.get(k) || '').trim()).filter(Boolean).join('\n');
    await caches.delete(SHARE);
    if (files.length) {
      const c = await caches.open(SHARE), f = files[0];
      await c.put(new Request(BASE + '__shared/0'), new Response(f, { headers: { 'content-type': f.type || 'application/octet-stream' } }));
      return Response.redirect(BASE + '?shared=1#check', 303);
    }
    if (text) {
      const c = await caches.open(SHARE);
      await c.put(new Request(BASE + '__shared/0'), new Response(text.slice(0, 6000), { headers: { 'content-type': 'text/plain' } }));
      return Response.redirect(BASE + '?shared=1#check', 303);
    }
  } catch (e) {}
  return Response.redirect(BASE + '#check', 303);
}

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method === 'POST' && url.pathname === BASE + 'share/') { e.respondWith(shareTarget(req)); return; }
  if (req.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(BASE)) return;
  if (url.pathname.startsWith(BASE + 'vendor/')) {
    e.respondWith(caches.open(LIBS).then(async c => { const hit = await c.match(req); if (hit) return hit; const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r; }));
    return;
  }
  if (url.searchParams.has('v')) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) caches.open(PAGES).then(c => c.put(req, r.clone())); return r; })));
    return;
  }
  e.respondWith(fetch(req).then(r => { if (r.ok && req.mode === 'navigate') { const copy = r.clone(); caches.open(PAGES).then(c => c.put(req, copy)); } return r; })
    .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match(BASE))));
});
