// A small luminance field is enough to follow a moving area without a model.
// Reject camera pans, exposure changes, scattered noise and vertical travel.
export function motion(){
 const w=96,h=120,n=w*h
 let prev=new Uint8Array(n),curr=new Uint8Array(n),last=-Infinity,quietUntil=0,track=[]
 function reset(){last=-Infinity;track=[]}
 function sample(rgba,t,turning=false){
  const gap=t-last;last=t
  let count=0,sx=0,sy=0,sxx=0,syy=0,edges=0,mask=0
  for(let i=0;i<n;i++){
   const p=i*4
   const v=(rgba[p]+2*rgba[p+1]+rgba[p+2])>>2
   curr[i]=v
   if(Math.abs(v-prev[i])<28)continue
   const x=i%w,y=(i/w)|0
   if(x<4||x>=w-4||y<10||y>=h-10)edges++
   const a=x/w,b=y/h
   count++;sx+=a;sy+=b;sxx+=a*a;syy+=b*b
   mask|=1<<((a*4|0)+4*(b*4|0))
  }
  const tmp=prev;prev=curr;curr=tmp
  let cells=0
  for(;mask;mask&=mask-1)cells++
  if(gap>375||count>.34*n||edges>.047*n||cells>=13||turning){
   track=[];quietUntil=t+135;return
  }
  if(t<quietUntil||count<.006*n)return
  const x=sx/count,y=sy/count
  if(y<.12||y>.9||sxx/count-x*x>.062||syy/count-y*y>.082)return
  track=track.filter(p=>t-p.t<=930)
  const prior=track.at(-1)
  if(prior&&(t-prior.t>270||Math.abs(prior.x-x)>.28))track=[]
  const point={x,y,t,wave:false}
  track.push(point)
  if(track.length>=3){
   const first=track[0],dx=x-first.x
   let distance=0,vertical=0
   for(let i=1;i<track.length;i++){
    distance+=Math.abs(track[i].x-track[i-1].x)
    vertical+=Math.abs(track[i].y-track[i-1].y)
   }
   if(t-first.t>=120&&Math.abs(dx)>.166&&Math.abs(dx)>.68*distance&&vertical<Math.abs(dx)*.88+.035){
    point.wave=true;track=[];quietUntil=t+1350
   }
  }
  return point
 }
 return {reset,sample,w,h}
}
