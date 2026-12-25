// Match the exact center crop used by object-fit:cover on the visible video.
export function crop(video,w,h){
 const vw=video.videoWidth,vh=video.videoHeight,scale=Math.max(w/vw,h/vh)
 return [(vw-w/scale)/2,(vh-h/scale)/2,w/scale,h/scale]
}
export function waveDetector(){
 let samples=[],fired=-Infinity,prev,quiet=0
 return (hand,now,aspect=1)=>{
  const dist=(i,j)=>Math.hypot((hand[i].x-hand[j].x)*aspect,hand[i].y-hand[j].y)
  if(!hand||[8,12,16,20].filter(i=>dist(i,0)>dist(i-2,0)*1.08).length<3){
   samples=[];prev=null;return null
  }
  const x=(hand[0].x+hand[5].x+hand[17].x)/3,y=(hand[0].y+hand[5].y+hand[17].y)/3
  const p={x,y,t:now,wave:false}
  if(prev&&(now-prev.t>480||Math.abs(x-prev.x)>.46))samples=[]
  if(Number.isFinite(fired)){
   if(now-fired<1200){prev=p;return p}
   if(!prev||now-prev.t>480)quiet=2
   else if(Math.abs(x-prev.x)<.057)quiet++
   else quiet=0
   if(quiet<2&&now-fired<2000){prev=p;return p}
   fired=-Infinity;quiet=0
  }
  prev=p
  samples=samples.filter(z=>now-z.t<980);samples.push(p)
  if(samples.length>=3&&samples.some(z=>now-z.t>=110&&Math.abs(x-z.x)>.17&&Math.abs(y-z.y)<Math.abs(x-z.x)*.72)){
   p.wave=true;samples=[];fired=now
  }
  return p
 }
}
export async function detector(){
 const {FilesetResolver,HandLandmarker}=await import('./vision_bundle.mjs')
 const wasm=await FilesetResolver.forVisionTasks('./wasm')
 return HandLandmarker.createFromOptions(wasm,{baseOptions:{modelAssetPath:'./hand.task'},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.52,minTrackingConfidence:.48,minHandPresenceConfidence:.52})
}
export function tracker(video,overlay){
 const frame=document.createElement('canvas'),input=frame.getContext('2d',{alpha:false})
 const ctx=overlay.getContext('2d')
 let next=0,stamp=-1,last=0,hand,trail=[],wave=waveDetector()
 function reset(){next=0;last=0;hand=null;stamp=-1;trail=[];wave=waveDetector()}
 function detect(model,now){
  if(!model||now<next||video.readyState<2||!video.videoWidth||video.currentTime===stamp)return
  stamp=video.currentTime
  const w=innerWidth,h=innerHeight,d=400/Math.max(w,h)
  if(frame.width!==Math.round(w*d)||frame.height!==Math.round(h*d)){
   frame.width=Math.round(w*d);frame.height=Math.round(h*d)
  }
  input.drawImage(video,...crop(video,w,h),0,0,frame.width,frame.height)
  const t=performance.now()
  const points=model.detectForVideo(frame,now).landmarks[0]
  next=now+Math.min(180,Math.max(72,(performance.now()-t)*2.1))
  const p=wave(points,now,w/h)
  if(p){last=now;hand=points;trail.push(p)}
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
 return {reset,detect,draw}
}
