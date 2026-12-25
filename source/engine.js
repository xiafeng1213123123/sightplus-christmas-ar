// Shared by the worker and browsers which need a main-thread WebGL context.
async function download(url,expected,progress,signal){
 const r=await fetch(url,{signal})
 if(!r.ok)throw Error('HTTP '+r.status)
 const reader=r.body?.getReader()
 if(!reader)return new Uint8Array(await r.arrayBuffer())
 const bytes=new Uint8Array(expected)
 let offset=0,last=0
 for(;;){
  const {done,value}=await reader.read()
  if(done)break
  bytes.set(value,offset);offset+=value.length
  const percent=Math.floor(offset/expected*100)
  if(percent!==last){last=percent;progress(percent/100)}
 }
 if(offset!==expected)throw Error('incomplete resource')
 return bytes
}
export async function loadDetector(report,signal){
 const base=new URL('.',import.meta.url)
 const {FilesetResolver,HandLandmarker}=await import('./vision_bundle.mjs')
 const files=await FilesetResolver.forVisionTasks(new URL('wasm',base).href)
 const [task,wasm]=await Promise.all([
  download(new URL('hand.task',base),7819105,n=>report('model',n),signal),
  download(files.wasmBinaryPath,files.wasmBinaryPath.includes('nosimd')?9448638:9574032,n=>report('engine',n),signal)
 ])
 const url=URL.createObjectURL(new Blob([wasm],{type:'application/wasm'}))
 try{
  const model=await HandLandmarker.createFromOptions({...files,wasmBinaryPath:url},{
   baseOptions:{modelAssetBuffer:task},runningMode:'VIDEO',numHands:1,
   minHandDetectionConfidence:.39,minTrackingConfidence:.4,minHandPresenceConfidence:.4
  })
  model.detectForVideo(new ImageData(128,128),0)
  return model
 }finally{URL.revokeObjectURL(url)}
}
