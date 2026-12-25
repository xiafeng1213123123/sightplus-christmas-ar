import {preload} from './preload.js'
import {night} from './night.js'
import {tracker} from './hands.js'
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
const streamView=$('feed'),canvas=$('scene'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const now=()=>performance.now()/1000
let mode='start',step=0,stream,attempt=0,aiState='idle',ready=false
let lock=0,giftAt=0,litAt=0,begin=0,seen=false,toastTimer,clock=0,prev=0,noHandAt=0,muted=false
const view=viewpoint(canvas),art=night($('sky'),$('effects'))
const hands=tracker(streamView,$('effects'),state=>{aiState=state;document.documentElement.dataset.hands=state})
const audio=sound()
let stage,tries=0
async function loadStage(report,signal){
 const path=tries++?'./app.js?v=fast4&retry='+tries:'./app.js?v=fast4'
 const [high,fonts]=await Promise.all([import(path),document.fonts.load('32px Christmas'),document.querySelector('.logo img').decode()])
 if(!fonts.length||signal.aborted)throw Error('assets')
 report('scene',.8)
 const candidate=high.stage(canvas)
 candidate.resize(view,false)
 candidate.draw(view,false,1,0,0,2,1,reduced)
 candidate.draw(view,false,1,0,0,-1,-1,reduced)
 stage=candidate
}
function toast(text){
 clearTimeout(toastTimer);$('toast').textContent=text;$('toast').hidden=false
 toastTimer=setTimeout(()=>$('toast').hidden=true,3100)
}
function resize(){
 art.resize();stage?.resize(view,mode==='live');hands.reset()
}
resize();window.addEventListener('resize',resize)
function ui(){
 const live=mode==='live',asking=mode==='asking',home=mode==='start',active=step===2
 $('ui').classList.toggle('ar',live);$('ui').classList.toggle('celebrate',active)
 canvas.classList.toggle('live',live);streamView.hidden=!live;$('sky').hidden=live
 $('exit').hidden=home;$('privacy').hidden=!home
 $('second').hidden=!home
 $('second').innerHTML='先看 3D 预览'+icon('next')
 $('manual').hidden=!live||active
 $('manual').innerHTML=icon(step?'star':'gift')+(step?'轻触点亮圣诞树':'轻触变出礼物')
 $('act').hidden=live&&!active
 $('act').disabled=asking||!ready
 $('second').disabled=!ready
 $('act').innerHTML=home?icon('camera')+'开启圣诞魔法':asking?'正在打开后置相机…':icon(['gift','star','again'][step])+['变出圣诞礼物','点亮圣诞树','再玩一次'][step]
 $('hint').classList.toggle('seen',seen&&live&&!active)
 $('hint').hidden=home
 $('hint').innerHTML=asking?'请在浏览器中允许相机访问':active?'圣诞快乐，愿你的心愿闪闪发光':
  !live?'3D 预览 · 左右滑动旋转圣诞树':
  icon('palm')+(seen?(step?'感应到动作，再挥一次':'已感应动作，左右挥一挥'):(step?'停一下，再挥手点亮圣诞树':'在后置镜头前左右挥手'))
 $('heading').querySelector('.kicker').textContent=active?'圣诞快乐':'圣诞奇遇'
}
function reset(){
 step=0;seen=false;begin=noHandAt=now();lock=begin+(mode==='live'?0:.3);hands.reset();art.clear();audio.play(0);ui()
}
function advance(p){
 const t=now()
 if(t<lock||!$('cover').hidden||!['live','preview'].includes(mode))return
 if(step===2){reset();return}
 if(step===0){
  hands.reset();seen=false;giftAt=t;step=1;lock=t+1;noHandAt=t
  if(!reduced)art.burst(innerWidth*(p?.x??.5),innerHeight*(p?.y??.52),82,.72)
 }else{step=2;litAt=t;lock=t+.75;seen=false;hands.reset()}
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
 const info='<p><b>一手拿手机，另一只手入镜</b><br>让手掌完整出现在后置相机里，横向挥过约三分之一屏幕。金色星光表示感应到了动作。尽量握稳手机，避免背景中有人快速经过。</p><p><b>先送礼物，再点灯</b><br>礼盒出现后，停稳约一秒半，再挥一次。灯光、旋转和烟花将一起开启。进入首页后会自动尝试播放背景音乐。</p><p>实景模式下单指拖动、双指缩放。转动手机可模拟视角变化。画面只在本机处理。</p>'
 if(!live){dialog('圣诞魔法指南',info);return}
 dialog('圣诞魔法指南',info,'让树回到中央',()=>view.center(),
 step===0?'辅助操作 · 变出礼物':'辅助操作 · 点亮圣诞树',step<2?()=>{audio.unlock();advance()}:null)
 $('status').textContent=step===2?'圣诞树已点亮':aiState==='ready'?'已启用精确手掌识别':'轻量挥动识别已开启，可以直接挥手'
}
function stopCamera(){
 attempt++;hands.reset()
 if(stream)for(const tr of stream.getTracks())tr.stop()
 stream=null;streamView.pause();streamView.srcObject=null
 view.off()
}
function leave(){
 stopCamera();mode='start';reset();resize();closeDialog()
}
function preview(){
 if(!ready)return
 stopCamera();mode='preview';audio.unlock();reset();resize()
}
function cameraProblem(reason){
 leave()
 const denied=reason==='NotAllowedError'
 const text=reason==='Timeout'?'等待相机超过 10 秒。请检查相机权限后重试，或先进入 3D 预览。':denied?'请在浏览器的网站设置中允许使用摄像头，然后重试。':reason==='NotReadableError'?'相机可能被占用，请关闭其他拍摄应用后重试。':reason==='OverconstrainedError'||reason==='NotFoundError'?'没有找到可用的后置摄像头。':'请用手机系统浏览器打开 HTTPS 链接，并允许使用后置摄像头。'
 dialog('未能打开后置相机','<p>'+text+'</p><p>也可以选择 3D 预览，用点击体验送礼和点灯。</p>','重试相机',openCamera,'进入 3D 预览',preview)
}
async function openCamera(){
 if(!ready||mode==='asking')return
 const id=++attempt
 audio.unlock();mode='asking';ui()
 if(!navigator.mediaDevices?.getUserMedia||!isSecureContext){cameraProblem();return}
 view.enable()
 const timer=setTimeout(()=>{if(id===attempt&&mode==='asking')cameraProblem('Timeout')},10000)
 try{
  const device=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{exact:'environment'},width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}}})
  if(id!==attempt){device.getTracks().forEach(tr=>tr.stop());return}
  stream=device
  const track=device.getVideoTracks()[0]
  track.onended=()=>{if(id===attempt)cameraProblem('NotReadableError')}
  streamView.hidden=false;streamView.srcObject=device;streamView.muted=true
  await streamView.play()
  if(id!==attempt)return
  mode='live';reset();resize()
  if(!reduced)art.burst(innerWidth*.5,innerHeight*.76,44,.42)
 }catch(e){if(id===attempt)cameraProblem(e.name)}
 finally{clearTimeout(timer)}
}

