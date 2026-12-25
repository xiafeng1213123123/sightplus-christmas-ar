// Lightweight projected tree is fully interactive until WebGL is ready.
export function quickTree(el){
 const c=el.getContext('2d'),pi=Math.PI
 let seed=67
 function random(){seed=seed*16807%2147483647;return seed/2147483647}
 const lights=Array.from({length:1030},(_,i)=>{
  const h=20+random()*300
  return {h,a:random()*pi*2,r:(h*.405+random()*9),size:i%19?random()*1.5:3+random()*3,
   color:['#fff2a8','#e42e27','#ffd347','#ecffe6','#ffce49'][i%5]}
 })
 const leaves=Array.from({length:1100},(_,i)=>{
  const layer=i%9,y=layer*33+25+random()*26
  return {y,a:random()*pi*2,r:(layer+1)*14*(.7+random()*.39),color:['#12744c','#1a9563','#24aa70','#60cb82','#08704a','#57b876'][i%6]}
 }).sort((a,b)=>b.y-a.y)
 function resize(){
  let d=Math.min(devicePixelRatio,1.75)
  el.width=innerWidth*d;el.height=innerHeight*d;c.setTransform(d,0,0,d,0,0)
 }
 function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,pi*2);c.fill()}
 function draw(view,live,growth,dt,t,gifts,lit,reduced){
  const w=innerWidth,h=innerHeight,pose=view.apply(live,growth,dt)
  const scale=Math.min(w/323,h/655)*pose.scale*growth
  const yaw=pose.angle+Math.max(0,lit)*(reduced?.068:.32)
  c.clearRect(0,0,w,h)
  c.save();c.translate(w*(live?.5+pose.dx:.5),h*(live?.77+pose.dy:.77));c.scale(scale,scale);c.translate(0,-328)
  c.fillStyle='#00192377';c.beginPath();c.ellipse(0,327,87,10,0,0,pi*2);c.fill()
  c.strokeStyle='#ffdc8c99';c.beginPath();c.ellipse(0,330,132,16,0,0,pi*2);c.stroke()
  c.fillStyle='#653b27';c.fillRect(-10,250,20,80)
  for(let i=9;i>0;i--){
   c.fillStyle=i%2?'#07583e':'#0b6448';c.beginPath();c.moveTo(0,i*31-60);c.lineTo(i*14,16+i*31)
   c.quadraticCurveTo(0,39+i*31,-i*14,16+i*31);c.fill()
  }
  for(const l of leaves){
   const x=Math.sin(l.a+yaw)*l.r
   c.fillStyle=l.color;c.beginPath();c.moveTo(x*.75,l.y-34);c.lineTo(x-5,l.y-9);c.lineTo(x,l.y+4);c.lineTo(x+5,l.y-9);c.fill()
  }
  c.beginPath()
  for(let i=0;i<=400;i++){let v=i/400;c.lineTo(Math.sin(v*8*pi+yaw)*v*136,25+v*275+Math.cos(v*8*pi+yaw)*8)}
  c.strokeStyle=lit>=0?'#fff8ad':'#ffd488';c.lineWidth=lit>=0?3:1.4;c.stroke()
  lights.forEach((l,i)=>{
   const a=l.a+yaw
   if(Math.cos(a)<0)return
   const x=Math.sin(a)*l.r
   if(gifts>=0&&i%34===0&&l.h>80){
    const s=10*Math.max(0,Math.min(1,(gifts-i*.001)*5))
    c.globalAlpha=1;c.fillStyle=i%3?'#c92326':'#12a89a';c.fillRect(x-s,l.h-s,s*2,s*2)
    c.fillStyle='#ffde89';c.fillRect(x-s*.16,l.h-s,s*.32,2*s);c.fillRect(x-s,l.h-2,2*s,3);c.strokeStyle="#ffe599";c.lineWidth=1.6;for(const a of [-1,1]){c.beginPath();c.ellipse(x+a*s*.32,l.h-s-3,s*.38,s*.21,a*.55,0,2*pi);c.stroke()}
   }else{
    c.globalAlpha=.8+.2*Math.cos(i+t*3)
    dot(x,l.h,l.size+(lit>0?1:0),l.size>2?l.color:'#ffefa2')
    if(lit>=0&&i%7===0)dot(x,l.h,7,'#ffc1564a')
   }
  })
  c.globalAlpha=1;c.shadowColor='#ffbc36';c.shadowBlur=23;c.fillStyle='#ffdf75';c.beginPath()
  for(let i=0;i<10;i++){const r=i%2?12:26;c.lineTo(Math.sin(i*pi/5)*r,-Math.cos(i*pi/5)*r)}
  c.fill();c.restore()
 }
 return {resize,draw}
}
