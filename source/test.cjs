// Run with Node 22 and Edge. Optional argument: path to MediaPipe's right_hands.jpg.
const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert')
const photo=process.argv[2]&&path.resolve(process.argv[2])
const root=path.resolve(__dirname,'../docs')
const types={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.png':'image/png','.woff2':'font/woff2','.m4a':'audio/mp4','.mp3':'audio/mpeg','.jpg':'image/jpeg'}

let slow=true,requests=[],lost=true
const server=http.createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html'
 if(!/^[a-zA-Z0-9.\/_-]+$/.test(name)||name.includes('..'))return res.writeHead(400).end()
 const file=photo&&name==='test.jpg'?photo:path.join(root,name)
 if(!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end()
 requests.push(name)
 if(slow&&name==='hand.task'&&lost)return res.writeHead(503).end()
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream')
 if(name==='song.m4a'){
  let data=fs.readFileSync(file)
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
  res.setHeader('Accept-Ranges','bytes')
  if(range){
   const start=Number(range[1]),end=range[2]?Math.min(data.length-1,Number(range[2])):data.length-1
   res.statusCode=206;res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+data.length)
   data=data.subarray(start,end+1)
  }
  res.setHeader('Content-Length',data.length)
  if(!slow)return res.end(data)
  let n=0
  const interval=setInterval(()=>{res.write(data.subarray(n,n+46000));n+=46000;if(n>=data.length)res.end()},100)
  res.on('close',()=>clearInterval(interval))
 }else fs.createReadStream(file).pipe(res)
})
server.listen(0,'127.0.0.1',async()=>{
 const address='http://127.0.0.1:'+server.address().port
 let b
 try{
 b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']})
 for(const degraded of (process.argv[3]==='full'?[false]:process.argv[3]==='light'?[true]:[true,false])){
 slow=degraded;requests=[]
 const context=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1.5})
 const p=await context.newPage()
 p.setDefaultTimeout(22000)
 const errors=[]
 p.on('response',r=>{if(!r.ok()||r.url().includes('song.m4a'))console.log('HTTP',r.status(),r.url())})
 p.on('requestfailed',r=>console.log('fail',r.url(),r.failure()?.errorText))
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error'||e.type()==='warning')console.log(e.text().slice(0,190))})
 await p.addInitScript(require('./camera-fixture.cjs'),!!photo)
 await p.goto(address,{waitUntil:'domcontentloaded'})
 if(slow)await p.screenshot({path:path.resolve(__dirname,'gate.png')})
 const click=async id=>p.locator('#'+id).click(),wait=ms=>p.waitForTimeout(ms)
 const snap=name=>p.screenshot({path:path.resolve(__dirname,name+'.png')})
 if(slow){
  await p.waitForSelector('#retry:visible')
  await snap('gateError')
  assert(!await p.locator('#act').isVisible())
  assert(!await p.locator('#second').isVisible())
  assert(await p.locator('#act').isDisabled())
  assert(await p.evaluate(()=>!window.musicContext&&!window.constraints))
  lost=false
  await click('retry')
 }
 await p.locator('#act').waitFor()
 assert(await p.evaluate(()=>document.documentElement.dataset.hands==='ready'&&window.musicReady==='yes'&&!window.constraints))
 assert.equal(await p.locator('#soundRetry').count(),0)
 await p.waitForFunction(()=>window.musicContext.currentTime>.1)
 console.log('entry ready, autoplay before tapping',await p.evaluate(()=>[performance.now(),window.musicContext.currentTime,window.played]))
 await snap(slow?'fast':'opening')
 if(photo){
  await click('act');await p.waitForSelector('#feed:visible')
  if(!slow){
   await p.waitForFunction(()=>document.documentElement.dataset.hands==='ready')
   await p.waitForSelector('#hint.seen')
  }else await wait(1150)
  console.log('pre-wave',await p.locator('footer').innerText(),requests)
  async function wave(dir){
   await p.evaluate(dir=>{let then=performance.now()
    function tick(t){
     const i=Math.min((t-then)/480,1)
     window.handX=dir===1 ? .32+.225*i : .545-.225*i
     if(i<1)requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
   },dir)
  }

  const before=await p.evaluate(()=>window.musicContext.currentTime)
  await wave(1)
  await p.waitForFunction(()=>window.played.some(x=>x[0]>.3&&x[0]<.5))
  await wait(2000);await snap(slow?'fastgift':'gifts')
  const after=await p.evaluate(()=>window.musicContext.currentTime)
  assert(after>before+1)
  await wave(-1)
  await p.waitForSelector('#act:visible')
  console.log('after wave 2',await p.locator('footer').innerText())
  await wait(1700)
  assert(await p.evaluate(()=>window.musicContext.currentTime)>after+1)
  assert(await p.evaluate(()=>window.played.filter(n=>n[1]).length===1))
  console.log('post waves',await p.evaluate(()=>window.played))
  await snap(slow?'fastlit':'lit')
  await click('music');await p.waitForFunction(()=>window.musicContext.state==='suspended')
  await click('music');await p.waitForFunction(()=>window.musicContext.state==='running')
  await wait(800);await click('act');await wait(800)
  assert(!await p.locator('#act').isVisible())
  await click('exit');assert(await p.evaluate(()=>window.fake.getTracks()[0].readyState==='ended'))
 }
 if(slow){
  await p.evaluate(()=>{window.restore=navigator.mediaDevices.getUserMedia;navigator.mediaDevices.getUserMedia=()=>new Promise(()=>{})})
  await click('act');await p.waitForSelector('#cover:visible');assert((await p.locator('#details').innerText()).includes('10 秒'))
  await click('close');await p.evaluate(()=>navigator.mediaDevices.getUserMedia=window.restore)
 }
 await p.evaluate(()=>window.deny=true)
 await click('act');await p.waitForSelector('#cover:visible');await click('helpAct')
 await wait(830);await click('act');await wait(1490);await click('act')
 await p.waitForFunction(()=>window.musicContext.currentTime>.2)
 if(!slow){
  await p.evaluate(async()=>{await navigator.serviceWorker.ready;await fetch('song.m4a?v=fast4')})
  await p.waitForFunction(async()=>{let k=(await caches.keys()).find(k=>k.startsWith('sightplus-'));return k&&!!await (await caches.open(k)).match('song.m4a?v=fast4')})
  const cache=await p.evaluate(async()=>{
   let r=await fetch('song.m4a?v=fast4',{headers:{Range:'bytes=100-300'}})
   return [r.status,(await r.arrayBuffer()).byteLength,r.headers.get('Content-Range')]
  })
  console.log('cached range',cache)
  assert.deepEqual(cache.slice(0,2),[206,201])
  if(photo){
   const count=requests.filter(n=>n==='hand.task').length
   await p.evaluate(()=>window.deny=false)
   await click('exit');await click('act')
   await p.waitForFunction(()=>document.documentElement.dataset.hands==='ready')
   assert.equal(requests.filter(n=>n==='hand.task').length,count)
   console.log('Model reused with no second download')
   await click('exit')
  }
 }
 if(!slow){
  const locked=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=document-user-activation-required']})
  try{
  const denied=await locked.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true})
  await denied.addInitScript(require('./camera-fixture.cjs'),!!photo)
  await denied.addInitScript(()=>{Object.defineProperty(window,'OffscreenCanvas',{value:undefined})})
  denied.on('console',m=>{if(m.type()==='warning')console.log(m.text().slice(0,135))})
  denied.on('pageerror',e=>console.log(e.message))
  await denied.goto(address,{waitUntil:'domcontentloaded'})
  await denied.waitForSelector('#act:visible')
  console.log('restricted audio state',await denied.evaluate(()=>[window.musicContext?.state,window.played,document.hidden]))
  await denied.evaluate(async()=>{if(window.musicContext.state==='running')await window.musicContext.suspend()})
  assert.equal(await denied.evaluate(()=>window.musicContext.state),'suspended')
  const frozen=await denied.evaluate(()=>window.musicContext.currentTime)
  assert.equal(await denied.locator('#soundRetry').count(),0)
  await denied.locator('#act').tap()
  await denied.waitForFunction(t=>window.musicContext.state==='running'&&window.musicContext.currentTime>t+.15,frozen)
  if(photo){
   await denied.waitForSelector('#manual:visible')
   await denied.locator('#manual').tap()
   await denied.waitForTimeout(1250)
   await denied.locator('#manual').tap()
   await denied.waitForSelector('#act:visible')
  }
  console.log('PASS suspended music, unlock on tap, manual progression')
  }finally{await locked.close()}
 }
 assert.deepEqual(errors,[]);console.log('PASS',slow?'slow':'full')
 await context.close()
 }
 }catch(e){console.error(e);process.exitCode=1}finally{await b?.close();server.close()}
})
