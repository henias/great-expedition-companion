// Offline app shell. Relative URLs allow GitHub Pages project paths.
const PREFIX='great-expedition-'+self.registration.scope+'-';
const CACHE=PREFIX+'v072-four-languages';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/icon-maskable-512.png','./atlas-classic-1.js','./atlas-classic-2.js','./atlas-classic-3.js','./ATLAS_CREDITS.md','./i18n.js','./locales/en.js','./locales/fr.js','./locales/de.js'];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);await self.clients.claim();})());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||!request.url.startsWith(self.registration.scope))return;
  // Serve a consistent cached app version until the updated worker activates.
  if(request.mode==='navigate'){
    event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(new URL('./index.html',self.registration.scope)))||fetch(request);})());return;
  }
  event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(request))||fetch(request);})());
});
