// Decode every track before entry. Playback is scheduled only after the gate opens.
export function sound(){
 const clips={gift:'__GIFT__',lights:'__LIGHTS__'}
 const nodes=new Set(),buffers={}
 let ac,music,started=false,muted=false
 const song=document.getElementById('song')
 async function prepare(progress,signal){
  const Decoder=window.OfflineAudioContext||window.webkitOfflineAudioContext
  const decoder=new Decoder(2,1,44100)
  await Promise.all(Object.keys(clips).map(async k=>{
   const data=Uint8Array.from(atob(clips[k]),c=>c.charCodeAt(0))
   buffers[k]=await decoder.decodeAudioData(data.buffer)
  }))
  progress(.12)
  const formats=song.canPlayType('audio/mp4; codecs="mp4a.40.2"')?['m4a','mp3']:['mp3']
  for(const format of formats){
   try{
    const response=await fetch('song.'+format+'?v=fast4',{signal})
    if(!response.ok)throw Error('music '+response.status)
    const reader=response.body?.getReader()
    let data
    if(reader){
     const size=Number(response.headers.get('Content-Length'))||1230968,chunks=[]
     let received=0
     for(;;){
      const {done,value}=await reader.read()
      if(done)break
      chunks.push(value);received+=value.length
      progress(.12+Math.min(received/size,1)*.68)
     }
     data=await new Blob(chunks).arrayBuffer()
    }else data=await response.arrayBuffer()
    progress(.8)
    const track=await decoder.decodeAudioData(data)
    if(track.duration<75)throw Error('incomplete music')
    if(signal.aborted)throw Error('cancelled')
    buffers.song=track
    return
   }catch(e){if(signal.aborted||format===formats[formats.length-1])throw e}
  }
 }
 function unlock(){
  if(!started||muted||document.hidden)return
  try{
   if(!ac||ac.state==='closed'){
    ac=new (window.AudioContext||window.webkitAudioContext)()
    music=ac.createBufferSource()
    music.buffer=buffers.song;music.loop=true
    const gain=ac.createGain();gain.gain.value=.85
    music.connect(gain);gain.connect(ac.destination)
    music.start()
   }
   if(ac.state!=='running')ac.resume().catch(()=>{})
  }catch{}
 }
 function start(){started=true;unlock()}
 function effect(k,delay,volume,rate=1){
  if(muted||ac?.state!=='running')return
  const n=ac.createBufferSource(),gain=ac.createGain()
  gain.gain.value=volume;n.playbackRate.value=rate;n.buffer=buffers[k]
  n.connect(gain);gain.connect(ac.destination);nodes.add(n)
  n.onended=()=>{nodes.delete(n);n.disconnect();gain.disconnect()}
  n.start(ac.currentTime+delay)
 }
 function stopEffects(){
  for(const n of nodes){try{n.stop()}catch{}n.disconnect()}
  nodes.clear()
 }
 function play(step){
  stopEffects()
  if(!step||muted)return
  if(step===1){
   effect('gift',0,.86);effect('gift',.23,.69,1.12);effect('gift',.48,.57,1.24)
   effect('lights',.08,.32,1.62)
  }else effect('lights',0,.8)
 }
 function visible(){
  if(document.hidden||muted){stopEffects();ac?.suspend().catch(()=>{})}
  else unlock()
 }
 function toggle(){muted=!muted;visible();return muted}
 // No extra prompt. A normal interaction can resume a browser-suspended context.
 for(const event of ['click','touchend','keydown'])document.addEventListener(event,e=>{
  if(!e.target?.closest?.('#music')&&ac?.state!=='running')unlock()
 },{capture:true,passive:true})
 return {prepare,start,play,unlock,toggle,visible}
}
