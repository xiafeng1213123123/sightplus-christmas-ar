// Short local effects use Web Audio. The song streams independently via HTML audio.
export function sound(onRetry,onBuffer){
 const song=document.getElementById('song'),buffers={},nodes=new Set()
 const clips={gift:'__GIFT__',lights:'__LIGHTS__'}
 let ac,muted=false,epoch=0,current=0,unlocked=false,primed=false,blocked=false
 let retries=0,watchdog,retry,stall,attempt=0
 const useAAC=!!song.canPlayType('audio/mp4; codecs="mp4a.40.2"')
 let aac=useAAC
 const url=()=>aac?'song.m4a?v=fast4':'song.mp3?v=fast4'
 const wanted=()=>current===2&&!muted&&!document.hidden
 function clear(){
  clearTimeout(watchdog);clearTimeout(retry);clearTimeout(stall)
  onBuffer(false)
 }
 function error(){
  clear();blocked=true;onRetry(!muted)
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
  // Only a real tap primes the playback element. Never play music during wave one.
  if(!primed){
   primed=true;song.loop=true;song.preload='auto';song.volume=.85
   song.src=url()
   try{song.play()?.catch(()=>{});song.pause()}catch{}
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
  if(!clip||ac?.state!=='running'){if(current===1)error();return}
  const n=ac.createBufferSource(),gain=ac.createGain()
  gain.gain.value=volume;n.playbackRate.value=rate;n.buffer=clip
  n.connect(gain);gain.connect(ac.destination);nodes.add(n)
  n.onended=()=>{nodes.delete(n);n.disconnect();gain.disconnect()}
  n.start(ac.currentTime+delay)
 }
 function stop(){
  epoch++;attempt++;clear();retry=null;retries=0;blocked=false;onRetry(false)
  song.pause()
  for(const n of nodes){try{n.stop()}catch{}n.disconnect()}
  nodes.clear()
 }
 function play(step){
  stop();current=step
  if(primed&&song.currentTime)try{song.currentTime=0}catch{}
  if(!step||muted)return
  if(step===1){
   effect('gift',0,.86);effect('gift',.23,.69,1.12);effect('gift',.48,.57,1.24)
   effect('lights',.08,.32,1.62)
  }else{
   effect('lights',0,.8)
   stream(!!song.error)
  }
 }
 function resume(){
  muted=false;blocked=false;retries=0;onRetry(false);unlock()
  if(current===2)stream(!!song.error)
  else if(current===1)ac?.resume().then(()=>{if(current===1)play(1)}).catch(error)
 }
 function toggle(){
  if(blocked||muted)resume()
  else{muted=true;stop()}
  return muted
 }
 function visible(){
  if(document.hidden){stop();ac?.suspend().catch(()=>{})}
  else if(!muted&&primed){ac?.resume().catch(()=>{});if(wanted())stream(!!song.error)}
 }
 return {play,unlock,toggle,resume,visible,buffered:()=>song.readyState>=3}
}