$('act').onclick=()=>{
 if(mode==='start')openCamera()
 else if(mode==='preview'||step===2){audio.unlock();advance()}
}
$('manual').onclick=()=>{if(mode==='live'&&step<2){audio.unlock();advance()}}
$('second').onclick=preview
$('exit').onclick=leave
$('music').onclick=()=>{
 muted=audio.toggle()
 $('music').innerHTML=icon(muted?'mute':'music')
 $('music').setAttribute('aria-label',muted?'开启声音':'关闭声音')
 toast(muted?'音乐与音效已静音':'音乐与音效已开启')
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDialog()})
document.addEventListener('visibilitychange',()=>{
 audio.visible();hands.reset()
 if(mode==='live'&&!document.hidden)streamView.play().catch(()=>{if(mode==='live')cameraProblem('NotReadableError')})
})
window.addEventListener('pagehide',()=>{leave();audio.visible()})
ui()
function frame(ms){
 const t=ms/1000,dt=Math.min(.06,Math.max(0,t-prev));prev=t;clock+=dt
 const live=mode==='live',elapsed=Math.max(0,t-begin)
 if(live&&step<2&&t>=lock&&!document.hidden&&$('cover').hidden){
  try{
   const p=hands.detect(ms,view.turning(ms))
   if(p?.wave)advance(p)
  }catch{hands.fail();seen=false;ui()}
  if(t-noHandAt>12&&!seen){toast('握稳手机，试试横向挥手或轻触下方按钮');noHandAt=t+25}
 }
 const lit=step===2?t-litAt:-1,gift=step?t-giftAt:-1
 const growth=reduced?1:1-Math.pow(1-Math.min(elapsed/1.3,1),3)
 if(ready)stage.draw(view,live,growth,dt,reduced?0:clock,gift,lit,reduced)
 art.draw(reduced?0:clock,dt,lit,reduced)
 if(live){
  const active=hands.draw(ms,reduced)
  if(active!==seen){seen=active;if(active)noHandAt=t;ui()}
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
const logo=document.querySelector('.logo')
$('loading').prepend(logo)
preload({
 scene:loadStage,
 audio:(report,signal)=>audio.prepare(n=>report('audio',n),signal),
 hands:(report,signal)=>hands.prepare(report,signal)
},()=>{
 ready=true
 document.querySelector('header').prepend(logo)
 $('loading').hidden=true
 document.documentElement.classList.remove('loading')
 document.documentElement.dataset.ready='yes'
 resize();ui();audio.start()
})
if('serviceWorker' in navigator&&location.protocol!=='file:'){
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{})
}
