// Read-only deployment check, no camera permission granted.
const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const url='https://xiafeng1213123123.github.io/sightplus-christmas-ar/'
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  p.setDefaultTimeout(25000)
  const files=new Map()
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{
   const key=new URL(r.url()).pathname.split('/').pop()
   if(['app.js','song.mp3','lights.mp3','gift.mp3'].includes(key))files.set(key,r)
  })
  await p.addInitScript(require('./camera-fixture.cjs'),false)
  const r=await p.goto(url+'?release=cam-3',{waitUntil:'domcontentloaded',timeout:45000})
  assert.equal(r.status(),200)
  await p.getByRole('button',{name:'开启圣诞魔法',exact:true}).waitFor()
  await p.locator('#loading').waitFor({state:'hidden'})
  await p.locator('#second').click()
  await p.waitForTimeout(850);await p.locator('#act').click()
  await p.waitForTimeout(1550);await p.locator('#act').click()
  await p.waitForFunction(()=>window.played.some(x=>x[1]&&x[0]>75&&x[0]<76))
  console.log(await p.evaluate(()=>window.played))
  for(const key of ['app.js','song.mp3','gift.mp3','lights.mp3']){
   const resp=files.get(key)
   assert(resp?.ok(),key+' request failed')
   const data=await resp.body()
   const original=fs.readFileSync(path.join(__dirname,'../docs',key))
   if(key.endsWith('.js'))assert.equal(data.toString().replaceAll('\r','')===original.toString().replaceAll('\r',''),true,key+' is stale')
   else assert(data.equals(original),key+' differs')
   console.log(key,'verified',data.length)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
