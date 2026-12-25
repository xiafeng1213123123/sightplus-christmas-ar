const assert=require('node:assert/strict')
;(async()=>{
 const {motion}=await import('./motion.js')
 function simulate(kind){
  const sensor=motion(),{w,h}=sensor,data=new Uint8ClampedArray(w*h*4)
  const hits=[]
  for(let t=0;t<50;t++){
   const s=t<5?0:t<15?t-5:t<31?10:t<41?41-t:0
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const travel=kind==='short'?s*1.45:kind==='fast'?Math.min(10,s*3)*3:s*3
    const xs=x-(kind==='vertical'?0:travel),ys=y-(kind==='vertical'?s*3:0)
    const local=xs>18&&xs<41&&ys>32&&ys<67
    let grey=kind==='pan'?(((xs+2*y+99)%17<7)?15:210):local?45:233
    if(kind==='low')grey=local?212:233
    if(kind==='close')grey=xs>5&&xs<61&&ys>16&&ys<103?65:155
    if(kind==='shake'||kind==='handheld'){
     const a=x+(t%3),b=y+(t%2)
     grey=(a*31+b*73)%137+30
     if(kind==='handheld'&&local)grey=223
    }
    if(kind==='flash')grey=t%2?90:156
    if(kind==='still')grey=x%11*11
    data.fill(grey,4*(y*w+x),4*(y*w+x)+3)
   }
   if(sensor.sample(data,t*80,kind==='turn')?.wave)hits.push(t)
  }
  console.log(kind,hits)
  assert.equal(hits.length,['wave','short','fast','low','close','handheld'].includes(kind)?2:0)
 }
 for(const name of ['wave','short','fast','low','close','handheld','shake','pan','turn','flash','vertical','still'])simulate(name)
 const {waveDetector}=await import('./hands.js')
 const detect=waveDetector()
 const landmarks=x=>Array.from({length:21},(_,i)=>({x:x+(i===5 ? .065 : i===17 ? -.065 : 0),y:.4}))
 assert(!detect(landmarks(.42),0).wave)
 assert(!detect(null,78))
 assert(detect(landmarks(.54),161).wave)
 assert(!detect(landmarks(.54),257).wave)
 console.log('PASS partial and briefly lost hand')
})()
