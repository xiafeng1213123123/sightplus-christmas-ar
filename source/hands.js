import {motion} from './motion.js'
// Match the exact center crop used by object-fit:cover on the visible video.
export function crop(video,w,h){
 const vw=video.videoWidth,vh=video.videoHeight,scale=Math.max(w/vw,h/vh)
 return [(vw-w/scale)/2,(vh-h/scale)/2,w/scale,h/scale]
}
export function waveDetector(){
 let samples=[]
 return (hand,now,aspect=1)=>{
  samples=samples.filter(z=>now-z.t<920)
  // Keep the path through brief landmark loss and side-on or partially folded fingers.
  if(!hand||hand.length<21)return null
  const x=(hand[0].x+hand[5].x+hand[9].x+hand[17].x)/4
  const y=(hand[0].y+hand[5].y+hand[9].y+hand[17].y)/4
  const palm=Math.hypot(hand[5].x-hand[17].x,(hand[5].y-hand[17].y)/aspect)
  const threshold=Math.min(.145,Math.max(.082,palm*.46))
  const p={x,y,t:now,wave:false}
  for(const q of samples){
   const dx=Math.abs(q.x-x),dy=Math.abs(q.y-y)
   if(now-q.t>=65&&dx>threshold&&dy<dx*.85+.025&&dx<.76){
    p.wave=true;samples=[];break
   }
  }
  samples.push(p)
  return p
 }
}
export function tracker(video,overlay,state){
 const tiny=motion()
 const frame=document.createElement('canvas'),input=frame.getContext('2d',{alpha:false,willReadFrequently:true})
 const ctx=overlay.getContext('2d')
 const small=document.createElement('canvas'),low=small.getContext('2d',{alpha:false,willReadFrequently:true})
 small.width=tiny.w;small.height=tiny.h
 let next=0,stamp=-1,last=0,hand,trail=[],wave=waveDetector()
 let worker,direct,timeout,busy=false,ready=false,pending,seq=0,aiNext=0,lastPoint=0
 function reset(){
  next=0;last=0;hand=null;stamp=-1;trail=[];wave=waveDetector()
  pending=null;seq++;tiny.reset();lastPoint=0
 }
 function stop(){
  clearTimeout(timeout);worker?.terminate();worker=null;direct?.close();direct=null;ready=busy=false;reset();state('idle')
 }
 function fail(){stop();state('light')}
 async function prepare(report,signal){
  if(ready)return
  state('loading')
  if(window.Worker&&window.OffscreenCanvas){
   try{
    await new Promise((resolve,reject)=>{
     const target=worker=new Worker('./hand-worker.js?v=ready6')
     const cancel=()=>{if(worker===target)stop();reject(Error('cancelled'))}
     signal.addEventListener('abort',cancel,{once:true})
     target.onerror=()=>{if(target===worker){if(ready)fail();else reject(Error('worker'))}}
     target.onmessage=({data})=>{
      if(worker!==target)return
      if(data.key){report(data.key,data.fraction);return}
      clearTimeout(timeout)
      if(data.failed){if(ready)fail();else reject(Error('init'));return}
      if(data.ready){signal.removeEventListener('abort',cancel);resolve();return}
      busy=false
      if(seq===data.seq)pending=data
     }
     target.postMessage({init:true})
    })
   }catch(e){
    if(signal.aborted)throw e
    worker?.terminate();worker=null
   }
  }
  if(!worker){
   const {loadDetector}=await import('./engine.js?v=ready6')
   const model=await loadDetector(report,signal)
   if(signal.aborted){model.close();throw Error('cancelled')}
   direct=model
  }
  ready=true;state('ready')
 }
 function read(w,h){
  if(frame.width!==w||frame.height!==h){frame.width=w;frame.height=h}
  input.drawImage(video,...crop(video,innerWidth,innerHeight),0,0,w,h)
  return input.getImageData(0,0,w,h).data
 }
 function detect(now,turning){
  if(now<next||video.readyState<2||!video.videoWidth||!video.videoHeight)return
  // Some embedded browsers report a stalled or coarsely rounded currentTime.
  if(video.currentTime===stamp&&now<next+55)return
  stamp=video.currentTime
  next=now+45
  const w=innerWidth,h=innerHeight
  low.drawImage(video,...crop(video,w,h),0,0,tiny.w,tiny.h)
  const local=tiny.sample(low.getImageData(0,0,tiny.w,tiny.h).data,now,turning)
  let palm
  if(ready){
   if(pending){
    const {points,t}=pending;pending=null
    if(now-t<650){
     palm=wave(points,t,w/h)
     if(palm){hand=points;lastPoint=now}
    }
   }
   if(!busy&&now>aiNext){
    const d=400/Math.max(w,h),width=Math.round(w*d),height=Math.round(h*d)
    const {buffer}=read(width,height)
    aiNext=now+(direct?115:60)
    if(direct){
     const result=direct.detectForVideo(new ImageData(new Uint8ClampedArray(buffer),width,height),now)
     pending={points:result.landmarks[0]||null,t:now}
    }else{
     busy=true;timeout=setTimeout(fail,3500)
     worker.postMessage({buffer,w:width,h:height,t:now,seq},[buffer])
    }
   }
  }
  if(now-lastPoint>240)hand=null
  // Keep both detectors active. A single gesture advances at most one stage.
  const p=palm?.wave?palm:local?.wave?local:palm||local
  if(p){last=now;trail.push(p)}
  return p
 }
 function draw(now,reduce){
  const w=innerWidth,h=innerHeight
  trail=trail.filter(p=>now-p.t<530)
  if(!trail.length)return false
  ctx.save()
  const seen=now-last<215
  if(hand&&seen&&video.readyState>=2){
   // Rough palm + finger mask in camera coordinates. Reveal the video in
   // front of the tree without retaining a photo or creating a second stream.
   const xy=i=>[hand[i].x*w,hand[i].y*h]
   const r=Math.max(4,Math.min(30,Math.hypot((hand[5].x-hand[17].x)*w,(hand[5].y-hand[17].y)*h)*.095))
   ctx.save();ctx.beginPath()
   for(const i of [0,1,2,5,9,13,17])ctx.lineTo(...xy(i))
   ctx.closePath()
   for(let base of [1,5,9,13,17])for(let k=base;k<base+3;k++){
    const [x,y]=xy(k),[X,Y]=xy(k+1),a=Math.atan2(Y-y,X-x)+Math.PI/2
    ctx.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r)
    ctx.arc(x,y,r,a,a+Math.PI);ctx.arc(X,Y,r,a+Math.PI,a+Math.PI*2);ctx.closePath()
   }
   ctx.clip();ctx.globalAlpha=.9;ctx.drawImage(video,...crop(video,w,h),0,0,w,h);ctx.restore()
  }
  ctx.globalCompositeOperation='lighter';ctx.lineCap='round'
  let prev
  for(const p of trail){
   const age=(now-p.t)/530,x=p.x*w,y=p.y*h
   ctx.globalAlpha=Math.max(0,1-age);ctx.strokeStyle='#ffe399';ctx.fillStyle='#ffe699'
   if(prev&&!reduce&&p.t-prev.t<210){ctx.lineWidth=3*(1-age);ctx.beginPath();ctx.moveTo(prev.x*w,prev.y*h);ctx.lineTo(x,y);ctx.stroke()}
   for(let i=0;i<(reduce?2:10);i++){
    const a=i*2.4+p.t,r=14+age*53+i*1.7
    ctx.beginPath();ctx.arc(x+Math.cos(a)*r,y+Math.sin(a)*r,1+i%3*.6,0,Math.PI*2);ctx.fill()
   }
   prev=p
  }
  ctx.restore();return seen
 }
 return {reset,detect,draw,prepare,stop,fail}
}
