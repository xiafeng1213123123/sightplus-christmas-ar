import * as T from 'three'
import {createTree} from './tree.js'
import {night} from './night.js'
import {tracker,detector} from './hands.js'
import {viewpoint} from './view.js'
import {sound} from './sound.js'
const $=id=>document.getElementById(id)
const icons={
 palm:'<path d="M6 12V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v9a7 7 0 0 1-13 4L2 13q-.7-3 2-2l2 3zM21 8q2 3 0 6"/>',
 camera:'<path d="M4 6h3l2-3h6l2 3h3q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2Z"/><circle cx="12" cy="13" r="4"/>',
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
const streamView=$('feed'),canvas=$('scene'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const art=night($('sky'),$('effects'),$('flakes')),hands=tracker(streamView,$('effects'))
const progress=new Set()
const audio=sound(show=>$('soundRetry').hidden=!show,key=>progress.add(key))
const world=new T.Scene(),root=new T.Group(),camera=new T.PerspectiveCamera(38,1,.015,55)
world.add(root)
let renderer
try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})}
catch{
 $('stage').textContent='请启用 WebGL 2 或换用系统浏览器'
 throw Error('WebGL2 required')
}
const view=viewpoint(canvas,root,camera),update=createTree(root)
const now=()=>performance.now()/1000
let mode='start',step=0,loading=true,stream,attempt=0,model,modelJob,aiState='idle',aiTry=0
let lock=0,giftAt=0,litAt=0,begin=0,seen=false,toastTimer,clock=0,prev=0,launch=now(),skip=false
let noHandAt=0,muted=false,progressValue=0
function toast(text){
 clearTimeout(toastTimer);$('toast').textContent=text;$('toast').hidden=false
 toastTimer=setTimeout(()=>$('toast').hidden=true,3100)
}
function resize(){
 art.resize();view.resize()
 renderer.setPixelRatio(Math.min(mode==='live'?1.6:2,devicePixelRatio))
 renderer.setSize(innerWidth,innerHeight,false)
 hands.reset()
}
resize();window.addEventListener('resize',resize)
function ui(){
 const live=mode==='live',asking=mode==='asking',home=mode==='start',active=step===2
 $('ui').classList.toggle('ar',live);$('ui').classList.toggle('celebrate',active)
 canvas.classList.toggle('live',live);streamView.hidden=!live;$('sky').hidden=live
 $('exit').hidden=home||asking;$('privacy').hidden=!home
 $('second').hidden=!home
 $('second').innerHTML='先看 3D 预览'+icon('next')
 $('act').hidden=live&&!active
 $('act').disabled=asking
 $('act').innerHTML=home?icon('camera')+'开启圣诞魔法':asking?'正在打开后置相机…':icon(['gift','star','again'][step])+['变出圣诞礼物','点亮圣诞树','再玩一次'][step]
 $('hint').classList.toggle('seen',seen&&live&&!active)
 $('hint').hidden=home
 $('hint').innerHTML=asking?'请在浏览器中允许相机访问':active?'圣诞快乐，愿你的心愿闪闪发光':
  !live?'3D 预览 · 左右滑动旋转圣诞树':
  aiState==='failure'?'手势识别未就绪 · 点右上角问号重试':
  aiState!=='ready'?'正在准备手势识别…':
  icon('palm')+(seen?(step?'再挥一次，点亮圣诞树':'已看到手掌，左右挥一挥'):(step?'停一下，再挥手点亮圣诞树':'在后置镜头前挥手，变出礼物'))
 $('heading').querySelector('.kicker').textContent=active?'圣诞快乐':'圣诞奇遇'
}
function reset(){
 step=0;seen=false;begin=noHandAt=now();lock=begin+.68;hands.reset();art.clear();audio.play(0);ui()
}
function advance(p){
 const t=now()
 if(loading||t<lock||!$('cover').hidden||!['live','preview'].includes(mode))return
 if(step===2){reset();return}
 if(step===0){
  giftAt=t;step=1;lock=t+1.2;noHandAt=t
  if(!reduced)art.burst(innerWidth*(p?.x??.5),innerHeight*(p?.y??.52),82,.72)
 }else{step=2;litAt=t;lock=t+.75;seen=false}
 audio.play(step);ui()
}
function closeDialog(){$('cover').hidden=true}
function dialog(title,text,accept='知道了',action,extra,more){
 $('title').textContent=title;$('details').innerHTML=text;$('status').textContent=''
 $('ok').textContent=accept;$('ok').onclick=()=>{closeDialog();action?.()}
 $('close').hidden=!action;$('helpAct').hidden=!more
 if(more){$('helpAct').textContent=extra;$('helpAct').onclick=()=>{closeDialog();more()}}
 $('cover').hidden=false;$('ok').focus()
}
$('close').onclick=closeDialog
$('help').onclick=()=>{
 const live=mode==='live'
 const info='<p><b>一手拿手机，另一只手入镜</b><br>让手掌完整出现在后置相机里，横向挥过约三分之一屏幕。看到金色星光就表示识别到手掌了。</p><p><b>先送礼物，再点灯</b><br>礼盒出现后，停稳约一秒半，再挥一次。灯光、音乐和烟花将一起开启。</p><p>实景模式下单指拖动、双指缩放。转动手机可模拟视角变化。画面只在本机处理。</p>'
 if(!live){dialog('圣诞魔法指南',info);return}
 const retry=aiState==='failure'
 dialog('圣诞魔法指南',info,retry?'重试识别':'让树回到中央',()=>{if(retry)prepareHands(true);else view.center()},
 step===0?'辅助操作 · 变出礼物':'辅助操作 · 点亮圣诞树',step<2?()=>{audio.unlock();advance()}:null)
 $('status').textContent=step===2?'圣诞树已点亮':retry?'手势模型未能加载，请检查网络。':aiState==='ready'?'手势识别已开启':'正在加载手势模型'
}
function prepareHands(retry=false){
 if(modelJob)return modelJob
 if(model&&!retry)return Promise.resolve(model)
 if(retry){try{model?.close()}catch{}model=null}
 const id=++aiTry
 aiState='loading';ui()
 modelJob=detector().then(m=>{
  if(id!==aiTry){m.close();return}
  model=m;aiState='ready';hands.reset();noHandAt=now();ui()
 }).catch(()=>{if(id===aiTry){aiState='failure';ui()}}).finally(()=>{if(id===aiTry)modelJob=null})
 return modelJob
}
function stopCamera(){
 attempt++
 if(stream)for(const tr of stream.getTracks())tr.stop()
 stream=null;streamView.pause();streamView.srcObject=null
 view.off();hands.reset()
}
function leave(){
 stopCamera();mode='start';reset();resize();closeDialog()
}
function preview(){
 stopCamera();mode='preview';audio.unlock();reset();resize()
}
function cameraProblem(reason){
 leave()
 const denied=reason==='NotAllowedError'
 const text=denied?'请在浏览器的网站设置中允许使用摄像头，然后重试。':reason==='NotReadableError'?'相机可能被占用，请关闭其他拍摄应用后重试。':reason==='OverconstrainedError'||reason==='NotFoundError'?'没有找到可用的后置摄像头。':'请用手机系统浏览器打开 HTTPS 链接，并允许使用后置摄像头。'
 dialog('未能打开后置相机','<p>'+text+'</p><p>也可以选择 3D 预览，用点击体验送礼和点灯。</p>','重试相机',openCamera,'进入 3D 预览',preview)
}
async function openCamera(){
 if(mode==='asking')return
 const id=++attempt
 audio.unlock();mode='asking';ui()
 if(!navigator.mediaDevices?.getUserMedia||!isSecureContext){cameraProblem();return}
 view.enable()
 let timer=setTimeout(()=>{if(id===attempt&&mode==='asking'){toast('请检查相机权限，或点右上角退出后重试');$('exit').hidden=false}},9000)
 try{
  const device=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{exact:'environment'},width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}}})
  if(id!==attempt){device.getTracks().forEach(tr=>tr.stop());return}
  stream=device
  const track=device.getVideoTracks()[0]
  track.onended=()=>{if(id===attempt)cameraProblem('NotReadableError')}
  streamView.hidden=false;streamView.srcObject=device;streamView.muted=true
  await streamView.play()
  if(id!==attempt)return
  mode='live';reset();resize();prepareHands()
  if(!reduced)art.burst(innerWidth*.5,innerHeight*.76,44,.42)
 }catch(e){if(id===attempt)cameraProblem(e.name)}
 finally{clearTimeout(timer)}
}

