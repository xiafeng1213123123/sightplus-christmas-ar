// Run with Node 22 and Edge. Optional argument: path to MediaPipe's right_hands.jpg.
const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert')
const photo=process.argv[2]&&path.resolve(process.argv[2])
const root=path.resolve(__dirname,'../docs')
const types={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.png':'image/png','.woff2':'font/woff2','.mp3':'audio/mpeg','.jpg':'image/jpeg'}
const server=http.createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html'
 if(!/^[a-zA-Z0-9.\/_-]+$/.test(name)||name.includes('..'))return res.writeHead(400).end()
 const file=photo&&name==='test.jpg'?photo:path.join(root,name)
 if(!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end()
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res)
})
server.listen(0,'127.0.0.1',async()=>{
 let b
 try{
 b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1.5})
 p.setDefaultTimeout(13000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,200))})
 p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,200))})
 await p.addInitScript(require('./camera-fixture.cjs'),!!photo)
 let calls=0
 await p.route('**/song.mp3*',route=>++calls===1?route.abort():route.continue())
 await p.goto('http://127.0.0.1:'+server.address().port)
 const snap=async name=>p.screenshot({path:path.resolve(__dirname,name+'.png')})
 const click=async id=>p.locator('#'+id).click()
 const wait=ms=>p.waitForTimeout(ms)
 await p.locator('#loading').waitFor({state:'hidden'})
 await snap('opening')
 if(photo){
  await click('act')
  await p.waitForSelector('#feed:visible')
  await wait(2200)
  console.log('camera',await p.locator('footer').innerText(),await p.evaluate(()=>window.constraints))
  await snap('live')
  await p.waitForSelector('#hint.seen')
  async function wave(dir){
   await p.evaluate(dir=>{let then=performance.now()
    function tick(t){
     const i=Math.min((t-then)/820,1)
     window.handX=dir===1?.32+.36*i:.68-.36*i
     if(i<1)requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
   },dir)
  }
  await wave(1)
  await p.waitForFunction(()=>window.played.some(x=>x[0]>1&&x[0]<2))
  await wait(2100);await snap('gifts')
  assert(!await p.evaluate(()=>window.played.some(x=>x[1])))
  await wave(-1)
  await p.waitForFunction(()=>window.played.some(x=>x[1]&&x[0]>75.8&&x[0]<76))
  await wait(1600);await snap('lit')
  console.log('audio on wave',await p.evaluate(()=>window.played))
  assert(await p.evaluate(()=>window.played.every(x=>x[2]==='running')))
  await click('act');await wait(850)
  assert(!await p.locator('#act').isVisible())
  await click('exit')
  assert(await p.evaluate(()=>window.fake.getTracks()[0].readyState==='ended'))
 }
 await p.evaluate(()=>window.deny=true)
 await click('act')
 await p.waitForSelector('#cover:visible')
 assert((await p.locator('#title').innerText()).includes('相机'))
 await click('helpAct')
 await wait(850);await click('act');await wait(1500);await click('act')
 await p.waitForFunction(()=>window.played.some(x=>x[1]&&x[0]>75))
 assert(calls>=2);assert.deepEqual(errors,[])
 console.log('Passed. Song requests including forced failure:',calls)
 }catch(e){console.error(e);process.exitCode=1}finally{await b?.close();server.close()}
})
