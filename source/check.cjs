const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert')
const server=http.createServer((req,res)=>{
 let file=req.url.slice(1)||'index.html'
 if(!/^[a-zA-Z0-9.\/_-]+$/.test(file)||file.includes('..'))return res.writeHead(400).end()
 file=file==='hands.js'?file:'../docs/'+file
 if(!fs.existsSync(file))return res.writeHead(404).end()
 res.setHeader('Content-Type',({'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.png':'image/png','.woff2':'font/woff2','.mp3':'audio/mpeg'})[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res)
})
server.listen(0,'127.0.0.1',async()=>{
 let b
 try{
 const {waveDetector}=await import('./hands.js')
 let detect=waveDetector(),hits=[]
 let now=1000,hand=Array.from({length:21},(_,i)=>({x:.25,y:.8-i*.03}))
 function emit(x){hand.forEach(pt=>pt.x=x);if(detect(hand,now))hits.push(now);now+=90}
 for(let x of [.2,.3,.45,.63,.6,.51,.4,.2,.32,.5,.72,.45,.2,.3,.5,.6,.58,.59,.58,.57,.57,.42,.27,.1])emit(x)
 assert.equal(hits.length,2);console.log('wave times',hits)
 b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 p.on('pageerror',e=>console.log(e.message.slice(0,200)))
 await p.addInitScript(()=>{
 let start=AudioBufferSourceNode.prototype.start
 AudioBufferSourceNode.prototype.start=function(...args){window.duration=this.buffer?.duration;return start.apply(this,args)}
 })
 await p.addInitScript({path:'xr-test.js'})
 await p.goto('http://127.0.0.1:'+server.address().port)
 await p.locator('#skip').click()
 console.log(await p.evaluate(async()=>{
 const {detector,cameraSampler}=await import('./hands.js')
 const c=document.createElement('canvas'),gl=c.getContext('webgl2'),tex=gl.createTexture()
 gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,2,2,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,0,0,255,255,0,0,255,0,255,0,255,0,255,0,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
 const sampler=cameraSampler({getContext:()=>gl,xr:{getBinding:()=>({getCameraImage:()=>tex})}},null,{width:2,height:2})
 let image=sampler.read({}),pixel=image.getContext('2d').getImageData(50,50,1,1).data.join(',')
 sampler.dispose()
 const ai=await detector()
 const count=ai.detectForVideo(image,performance.now()).landmarks.length
 ai.close()
 return {pixel,count,error:gl.getError()}
 }))
 const click=async label=>p.getByRole('button',{name:label,exact:true}).click({timeout:6000})
 await click('开启地面 AR');await click('放置圣诞树');await click('变出圣诞礼物');await p.waitForTimeout(1450);await p.locator('#act').click()
 await p.waitForFunction(()=>window.duration>0);console.log('music duration',await p.evaluate(()=>window.duration))
  await click('重新放置');await click('放置圣诞树');await click('退出 AR');await click('进入地面 AR');await click('放置圣诞树');await click('退出 AR');console.log('XR interface test passed')
 }catch(e){console.error(e);process.exitCode=1}finally{await b?.close();server.close()}
})