$('act').onclick=()=>{
 if(loading)return
 if(mode==='start')openCamera()
 else if(mode==='preview'||step===2){audio.unlock();advance()}
}
$('second').onclick=preview
$('exit').onclick=leave
$('music').onclick=()=>{
 muted=audio.toggle()
 $('music').innerHTML=icon(muted?'mute':'music')
 $('music').setAttribute('aria-label',muted?'开启声音':'关闭声音')
 toast(muted?'音乐与音效已静音':'音乐与音效已开启')
}
$('soundRetry').onclick=()=>audio.resume()
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDialog()})
document.addEventListener('visibilitychange',()=>{
 audio.visible();hands.reset()
 if(mode==='live'&&!document.hidden)streamView.play().catch(()=>{if(mode==='live')cameraProblem('NotReadableError')})
})
window.addEventListener('pagehide',()=>{leave();audio.play(0)})
$('skip').onclick=()=>skip=true
ui()
let lastProgress=-1
function intro(t){
 const elapsed=t-launch
 const amount=.4*Number(progress.has('scene'))+.1*Number(progress.has('gift'))+.1*Number(progress.has('lights'))+.2*Number(progress.has('song'))+.2*Number(aiState==='ready')
 const target=skip?1:Math.min(1,elapsed/3.65,elapsed>6?1:amount)
 progressValue=skip?1:Math.min(target,progressValue+.047)
 const n=Math.floor(progressValue*100)
 if(n!==lastProgress){
  lastProgress=n
  $('bar').style.width=n+'%';$('percent').textContent=n+'%'
  $('stage').textContent=n===100?'圣诞魔法已就绪':n<32?'收集冬夜的雪花':n<60?'唤醒星光松林':n<80?'装好铃声与礼物':aiState==='loading'?'准备挥手识别':'为树顶星星充能'
  Array.from($('tokens').children).forEach((x,i)=>x.classList.toggle('lit',n>i*24+8))
 }
 if(progressValue>=1){
  loading=false;$('loading').style.opacity=0;$('loading').style.pointerEvents='none'
  setTimeout(()=>$('loading').hidden=true,660)
 }
}
function frame(ms){
 const t=ms/1000,dt=Math.min(.06,Math.max(0,t-prev));prev=t;clock+=dt
 const live=mode==='live',elapsed=Math.max(0,t-begin)
 if(live&&step<2&&elapsed>.7&&!document.hidden&&$('cover').hidden){
  if(aiState==='ready'){
   try{
    const p=hands.detect(model,ms)
    if(p?.wave)advance(p)
   }catch{aiState='failure';seen=false;ui()}
   if(t-noHandAt>12&&!seen){toast('手掌完整入镜，左右挥动 · 点问号可辅助操作');noHandAt=t+25}
  }else if(aiState==='loading'&&t-noHandAt>12){
   toast('手势模型还在加载 · 点问号可辅助操作');noHandAt=t+25
  }
 }
 const lit=step===2?t-litAt:-1,gift=step?t-giftAt:-1
 const growth=reduced?1:1-Math.pow(1-Math.min(elapsed/1.3,1),3)
 const yaw=view.apply(live,growth,dt)
 update(reduced?0:clock,gift,lit,canvas.height,yaw,reduced)
 renderer.render(world,camera)
 if(!progress.has('scene')){
  progress.add('scene');$('skip').hidden=false
  if(isSecureContext&&navigator.mediaDevices?.getUserMedia)prepareHands()
  else aiState='idle'
 }
 art.draw(reduced?0:clock,dt,loading,lit,reduced)
 if(loading)intro(t)
 if(live){
  const active=hands.draw(ms,reduced)
  if(active!==seen){seen=active;if(active)noHandAt=t;ui()}
 }
}
renderer.setAnimationLoop(frame)
