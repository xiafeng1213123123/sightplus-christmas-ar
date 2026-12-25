// The bar represents completed setup work, including decode and first inference.
export function preload(tasks,enter){
 const $=id=>document.getElementById(id)
 const names={scene:'圣诞树与烟花',audio:'背景音乐与音效',engine:'手势识别引擎',model:'手掌追踪模型'}
 const weights={scene:15,audio:15,engine:31,model:39}
 const status={},groups={scene:['scene'],audio:['audio'],hands:['engine','model']}
 let active=0,opened=false
 function draw(key,value,error=false){
  const field=$(key+'Status')
  status[key]=value
  field.className=error?'bad':value===1?'done':''
  field.textContent=error?'加载失败':value===1?'已就绪 ✓':value>=.95?'初始化中':value>0?Math.floor(value*100)+'%':'准备中'
  let progress=0
  for(const k in weights)progress+=(status[k]||0)*weights[k]
  $('fill').style.width=progress+'%'
  $('rail').setAttribute('aria-valuenow',Math.floor(progress))
 }
 function check(){
  if(opened)return
  const failed=Object.keys(names).filter(k=>$(k+'Status').className==='bad')
  $('retry').hidden=!failed.length
  $('loadTitle').textContent=failed.length?'加载未完成':'准备圣诞魔法'
  $('loadNote').textContent=failed.length?failed.map(k=>names[k]).join('、')+'未就绪，请检查网络后重试。':'全部就绪后自动进入首页'
  if(!active&&Object.keys(names).every(k=>status[k]===1)){
   opened=true
   $('loadTitle').textContent='圣诞魔法已就绪'
   $('loadNote').textContent='正在进入首页'
   setTimeout(enter,260)
  }
 }
 const busy=new Set()
 async function run(name){
  const keys=groups[name]
  if(busy.has(name)||keys.every(k=>status[k]===1))return
  busy.add(name);active++
  for(const key of keys)draw(key,0)
  const controller=new AbortController()
  let timer
  const deadline=()=>{clearTimeout(timer);timer=setTimeout(()=>controller.abort(),45000)}
  deadline()
  try{
   const aborted=new Promise((_,reject)=>controller.signal.addEventListener('abort',()=>reject(Error('timeout')),{once:true}))
   const promise=tasks[name]((k,v)=>{
    if(controller.signal.aborted)return
    deadline();draw(k,v*.96)
   },controller.signal)
   await Promise.race([promise,aborted])
   for(const key of keys)draw(key,1)
  }catch(e){
   controller.abort()
   console.warn('Resource failed',name,e.message)
   for(const key of keys)draw(key,0,true)
  }finally{clearTimeout(timer);active--;busy.delete(name);check()}
 }
 function begin(){for(const name in groups)run(name);check()}
 $('retry').onclick=begin
 begin()
}
