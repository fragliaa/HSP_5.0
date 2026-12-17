/* Cache limitata ai file di questa app; nessuna sincronizzazione di dati. */
'use strict';
const CACHE='sumi-essential-5496aad248ab';
const ASSETS=['./','./index.html','./manifest.webmanifest','./assets/styles.css','./assets/icon-192.png','./assets/icon-512.png','./assets/icon-maskable.png','./src/core.js','./src/data.js','./src/store.js','./src/plan.js','./src/views.js','./src/export.js','./src/app.js'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('sumi-essential-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
 if(event.request.mode==='navigate'){event.respondWith(fetch(event.request).catch(()=>caches.match(new URL('./index.html',self.registration.scope).href)));return}
 event.respondWith(caches.match(event.request).then(hit=>hit||fetch(event.request)));
});
