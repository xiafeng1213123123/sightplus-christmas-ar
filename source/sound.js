// Fetch once per successful clip. An error always evicts the failed promise.
export function sound(onRetry,onProgress){
 const files={gift:'gift.mp3?v=2',lights:'lights.mp3?v=2',song:'song.mp3?v=75-8596'}
 const data=new Map(),decoded=new Map(),nodes=new Set()
 let ac,muted=false,epoch=0,current=0,blocked=false,unlocked=false
 function error(){blocked=true;onRetry(!muted)}
 async function download(name){
  let last
  for(let i=0;i<3;i++){
   const ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),14000)
   try{
    const r=await fetch(files[name],{signal:ctl.signal,cache:i?'reload':'default'})
    if(!r.ok)throw Error('HTTP '+r.status)
    const bytes=await r.arrayBuffer()
    if(bytes.byteLength<1000)throw Error('Incomplete audio')
    onProgress(name);return bytes
   }catch(e){last=e}finally{clearTimeout(timeout)}
   if(i<2)await new Promise(done=>setTimeout(done,450*(i+1)))
  }
  throw last
 }
 function raw(k){
  if(!data.has(k))data.set(k,download(k).catch(e=>{data.delete(k);throw e}))
  return data.get(k)
 }
 function clip(k){
  if(!decoded.has(k))decoded.set(k,raw(k).then(x=>ac.decodeAudioData(x.slice(0))).catch(e=>{
   data.delete(k);decoded.delete(k);throw e
  }))
  return decoded.get(k)
 }
 function unlock(){
  if(muted)return
  try{
   ac??=new (window.AudioContext||window.webkitAudioContext)()
   if(ac.state!=='running')ac.resume().catch(error)
   if(!unlocked){
    const buffer=ac.createBufferSource()
    buffer.buffer=ac.createBuffer(1,1,ac.sampleRate);buffer.connect(ac.destination);buffer.start();unlocked=true
    ac.onstatechange=()=>{if(ac.state!=='running'&&!document.hidden&&current)error()}
   }
   for(const key of Object.keys(files))clip(key).catch(()=>{})
  }catch{error()}
 }
 function stop(){
  epoch++;for(const n of nodes){try{n.stop()}catch{}n.disconnect()}
  nodes.clear();blocked=false;onRetry(false)
 }
 async function start(k,delay,gain,loop=false,rate=1){
  const id=epoch
  if(muted)return
  try{
   if(!ac)throw Error('No audio context')
   const sample=await clip(k)
   if(id!==epoch||muted)return
   if(ac.state!=='running')throw Error('Tap to resume')
   const n=ac.createBufferSource(),vol=ac.createGain()
   n.buffer=sample;n.loop=loop;n.playbackRate.value=rate;vol.gain.value=gain
   n.connect(vol);vol.connect(ac.destination);nodes.add(n)
   n.onended=()=>{nodes.delete(n);n.disconnect();vol.disconnect()}
   n.start(ac.currentTime+delay)
  }catch{if(id===epoch)error()}
 }
 function play(step){
  current=step;stop()
  if(!step||muted)return
  if(step===1){
   start('gift',0,.86);start('gift',.23,.69,false,1.12);start('gift',.48,.57,false,1.24)
   start('lights',.08,.32,false,1.62)
  }else{
   start('lights',0,.8)
   start('song',.08,.85,true)
  }
 }
 function resume(){
  muted=false;unlock()
  const id=epoch
  if(!ac)return
  ac.resume().then(()=>{if(id===epoch)play(current)}).catch(error)
 }
 function toggle(){
  if(blocked||muted)resume()
  else{muted=true;stop()}
  return muted
 }
 function visible(){
  if(!ac||muted)return
  if(document.hidden)ac.suspend().catch(()=>{})
  else{
   ac.resume().catch(error)
   setTimeout(()=>{if(!muted&&current&&ac.state!=='running')error()},500)
  }
 }
 for(const k in files)raw(k).catch(()=>{})
 return {play,unlock,toggle,resume,visible}
}
