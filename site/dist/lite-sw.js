/* Only the public, text-only HOPE low-data pages are stored. Never cache school photographs, 3D assets, simulations or visitor data. */
'use strict';
const CACHE_NAME='hope-low-data-v1';
const PRECACHE=['./lite.html','./start.html'];
self.addEventListener('install', event => {
 event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(PRECACHE)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', event => {
 event.waitUntil(Promise.all([
  caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('hope-low-data-')&&key!==CACHE_NAME).map(key=>caches.delete(key)))),
  self.clients.claim()
 ]));
});
self.addEventListener('fetch', event => {
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin)return;
 const lightweight=/\/(?:lite|start)\.html$/.test(url.pathname);
 if(lightweight){
  event.respondWith(caches.open(CACHE_NAME).then(async cache=>{
   const cached=await cache.match(req,{ignoreSearch:true});
   return cached||fetch(req);
  }));
  return;
 }
 // The entire 3D campus is deliberately not prefetched. If a visitor tries to
 // navigate there without connectivity, provide the cached low-data overview.
 if(req.mode==='navigate'){
  event.respondWith(fetch(req).catch(async()=>{
   const cache=await caches.open(CACHE_NAME);
   return await cache.match(new URL('./lite.html',self.registration.scope).href) || Response.error();
  }));
 }
});