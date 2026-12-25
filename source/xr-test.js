// Desktop control-flow fixture. It does not emulate physical tracking.
Object.defineProperty(navigator,'xr',{value:{
 isSessionSupported:async()=>true,
 requestSession:async()=>{
 const s=new EventTarget()
 const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
 const pose={transform:{matrix:identity,position:{x:0,y:-.8,z:-2.2}}}
 const f={getHitTestResults:()=>[{getPose:()=>pose,createAnchor:async()=>({anchorSpace:{},delete:()=>{}})}],
 getPose:()=>pose,getViewerPose:()=>({views:[{transform:{matrix:identity},projectionMatrix:[3.5,0,0,0,0,1.6,0,0,0,0,-1,-1,0,0,-.02,0]}]})}
 Object.assign(s,{renderState:{},requestReferenceSpace:async()=>({}),requestHitTestSource:async()=>({}),updateRenderState:()=>{},requestAnimationFrame:fn=>requestAnimationFrame(t=>fn(t,f)),cancelAnimationFrame:id=>cancelAnimationFrame(id),end:async()=>s.dispatchEvent(new Event("end"))})
 return s
 }
}})
window.XRWebGLLayer=class{constructor(s,gl){this.framebuffer=null;this.framebufferWidth=390;this.framebufferHeight=844}getViewport(){return {x:0,y:0,width:390,height:844}}}
WebGL2RenderingContext.prototype.makeXRCompatible=async()=>{}
window.XRWebGLBinding=undefined
