module.exports=(mock)=>{
  window.played=[]
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){if(this.loop){window.musicContext=this.context;window.musicReady=document.documentElement.dataset.ready}window.played.push([this.buffer?.duration,this.loop,this.context.state]);return start.apply(this,args)}
  window.handX=.32
  navigator.mediaDevices.getUserMedia=async opts=>{
   window.constraints=opts
   if(!mock||window.deny)throw new DOMException('camera blocked','NotAllowedError')
   const c=document.createElement('canvas'),ctx=c.getContext('2d')
   c.width=390;c.height=844
   const hand=new Image();hand.src='test.jpg';await hand.decode()
   function paint(){
    ctx.fillStyle='#e4e4e4';ctx.fillRect(0,0,390,844)
    ctx.drawImage(hand,360,0,360,382,window.handX*390-98,324,196,208)
    requestAnimationFrame(paint)
   }
   paint()
   window.fake=c.captureStream(25)
   return window.fake
  }
 }
