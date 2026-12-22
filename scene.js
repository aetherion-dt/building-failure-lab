'use strict'

// Coordinates are in a schematic building frame. X runs along a branch,
// Y points north, Z is height. The model only supplies operating states.
function supplyScene(names, states, T, pick){
 const el=id=>document.getElementById(id)
 const canvas=el('ventModel'),host=el('modelFrame'),tags=el('labels')
 const depth=el('depth'),stage=el('building')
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
 uniform vec2 offset,scale;
 varying vec3 tint;
 void main(){
   vec2 p=vec2(dot(rightAxis,position),dot(upAxis,position));
   gl_Position=vec4((p-offset)*scale,dot(depthAxis,position)/45.,1.);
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
 for(const key of ['rightAxis','upAxis','depthAxis','offset','scale'])uniforms[key]=gl.getUniformLocation(program,key)
 const pos=gl.getAttribLocation(program,'position'),tint=gl.getAttribLocation(program,'color')
 gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(tint)
 const shell=gl.createBuffer(),rotors=gl.createBuffer()
 let mesh=[],count=0,camera,signature='',last,chosen=-1,plan=false,spin=0,stamp=0,dirty=true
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
 function valve(k){
  if(branch(k)!==2)return branch(k)
  if(last.event==='Supply in transit')return 0
  if(last.status==='Running · air in transit'&&(k===0||!last.offline.has('North')))return 1
  return 2
 }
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
  const inlet=last.offline.has('Intake')?hue[2]:hue[0]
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
    const a=i*pi/3+(run?spin*3:0)
    face(at(a,.09),at(a+.1,.53),at(a+.67,.48),at(a+.5,.11),white)
   }
   disc(-1.13,y,3.27,.125,.025,white,10)
   if(!run)continue
   for(let i=0;i<8;i++)box((i+spin%1)*1.85,y-.094,3.25,.32,.188,.02,white)
   for(let j=0;j<3;j++){
    if(last.zones[k*3+j].stopped)continue
    for(let n=0;n<2;n++){
     const z=2.67-(spin%1+n)*.88
     box(3+j*6-.05,y-1.69,z,.1,.1,.22,hue[branch(k)])
    }
   }
  }
  draw(rotors,upload(rotors,gl.DYNAMIC_DRAW))
 }
 const roomsUI=rooms.map(([id],i)=>{
  const button=document.createElement('button')
  button.className='roomMark'
  button.dataset.index=i
  button.innerHTML='<b>'+names[id]+'</b><span></span>'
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
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const clamp=(v,l,h)=>Math.min(h,Math.max(l,v))
 function pose(){
  const w=host.clientWidth,h=host.clientHeight
  if(!w||!h)return
  const dpr=Math.min(2.5,window.devicePixelRatio||1)
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  gl.viewport(0,0,canvas.width,canvas.height)
  const a=rad(+depth.value),b=rad(tilt)
  const c=Math.cos(a),s=Math.sin(a),r=Math.sin(b),q=Math.cos(b)
  const right=[c,s,0],up=[-r*s,r*c,q],back=[-q*s,q*c,-r]
  const center=[7.85,7.6,1.34]
  const u=dot(right,center),v=dot(up,center)
  const size=Math.min((w-12)/(20.7*c+15.55*Math.abs(s)),(h-15)/(r*(20.7*Math.abs(s)+15.55*c)+4*q))
  gl.uniform3fv(uniforms.rightAxis,right)
  gl.uniform3fv(uniforms.upAxis,up)
  gl.uniform3fv(uniforms.depthAxis,back)
  gl.uniform2f(uniforms.offset,u,v)
  gl.uniform2f(uniforms.scale,2*size/w,2*size/h)
  const project=p=>[w/2+(dot(p,right)-u)*size,h/2-(dot(p,up)-v)*size]
  camera=(x,y)=>{
   const px=(x-w/2)/size+u,py=((h/2-y)/size+v)/r
   return [c*px-s*py,s*px+c*py]
  }
  // Separate interactive labels in screen space at steep camera angles.
  for(let k=0;k<2;k++){
   const nodes=[drive[k],...roomsUI.slice(3*k,3*k+3)]
   const points=[project([-1.08,front(k)+1.98,.4]),...[3,9,15].map(x=>project([x,front(k)+.94,.1]))]
   const half=nodes.map(e=>e.offsetWidth/2)
   for(let j=0;j<4;j++){
    const low=j?points[j-1][0]+half[j-1]+5:1
    points[j][0]=Math.max(points[j][0],low+half[j])
   }
   for(let j=3;j>=0;j--){
    const high=j===3?w-1:points[j+1][0]-half[j+1]-5
    points[j][0]=Math.min(points[j][0],high-half[j])
    const dy=nodes[j].offsetHeight/2+1
    nodes[j].style.left=points[j][0]+'px'
    nodes[j].style.top=clamp(points[j][1],dy,h-dy)+'px'
   }
  }
  dirty=false
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function repaint(advancing=false){
  if(!last||plan||host.hidden||gl.isContextLost())return
  const next=[chosen,last.status,last.event,last.backup,...last.offline].join('|')
  const rebuild=next!==signature
  if(rebuild){build();signature=next}
  if(!dirty&&!rebuild&&(!advancing||reduced.matches))return
  if(dirty)pose()
  const now=performance.now()
  if(advancing&&!reduced.matches)spin+=Math.min(90,now-stamp)/680
  stamp=now
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  draw(shell,count);moving()
 }
 let tilt=48,drag=null
 const refresh=()=>{dirty=true;repaint()}
 const selectMode=value=>{
  plan=value
  host.hidden=plan;stage.toggleAttribute('hidden',!plan);el('camera').hidden=plan
  spare.setAttribute('aria-pressed',!plan);flat.setAttribute('aria-pressed',plan)
  refresh()
 }
 const title=T('급기 설비 모형 · 좌우로 회전','Supply model · drag to rotate','給気設備模型・ドラッグで回転')
 canvas.setAttribute('aria-label',title)
 spare.textContent='3D';flat.textContent=T('급기 도면','Diagram','系統図')
 el('homeView').textContent=T('시점 초기화','Reset view','視点を戻す')
 el('angle').textContent=T('회전','Rotate','回転')
 el('viewModes').hidden=false
 spare.onclick=()=>selectMode(false);flat.onclick=()=>selectMode(true)
 depth.oninput=refresh
 el('homeView').onclick=()=>{depth.value=-11;tilt=48;refresh()}
 canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  drag={x:e.clientX,y:e.clientY,yaw:+depth.value,tilt,id:e.pointerId,turned:false}
  canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(Math.abs(dx)+Math.abs(dy)<4&&!drag.turned)return
  drag.turned=true
  depth.value=Math.round(drag.yaw+dx*95/host.clientWidth)
  tilt=clamp(drag.tilt+dy*60/host.clientHeight,38,68)
  refresh()
 }
 canvas.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return
  if(!drag.turned&&camera){
   const rect=canvas.getBoundingClientRect()
   const [x,y]=camera(e.clientX-rect.left,e.clientY-rect.top)
   if(x>=0&&x<18&&(y>=0&&y<6||y>=9.2&&y<15.2))pick(Math.floor(x/6)+(y<6?3:0))
  }
  drag=null
 }
 canvas.onlostpointercapture=()=>{drag=null}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();plan=true;fallback()})
 new ResizeObserver(refresh).observe(host)
 selectMode(false)
 return (r,focus)=>{
  last=r;chosen=focus
  roomsUI.forEach((btn,i)=>{
   const zone=r.zones[i],color=zone.stopped?2:branch(i<3?0:1)
   const value=Math.round(zone.ppm)+' ppm'
   btn.dataset.air=color
   btn.setAttribute('aria-pressed',focus===i)
   btn.setAttribute('aria-label',names[zone.name]+' · '+states[color]+' · '+value)
   if(btn.lastChild.textContent!==value)btn.lastChild.textContent=value
  })
  drive.forEach((node,i)=>{
   node.dataset.air=valve(i)
   if(!node.textContent){node.textContent=i?names.South:names.North;dirty=true}
   node.title=states[valve(i)]
  })
  repaint(el('vent').classList.contains('playing'))
 }
}
