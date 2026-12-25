// Limited orientation parallax, no world tracking. Drag and zoom remain usable
// without sensor permission. Rebase when the viewport changes.
export function viewpoint(canvas){
 let origin,tx=0,ty=0,x=0,y=0,scale=1,dx=0,dy=0,drag,angle=0,enabled=false,attempt=0
 const pointers=new Map()
 let previous,shaking=0
 function orientation(e){
  if(!enabled||e.alpha==null||e.beta==null||e.gamma==null)return
  const rad=Math.PI/180,b=e.beta*rad,g=e.gamma*rad
  const pitch=Math.asin(-Math.cos(b)*Math.cos(g))
  if(Math.abs(pitch)>1.35)return
  const yaw=e.alpha*rad+Math.atan2(Math.sin(g),Math.sin(b)*Math.cos(g))
  const t=performance.now()
  if(previous&&t-previous.t<320){
   const shift=Math.abs(Math.atan2(Math.sin(yaw-previous.yaw),Math.cos(yaw-previous.yaw)))+Math.abs(pitch-previous.pitch)
   if(shift>.008+(t-previous.t)*.00043)shaking=t+180
  }
  previous={yaw,pitch,t}
  origin??={yaw,pitch}
  const diff=Math.atan2(Math.sin(yaw-origin.yaw),Math.cos(yaw-origin.yaw))
  tx=.16*Math.tanh(diff*2.3);ty=.115*Math.tanh((pitch-origin.pitch)*2.9)
 }
 function listen(){
  enabled=true;window.addEventListener('deviceorientation',orientation)
 }
 function enable(){
  const id=++attempt
  if(!window.DeviceOrientationEvent)return
  if(typeof DeviceOrientationEvent.requestPermission==='function'){
   try{DeviceOrientationEvent.requestPermission().then(r=>{if(id===attempt&&r==='granted')listen()}).catch(()=>{})}catch{}
  }else listen()
 }
 function center(){origin=null;tx=ty=x=y=dx=dy=angle=0;scale=1;drag=null;pointers.clear()}
 function off(){attempt++;enabled=false;window.removeEventListener('deviceorientation',orientation);center()}
 function track(){
  const [a,b]=pointers.values()
  if(!a)return null
  return b?{d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),scale}:{...a,dx,dy,angle}
 }
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});drag=track()
 }
 canvas.onlostpointercapture=e=>{pointers.delete(e.pointerId);drag=track()}
 canvas.onpointermove=e=>{
  if(!drag||!pointers.has(e.pointerId))return
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(drag.d){scale=Math.max(.48,Math.min(1.47,drag.scale*track().d/drag.d));return}
  if(!canvas.classList.contains('live')){angle=drag.angle+(e.clientX-drag.x)*.014;return}
  dx=Math.max(-.38,Math.min(.38,drag.dx+(e.clientX-drag.x)/innerWidth))
  dy=Math.max(-.44,Math.min(.14,drag.dy+(e.clientY-drag.y)/innerHeight))
 }
 function resize(camera){
  origin=null;tx=ty=0;camera.aspect=innerWidth/innerHeight
  const span=Math.max(innerHeight<550&&innerWidth>innerHeight?5.55:innerHeight<740?7.34:7.06,3.38/camera.aspect)
  camera.position.set(0,2.52,span/(2*Math.tan(19*Math.PI/180)))
  camera.lookAt(0,1.95,0);camera.updateProjectionMatrix()
 }
 function apply(live,growth,dt,root,camera){
  const blend=1-Math.exp(-dt*8)
  x+=(tx-x)*blend;y+=(ty-y)*blend
  if(!root)return {dx:dx+x,dy:dy+y,scale,angle:angle+x*.84}
  const span=2*camera.position.z*Math.tan(19*Math.PI/180)
  root.position.set(live?(dx+x)*span*camera.aspect:0,live?-(dy+y)*span:0,0)
  root.scale.setScalar((live?growth:1)*scale)
  return angle+x*.84
 }
 return {apply,resize,enable,center,off,turning:t=>t<shaking}
}
