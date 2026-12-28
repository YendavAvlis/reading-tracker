const prefix='folio:'+self.registration.scope+':', key=prefix+'a85b3f98ceae8c52';
self.oninstall=event=>event.waitUntil((async()=>{
 const cache=await caches.open(key)
 const version=key.slice(-16)
 const home=await fetch('./index.html?release='+version,{cache:'reload'})
 if(!home.ok||!(await home.clone().text()).includes('assets/index-GS8IoNNg.js')) throw Error('Waiting for new release')
 await cache.put('index.html',home)
 await cache.addAll(["192.png","512.png","app.webmanifest","licenses.txt","assets/atkinson-hyperlegible-latin-400-normal-DgMneo_T.woff2","assets/dm-sans-latin-400-normal-BwCSEQnW.woff","assets/dm-sans-latin-400-normal-CW0RaeGs.woff2","assets/dm-sans-latin-600-normal-Aqo67rzb.woff2","assets/dm-sans-latin-600-normal-BmdmIIQ2.woff","assets/index-CuZopoS8.css","assets/index-GS8IoNNg.js","assets/literata-latin-400-normal-BaABg8Ol.woff2","assets/lora-latin-500-normal-Dbc_1yrl.woff","assets/lora-latin-500-normal-Dh16O2IA.woff2","assets/pdf-C29Kh7HW.js","assets/pdf.worker.min-CIqJB0yW.mjs","assets/zip-native-Dl9Fd6nf.js","assets/zip-reader-K9IOlvMh.js","decoders/jbig2.wasm","decoders/openjpeg.wasm","decoders/qcms_bg.wasm"].map(f=>new Request(f,{cache:'reload'})))
 await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(key).then(async c=>await c.match(e.request.mode==='navigate'?'index.html':e.request)||fetch(e.request)))}