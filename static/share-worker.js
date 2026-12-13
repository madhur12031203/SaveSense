const cacheName = 'savesense-share-drafts';

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/share' && event.request.method === 'POST') {
    event.respondWith(stageShare(event.request));
  } else if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request));
  }
});

async function stageShare(request) {
  try {
    const form = await request.formData();
    const files = form.getAll('attachment').filter(file => file instanceof File && file.size > 0);
    if (files.length > 1 || files.some(file => file.size > 8 * 1024 * 1024)) {
      return Response.redirect(new URL('/?share_error=attachment', self.location.origin), 303);
    }
    const draft = new FormData();
    for (const [key, limit] of [['share_title', 150], ['share_text', 20000], ['share_url', 2048]]) {
      const value = form.get(key);
      if (typeof value === 'string') draft.set(key, value.slice(0, limit));
    }
    if (files.length) draft.set('attachment', files[0]);
    const cache = await caches.open(cacheName);
    const draftId = Date.now() + '-' + crypto.randomUUID();
    for (const key of await cache.keys()) {
      const created = Number(new URL(key.url).pathname.split('/').pop().split('-')[0]);
      if (Date.now() - created > 10 * 60 * 1000) await cache.delete(key);
    }
    await cache.put('/share-drafts/' + draftId, new Response(draft));
    return Response.redirect(new URL('/?share_draft=' + draftId, self.location.origin), 303);
  } catch {
    return Response.redirect(new URL('/?share_error=read', self.location.origin), 303);
  }
}
