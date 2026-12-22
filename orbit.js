'use strict'

// Z-up orbit camera. The lens depends on viewport size only. Rotation never
// refits the scene. Projection, picking and pan use the same camera basis.
function createOrbit(surface,home,update,tap){
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
 const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0)
 const rad=Math.PI/180
 const state={}
 const pointers=new Map()
 let drag,frame,skipClick=false
 const ac=new AbortController()
 function on(node,event,listener,options={}){
  node.addEventListener(event,listener,{...options,signal:ac.signal})
 }
 function refresh(){
  if(!frame)frame=requestAnimationFrame(()=>{frame=null;update()})
 }
 function reset(){
  Object.assign(state,home,{target:home.target.slice()})
  refresh()
 }
 function view(){
  const w=surface.clientWidth,h=surface.clientHeight
  const {yaw,pitch,target,distance,perspective}=state
  const c=Math.cos(rad*yaw),s=Math.sin(rad*yaw)
  const r=Math.sin(rad*pitch),q=Math.cos(rad*pitch)
  const right=[c,s,0],up=[-s*r,c*r,q],forward=[-s*q,c*q,-r]
  const lens=home.distance*Math.min((w-12)/home.span[0],(h-14)/home.span[1])
  const project=p=>{
   const local=p.map((x,i)=>x-target[i])
   const d=distance+dot(local,forward)
   const k=lens/(perspective?Math.max(.1,d):distance)
   return [w/2+k*dot(local,right),h/2-k*dot(local,up),d]
  }
  // Intersect a screen ray with a horizontal plane in world units.
  const hit=(x,y,z=0)=>{
   const v=right.map((a,i)=>(a*(x-w/2)+up[i]*(h/2-y))/lens)
   const origin=target.map((a,i)=>a+distance*((perspective?0:v[i])-forward[i]))
   const dir=forward.map((a,i)=>a+(perspective?v[i]:0))
   if(dir[2]>=-1e-5)return null
   const t=(z-origin[2])/dir[2]
   return t<0?null:origin.map((a,i)=>a+t*dir[i])
  }
  return {w,h,yaw,pitch,project,hit,right,up,forward,lens,distance,perspective,target}
 }
 function center(x,y){
  const [cx,cy]=home.target
  const f=Math.min(1,home.panLimit/(Math.hypot(x-cx,y-cy)||1))
  state.target[0]=cx+(x-cx)*f
  state.target[1]=cy+(y-cy)*f
 }
 function zoom(factor,x,y){
  const {distance,target}=state
  const next=clamp(distance*factor,home.distance*.42,home.distance*1.9)
  if(x!=null){
   const p=view().hit(x,y,target[2]),k=1-next/distance
   if(p)center(target[0]+(p[0]-target[0])*k,target[1]+(p[1]-target[1])*k)
  }
  state.distance=next
  refresh()
 }
 function pan(x,y,dx,dy){
  const {hit,target}=view(),z=target[2]
  const a=hit(x,y,z),b=hit(x+dx,y+dy,z)
  if(a&&b)center(target[0]+a[0]-b[0],target[1]+a[1]-b[1])
  refresh()
 }
 function turn(dx,dy){
  state.yaw=(state.yaw-dx)%360
  state.pitch=clamp(state.pitch+dy,24,88)
  refresh()
 }
 function point(e){
  const rect=surface.getBoundingClientRect()
  return [e.clientX-rect.left,e.clientY-rect.top]
 }
 function pair(){
  const [[x,y],[u,v]]=pointers.values()
  return [(x+u)/2,(y+v)/2,Math.hypot(x-u,y-v)]
 }
 on(surface,'contextmenu',e=>e.preventDefault())
 on(surface,'pointerdown',e=>{
  if(e.button>2||pointers.size>=2)return
  skipClick=false
  const p=point(e)
  pointers.set(e.pointerId,p)
  const tag=e.target.closest('button')
  if(!tag||e.button!==0)surface.setPointerCapture(e.pointerId)
  else tag.setPointerCapture(e.pointerId)
  drag={start:p,pan:e.shiftKey||e.button!==0,moved:pointers.size>1,tag}
  surface.dataset.drag=drag.pan?'pan':'orbit'
 })
 on(surface,'pointermove',e=>{
  const old=pointers.get(e.pointerId)
  if(!old||!drag)return
  const p=point(e)
  if(pointers.size===2){
   const [x,y,d]=pair()
   pointers.set(e.pointerId,p)
   const [u,v,k]=pair()
   pan(x,y,u-x,v-y)
   if(d>2&&k>2)zoom(d/k,u,v)
   return
  }
  if(!drag.moved&&Math.hypot(p[0]-drag.start[0],p[1]-drag.start[1])<3)return
  drag.moved=true
  const dx=p[0]-old[0],dy=p[1]-old[1]
  pointers.set(e.pointerId,p)
  if(drag.pan)pan(old[0],old[1],dx,dy)
  else{
   const speed=145/Math.max(300,surface.clientWidth)
   turn(dx*speed,dy*speed)
  }
 })
 function end(e){
  if(!pointers.delete(e.pointerId)||!drag)return
  skipClick=drag.moved||drag.pan
  if(pointers.size){drag.moved=true;return}
  if(e.type==='pointerup'&&!skipClick&&!drag.tag&&tap)tap(view().hit(...point(e)),point(e))
  drag=null
  delete surface.dataset.drag
 }
 for(const key of ['pointerup','pointercancel','lostpointercapture'])on(surface,key,end)
 on(surface,'click',e=>{
  if(e.detail&&skipClick){e.preventDefault();e.stopImmediatePropagation()}
  skipClick=false
 },{capture:true})
 on(surface,'wheel',e=>{
  if(!e.deltaY)return
  e.preventDefault()
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?300:1)
  zoom(Math.exp(clamp(delta*(e.ctrlKey ? .008 : .0015),-.35,.35)),...point(e))
 },{passive:false})
 on(surface,'keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return
  const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}
  if(Object.hasOwn(dirs,e.key)){
   const [x,y]=dirs[e.key]
   if(e.shiftKey)pan(surface.clientWidth/2,surface.clientHeight/2,x*18,y*18)
   else turn(x*5,y*5)
  }else if(e.key==='Home')reset()
  else if(e.key==='+'||e.key==='=')zoom(.85)
  else if(e.key==='-')zoom(1/.85)
  else return
  e.preventDefault()
 })
 reset()
 return {view,reset,zoom,turn,projection(value){state.perspective=value;refresh()},
  dispose(){ac.abort();cancelAnimationFrame(frame);pointers.clear()}}
}
