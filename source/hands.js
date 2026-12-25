// Require an open palm, horizontal travel over several samples, then a pause.
export function waveDetector(){
 let track=[],quiet=0,last=null,armed=true,after=0
 return (hand,now)=>{
  const gap=last?now-last.t:Infinity
  if(gap>440)track=[]
  if(now<after)return false
  const dist=(i,j)=>Math.hypot(hand[i].x-hand[j].x,hand[i].y-hand[j].y)
  if(!hand||[8,12,16,20].filter(i=>dist(i,0)>dist(i-2,0)*1.09).length<3){track=[];return false}
  let x=(hand[0].x+hand[5].x+hand[17].x)/3,y=(hand[0].y+hand[5].y+hand[17].y)/3
  const point={x,y,t:now}
  if(!armed){
   if(gap>1300||Math.abs(last.x-x)<.036)quiet++
   else quiet=0
   if(gap>1600||quiet>=2)armed=true
  }
  last=point
  if(!armed)return false
  track=track.filter(p=>now-p.t<960);track.push(point)
  if(track.length>=3&&track.some(p=>now-p.t>=105&&Math.abs(x-p.x)>.205&&Math.abs(y-p.y)<Math.abs(x-p.x)*.9)){
   track=[];armed=false;quiet=0;after=now+1350;return true
  }
  return false
 }
}
export async function detector(){
 const {FilesetResolver,HandLandmarker}=await import('./vision_bundle.mjs')
 const wasm=await FilesetResolver.forVisionTasks('./wasm')
 return HandLandmarker.createFromOptions(wasm,{baseOptions:{modelAssetPath:'./hand.task'},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.56,minTrackingConfidence:.52})
}
// The XR session owns the camera. Downsample its opaque texture during the
// XR frame and restore the renderer's framebuffer and GL state immediately.
export function cameraSampler(renderer,session,cam){
 const gl=renderer.getContext(),binding=renderer.xr.getBinding()||new XRWebGLBinding(session,gl)
 const scale=320/Math.max(cam.width,cam.height),w=Math.round(cam.width*scale),h=Math.round(cam.height*scale)
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d'),img=ctx.createImageData(w,h),pixels=new Uint8Array(img.data.buffer)
 const program=gl.createProgram()
 function shader(type,src){
  const sh=gl.createShader(type);gl.shaderSource(sh,'#version 300 es\n'+src);gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error('camera shader')
  gl.attachShader(program,sh);gl.deleteShader(sh)
 }
 shader(gl.VERTEX_SHADER,'out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}')
 shader(gl.FRAGMENT_SHADER,'precision highp float;in vec2 uv;uniform sampler2D camera;out vec4 color;void main(){color=vec4(texture(camera,uv).rgb,1.);}')
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('camera program')
 const fb=gl.createFramebuffer(),rb=gl.createRenderbuffer(),vao=gl.createVertexArray(),prev=gl.getParameter(gl.RENDERBUFFER_BINDING)
 gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,w,h);gl.bindRenderbuffer(gl.RENDERBUFFER,prev)
 return {
  dispose(){gl.deleteFramebuffer(fb);gl.deleteRenderbuffer(rb);gl.deleteVertexArray(vao);gl.deleteProgram(program)},
  read(camera){
   const tex=binding.getCameraImage(camera);if(!tex)throw Error('no camera')
   const keys=['DRAW_FRAMEBUFFER_BINDING','READ_FRAMEBUFFER_BINDING','VIEWPORT','CURRENT_PROGRAM','VERTEX_ARRAY_BINDING','ACTIVE_TEXTURE','COLOR_WRITEMASK']
   const [df,rf,vp,pr,va,unit,mask]=keys.map(k=>gl.getParameter(gl[k]))
   const flags=[gl.DEPTH_TEST,gl.CULL_FACE,gl.BLEND,gl.SCISSOR_TEST,gl.STENCIL_TEST].filter(x=>gl.isEnabled(x))
   gl.activeTexture(gl.TEXTURE0)
   const prevTex=gl.getParameter(gl.TEXTURE_BINDING_2D)
   try{
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,rb)
    gl.viewport(0,0,w,h);flags.forEach(x=>gl.disable(x));gl.colorMask(true,true,true,true)
    gl.useProgram(program);gl.bindVertexArray(vao);gl.bindTexture(gl.TEXTURE_2D,tex);gl.drawArrays(gl.TRIANGLES,0,3)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    ctx.putImageData(img,0,0);return canvas
   }finally{
    gl.bindTexture(gl.TEXTURE_2D,prevTex);gl.activeTexture(unit);gl.bindVertexArray(va);gl.useProgram(pr)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,df);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,rf)
    gl.viewport(...vp);gl.colorMask(...mask);flags.forEach(x=>gl.enable(x))
   }
  }
 }
}
