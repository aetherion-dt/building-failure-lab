'use strict'

// Coordinates are in a schematic building frame. X runs along a branch,
// Y points north, Z is height. The model only supplies operating states.
function supplyScene(names, states, T, pick){
 const el=id=>document.getElementById(id)
 const canvas=el('ventModel'),host=el('modelFrame'),tags=el('labels')
 const stage=el('building')
 const gl=canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:false,depth:true})
 const spare=el('modelView'),flat=el('planView')
 const fallback=()=>{
  host.hidden=true;stage.removeAttribute('hidden');el('camera').hidden=true
  el('viewModes').hidden=true
 }
 fallback()
 if(!gl)return ()=>{}
 const vertex=`attribute vec3 position;
 attribute vec3 color;
 uniform vec3 rightAxis,upAxis,depthAxis;
 uniform vec2 scale;
 uniform vec3 pivot;
 uniform float rangeToTarget,perspective;
 varying vec3 tint;
 void main(){
   vec3 local=position-pivot;
   vec2 p=vec2(dot(rightAxis,local),dot(upAxis,local));
   float d=rangeToTarget+dot(depthAxis,local);
   const float n=.3, f=160.;
   if(perspective>.5){
     gl_Position=vec4(p*scale,((f+n)*d-2.*f*n)/(f-n),d);
   }else{
     gl_Position=vec4(p*scale/rangeToTarget,(2.*d-f-n)/(f-n),1.);
   }
   tint=color;
 }`
 const fragment=`precision mediump float;
 varying vec3 tint;
 void main(){gl_FragColor=vec4(tint,1.);}`
 const program=gl.createProgram()
 for(const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(kind)
  gl.shaderSource(shader,src);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))return ()=>{}
  gl.attachShader(program,shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return ()=>{}
 gl.useProgram(program)
 gl.enable(gl.DEPTH_TEST)
 const uniforms={}
 for(const key of ['rightAxis','upAxis','depthAxis','pivot','scale','rangeToTarget','perspective'])uniforms[key]=gl.getUniformLocation(program,key)
 const pos=gl.getAttribLocation(program,'position'),tint=gl.getAttribLocation(program,'color')
 gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(tint)
 const shell=gl.createBuffer(),rotors=gl.createBuffer()
 let mesh=[],count=0,signature='',last,plant,chosen=-1,plan=false,spin=0,stamp=0,dirty=true
 const colors=new Map(),pi=Math.PI,rad=a=>a*pi/180
 function tone(hex,f=1){
  if(!colors.has(hex))colors.set(hex,[16,8,0].map(i=>(hex>>i&255)/255))
  return colors.get(hex).map(v=>v*f)
 }
 function face(a,b,c,d,col,f=1){
  const rgb=tone(col,f)
  for(const v of [a,b,c,a,c,d])mesh.push(...v,...rgb)
 }
 function box(x,y,z,w,d,h,c){
  const r=x+w,t=y+d,u=z+h
  const A=[x,y,z],B=[r,y,z],C=[r,t,z],D=[x,t,z],E=[x,y,u],F=[r,y,u],G=[r,t,u],H=[x,t,u]
  face(A,B,F,E,c,.78);face(B,C,G,F,c,.64);face(C,D,H,G,c,.72)
  face(D,A,E,H,c,.91);face(E,F,G,H,c)
 }
 function disc(x,y,z,r,h,c,n=16){
  const pt=(a,k)=>[x+r*Math.cos(a),y+r*Math.sin(a),z+k]
  for(let i=0;i<n;i++){
   const a=2*pi*i/n,b=a+2*pi/n
   face(pt(a,0),pt(b,0),pt(b,h),pt(a,h),c,.78+.12*Math.cos(a))
   face(pt(a,h),pt(b,h),[x,y,z+h],[x,y,z+h],c)
  }
 }
 const steel=0x45627c,night=0x19334a,glass=0xb7dcef,white=0xf6fbff,wood=0xebc48f,shadow=0xacc0d2
 // Moving air keeps its fan color. Still ducts are gray. Orange marks a stopped unit or people without supply.
 const hue=[0x079b89,0x337ae8,0xbccad5],alert=0xdd5a1c,person=0x3d6c92,leaving=0x5f7f96
 const front=k=>k?0:9.2,fanY=k=>front(k)+5.21,fanX=-1.13,spareY=9.83
 const running=state=>state==='on'||state==='moving'
 const source=k=>plant.ducts[k].source
 const assisting=()=>running(plant.spare)
 // Notched arrowheads on a horizontal plane, or falling in a vertical plane.
 function head(x,y,z,dx,dy,l,w,c){
  const u=-dy*w/2,v=dx*w/2,at=(k,s)=>[x+dx*l*k+u*s,y+dy*l*k+v*s,z]
  face(at(.5,0),at(-.5,1),at(-.26,0),at(-.5,-1),c)
 }
 function falling(x,y,z,l,w,c){
  face([x,y,z-l/2],[x-w/2,y,z+l/2],[x,y,z+l*.26],[x+w/2,y,z+l/2],c)
 }
 // An open chevron marks leaving air. The supply model has no route for it.
 function chevron(x,y,z,l,w,t,c){
  for(const s of [-1,1])face([x,y-l/2,z],[x+s*w/2,y+l/2,z],[x+s*w/2,y+l/2+t,z],[x,y-l/2+t,z],c)
 }
 function cross(x,y,z,r,t,c,upright=false){
  for(const s of [-1,1]){
   const corner=(a,b)=>{const u=(a*r-s*b*t)*Math.SQRT1_2,v=(s*a*r+b*t)*Math.SQRT1_2;return upright?[x+u,y,z+v]:[x+u,y+v,z]}
   face(corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1),c)
  }
 }
 function table(x,y,w,d,c){
  box(x-.05,y-.09,.022,w+.14,d+.09,.012,shadow)
  for(const i of [.09,w-.16])for(const j of [.07,d-.14])box(x+i,y+j,.04,.07,.07,.56,steel)
  box(x,y,.58,w,d,.09,c)
 }
 function plant3(x,y){
  disc(x,y,0,.25,.42,white,10)
  for(let i=0;i<5;i++)disc(x+.16*Math.cos(i*1.3),y+.16*Math.sin(i*1.3),.42,.135,.24+(i%3)*.2,[0x4a9d87,0x267e64,0x79b782][i%3],7)
 }
 // One figure per modelled occupant. Positions are illustrative.
 const pair=(count,x0,gap,rows)=>rows.flatMap(y=>Array.from({length:count},(_,i)=>[x0+i*gap,y]))
 const seats=[
  pair(4,1.02,1.32,[1.95,3.32,3.82,5.18]),
  pair(8,.76,.64,[1.85,2.85,3.85]),
  [],
  pair(3,1.3,1.7,[1.95,3.32,3.82,5.18]),
  pair(5,.92,1.04,[1.95,3.32,3.82,5.18]),
  []
 ]
 function interior(i,x,y){
  const zone=last.zones[i],live=chosen===i,affected=zone.stopped&&zone.people>0
  const c=zone.stopped?hue[2]:hue[source(i>2?1:0)]
  box(x,y,-.23,5.98,5.96,.23,live?0xcfdef6:affected?0xfbdfd0:0xe6eef3)
  box(x+.1,y,.005,5.8,.1,.05,live?0x2156df:affected?alert:c)
  for(let n=1;n<6;n++){
   box(x+n,y+.1,.002,.014,5.8,.003,affected?0xecc9b7:0xcad8e3)
   box(x+.1,y+n,.002,5.8,.014,.003,affected?0xecc9b7:0xcad8e3)
  }
  box(x,y+5.78,0,6,.2,2.32,white)
  for(let n=0;n<4;n++){
   box(x+.17+n*1.45,y+5.72,.75,1.31,.1,1.35,glass)
   box(x+.17+n*1.45,y+5.69,1.97,1.31,.025,.1,0x89b1cd)
  }
  box(x,y,0,.13,5.78,1.05,white)
  box(x+.01,y+3,1.05,.12,2.78,1.15,white)
  if(i%3===2)box(x+5.86,y,0,.13,5.8,1.05,white)
  if(i===1){
   box(x+1.5,y+5.5,.83,3,.15,1.25,night)
   box(x+1.6,y+5.47,.92,2.8,.03,1.05,0x739fbb)
   for(const row of [1.85,2.85,3.85])box(x+.45,y+row-.2,.02,5.1,.42,.3,0xc3d2de)
  }else if(i===2){
   for(let j=0;j<4;j++){
    const a=x+.45+j*1.34
    box(a,y+2.13,.03,.67,2.51,1.43,steel)
    for(let l=0;l<3;l++)box(a+.03,y+2.09,.1+l*.44,.61,.05,.36,l%2?0x99b2c3:0xbcd1df)
    box(a-.03,y+2.04,1.46,.74,2.7,.08,0xf0f7fb)
   }
  }else if(i===5){
   for(let j=0;j<3;j++){
    const a=x+1+j*1.65,b=y+(j===1?3.98:2.55)
    box(a-.36,b-.36,0,.72,.72,.8,white)
    disc(a,b,.8,.26,.41,j===1?0xf1ba64:0x739eb7,7)
   }
  }else for(const b of [2.3,4.17])table(x+.62,y+b,4.62,.68,i===3?white:wood)
  if(i===2||i===5)plant3(x+5.4,y+(i===2?1.5:4.9))
  for(const [u,v] of seats[i]){
   disc(x+u,y+v,.03,.2,.62,affected?alert:person,8)
   disc(x+u,y+v,.7,.145,.24,affected?0xf08a55:0x6f97b6,8)
  }
  const cx=x+3
  box(cx-.13,y+3.53,2.93,.26,1.71,.18,c)
  box(cx-.41,y+3.22,2.81,.82,.65,.18,white)
  for(let j=0;j<4;j++)box(cx-.32,y+3.31+j*.13,3,.64,.056,.03,c)
  if(zone.stopped&&plant.ducts[i>2?1:0].arrived)cross(cx,y+3.55,3.08,.42,.09,alert)
 }
 function cabinet(y,h,state,accent){
  const bad=state==='failed'
  box(-1.9,y-.79,0,1.55,1.58,h,steel)
  box(-1.97,y-.84,h-.03,1.69,1.67,.21,white)
  disc(fanX,y,h+.18,.75,.07,night,28)
  disc(fanX,y,h+.26,.66,.02,bad?alert:running(state)?accent:0x9aafbf,28)
  disc(fanX,y,h+.29,.56,.02,night,28)
  box(-1.84,y-.81,h-1.27,1.44,.06,.76,bad?alert:running(state)?accent:0x9aafbf)
  for(let j=0;j<4;j++)box(-1.7,y-.86,.42+j*.24,1.16,.1,.09,0x9bb1bd)
  if(bad){disc(fanX,y,h+.44,.8,.04,white,28);cross(fanX,y,h+.5,.68,.13,alert)}
 }
 const spareHeight=2.1
 function build(){
  mesh=[]
  box(-2.36,-.09,-.55,20.57,15.46,.32,0x8ba6be)
  box(-2.28,-.06,-.23,20.38,15.25,.2,0xc2d2df)
  const shut=plant.intake==='shut',spare=assisting()
  // Outdoor air enters the trunk through one louvre at the front.
  const reach=source(0)===0?fanY(0):spare?spareY:source(1)===0?fanY(1):0
  box(-1.52,.43,0,.78,14.05,.5,steel)
  box(-1.44,.43,.5,.62,14.05,.05,hue[2])
  if(reach)box(-1.44,.43,.51,.62,reach-.43,.06,hue[0])
  box(-1.98,-.42,0,1.7,.9,1.38,steel)
  box(-1.84,-.47,.14,1.42,.06,1.1,night)
  for(let j=0;j<4;j++)box(-1.84,-.52,.22+j*.27,1.42,.07,.09,shut?0x9bb1bd:white)
  if(shut)cross(fanX,-.7,.85,1.02,.2,alert,true)
  for(let k=0;k<2;k++){
   const y=front(k),fy=fanY(k)
   for(let j=0;j<3;j++)interior(k*3+j,j*6,y)
   cabinet(fy,2.92,plant.fans[k],hue[0])
   const c=hue[source(k)]
   box(-.42,fy-.23,2.92,15.65,.46,.29,c)
   // The spare reaches either floor through its own overhead link.
   const joined=spare&&plant.target===k,a=Math.min(spareY,fy)+(k?.23:0),b=Math.max(spareY,fy)-(k?0:.23)
   box(-.42,a,2.94,.34,b-a,.25,joined?hue[1]:hue[2])
  }
  cabinet(spareY,spareHeight,plant.spare,hue[1])
  box(-.62,spareY-.2,1.3,.54,.4,1.89,spare?hue[1]:hue[2])
  count=upload(shell,gl.STATIC_DRAW)
 }
 function upload(buffer,mode){
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),mode)
  return mesh.length/6
 }
 function draw(buffer,n){
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(tint,3,gl.FLOAT,false,24,12)
  gl.drawArrays(gl.TRIANGLES,0,n)
 }
 function rotor(y,h,turning){
  const at=(a,r)=>[fanX+r*Math.cos(a),y+r*Math.sin(a),h+.35]
  for(let i=0;i<6;i++){
   const a=i*pi/3+(turning?spin*3.9:0)
   face(at(a,.09),at(a+.1,.53),at(a+.67,.48),at(a+.5,.11),white)
  }
  disc(fanX,y,h+.35,.125,.025,white,10)
 }
 // Arrowheads repeat along a straight run and advance with the clock.
 function train(from,to,step,paint){
  const length=Math.abs(to-from),n=Math.max(1,Math.round(length/step)),s=Math.sign(to-from)
  for(let i=0;i<n;i++)paint(from+s*length*((i+spin*.62)%n)/n)
 }
 function moving(){
  mesh=[]
  const spare=assisting(),drawing=spare||source(0)===0||source(1)===0
  if(drawing){
   train(-3.5,-.5,1.02,y=>head(fanX,y,.72,0,1,.74,1.12,hue[0]))
   const reach=source(0)===0?fanY(0)-.9:spare?spareY-.9:fanY(1)-.9
   train(.7,reach,1.15,y=>head(fanX,y,.6,0,1,.5,.44,white))
  }
  for(let k=0;k<2;k++){
   const fy=fanY(k),on=source(k)!==2
   if(plant.fans[k]!=='failed')rotor(fy,2.92,running(plant.fans[k]))
   if(spare&&plant.target===k)train(spareY+(k?-.6:.6),fy+(k?.5:-.5),1,y=>head(-.25,y,3.22,0,k?-1:1,.46,.28,white))
   if(on)train(.1,15,1.3,x=>head(x,fy,3.24,1,0,.56,.36,white))
   for(let j=0;j<3;j++){
    if(last.zones[k*3+j].stopped)continue
    const x=3+j*6,y=front(k)
    train(2.62,.86,.62,z=>falling(x,y+3.2,z,.46,.56,hue[source(k)]))
    // Equal volumes leave a supplied room.
    train(y+1.5,y-(k?1.9:1),.85,v=>chevron(x+2.25,v,.09,.42,.95,.2,leaving))
   }
  }
  if(plant.spare!=='failed')rotor(spareY,spareHeight,spare)
  draw(rotors,upload(rotors,gl.DYNAMIC_DRAW))
 }
 const roomsUI=rooms.map(([id],i)=>{
  const button=document.createElement('button')
  button.className='roomMark'
  button.dataset.index=i
  const n=rooms[i][1]
  button.innerHTML='<b>'+names[id]+' <i>'+(n?n+T('명','','人'):T('빈방','empty','空室'))+'</i></b><span></span>'
  button.onclick=()=>pick(i)
  tags.append(button)
  return button
 })
 const note=(name,text='')=>{
  const badge=document.createElement('span')
  badge.className=name
  badge.innerHTML=text
  tags.append(badge)
  return badge
 }
 const drive=['drive','drive','drive spare'].map(name=>note(name,'<b></b><i></i>'))
 const airNotes=[note('airNote incoming',T('바깥 공기','Outdoor air','屋外の空気')),
  note('airNote outgoing',T('나가는 공기','Leaving air','出ていく空気'))]
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const upright=host.parentElement.clientWidth<520
 let active=true,animation,visible=true
 const refresh=()=>{dirty=true;repaint()}
 const initialDistance=44
 const orbit=createOrbit(host,{
  distance:initialDistance,target:upright?[8.1,7.4,.1]:[8.2,6.45,.12],pitch:upright?60:47,yaw:upright?-7:-11,span:upright?[23.6,20]:[24,17.8],panLimit:10,perspective:true
 },refresh,p=>{
  if(!p)return
  const [x,y]=p
  if(x>=0&&x<18&&(y>=0&&y<6||y>=9.2&&y<15.2))pick(Math.floor(x/6)+(y<6?3:0))
 })
 function pose(){
  const {w,h,target,right,up,forward,perspective,distance,project,lens}=orbit.view()
  if(!w||!h)return
  const dpr=Math.min(2.5,window.devicePixelRatio||1)
  const width=Math.round(w*dpr),height=Math.round(h*dpr)
  if(canvas.width!==width||canvas.height!==height){
   canvas.width=width;canvas.height=height
   gl.viewport(0,0,width,height)
  }
  gl.uniform3fv(uniforms.rightAxis,right)
  gl.uniform3fv(uniforms.upAxis,up)
  gl.uniform3fv(uniforms.depthAxis,forward)
  gl.uniform3fv(uniforms.pivot,target)
  gl.uniform1f(uniforms.rangeToTarget,distance)
  gl.uniform1f(uniforms.perspective,perspective?1:0)
  gl.uniform2f(uniforms.scale,2*lens/w,2*lens/h)
  el('zoomLevel').hidden=Math.abs(distance-initialDistance)<.02
  el('zoomLevel').textContent=Math.round(100*initialDistance/distance)+'%'
  el('projection').value=perspective?'perspective':'orthographic'
  if(!tags.hidden)placeLabels(project,w,h)
  dirty=false
 }
 // A narrow frame is nearly square, so it looks further down into the rooms.
 // Place each label near its projected anchor, irrespective of viewing order.
 const anchors=[
  ...rooms.map((_,i)=>[(i%3)*6+2.35,front(i<3?0:1)+.75,.25]),
  ...[fanY(0),fanY(1),spareY].map(y=>upright?[fanX-.8,y-1.35,.4]:[fanX-2.7,y,y===spareY?1.6:2.2]),
  [fanX+1,-2.2,0],[17.6,-2.2,0]
 ]
 function placeLabels(project,w,h){
  const placed=[]
  const bounds=(n,l,u)=>Math.min(u,Math.max(n,l))
  for(const [i,node] of [...roomsUI,...drive,...airNotes].entries()){
   const a=node.offsetWidth/2,b=node.offsetHeight/2
   let [x,y,d]=project(anchors[i])
   if(node===airNotes[0])x+=a // starts beside the arrows
   const xs=[bounds(x,a+3,w-a-3)],ys=[bounds(y,b+3,h-b-3)]
   let best,score=Infinity
   if(d>.5&&x>=-a&&x<=w+a&&y>=-b&&y<=h+b){
    for(const r of placed){
     xs.push(r.x-r.a-a-4,r.x+r.a+a+4)
     ys.push(r.y-r.b-b-4,r.y+r.b+b+4)
    }
    for(const px of xs)for(const py of ys){
     if(px<a+2||py<b+2||px>w-a-2||py>h-b-2)continue
     const cost=(px-x)**2+(py-y)**2
     if(cost>=score||placed.some(r=>Math.abs(px-r.x)<r.a+a+3&&Math.abs(py-r.y)<r.b+b+3))continue
     best={x:px,y:py,a,b};score=cost
    }
   }
   node.style.visibility=best?'visible':'hidden'
   if(best){
    placed.push(best)
    node.style.left=best.x+'px';node.style.top=best.y+'px'
   }
  }
 }
 function repaint(advancing=false){
  if(!last||plan||host.hidden||gl.isContextLost())return
  const next=[chosen,JSON.stringify(plant),...last.offline].join('|')
  const rebuild=next!==signature
  if(rebuild){build();signature=next}
  if(!dirty&&!rebuild&&!advancing)return
  if(dirty)pose()
  const now=performance.now()
  if(advancing)spin+=Math.min(72,now-stamp)/900
  stamp=now
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  draw(shell,count);moving()
 }
 function animate(){
  animation=null
  if(!last||plan||!visible||document.hidden||!active||reduced.matches)return
  if(performance.now()-stamp>=29)repaint(true)
  animation=requestAnimationFrame(animate)
 }
 function wake(){
  if(!animation&&last&&active&&!plan&&visible&&!document.hidden&&!reduced.matches)
   animation=requestAnimationFrame(animate)
 }
 const selectMode=value=>{
  plan=value
  host.hidden=plan;stage.toggleAttribute('hidden',!plan);el('camera').hidden=plan
  spare.setAttribute('aria-pressed',!plan);flat.setAttribute('aria-pressed',plan)
  refresh();wake()
 }
 const title=T('급기 설비 모형','Supply model','給気設備模型')
 canvas.setAttribute('aria-label',title)
 host.setAttribute('aria-label',title)
 spare.textContent='3D';flat.textContent=T('급기 도면','Diagram','系統図')
 const label=(id,title)=>{
  el(id).setAttribute('aria-label',title)
  el(id).title=title
 }
 label('projection',T('투영 방식','Projection','投影方式'))
 el('projection').options[0].text=T('원근 투영','Perspective','透視投影')
 el('projection').options[1].text=T('직교 투영','Orthographic','平行投影')
 el('projection').onchange=e=>orbit.projection(e.target.value==='perspective')
 label('homeView',T('기본 시점으로 돌아가기','Reset view','初期視点に戻す'))
 label('zoomIn',T('확대','Zoom in','拡大'))
 label('zoomOut',T('축소','Zoom out','縮小'))
 label('markView',T('방 이름과 농도 표시','Show room names and readings','部屋名と濃度を表示'))
 const compare=T('방을 누르면 CO₂ 비교','Select a room to compare CO₂','部屋を押すとCO₂を比較')
 el('mouseHelp').textContent=T('드래그로 회전 · 오른쪽 드래그로 이동 · 휠로 확대','Drag to orbit · Right-drag to pan · Scroll to zoom','ドラッグで回転・右ドラッグで移動・ホイールで拡大')+' · '+compare
 el('touchHelp').textContent=T('드래그로 회전 · 두 손가락으로 이동·확대 · 방을 눌러 비교','Drag to orbit · Pinch to zoom · Tap a room to compare','ドラッグで回転・2本指で移動と拡大・部屋を押して比較')
 el('viewModes').hidden=false
 spare.onclick=()=>selectMode(false);flat.onclick=()=>selectMode(true)
 el('turnView').onclick=()=>orbit.turn(-30,0)
 el('turnView').title=T('30도 회전','Rotate 30°','30度回転')
 el('turnView').setAttribute('aria-label',el('turnView').title)
 el('zoomIn').onclick=()=>orbit.zoom(.83)
 el('zoomOut').onclick=()=>orbit.zoom(1/.83)
 el('homeView').onclick=orbit.reset
 el('markView').onclick=()=>{
  tags.hidden=!tags.hidden
  el('markView').setAttribute('aria-pressed',!tags.hidden)
  refresh()
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();plan=true;fallback()})
 new ResizeObserver(refresh).observe(host)
 new IntersectionObserver(rows=>{visible=rows[0].isIntersecting;wake()}).observe(host)
 document.addEventListener('visibilitychange',wake)
 reduced.addEventListener('change',wake)
 selectMode(false)

 const fanNames=[names.North+T(' 팬',' fan','ファン'),names.South+T(' 팬',' fan','ファン'),T('예비 팬','Spare fan','予備機')]
 return (r,equipment,focus)=>{
  last=r;plant=equipment;chosen=focus
  roomsUI.forEach((btn,i)=>{
   const zone=r.zones[i],air=zone.stopped?2:source(i<3?0:1)
   const value=Math.round(zone.ppm)+' ppm'
   btn.dataset.air=air
   btn.classList.toggle('affected',zone.stopped&&zone.people>0)
   btn.setAttribute('aria-pressed',focus===i)
   btn.setAttribute('aria-label',names[zone.name]+' · '+zone.people+T('명',' people','人')+' · '+(zone.stopped?T('급기 끊김','no supply','給気停止'):T('급기 중','supplied','給気中'))+' · CO₂ '+value)
   if(btn.lastChild.textContent!==value)btn.lastChild.textContent=value
  })
  drive.forEach((node,i)=>{
   const state=i<2?plant.fans[i]:plant.spare
   if(node.dataset.state===state)return
   node.dataset.state=state
   node.firstChild.textContent=fanNames[i]
   node.lastChild.textContent=i===2&&state==='failed'?states.noStart:states[state]
   dirty=true
  })
  // The leaving-air note follows the nearest branch that still exchanges air.
  const near=r.zones.slice(3).some(z=>!z.stopped),exit=near?[17.6,-2.2,0]:[19.9,8.2,0]
  if(anchors.at(-1)[1]!==exit[1]){anchors[anchors.length-1]=exit;dirty=true}
  airNotes[1].hidden=r.zones.every(z=>z.stopped)
  active=plant.ducts.some(d=>d.source!==2)
  repaint();wake()
 }
}
