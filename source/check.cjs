// Read-only deployment check, no camera permission granted.
const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const url='https://xiafeng1213123123.github.io/sightplus-christmas-ar/'
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  p.setDefaultTimeout(100000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.url().includes('song.')||r.url().includes('app.js'))console.log(r.url(),r.status(),r.headers()['content-type'])})
  await p.addInitScript(require('./camera-fixture.cjs'),false)
  const response=await p.goto(url+'?release=ready6',{waitUntil:'domcontentloaded',timeout:45000})
  assert.equal(response.status(),200)
  await p.getByRole('button',{name:'开启圣诞魔法',exact:true}).waitFor()
  console.log('entry',await p.evaluate(()=>[Math.round(performance.now()),window.musicReady,window.musicContext?.state,window.played]))
  assert.equal(await p.locator('#soundRetry').count(),0)
  assert(await p.evaluate(()=>window.musicReady==='yes'&&document.documentElement.dataset.hands==='ready'))
  await p.locator('#second').click()
  await p.waitForFunction(()=>window.musicContext.currentTime>.15)
  const before=await p.evaluate(()=>window.musicContext.currentTime)
  await p.waitForTimeout(920);await p.locator('#act').click()
  await p.waitForTimeout(1520);await p.locator('#act').click()
  assert(await p.evaluate(()=>window.musicContext.currentTime)>before)
  console.log('media',await p.evaluate(()=>[window.musicContext.currentTime,window.played]))
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
