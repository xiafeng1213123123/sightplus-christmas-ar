// Track a localized horizontal sweep even when skin/background contrast is low.
export function motion(){
 const w=96,h=120,n=w*h,tiles=new Uint16Array(48),hist=new Uint16Array(511)
 let prev=new Uint8Array(n),curr=new Uint8Array(n),last=-Infinity,quietUntil=0,track=[]
 function reset(){last=-Infinity;quietUntil=0;track=[]}
 // Estimate small camera translations on the outer frame, away from the palm.
 function alignment(){
  let best=Infinity,shift=0
  for(let dy=-2;dy<=2;dy++)for(let dx=-3;dx<=3;dx++){
   const d=dy*w+dx
   let cost=(Math.abs(dx)+Math.abs(dy))*125
   for(let y=4;y<h-4;y+=5)for(let x=4;x<w-4;x+=5){
    if(y>21&&y<99&&x>17&&x<79)continue
    const i=y*w+x
    cost+=Math.min(32,Math.abs(curr[i]-prev[i+d]))
   }
   if(cost<best){best=cost;shift=d}
  }
  return shift
 }
 function sample(rgba,t,turning=false){
  const gap=t-last;last=t
  for(let i=0;i<n;i++){
   const p=i*4
   curr[i]=(rgba[p]+2*rgba[p+1]+rgba[p+2])>>2
  }
  let count=0,sx=0,sy=0,sxx=0,syy=0,strong=0
  if(gap<=450&&!turning&&t>=quietUntil){
   const d=alignment()
   // Subtract median exposure change. Reject noise before taking the centroid.
   hist.fill(0);tiles.fill(0)
   let total=0,offset=-255
   for(let y=3;y<h-3;y+=4)for(let x=4;x<w-4;x+=4){
    const i=y*w+x;hist[curr[i]-prev[i+d]+255]++;total++
   }
   let half=total/2
   while(half>hist[offset+255]){half-=hist[offset+255];offset++}
   for(let y=3;y<h-3;y++)for(let x=4;x<w-4;x++){
    const i=y*w+x
    const delta=Math.abs(curr[i]-prev[i+d]-offset)
    if(delta<13)continue
    if(delta>24)strong++
    tiles[(x>>4)+6*Math.floor(y/15)]++
   }
   for(let y=3;y<h-3;y++)for(let x=4;x<w-4;x++){
    if(tiles[(x>>4)+6*Math.floor(y/15)]<5)continue
    const i=y*w+x
    if(Math.abs(curr[i]-prev[i+d]-offset)<13)continue
    count++;sx+=x;sy+=y;sxx+=x*x;syy+=y*y
   }
  }
  const tmp=prev;prev=curr;curr=tmp
  if(gap>450||turning||count>n*.46){track=[];return}
  if(count<36||(strong<10&&count<68))return
  const x=sx/count/w,y=sy/count/h
  const vx=sxx/count/w/w-x*x,vy=syy/count/h/h-y*y
  if((vx>.05&&vy>.05)||vx>.127||vy>.106||y<.06||y>.95)return
  track=track.filter(p=>t-p.t<=1050)
  const prior=track[track.length-1]
  if(prior&&(t-prior.t>400||Math.abs(prior.x-x)>.45))track=[]
  const point={x,y,t,wave:false}
  track.push(point)
  let totalX=0,totalY=0
  // A reversal is a fresh sweep. Don't require every point since entry to agree.
  for(let i=track.length-2;i>=0;i--){
   const q=track[i],dx=Math.abs(x-q.x),dy=Math.abs(y-q.y)
   totalX+=Math.abs(track[i+1].x-q.x)
   totalY+=Math.abs(track[i+1].y-q.y)
   const fast=i===track.length-2
   if(t-q.t>=(fast?48:78)&&dx>(fast ? .15 : .087)&&dx>.58*totalX&&
      dy<dx*.8+.014&&totalY<dx*1.28+.035){
    point.wave=true;track=[];quietUntil=t+1030;break
   }
  }
  return point
 }
 return {reset,sample,w,h}
}
