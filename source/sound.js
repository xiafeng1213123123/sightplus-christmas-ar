// Short local effects use Web Audio. The song streams independently via HTML audio.
export function sound(onRetry,onBuffer){
 const song=document.getElementById('song'),buffers={},nodes=new Set()
 const clips={gift:'__GIFT__',lights:'__LIGHTS__'}
 let ac,muted=false,epoch=0,unlocked=false,blocked=false
 let retries=0,watchdog,retry,stall,attempt=0
 const useAAC=!!song.canPlayType('audio/mp4; codecs="mp4a.40.2"')
 let aac=useAAC
 const url=()=>aac?'song.m4a?v=fast4':'song.mp3?v=fast4'
 const wanted=()=>!muted&&!document.hidden
 function clear(){
  clearTimeout(watchdog);clearTimeout(retry);clearTimeout(stall)
  onBuffer(false)
 }
 function error(){
  clear();retry=null;blocked=true;onRetry(!muted)
 }
 function watch(){
  clearTimeout(watchdog)
  if(wanted())watchdog=setTimeout(()=>recover(),18000)
 }
 function recover(){
  if(!wanted()||blocked||retry)return
  if(retries>=2){error();return}
  const old=attempt
  retry=setTimeout(()=>{
   retry=null
   if(wanted()&&attempt===old)stream(true)
  },600*++retries)
 }
 function stream(reload=false){
  if(!wanted())return
  const id=++attempt
  clear();retry=null
  if(reload){
   const at=song.currentTime
   if(aac&&(song.error?.code===4||retries>=2)){aac=false;song.src=url()}
   song.load()
   if(at>0)try{song.currentTime=at}catch{}
  }
  stall=setTimeout(()=>{if(wanted()&&(song.paused||song.readyState<3))onBuffer(true)},1000)
  watch()
  try{
   song.play()?.catch(e=>{
    if(id!==attempt||!wanted())return
    if(e.name==='NotAllowedError')error();else recover()
   })
  }catch{error()}
 }
 song.addEventListener('error',recover)
 song.addEventListener('waiting',()=>{if(wanted()){onBuffer(true);watch()}})
 song.addEventListener('playing',()=>{if(wanted()){clear();retry=null;blocked=false;onRetry(false);watch()}})
 let frontier=0
 song.addEventListener('progress',()=>{
  if(wanted()&&song.networkState===2)watch()
  if(song.buffered.length){
   const end=song.buffered.end(song.buffered.length-1)
   if(end>frontier&&wanted())watch()
   frontier=end
  }
 })
 song.addEventListener('timeupdate',()=>{
  if(wanted()&&!song.paused&&song.readyState>=3&&song.currentTime>0){
   clearTimeout(retry);retry=null;retries=0;watch();onBuffer(false)
  }
 })
 function unlock(){
  if(muted)return
  if(blocked||song.paused||song.error){
   blocked=false;retries=0;onRetry(false);stream(!!song.error)
  }
  try{
   ac??=new (window.AudioContext||window.webkitAudioContext)()
   if(ac.state!=='running')ac.resume().catch(()=>{})
   if(!unlocked){
    const n=ac.createBufferSource()
    n.buffer=ac.createBuffer(1,1,ac.sampleRate);n.connect(ac.destination);n.start()
    unlocked=true
   }
   for(const k in clips)if(!buffers[k]){
    const data=Uint8Array.from(atob(clips[k]),c=>c.charCodeAt(0))
    buffers[k]=ac.decodeAudioData(data.buffer).catch(()=>{delete buffers[k];return null})
   }
  }catch{}
 }
 async function effect(k,delay,volume,rate=1){
  const id=epoch,clip=await buffers[k]
  if(id!==epoch||muted)return
  if(!clip||ac?.state!=='running')return
  const n=ac.createBufferSource(),gain=ac.createGain()
  gain.gain.value=volume;n.playbackRate.value=rate;n.buffer=clip
  n.connect(gain);gain.connect(ac.destination);nodes.add(n)
  n.onended=()=>{nodes.delete(n);n.disconnect();gain.disconnect()}
  n.start(ac.currentTime+delay)
 }
 function stopEffects(){
  epoch++
  for(const n of nodes){try{n.stop()}catch{}n.disconnect()}
  nodes.clear()
 }
 function pause(){
  stopEffects();attempt++;clear();retry=null;retries=0
  song.pause()
 }
 // Wave state changes affect short sound effects only. Keep the song's position.
 function play(step){
  stopEffects()
  if(!step||muted)return
  if(step===1){
   effect('gift',0,.86);effect('gift',.23,.69,1.12);effect('gift',.48,.57,1.24)
   effect('lights',.08,.32,1.62)
  }else effect('lights',0,.8)
 }
 function resume(){
  muted=false;unlock()
 }
 function toggle(){
  if(muted||blocked||song.paused)resume()
  else{muted=true;pause()}
  return muted
 }
 function visible(){
  if(document.hidden){pause();ac?.suspend().catch(()=>{})}
  else if(!muted){ac?.resume().catch(()=>{});stream(!!song.error)}
 }
 // A browser can reject audible autoplay. Retry synchronously inside a real gesture.
 function gesture(e){
  if(e.target?.closest?.('#music,#soundRetry')||muted)return
  if(!unlocked||ac?.state!=='running'||song.paused||blocked)unlock()
 }
 for(const event of ['click','touchend','keydown'])document.addEventListener(event,gesture,{capture:true,passive:true})
 song.preload='auto';song.loop=true;song.volume=.85
 song.src=url()
 stream()
 return {play,unlock,toggle,resume,visible,buffered:()=>song.readyState>=3}
}
