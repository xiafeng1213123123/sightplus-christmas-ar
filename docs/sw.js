const base=new URL(self.registration.scope)
const prefix='sightplus-christmas-'+base.pathname+'-'
const cacheName=prefix+'2817e60f56bed689'
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys()
 await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
// Cache successful responses only. Never wait for a full song before replying.
const allowed=new Set(['app.js','song.m4a','song.mp3','font.woff2','hand-worker.js','engine.js','vision_bundle.mjs','hand.task',
 'wasm/vision_wasm_internal.js','wasm/vision_wasm_internal.wasm',
 'wasm/vision_wasm_nosimd_internal.js','wasm/vision_wasm_nosimd_internal.wasm'])
async function cacheResponse(cache,key,response){
 if(response.status===200){await cache.put(key,response);return}
 if(response.status!==206)return
 const parts=/^bytes 0-(\d+)\/(\d+)$/.exec(response.headers.get('Content-Range')||'')
 if(!parts||Number(parts[1])+1!==Number(parts[2]))return
 const data=await response.arrayBuffer()
 if(data.byteLength===Number(parts[2]))await cache.put(key,new Response(data,{headers:{'Content-Type':response.headers.get('Content-Type')||'audio/mpeg','Content-Length':String(data.byteLength),'Accept-Ranges':'bytes'}}))
}
async function fromCache(response,range){
 if(!range)return response
 const parts=/^bytes=(\d*)-(\d*)$/i.exec(range)
 if(!parts)return response
 const blob=await response.blob(),size=blob.size
 const start=parts[1]?Number(parts[1]):Math.max(0,size-Number(parts[2]))
 const last=parts[1]&&parts[2]?Math.min(size-1,Number(parts[2])):size-1
 if(start>last)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
 return new Response(blob.slice(start,last+1),{status:206,headers:{
  'Content-Type':response.headers.get('Content-Type')||'audio/mpeg','Accept-Ranges':'bytes',
  'Content-Length':String(last-start+1),'Content-Range':'bytes '+start+'-'+last+'/'+size
 }})
}
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==base.origin||!url.pathname.startsWith(base.pathname))return
 const name=url.pathname.slice(base.pathname.length)
 if(!allowed.has(name))return
 let finish
 event.waitUntil(new Promise(done=>{finish=done}))
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName).catch(()=>null)
  if(cache&&req.cache!=='reload'){
   const stored=await cache.match(url.href).catch(()=>null)
   if(stored){finish();return fromCache(stored,req.headers.get('Range'))}
  }
  const response=await fetch(req)
  if(cache&&response.ok)cacheResponse(cache,url.href,response.clone()).catch(()=>{}).finally(finish)
  else finish()
  return response
 })().catch(err=>{finish();throw err}))
})
