// Classic worker so MediaPipe can import its WASM loader with importScripts.
let model
self.onmessage=async ({data})=>{
 try{
  if(data.init){
   const {FilesetResolver,HandLandmarker}=await import('./vision_bundle.mjs')
   const wasm=await FilesetResolver.forVisionTasks(new URL('wasm',self.location.href).href)
   model=await HandLandmarker.createFromOptions(wasm,{
    baseOptions:{modelAssetPath:new URL('hand.task',self.location.href).href},
    runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.52,
    minTrackingConfidence:.48,minHandPresenceConfidence:.52
   })
   postMessage({ready:true});return
  }
  const frame=new ImageData(new Uint8ClampedArray(data.buffer),data.w,data.h)
  const result=model.detectForVideo(frame,data.t)
  postMessage({points:result.landmarks[0]||null,t:data.t,seq:data.seq})
 }catch{postMessage({failed:true})}
}
