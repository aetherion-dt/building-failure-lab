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
 let mesh=[],count=0,signature='',last,chosen=-1,plan=false,spin=0,stamp=0,dirty=true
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
 const hue=[0x079b89,0x337ae8,0xe57231]
 const front=k=>k?0:9.2
 function branch(k){
  const id=k?'South':'North'
  return last.offline.has(id)?2:last.backup===id?1:0
 }
 function valve(k){return fanMode(last,k)}
 function chair(x,y,col){
  disc(x,y,.035,.32,.016,shadow,8)
  disc(x,y,.06,.075,.32,steel,6)
  box(x-.24,y-.23,.38,.48,.46,.11,col)
  box(x-.23,y-.26,.49,.46,.095,.4,col)
 }
 function table(x,y,w,d,c){
  box(x-.05,y-.09,.022,w+.14,d+.09,.012,shadow)
  for(const i of [.09,w-.16])for(const j of [.07,d-.14])box(x+i,y+j,.04,.07,.07,.7,steel)
  box(x,y,.72,w,d,.1,c)
 }
 function plant(x,y){
  disc(x,y,0,.25,.42,white,10)
  for(let i=0;i<5;i++)disc(x+.16*Math.cos(i*1.3),y+.16*Math.sin(i*1.3),.42,.135,.24+(i%3)*.2,[0x4a9d87,0x267e64,0x79b782][i%3],7)
 }
 function interior(i,x,y){
  const live=chosen===i
  const c=hue[last.zones[i].stopped?2:branch(i>2?1:0)]
  box(x,y,-.23,5.98,5.96,.23,live?0xcfdef6:0xe6eef3)
  box(x+.1,y,.005,5.8,.08,.04,live?0x2156df:c)
  for(let n=1;n<6;n++){
   box(x+n,y+.1,.002,.014,5.8,.003,0xcad8e3)
   box(x+.1,y+n,.002,5.8,.014,.003,0xcad8e3)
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
   table(x+1.2,y+2.52,3.6,1.2,wood)
   for(let j=0;j<4;j++){
    chair(x+1.7+j*.86,y+2.18,steel)
    chair(x+1.7+j*.86,y+4.12,steel)
    box(x+1.56+j*.86,y+2.71,.83,.35,.25,.02,white)
   }
   box(x+1.9,y+5.52,.83,2.2,.15,1.2,night)
   box(x+2,y+5.5,.92,2,.03,1,0x739fbb)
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
  }else{
   for(let j=0;j<2;j++){
    const b=y+2.26+j*1.73
    table(x+.82,b,4.24,.79,i===3?white:wood)
    for(let n=0;n<3;n++){
     const a=x+1.46+n*1.44
     chair(a,b-.39,i===3?0x188378:0x476580)
     box(a-.3,b+.46,.84,.6,.09,.41,night)
     box(a-.26,b+.45,.88,.52,.02,.32,n===1?0x74bad4:0x99c9df)
     box(a-.2,b+.15,.825,.4,.16,.04,steel)
    }
   }
  }
  if(i!==2)plant(x+5.4,y+4.9)
  const cx=x+3
  box(cx-.11,y+3.53,2.93,.22,1.71,.18,c)
  box(cx-.41,y+3.22,2.81,.82,.65,.18,white)
  for(let j=0;j<4;j++)box(cx-.32,y+3.31+j*.13,3,.64,.056,.03,c)
 }
 function build(){
  mesh=[]
  box(-2.36,-.09,-.55,20.57,15.46,.32,0x8ba6be)
  box(-2.28,-.06,-.23,20.38,15.25,.2,0xc2d2df)
  const inlet=last.offline.has('Intake')&&last.event!=='Supply in transit'?hue[2]:hue[0]
  box(-1.44,.43,0,.62,14.05,.48,steel)
  box(-1.31,.43,.49,.36,14.05,.09,inlet)
  for(let k=0;k<2;k++){
   const y=front(k),fan=hue[valve(k)],c=hue[branch(k)]
   const fy=y+5.21
   for(let j=0;j<3;j++)interior(k*3+j,j*6,y)
   box(-1.9,fy-.79,0,1.55,1.58,2.92,steel)
   box(-1.97,fy-.84,2.89,1.69,1.67,.21,white)
   disc(-1.13,fy,3.1,.75,.07,night,28)
   disc(-1.13,fy,3.18,.66,.02,fan,28)
   disc(-1.13,fy,3.21,.56,.02,night,28)
   box(-1.84,fy-.81,1.65,1.44,.06,.76,fan)
   for(let j=0;j<4;j++)box(-1.7,fy-.86,.42+j*.24,1.16,.1,.09,0x9bb1bd)
   box(-.3,fy-.17,2.92,15.49,.34,.29,c)
   for(let i=0;i<14;i++)box(.2+i*1.1,fy-.19,2.91,.065,.38,.33,white)
  }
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
 function moving(){
  mesh=[]
  for(let k=0;k<2;k++){
   const y=front(k)+5.21,run=valve(k)!==2
   const at=(a,r)=>[-1.13+r*Math.cos(a),y+r*Math.sin(a),3.27]
   for(let i=0;i<6;i++){
    const a=i*pi/3+(run?spin*3.9:0)
    face(at(a,.09),at(a+.1,.53),at(a+.67,.48),at(a+.5,.11),white)
   }
   disc(-1.13,y,3.27,.125,.025,white,10)
   if(!run)continue
   for(let i=0;i<8;i++)box((i+spin%1)*1.85,y-.094,3.25,.32,.188,.02,white)
   for(let j=0;j<3;j++){
    if(last.zones[k*3+j].stopped)continue
    for(let n=0;n<3;n++){
     const phase=(spin*.75+n/3)%1
     const z=2.73-phase*1.57
     for(const side of [-1,1]){
      const x=3+j*6+side*(.16+.47*phase)
      box(x-.045,y-1.78-phase*.84,z,.09,.13,.17,hue[branch(k)])
     }
    }
   }
  }
  draw(rotors,upload(rotors,gl.DYNAMIC_DRAW))
 }
 const roomsUI=rooms.map(([id],i)=>{
  const button=document.createElement('button')
  button.className='roomMark'
  button.dataset.index=i
  const n=rooms[i][1]
  button.innerHTML='<b>'+names[id]+' <i>'+n+T('명','','人')+'</i></b><span></span>'
  button.onclick=()=>pick(i)
  tags.append(button)
  return button
 })
 const drive=[0,1].map(k=>{
  const badge=document.createElement('span')
  badge.className='drive'
  tags.append(badge)
  return badge
 })
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let active=true,animation,visible=true
 const refresh=()=>{dirty=true;repaint()}
 const initialDistance=44
 const orbit=createOrbit(host,{
  distance:initialDistance,target:[7.9,7.6,.12],pitch:47,yaw:-11,span:[26.6,19.5],panLimit:10,perspective:true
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
 // Place each label near its projected anchor, irrespective of viewing order.
 function placeLabels(project,w,h){
  const placed=[]
  const bounds=(n,l,u)=>Math.min(u,Math.max(n,l))
  for(const [i,node] of [...roomsUI,...drive].entries()){
   const [x,y,d]=project(i<6?[(i%3)*6+3,front(i<3?0:1)+1.05,.25]:[-1.08,front(i-6)+1.98,.4])
   const a=node.offsetWidth/2,b=node.offsetHeight/2
   const xs=[bounds(x,a+3,w-a-3)],ys=[bounds(y,b+3,h-b-3)]
   let best,score=Infinity
   if(d>.5&&x>=0&&x<=w&&y>=0&&y<=h){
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
  const next=[chosen,last.status,last.event,last.backup,...last.offline].join('|')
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
 el('homeView').querySelector('span').textContent=T('기본 시점','Reset','初期視点')
 label('zoomIn',T('확대','Zoom in','拡大'))
 label('zoomOut',T('축소','Zoom out','縮小'))
 label('markView',T('방 이름과 농도 표시','Show room names and readings','部屋名と濃度を表示'))
 el('mouseHelp').textContent=T('드래그로 회전 · 오른쪽 드래그로 이동 · 휠로 확대·축소','Drag to orbit · Right-drag to pan · Scroll to zoom','ドラッグで回転・右ドラッグで移動・ホイールで拡大縮小')
 el('touchHelp').textContent=T('한 손가락으로 회전 · 두 손가락으로 이동·확대','One finger to orbit · Two to pan or pinch','1本指で回転・2本指で移動と拡大縮小')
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

 return (r,focus)=>{
  last=r;chosen=focus
  roomsUI.forEach((btn,i)=>{
   const zone=r.zones[i],color=zone.stopped?2:branch(i<3?0:1)
   const value=Math.round(zone.ppm)+' ppm'
   btn.dataset.air=color
   btn.setAttribute('aria-pressed',focus===i)
   btn.setAttribute('aria-label',names[zone.name]+' · '+zone.people+T('명',' people','人')+' · '+states[color]+' · CO₂ '+value)
   if(btn.lastChild.textContent!==value)btn.lastChild.textContent=value
  })
  drive.forEach((node,i)=>{
   node.dataset.air=valve(i)
   if(!node.textContent){node.textContent=i?names.South:names.North;dirty=true}
   node.title=states[valve(i)]
  })
  active=valve(0)!==2||valve(1)!==2
  repaint();wake()
 }
}
