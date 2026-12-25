import * as T from 'three'
import {createTree} from './tree.js'
export function stage(canvas){
 const world=new T.Scene(),root=new T.Group(),camera=new T.PerspectiveCamera(38,1,.015,55)
 world.add(root)
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
 const update=createTree(root)
 function resize(view,live){
  view.resize(camera)
  renderer.setPixelRatio(Math.min(live?1.5:1.85,devicePixelRatio))
  renderer.setSize(innerWidth,innerHeight,false)
 }
 function draw(view,live,growth,dt,t,gifts,lit,reduced){
  const yaw=view.apply(live,growth,dt,root,camera)
  update(t,gifts,lit,canvas.height,yaw,reduced)
  renderer.render(world,camera)
 }
 return {draw,resize}
}
