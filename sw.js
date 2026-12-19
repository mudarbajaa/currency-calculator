const CACHE='bajaa-calculator-v6';
const FILES=['./','./index.html','./style.css?v=6','./app.js?v=6','./manifest.webmanifest?v=2','./icon-192.png','./icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE&&k.startsWith('bajaa-calculator-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
  if(request.mode==='navigate'){
    event.respondWith(fetch(request).catch(()=>caches.match('./index.html')));
    return;
  }
  const urls=FILES.map(f=>new URL(f,self.location.href).href);
  if(urls.includes(request.url))event.respondWith(caches.match(request).then(cached=>cached||fetch(request)));
});
