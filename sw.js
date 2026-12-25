// くぼすけアプリ Service Worker
// アプリを更新したら、下の版番号（v1）を v2, v3… と上げてください。
const CACHE = 'kubosuke-v89';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './sc-mic.png', './sc-shop.png', './sc-remind.png', './sc-tatekae.png', './themes.js', './tatekae/', './tatekae/index.html', './tatekae/roulette.js', './tatekae/gamble-comments.js', './addhome.js', './feel.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  // 同じ yusuke-adk.github.io の他のアプリのキャッシュには触らない（kubosuke- で始まるものだけ整理）
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('kubosuke-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function cacheFirst(req) {
  return caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  // FitDaysなどの「共有」でくぼすけを選んだとき：画像をいったんスマホの中にしまって、アプリを開き直す（画像はサーバーに保存しない）
  if (req.method === 'POST' && url.origin === location.origin && url.pathname.endsWith('/share-body')) {
    e.respondWith((async () => {
      try {
        const fd = await req.formData();
        const f = fd.getAll('img').find(v => v && v.size) || [...fd.values()].find(v => v && typeof v === 'object' && v.size);
        // 画像がなくて文だけのとき（Geminiの答えなど）：家電・家具メモで受け取る
        const tx = f ? '' : [...new Set(['title', 'text', 'url'].map(k => fd.get(k)).filter(v => typeof v === 'string' && v.trim()))].join('\n').slice(0, 20000);
        if (tx) {
          await (await caches.open('share-kubosuke')).put(new URL('shared-text', self.registration.scope).href, new Response(tx));
          return Response.redirect(new URL('./?share=text#kaden', self.registration.scope).href, 303);
        }
        if (f) await (await caches.open('share-kubosuke')).put(new URL('shared-body-img', self.registration.scope).href, new Response(f, { headers: { 'content-type': f.type || 'image/jpeg' } }));
      } catch (x) {}
      return Response.redirect(new URL('./?share=body#fit', self.registration.scope).href, 303);
    })());
    return;
  }
  if (req.method !== 'GET') return;

  // アプリ本体：ネット優先（更新がすぐ届く）。ただし電波が弱くて2.5秒たっても返事がないときは、保存してある画面をすぐ出す
  // （そのあいだも裏で新しい版を取りに行き、届いたら保存。次に開いたときに新しくなる）
  if (url.origin === location.origin) {
    const net = fetch(req, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    });
    const saved = () => caches.match(req, { ignoreSearch: true }).then(hit => hit || (req.mode === 'navigate' ? caches.match('./index.html') : undefined));
    e.respondWith(new Promise(resolve => {
      let done = false;
      const give = r => { if (!done && r) { done = true; resolve(r) } };
      const timer = setTimeout(() => saved().then(give), 2500);
      net.then(r => { clearTimeout(timer); give(r) })
        .catch(() => { clearTimeout(timer); saved().then(hit => { if (hit) give(hit); else if (!done) { done = true; resolve(Response.error()) } }) });
    }));
    e.waitUntil(net.catch(() => {}));
    return;
  }

  // Firebaseの部品（版番号つきで中身が変わらない）とフォント：キャッシュ優先
  if ((url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) ||
      url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(cacheFirst(req));
  }
  // それ以外（Firestoreの通信・ログインなど）はService Workerを通さない
});

// リマインドの通知（くぼすけのサーバーから届く）
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {} } catch (x) { d = { body: e.data && e.data.text() } }
  e.waitUntil(self.registration.showNotification(d.title || 'くぼすけ', {
    body: d.body || '', tag: d.tag || 'kubosuke', renotify: true,
    icon: 'icon-192.png', badge: 'badge-96.png', data: { url: d.url || './#remind' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if (c.url.startsWith(self.registration.scope)) { c.focus(); return c.navigate(url) }
    return clients.openWindow(url);
  }));
});
