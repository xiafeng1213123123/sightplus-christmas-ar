// Read-only deployment check, no camera permission granted.
const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const url='https://xiafeng1213123123.github.io/sightplus-christmas-ar/'
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  p.setDefaultTimeout(25000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.url().includes('song.')||r.url().includes('app.js'))console.log(r.url(),r.status(),r.headers()['content-type'])})
  await p.addInitScript(require('./camera-fixture.cjs'),false)
  const response=await p.goto(url+'?release=wave5',{waitUntil:'domcontentloaded',timeout:45000})
  assert.equal(response.status(),200)
  await p.getByRole('button',{name:'开启圣诞魔法',exact:true}).waitFor()
  const info=await p.evaluate(()=>[Math.round(performance.now()),!!document.querySelector('#song'),performance.getEntriesByType('navigation')[0].encodedBodySize])
  console.log('entry ms, new player, encoded bytes',info)
  assert(info[1])
  await p.waitForFunction(()=>document.querySelector('#song').currentTime>.1||!document.querySelector('#soundRetry').hidden)
  console.log('entry playback or tap required',await p.evaluate(()=>[document.querySelector('#song').currentTime,!document.querySelector('#soundRetry').hidden]))
  await p.locator('#second').click()
  await p.waitForFunction(()=>document.querySelector('#song').currentTime>.15)
  const before=await p.evaluate(()=>document.querySelector('#song').currentTime)
  await p.waitForTimeout(920);await p.locator('#act').click()
  await p.waitForTimeout(1520);await p.locator('#act').click()
  await p.waitForFunction(()=>document.querySelector('#song').currentTime>.3,null,{timeout:45000})
  assert(await p.evaluate(()=>document.querySelector('#song').currentTime)>before)
  console.log('media',await p.evaluate(()=>{
   const a=document.querySelector('#song')
   return [a.currentSrc,a.currentTime,a.duration,a.buffered.end(0),window.played]
  }))
  await p.waitForSelector('#quick',{state:'hidden',timeout:30000})
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
