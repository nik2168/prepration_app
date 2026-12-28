// Offline: network first (so a new deploy shows at once), the last copy from the cache when offline. /api (AI, sync) is never cached.
// Note images (/revise/img/) are cache first: fetched from Vercel once, then always from this device. A changed picture must get a new file name.
// ponytail: images are cached as they are viewed, not all upfront (5.5 MB); open a topic once online to have its pictures offline
const C='htet-v1',IMG='htet-img-v1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','police.html','icon.png','icon.svg','manifest.webmanifest'])).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
 if(u.pathname.startsWith('/revise/img/'))return e.respondWith(caches.open(IMG).then(c=>c.match(e.request).then(r=>r||fetch(e.request).then(n=>{if(n.ok)c.put(e.request,n.clone());return n}))));
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('index.html'):Response.error()))))});
