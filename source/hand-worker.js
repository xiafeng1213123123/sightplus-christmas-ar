// Classic worker so MediaPipe can import its WASM loader with importScripts.
let model
self.onmessage=async ({data})=>{
 try{
  if(data.init){
   const {loadDetector}=await import('./engine.js?v=ready6')
   model=await loadDetector((key,fraction)=>postMessage({key,fraction}))
   postMessage({ready:true});return
  }
  const frame=new ImageData(new Uint8ClampedArray(data.buffer),data.w,data.h)
  const result=model.detectForVideo(frame,data.t)
  postMessage({points:result.landmarks[0]||null,t:data.t,seq:data.seq})
 }catch{postMessage({failed:true})}
}
