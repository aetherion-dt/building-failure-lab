'use strict'

// A finger that moves up or down scrolls the page (touch-action: pan-y). Hold such moves back until the finger goes
// sideways, so that scrolling past the drawing does not tilt it.
function letPageScroll(surface){
 let first=null
 surface.addEventListener('pointerdown',e=>{first=e.pointerType==='touch'&&!first?e:null},true)
 surface.addEventListener('pointermove',e=>{
  if(e.pointerId!==first?.pointerId)return
  if(Math.abs(e.clientX-first.clientX)>Math.abs(e.clientY-first.clientY))first=null
  else e.stopImmediatePropagation()
 },true)
 for(const end of ['pointerup','pointercancel'])surface.addEventListener(end,()=>{first=null},true)
}

// Depth-tested drawing surface shared by the building and the kitchen.
// Coordinates are schematic. X runs right, Y runs away from the viewer, Z is height.
// The caller supplies three callbacks: build() for fixed parts, moving() for air and
// rotors, and labels() for text tags that follow points in the scene.
function createStage({canvas,host,tags,home,tap,build,moving,labels,posed,lost,active}){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:false,depth:true})
 if(!gl)return null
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
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))return null
  gl.attachShader(program,shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null
 gl.useProgram(program)
 gl.enable(gl.DEPTH_TEST)
 const uniforms={}
 for(const key of ['rightAxis','upAxis','depthAxis','pivot','scale','rangeToTarget','perspective'])uniforms[key]=gl.getUniformLocation(program,key)
 const pos=gl.getAttribLocation(program,'position'),tint=gl.getAttribLocation(program,'color')
 gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(tint)
 const fixed=gl.createBuffer(),animated=gl.createBuffer()
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let mesh=[],count=0,signature=null,spin=0,stamp=0,dirty=true,shown=true,visible=true,animation
 let right=[1,0,0],up=[0,0,1]
 const colors=new Map(),pi=Math.PI

 // Solids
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
 // A cylinder, or a cone frustum when the top radius differs.
 function disc(x,y,z,r,h,c,n=16,top=r){
  const pt=(a,k)=>{const q=k?top:r;return [x+q*Math.cos(a),y+q*Math.sin(a),z+k]}
  for(let i=0;i<n;i++){
   const a=2*pi*i/n,b=a+2*pi/n
   face(pt(a,0),pt(b,0),pt(b,h),pt(a,h),c,.8+.1*Math.cos(a)-.08*Math.sin(a))
   face(pt(a,h),pt(b,h),[x,y,z+h],[x,y,z+h],c)
  }
 }
 // A round plate on a wall that faces along X.
 function plate(x,y,z,r,c,n=28){
  const pt=a=>[x,y+r*Math.cos(a),z+r*Math.sin(a)]
  for(let i=0;i<n;i++)face(pt(2*pi*i/n),pt(2*pi*(i+1)/n),[x,y,z],[x,y,z],c)
 }

 // Air: notched arrowheads on a horizontal plane, or falling in a vertical plane.
 function head(x,y,z,dx,dy,l,w,c){
  const u=-dy*w/2,v=dx*w/2,at=(k,s)=>[x+dx*l*k+u*s,y+dy*l*k+v*s,z]
  face(at(.5,0),at(-.5,1),at(-.26,0),at(-.5,-1),c)
 }
 // Two crossed heads stay readable from every angle.
 function dart(x,y,z,l,w,c){
  head(x,y,z,1,0,l,w,c)
  face([x+l/2,y,z],[x-l/2,y,z+w/2],[x-l*.26,y,z],[x-l/2,y,z-w/2],c,.9)
 }
 function falling(x,y,z,l,w,c){
  face([x,y,z-l/2],[x-w/2,y,z+l/2],[x,y,z+l*.26],[x+w/2,y,z+l/2],c)
 }
 // An open chevron marks leaving air.
 function chevron(x,y,z,l,w,t,c){
  for(const s of [-1,1])face([x,y-l/2,z],[x+s*w/2,y+l/2,z],[x+s*w/2,y+l/2+t,z],[x,y-l/2+t,z],c)
 }
 function cross(x,y,z,r,t,c,upright=false){
  for(const s of [-1,1]){
   const corner=(a,b)=>{const u=(a*r-s*b*t)*Math.SQRT1_2,v=(s*a*r+b*t)*Math.SQRT1_2;return upright?[x+u,y,z+v]:[x+u,y+v,z]}
   face(corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1),c)
  }
 }
 // A small hexagon that always faces the viewer.
 function speck(x,y,z,r,c){
  const at=a=>{const u=r*Math.cos(a),v=r*Math.sin(a);return [x+right[0]*u+up[0]*v,y+right[1]*u+up[1]*v,z+right[2]*u+up[2]*v]}
  const p=[0,1,2,3,4,5].map(i=>at(i*pi/3))
  face(p[0],p[1],p[2],p[3],c);face(p[0],p[3],p[4],p[5],c)
 }
 // Blades lie flat, or on a wall that faces along X.
 function rotor(x,y,z,turning,c,wall=0){
  const k=wall||1
  const at=(a,r)=>wall?[x,y+k*r*Math.cos(a),z+k*r*Math.sin(a)]:[x+r*Math.cos(a),y+r*Math.sin(a),z]
  for(let i=0;i<6;i++){
   const a=i*pi/3+(turning?spin*3.9:0)
   face(at(a,.09),at(a+.1,.53),at(a+.67,.48),at(a+.5,.11),c)
  }
  if(wall)plate(x-.02,y,z,.13*k,c,12)
  else disc(x,y,z,.125,.025,c,10)
 }
 // Marks repeat along a straight run and advance with the clock.
 function train(from,to,step,paint){
  const length=Math.abs(to-from),n=Math.max(1,Math.round(length/step)),s=Math.sign(to-from)
  for(let i=0;i<n;i++)paint(from+s*length*((i+spin*.62)%n)/n)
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
 function refresh(){dirty=true;repaint()}
 letPageScroll(host)
 const orbit=createOrbit(host,home,refresh,tap)
 function pose(){
  const view=orbit.view()
  const {w,h,target,forward,perspective,distance,project,lens}=view
  if(!w||!h)return
  right=view.right;up=view.up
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
  posed?.(view)
  if(!tags.hidden)placeLabels(project,w,h)
  dirty=false
 }
 // Place each label near its projected anchor, irrespective of viewing order.
 function placeLabels(project,w,h){
  const placed=[]
  const bounds=(n,l,u)=>Math.min(u,Math.max(n,l))
  for(const {node,at,beside} of labels()){
   const a=node.offsetWidth/2,b=node.offsetHeight/2
   if(!a)continue
   let [x,y,d]=project(at)
   if(beside)x+=beside*a // the text starts or ends at the anchor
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
  if(signature===null||!shown||host.hidden||gl.isContextLost())return
  if(dirty)pose()
  const now=performance.now()
  if(advancing)spin+=Math.min(72,now-stamp)/900
  stamp=now
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  draw(fixed,count)
  mesh=[];moving();draw(animated,upload(animated,gl.DYNAMIC_DRAW))
 }
 const running=()=>signature!==null&&shown&&visible&&!document.hidden&&!reduced.matches&&active()
 function animate(){
  animation=null
  if(!running())return
  if(performance.now()-stamp>=29)repaint(true)
  animation=requestAnimationFrame(animate)
 }
 function wake(){if(!animation&&running())animation=requestAnimationFrame(animate)}
 // Rebuild fixed parts only when their description changes.
 function update(key){
  if(key!==signature&&!gl.isContextLost()){
   signature=key;mesh=[];build()
   count=upload(fixed,gl.STATIC_DRAW)
  }
  repaint();wake()
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();shown=false;lost()})
 new ResizeObserver(refresh).observe(host)
 new IntersectionObserver(rows=>{visible=rows[0].isIntersecting;wake()}).observe(host)
 document.addEventListener('visibilitychange',wake)
 reduced.addEventListener('change',wake)
 return {orbit,refresh,update,face,box,disc,plate,head,dart,falling,chevron,cross,speck,rotor,train,
  phase:()=>spin,
  show(on){shown=on;if(on)refresh();wake()},
  moved(){dirty=true}}
}
