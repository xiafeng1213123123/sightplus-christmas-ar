import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const pi=Math.PI, tau=2*pi, sin=Math.sin, cos=Math.cos, V=T.Vector3
let seed=42
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
export function createTree(root){
 const tree=new T.Group(); root.add(tree)
 const mat=(color,metalness=.2,roughness=.38)=>new T.MeshStandardMaterial({color,metalness,roughness})
 function mesh(geo,m,x=0,y=0,z=0,parent=tree){
  const obj=new T.Mesh(geo,m);obj.position.set(x,y,z);parent.add(obj);return obj
 }
 const light=new T.HemisphereLight(0xfff8ea,0x9ababc,1.75);root.add(light)
 const sun=new T.DirectionalLight(0xffecc4,3.1);sun.position.set(-3,6,4);root.add(sun)
 const rim=new T.DirectionalLight(0xffba51,2.2);rim.position.set(1,1,-3);root.add(rim)
 mesh(new T.CylinderGeometry(.082,.135,.74,12),mat(0x704023),0,.37)
 const tex=document.createElement("canvas");tex.width=tex.height=128
 const ctx=tex.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
 ;[1,.69,.32,.134,.064,.024,0].forEach((v,i)=>g.addColorStop([0,.08,.2,.38,.58,.8,1][i],'rgba(255,255,255,'+v+')'))
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 const glow=new T.CanvasTexture(tex)
 const halo=new T.Sprite(new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,transparent:true,depthWrite:false,color:0xffb12a}))
 halo.scale.setScalar(1.6);halo.position.set(0,3.62,0);tree.add(halo)
 const ground=mesh(new T.PlaneGeometry(4.5,3.5),new T.MeshBasicMaterial({map:glow,transparent:true,opacity:.94,depthWrite:false,color:0x000d19}),0,.006)
 ground.rotation.x=-pi/2
 const rings=[]
 for(let i=0;i<3;i++){
  const radius=1.17+i*.12
  let m=new T.MeshBasicMaterial({color:0xffdb85,transparent:true,opacity:.46,side:T.DoubleSide,depthWrite:false})
  let ring=mesh(new T.RingGeometry(radius,radius+.005,128),m,0,.012+i*.002);ring.rotation.x=-pi/2;rings.push(ring)
 }
 const ps=[],rgb=[],size=[],phase=[],needles=[],tones=[]
 function point(x,y,z,c,s){ps.push(x,y,z);rgb.push(c.r,c.g,c.b);size.push(s);phase.push(rand()*tau)}
 const gold=new T.Color('#ffe99c'),frost=new T.Color('#b8ffdc')
 function sprig(x,y,z,a,len,width,dy,c){
  let u=cos(a),v=sin(a),X=x+u*len,Y=y+dy,Z=z+v*len
  needles.push(x+v*width,y,z-u*width,x-v*width,y+.02,z+u*width,X,Y,Z)
  for(let i=0;i<3;i++){let f=i===2?1.5:.69;tones.push(c.r*f,c.g*f,c.b*f)}
  for(let i=0;i<2;i++){
   let t=rand(),k=(rand()-.5)*width
   point(x+t*u*len+k*v,y+dy*t+rand()*.038,z+t*v*len-k*u,rand()<.024?frost:c,rand()*.013+.004)
  }
 }
 // Overlapping whorls of boughs with smaller, upward-curving branchlets.
 for(let j=0;j<10;j++){
  let r=1.32-j*.124, count=33-j*2, base=.57+j*.264
  for(let k=0;k<count;k++){
   const a=tau*(k+rand()*.46)/count+j*2.4, R=r*(.82+.22*rand()),H=base+rand()*.17,drop=(.38+rand()*.17)*(j===9?.55:1)
   const tint=new T.Color().setHSL(.343+rand()*.078,.78+rand()*.2,.057+rand()*.128)
   for(let i=0;i<18;i++){
    let t=i/18,d=R*t,h=H+drop*(1-t)**2-.08*t
    for(let b of [-1,1]){
     let ang=a+b*(.3+rand()*.88),l=(.05+.23*(1-t)+rand()*.07)*Math.min(1,r*2.5)
     let col=tint.clone().multiplyScalar((.18+rand()*1.32)*(.65+t)*(j%2?.68:1))
     if(t>.82&&rand()<.17)col.lerp(frost,.32)
     let x=cos(a)*d,z=sin(a)*d
     sprig(x,h,z,ang,l,.033+rand()*.032,(rand()-.74)*l+.07*t,col)
     sprig(x,h+.018,z,a+(rand()-.5),l*.95,.032,rand()*.14-.02,col)
     if(rand()<.126)point(x,h+.062,z,gold,.006+rand()*.012)
    }
   }
  }
 }
 const leaves=new T.BufferGeometry()
 leaves.setAttribute('position',new T.Float32BufferAttribute(needles,3));leaves.setAttribute('color',new T.Float32BufferAttribute(tones,3))
 mesh(leaves,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 for(let i=0;i<800;i++){
  let a=rand()*tau,h=rand()*3.36+.18,r=(3.66-h)*.42+rand()**3*.5
  point(r*cos(a),h,r*sin(a),rand()<.8?gold:frost,.006+.022*rand()**2)
 }
 for(let i=0;i<520;i++){
  let a=rand()*tau,r=.5+rand()*1.14
  point(r*cos(a),rand()**4*.16+.03,r*sin(a),gold,.006+rand()*.015)
 }
 const points=new T.BufferGeometry()
 for(let [name,data,n] of [['position',ps,3],['tint',rgb,3],['diam',size,1],['seed',phase,1]])points.setAttribute(name,new T.Float32BufferAttribute(data,n))
 const glitter=new T.ShaderMaterial({blending:T.AdditiveBlending,depthWrite:false,transparent:true,uniforms:{time:{value:0},px:{value:700},fire:{value:0}},
 vertexShader:`attribute vec3 tint; attribute float diam,seed; uniform float time,px,fire;varying vec3 color;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);float s=sin(seed*7.+time*2.3)*.36+.72;
 color=tint*s*(.8+fire*.69);gl_Position=projectionMatrix*p;
 gl_PointSize=clamp(diam*px*(1.+s)*projectionMatrix[1][1]*length(modelMatrix[0].xyz)/(-p.z),1.,52.);}`,
 fragmentShader:`varying vec3 color; void main(){vec2 g=abs(gl_PointCoord-.5)*2.;float d=length(g);float v=pow(max(0.,1.-d),2.)+max(0.,1.-g.x*10.)*max(0.,1.-g.y)*.4+max(0.,1.-g.y*10.)*max(0.,1.-g.x)*.4;gl_FragColor=vec4(color,v);}`})
 tree.add(new T.Points(points,glitter))
 const shiny=[0xdf1423,0xffb71e,0xf8494b,0xffe1a0,0x78e3de].map(c=>mat(c,.32,.21)), br=mat(0xffb938,.4)
 const ball=new T.SphereGeometry(1,16,12)
 for(let i=0;i<94;i++){
  let h=.61+2.55*i/94,a=i*2.399,r=(3.57-h)*.4+.022,s=.04+rand()*.047
  let m=mesh(ball,shiny[[0,0,1,2,3,4][i%6]],r*sin(a),h,r*cos(a));m.scale.setScalar(s)
  mesh(ball,br,m.position.x,h+s,m.position.z).scale.set(.023,.022,.023)
 }
 const bulbs=[],lanterns=[]
 const goldWire=mat(0xffce5c);goldWire.emissive.setHex(0x9b4b08)
 for(let j=0;j<3;j++){
  const path=[]
  for(let i=0;i<=400;i++){
   let t=i/400,a=t*tau*(j===1?3.2:4.25)+[.8,3.3,1.24][j],h=.55+t*2.82+.054*sin(4*a),r=(3.55-h)*.426+(j===1?.15:.012)
   let p=new V(r*sin(a),h,r*cos(a));path.push(p)
   if(!j&&i%3===0){bulbs.push(p);lanterns.push(mesh(ball,new T.MeshBasicMaterial({color:0xf6bf5a}),...p.toArray()));lanterns.at(-1).scale.setScalar(.024)}
  }
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path),380,[.009,.005,.017][j],6,false),j===2?shiny[0]:goldWire)
 }
 const lampGeo=new T.BufferGeometry().setFromPoints(bulbs)
 const lamps=new T.PointsMaterial({size:.68,map:glow,color:0xffb737,transparent:true,depthWrite:false,opacity:.2,blending:T.AdditiveBlending})
 tree.add(new T.Points(lampGeo,lamps))
 // A five-pointed, faceted star, with an equally finished reverse side.
 const star=[],starColors=[]
 function tip(i){let a=i*pi/5,r=i%2?.137:.287;return [sin(a)*r,cos(a)*r,0]}
 for(let i=0;i<10;i++)for(let side of [-1,1]){
  star.push(0,0,side*.096,...tip(i),...tip(i+1))
  starColors.push(1,.94,.48, 1,i%2?.45:.82,.04, 1,i%2?.62:.89,.09)
 }
 const sg=new T.BufferGeometry()
 sg.setAttribute('position',new T.Float32BufferAttribute(star,3));sg.setAttribute('color',new T.Float32BufferAttribute(starColors,3))
 const top=mesh(sg,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),0,3.62)
 const box=new T.BoxGeometry(1,1,1),bow=new T.TorusGeometry(.17,.038,6,16)
 const presents=[]
 for(let i=0;i<15;i++){
  let pack=new T.Group(),h=.58+Math.floor(i/5)*.79+(i%2)*.27,a=i*tau/5+Math.floor(i/5)*.57-.28,r=(3.59-h)*.436+.015
  pack.position.set(sin(a)*r,h,cos(a)*r);pack.rotation.set(.09,a+.33,(rand()-.5)*.45)
  let wrap=[shiny[0],shiny[4],shiny[1],shiny[2]][i%4],ribbon=i%4===2?shiny[0]:shiny[3]
  function part(x,y,z,Y,m){mesh(box,m,0,Y,0,pack).scale.set(x,y,z)}
  part(1,.85,1,0,wrap);part(1.07,.2,1.07,.36,wrap);part(.18,.94,1.08,.02,ribbon);part(1.08,.94,.18,.02,ribbon)
  for(let sign of [1,-1]){let loop=mesh(bow,ribbon,sign*.17,.62,0,pack);loop.scale.set(1.2,.64,1);loop.rotation.z=sign*.58}
  presents.push(pack);tree.add(pack)
 }
 // Batch repeated static ornaments by material.
 let batches=new Map()
 for(let o of [...tree.children]){
  if(!o.isMesh||o.geometry!==ball||lanterns.includes(o))continue
  o.updateMatrix();if(!batches.has(o.material))batches.set(o.material,[])
  batches.get(o.material).push(o.geometry.clone().applyMatrix4(o.matrix));tree.remove(o)
 }
 for(let [m,arr] of batches)mesh(mergeGeometries(arr),m)
 return function update(t,gifts,lit,px,yaw,reduce){
  let brightness=Math.max(0,Math.min(1,lit*1.15))
  tree.rotation.y=yaw+Math.max(0,lit)*(reduce?.068:.32)
  top.rotation.y=-tree.rotation.y+.19*sin(t)
  halo.material.opacity=.75+brightness*.24+sin(t*2)*.055
  glitter.uniforms.time.value=t;glitter.uniforms.px.value=px;glitter.uniforms.fire.value=brightness
  lamps.opacity=.016+brightness*(.96+.07*sin(t*4));goldWire.emissiveIntensity=.56+brightness*3
  lanterns.forEach((m,i)=>{let on=lit>i/160;m.material.color.setHex(on?0xfffcd3:0xe6a944);m.scale.setScalar(on?.04+.009*sin(t*5+i):.022)})
  presents.forEach((p,i)=>{let v=Math.max(0,Math.min(1,(gifts-i*.049)*2.5));p.visible=v>0;p.scale.setScalar(.255*(1-(1-v)**3*Math.cos(v*5))*(1-i*.018));p.rotation.x=.12+.08*sin(t*2+i)})
  rings.forEach((m,i)=>m.material.opacity=.33+.22*cos(i+t*2)+.21*brightness)
 }
}
