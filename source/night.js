const tau=2*Math.PI,rand=Math.random
export function night(sky,fx,splash){
 const border=document.createElement("canvas")
 let w,h,u,particles=[],next=0
 const snow=Array.from({length:180},()=>[rand(),rand(),rand()**3,rand()*6])
 const c=sky.getContext('2d'),f=fx.getContext('2d'),s=splash.getContext('2d')
 function dot(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
 function cross(c,x,y,r){
  c.save();c.translate(x,y)
  let gl=c.createRadialGradient(0,0,0,0,0,r*1.5)
  gl.addColorStop(0,'#ffcc6b91');gl.addColorStop(1,'#ffb92a00')
  dot(c,0,0,r*1.5,gl);c.fillStyle='#ffefba';c.beginPath()
  for(let i=0;i<4;i++){c.rotate(Math.PI/2);c.lineTo(0,r);c.quadraticCurveTo(0,0,r*.77,0)}
  c.fill();c.restore()
 }
 function resize(){
  w=innerWidth;h=innerHeight;u=Math.min(1.55,h/820,w/390)
  const d=Math.min(2,devicePixelRatio)
  for(let ctx of [c,s,f]){ctx.canvas.width=w*d;ctx.canvas.height=h*d;ctx.scale(d,d)}
  // A small, lantern-lit village sits beneath the brand during the prelude.
  border.width=w*d;border.height=h*d
  const v=border.getContext('2d');v.scale(d,d)
  for(let j=0;j<3;j++){
   const top=x=>h*(.85+j*.052+.034*Math.sin(4*x/w+j*2.7))
   v.fillStyle=['#0d3040','#0b2434','#041423'][j]
   v.beginPath();v.moveTo(0,h)
   for(let x=0;x<w+3;x+=2)v.lineTo(x,top(x))
   v.lineTo(w,h);v.fill()
   if(j===1)for(let q=0;q<5;q++){
    let x=w*(.29+q*.105),y=top(x)+4,b=(18+rand()*14)*u
    v.fillStyle='#061a28';v.fillRect(x-b/2,y-b*.68,b,b*.89)
    v.beginPath();v.moveTo(x-b*.7,y-b*.6);v.lineTo(x,y-b*1.2);v.lineTo(x+b*.7,y-b*.6);v.fill()
    v.strokeStyle='#8ca1a7';v.lineWidth=1.6;v.stroke()
    v.fillStyle='#ffca65';v.shadowBlur=9;v.shadowColor='#ffbf45'
    for(let m=-1;m<2;m++)v.fillRect(x+m*b*.28-1,y-b*.48,2.4*u,4*u)
    v.shadowBlur=0;v.fillStyle='#0b2434'
   }
   for(let i=0;i<w*.15;i++){
    let x=rand()*w,H=(.02+rand()**2*.155)*h
    if(x>w*.21&&x<w*.79)continue
    v.beginPath()
    for(let k=0;k<4;k++){
     let r=H*(.08+k*.034)
     v.moveTo(x-r,top(x)-H*(.61-k*.21));v.lineTo(x,top(x)-H*(1-k*.2));v.lineTo(x+r,top(x)-H*(.61-k*.21))
    }
    v.fill()
   }
  }
  for(let i=0;i<w*h/1300;i++)dot(c,rand()*w,rand()*h*.85,rand()**4*1.1+.25,rand()<.6?'#fff5c985':'#b1fffa88')
  for(let i=0;i<28;i++)cross(c,rand()*w,rand()*h*.83,u*(2+rand()**2*9))
  // Receding snowy hills and the edges of the forest.
  for(let j=0;j<4;j++){
   let y=x=>h*(.7+j*.04+.048*Math.sin(x/w*4+j)+.055*Math.sin(x/w*3.14))
   c.fillStyle=['#17505d','#114355','#0e3245','#061e31'][j];c.beginPath();c.moveTo(0,h)
   for(let x=0;x<=w+3;x+=3)c.lineTo(x,y(x))
   c.lineTo(w,h);c.fill()
   for(let i=0;i<110;i++){
    let x=w*rand(),H=(.023+rand()**2*.31)*(Math.abs(x/w-.5)*1.97)**2*h+j*4
    c.beginPath()
    for(let k=0;k<6;k++){
     let r=H*(.058+k*.017)
     c.moveTo(x-r,y(x)-H*(.65-k*.14));c.lineTo(x,y(x)-H*(1-k*.13));c.lineTo(x+r,y(x)-H*(.65-k*.14))
    }
    c.fill()
   }
  }
  let shade=c.createLinearGradient(0,.72*h,0,h)
  shade.addColorStop(0,'#63a6ab');shade.addColorStop(.29,'#1d505c');shade.addColorStop(1,'#031224')
  c.fillStyle=shade;c.beginPath();c.moveTo(0,h*.745);c.bezierCurveTo(w*.3,h*.82,w*.72,h*.75,w,h*.742);c.lineTo(w,h);c.lineTo(0,h);c.fill()
  for(let i=0;i<720;i++)dot(c,w*rand(),h*(.787+rand()*.211),rand()**3*1.4,'#c0fcff44')
 }
 function burst(x,y,n=70,r=1){
  let col=['#ffc453','#fff2a2','#ff5e73','#7fffe3','#ff9b5a'][Math.floor(rand()*5)]
  for(let i=0;i<n;i++){
   let a=rand()*tau,vel=(.4+.6*rand())*Math.min(w,h)*.57*r
   particles.push({x,y,vx:Math.cos(a)*vel,vy:Math.sin(a)*vel,life:.72+rand()*.76,t:0,col:rand()<.23?'#fff9cf':col})
  }
 }
 function draw(t,dt,loading,lit,reduce){
  const a=loading?s:f;a.clearRect(0,0,w,h)
  if(loading)a.drawImage(border,0,0,w,h)
  for(let [X,Y,z,v] of snow){
   let x=X*w+Math.sin(t*.55+v)*18*u,y=(Y*h+t*(13+z*49))%h
   a.globalAlpha=.42+.28*Math.sin(t*1.6+v)
   if(loading&&z>.86)cross(a,x,y,(z-.76)*36*u)
   else dot(a,x,y,(.68+z*2.35)*u,v<1.1?'#ffda7e':'#f3ffff')
  }
  a.globalAlpha=1
  if(lit<0)next=0
  else if(lit>=next&&!reduce){
   if(!next)burst(w*.77,h*.34)
   burst((rand()<.5?.14+rand()*.19:.67+rand()*.18)*w,(.12+rand()*.54)*h,94)
   next=lit+(lit%75.86<31?.48:.34)
  }
  a.globalCompositeOperation='lighter';a.lineCap='round'
  for(let p of particles){
   p.t+=dt
   const k=Math.exp(-2.15*p.t),x=p.x+p.vx*(1-k)/2.15,y=p.y+p.vy*(1-k)/2.15+62*p.t*p.t
   a.globalAlpha=Math.max(0,1-p.t/p.life)
   a.strokeStyle=p.col;a.lineWidth=u*1.9;a.beginPath();a.moveTo(x,y);a.lineTo(x-p.vx*k*.115,y-(p.vy*k+124*p.t)*.115);a.stroke()
   if(rand()<.5)dot(a,x,y,u*1.48,'#fff3c3')
  }
  particles=particles.filter(p=>p.t<p.life);a.globalCompositeOperation='source-over';a.globalAlpha=1
 }
 return {resize,draw,burst,clear(){particles=[];next=0}}
}
