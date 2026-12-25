import * as T from 'three'
import {createTree} from './tree.js'
import {night} from './night.js'
import {waveDetector,cameraSampler,detector} from './hands.js'
const $=id=>document.getElementById(id)
const icons={
 gift:'<path d="M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C1 9 5-2 10 4l2 4c11 1 7-10 2-4Z"/>',
 music:'<path d="M9 17V5l11-2v12M9 9l11-2"/><ellipse cx="6" cy="17.5" rx="3" ry="2.5"/><ellipse cx="17" cy="15.5" rx="3" ry="2.5"/>',
 mute:'<path d="M3 3l18 18M8 17V9m2-4l9-2v11M9 9l10-2"/><ellipse cx="5" cy="17.5" rx="3" ry="2.5"/>',
 ar:'<path d="M3 7V3h4m10 0h4v4M3 17v4h4m10 0h4v-4M6 9l6-3 6 3v6l-6 3-6-3zM6 9l6 3 6-3m-6 3v6"/>',
 tree:'<path d="M12 2l6 8h-3l5 6h-3l4 4H3l4-4H4l5-6H6zM12 20v2"/>',
 snow:'<path d="M12 2v20M3 7l18 10M3 17L21 7M9 4l3 2 3-2M9 20l3-2 3 2M3 10l3-1V6M18 18v-3l3-1M3 14l3 1v3M18 6v3l3 1"/>',
 star:'<path d="M12 2l3.1 6.5L22 10l-5 4.8 1.2 7-6.2-3.4-6.2 3.4 1.2-7L2 10l6.9-1.5z"/>',
 help:'<path d="M8 8a4 4 0 1 1 6 3.5c-1.3.8-2 1.3-2 3M12 19h.01" stroke-width="2.3"/>',
 exit:'<path d="M5 5l14 14M5 19L19 5"/>',again:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',next:'<path d="M9 5l7 7-7 7"/>'}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[k]+'</svg>'
for(const k of ['music','help','exit'])$(k).innerHTML=icon(k)
$('tokens').innerHTML=['snow','tree','gift','star'].map(icon).join('')
$('tokens').before(document.querySelector('.logo').cloneNode(true))
let music=true,ac,song,source,muteNotice=false
const audioReady=fetch('song.mp3').then(r=>r.arrayBuffer()).catch(()=>null)
async function prime(){
 try{
  ac??=new (window.AudioContext||window.webkitAudioContext)()
  if(ac.state!=='running')await ac.resume()
  if(!song)song=ac.decodeAudioData((await audioReady).slice(0))
  await song
 }catch{muteNotice=true}
}
function silence(){if(source){source.stop();source.disconnect();source=null}}
async function play(){
 if(!music||step!==2)return
 await prime()
 if(!music||step!==2||source)return
 if(muteNotice||ac.state!=='running'){toast('轻触右上角音符开启音乐');return}
 source=ac.createBufferSource();source.buffer=await song;source.loop=true
 source.connect(ac.destination);source.start()
}
$('music').onclick=()=>{
 if(step===2&&music&&(!source||ac?.state!=='running')){prime();play();return}
 music=!music;$('music').innerHTML=icon(music?'music':'mute');$('music').setAttribute('aria-label',music?'关闭音乐':'开启音乐')
 if(music){prime();play()}else silence()
 toast(music?(step===2?'音乐已开启':'点亮圣诞树时播放音乐'):'已静音')
}
const art=night($('sky'),$('effects'),$('flakes'))
art.resize()
let loading=true,started=performance.now(),go=false,ready=false,skip=false
const messages=['收集冬夜的雪花','唤醒星光松林','把惊喜装进礼盒','为树顶星星充能','圣诞魔法已就绪']
function intro(now){
 if(!loading)return
 const elapsed=now-started
 let p=skip?1:Math.min(ready?1:.92,elapsed/4400)
 $('bar').style.width=p*100+'%';$('percent').textContent=Math.floor(p*100)+'%'
 $('stage').textContent=messages[Math.floor(p*4)]
 Array.from($('tokens').children).forEach((x,i)=>x.classList.toggle('lit',p>i*.25+.095))
 art.draw(now*.001,.016,true,-1,false)
 if(p===1){
  loading=false;$('loading').style.opacity=0;$('loading').style.pointerEvents='none'
  setTimeout(()=>$('loading').hidden=true,660)
 }else requestAnimationFrame(intro)
}
requestAnimationFrame(intro)
$('skip').onclick=()=>skip=true
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let renderer
try{renderer=new T.WebGLRenderer({canvas:$('scene'),alpha:true,antialias:true,powerPreference:'high-performance'})}
catch{loading=false;$('stage').textContent='请启用 WebGL 2 或更换浏览器';throw Error('WebGL2 required')}
const world=new T.Scene(),root=new T.Group(),camera=new T.PerspectiveCamera(38,1,.015,55)
world.add(root)
const update=createTree(root),xr=renderer.xr
xr.enabled=true;xr.setReferenceSpaceType('local');xr.setFramebufferScaleFactor(.85)
const marker=new T.Mesh(new T.RingGeometry(.15,.166,64).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffdd83,side:T.DoubleSide}))
marker.visible=false;world.add(marker)
let phase='preview',step=0,yaw=0,capable=false,preview=true,session,hitSource,anchor,place=false,ai,wave,sample,hand='off',attempt=0,lastDetect=0,noCam=0
let giftTime=-100,litTime=-100,lock=0,prev=0,clock=0,toastTimer
const tNow=()=>performance.now()/1000
function resize(){
 art.resize()
 if(session)return
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=innerWidth/innerHeight
 camera.fov=38;camera.near=.015;camera.far=55;camera.zoom=1
 const span=Math.max(innerHeight<550&&innerWidth>innerHeight?5.55:innerHeight<740?7.34:7.06,3.38/camera.aspect)
 camera.position.set(0,2.52,span/(2*Math.tan(19*Math.PI/180)))
 camera.lookAt(0,1.95,0);camera.updateProjectionMatrix()
}
resize();addEventListener('resize',resize)
function toast(text){clearTimeout(toastTimer);$('toast').textContent=text;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,2900)}
function dialog(title,body,ok='知道了',action){
 $('title').textContent=title;$('details').innerHTML=body;$('ok').textContent=ok;$('close').hidden=!action;$('cover').hidden=false
 $('ok').onclick=()=>{$('cover').hidden=true;action?.()};$('ok').focus()
}
$('close').onclick=()=>$('cover').hidden=true
$('help').onclick=()=>dialog('圣诞魔法指南','<p><b>寻找地面</b>　用后置相机对准光线充足、有纹理的平地。轻移手机，等金圈出现后放下圣诞树。</p><p><b>挥手两次</b>　将空着的手伸到后置镜头前，张开手掌横向挥动。礼盒出现后停一下，再挥手点亮整棵树。</p><p><b>绕树欣赏</b>　留意周围空间，缓步绕行。若设备不支持挥手，可轻触下方按钮。</p><p>相机画面仅在本机处理。3D 预览中可拖动旋转，点击体验两次魔法。</p>')
function unsupported(){dialog('地面 AR 体验','<p>当前为 <b>3D 预览</b>，可以拖动旋转并点击施展魔法。</p><p>请用支持 ARCore 的安卓手机，在 Chrome 中打开部署后的 HTTPS 页面。需要允许相机和增强现实权限。</p><p>如浏览器未开放 AR 相机画面，可在完成地面放置后点击互动。</p>')}
function ui(){
 let scan=phase==='scan',ar=!!session
 $('ui').classList.toggle('ar',ar);$('exit').hidden=!ar
 let labels=['变出圣诞礼物','点亮圣诞树','再玩一次'],icons=['gift','star','again']
 let hint=step===2?'圣诞快乐，愿你的心愿闪闪发光':ar?hand==='ready'?(step?'停一下，再向镜头挥挥手':'在后置镜头前张开手掌，挥一挥'):(hand==='loading'||hand==='waiting')?'正在准备挥手识别，也可点击体验':'当前设备请点击互动':'3D 预览 · 左右滑动旋转圣诞树'
 let title=labels[step],symbol=icons[step],more=ar?'重新放置':capable?'进入地面 AR':'如何开启地面 AR'
 if(scan){title=marker.visible?'放置圣诞树':'寻找平坦地面';symbol='ar';hint=marker.visible?'确认金圈在地面上，再轻触放置':'对准前方地面，缓慢左右移动手机'}
 if(!preview&&!ar){title='开启地面 AR';symbol='ar';hint='找到一片空地，种下你的圣诞树';more='先看 3D 预览'}
 $('hint').textContent=hint;$('act').innerHTML=icon(symbol)+title;$('second').hidden=scan
 $('second').innerHTML=more+icon('next')
}
function reset(){
 step=0;lock=0;yaw=0;wave=waveDetector();silence();art.clear();ui()
}
function advance(){
 const t=tNow()
 if(t<lock||loading||!$('cover').hidden||phase==='scan')return
 if(step===2){reset();return}
 if(!step){wave=waveDetector();giftTime=t;step=1;lock=t+1.25;if(!reduced)art.burst(innerWidth*.5,innerHeight*.55,75,.66)}
 else{litTime=t;step=2;lock=t+.86;play()}
 ui()
}
$('act').onclick=()=>{
 if(loading)return
 prime()
 if(phase==='scan'){if(marker.visible)place=true;else toast('请缓慢扫描明亮、有纹理的地面');return}
 if(!preview&&!session)startAR();else advance()
}
$('second').onclick=()=>{
 if(session){place=false;attempt++;anchor?.delete();anchor=null;phase='scan';root.visible=false;reset();return}
 if(!preview){preview=true;ui()}else if(capable){prime();startAR()}else unsupported()
}
$('exit').onclick=()=>session?.end()
$('ui').addEventListener('beforexrselect',e=>{if(e.target.closest('button,#cover'))e.preventDefault()})
let down
$('scene').onpointerdown=e=>{if(!loading&&!session){down=e.clientX;$('scene').setPointerCapture(e.pointerId)}}
$('scene').onpointermove=e=>{if(down!=null){yaw+=(e.clientX-down)*.015;down=e.clientX}}
$('scene').onlostpointercapture=()=>down=null
document.addEventListener('keydown',e=>{if(e.code==='Escape')$('cover').hidden=true;if(e.code==='Space'&&e.target===document.body&&!loading&&$('cover').hidden){e.preventDefault();$('act').click()}})
let aiPromise
function loadHands(s){
 if(!window.XRWebGLBinding||!XRWebGLBinding.prototype.getCameraImage){hand='off';return}
 hand='loading'
 aiPromise??=detector()
 aiPromise.then(model=>{if(session===s){ai=model;hand='waiting';ui()}}).catch(()=>{aiPromise=null;if(session===s){hand='off';ui()}})
}
async function startAR(){
 if(go||session)return
 go=true
 try{
  const s=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['hit-test','dom-overlay'],optionalFeatures:['anchors','camera-access'],domOverlay:{root:$('ui')}})
  session=s;phase='scan';preview=true;root.visible=false;root.scale.setScalar(.415);reset();loadHands(s)
  s.addEventListener('end',()=>{
   session=null;phase='preview';attempt++;hitSource=null;anchor=null;place=false;marker.visible=false;root.visible=true;root.position.set(0,0,0);root.scale.setScalar(1)
   hand='off';ai=null;noCam=0;sample?.dispose();sample=null;reset();setTimeout(resize,0)
  },{once:true})
  await xr.setSession(s)
  const viewer=await s.requestReferenceSpace('viewer')
  const hits=await s.requestHitTestSource({space:viewer})
  if(session===s)hitSource=hits
 }catch{
  if(session)await session.end().catch(()=>{})
  preview=true;ui();dialog('未能开启地面 AR','<p>请检查增强现实和相机权限，并确认浏览器支持地面检测及网页界面叠加。</p><p>可以先在 3D 预览中体验圣诞树。</p>')
 }finally{go=false}
}
function arFrame(frame,now){
 const space=xr.getReferenceSpace()
 if(!space||!hitSource)return
 if(phase==='scan'){
  const hit=frame.getHitTestResults(hitSource)[0],pose=hit?.getPose(space)
  const good=!!pose&&pose.transform.matrix[5]>.92
  if(marker.visible!==good){marker.visible=good;ui()}
  if(good){
   marker.position.copy(pose.transform.position)
   if(place){
    root.position.copy(marker.position);root.visible=true;phase='placed';marker.visible=false;reset()
    const id=++attempt
    if(hit.createAnchor)try{hit.createAnchor().then(a=>{if(id===attempt)anchor=a;else a.delete()}).catch(()=>{})}catch{}
   }
  }
  place=false;return
 }
 if(anchor){const pose=frame.getPose(anchor.anchorSpace,space);if(pose)root.position.copy(pose.transform.position)}
 if(!ai||hand==='off'||step===2||now-lastDetect<85||now/1000<lock||!$('cover').hidden)return
 lastDetect=now
 try{
  const cam=frame.getViewerPose(space)?.views[0]?.camera
  if(!cam){if(++noCam>9){hand='off';ui()}return}
  sample??=cameraSampler(renderer,session,cam)
  const image=sample.read(cam)
  const result=ai.detectForVideo(image,now)
  if(hand!=='ready'){hand='ready';ui()}
  if(wave(result.landmarks[0],now))advance()
 }catch{hand='off';ui()}
}
async function probe(){
 try{capable=!!(location.protocol!=='file:'&&isSecureContext&&navigator.xr&&await navigator.xr.isSessionSupported('immersive-ar'))}catch{}
 if(capable&&!step&&performance.now()-started<4400)preview=false
 ui()
}
probe();ui()
function frame(_,xrFrame){
 const now=performance.now(),t=now/1000,dt=Math.max(0,Math.min(.05,t-prev));prev=t;clock+=dt
 if(session&&xrFrame)arFrame(xrFrame,now)
 let lit=step===2?t-litTime:-1,gift=step?t-giftTime:-1
 update(reduced?0:clock,gift,lit,session?xr.getCamera().cameras[0]?.viewport.w||900:$('scene').height,yaw,reduced)
 renderer.render(world,camera)
 if(!loading)art.draw(reduced?0:clock,dt,false,lit,reduced)
 if(!ready){ready=true;$('skip').hidden=false}
}
renderer.setAnimationLoop(frame)
