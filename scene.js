'use strict'

// Coordinates are in a schematic building frame. X runs along a branch,
// Y points north, Z is height. The model only supplies operating states.
function supplyScene(names, states, T, pick){
 const el=id=>document.getElementById(id)
 const canvas=el('ventModel'),host=el('modelFrame'),tags=el('labels')
 const stage=el('building')
 const spare=el('modelView'),flat=el('planView')
 const fallback=()=>{
  host.hidden=true;stage.removeAttribute('hidden');el('camera').hidden=true
  el('viewModes').hidden=true
 }
 fallback()
 let last,plant,chosen=-1,plan=false,fill=[1,1]
 const steel=0x45627c,night=0x19334a,glass=0xb7dcef,white=0xf6fbff,wood=0xebc48f,shadow=0xacc0d2
 // Moving air keeps its fan color. Still ducts are gray. Orange marks a stopped unit or people without supply.
 const hue=[0x079b89,0x337ae8,0xbccad5],alert=0xdd5a1c,person=0x3d6c92,leaving=0x5f7f96
 const front=k=>k?0:9.2,fanY=k=>front(k)+5.21,fanX=-1.13,spareY=9.83
 const running=state=>state==='on'||state==='moving'
 const source=k=>plant.ducts[k].source
 const assisting=()=>running(plant.spare)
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
 }
 function moving(){
  const spare=assisting(),drawing=spare||source(0)===0||source(1)===0
  if(drawing){
   train(-3.5,-.5,1.02,y=>head(fanX,y,.72,0,1,.74,1.12,hue[0]))
   const reach=source(0)===0?fanY(0)-.9:spare?spareY-.9:fanY(1)-.9
   train(.7,reach,1.15,y=>head(fanX,y,.6,0,1,.5,.44,white))
  }
  for(let k=0;k<2;k++){
   const fy=fanY(k),on=source(k)!==2
   if(plant.fans[k]!=='failed')rotor(fanX,fy,3.27,running(plant.fans[k]),white)
   if(spare&&plant.target===k)train(spareY+(k?-.6:.6),fy+(k?.5:-.5),1,y=>head(-.25,y,3.22,0,k?-1:1,.46,.28,white))
   const advance=fill[k]
   if(on&&advance>0){
    train(.1,15*advance,1.3,x=>head(x,fy,3.24,1,0,.56,.36,white))
    if(advance<1)disc(15*advance,fy,3.25,.25,.08,white,10)
   }
   for(let j=0;j<3;j++){
    if(last.zones[k*3+j].stopped)continue
    const x=3+j*6,y=front(k)
    train(2.62,.86,.62,z=>falling(x,y+3.2,z,.46,.56,hue[source(k)]))
    // Equal volumes leave a supplied room.
    train(y+1.5,y-(k?1.9:1),.85,v=>chevron(x+2.25,v,.09,.42,.95,.2,leaving))
   }
  }
  if(plant.spare!=='failed')rotor(fanX,spareY,spareHeight+.35,spare,white)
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
 const upright=host.parentElement.clientWidth<520
 const initialDistance=44
 // The narrow frame is nearly square, so it looks further down into the rooms.
 const anchors=[
  ...rooms.map((_,i)=>[(i%3)*6+2.35,front(i<3?0:1)+.75,.25]),
  ...[fanY(0),fanY(1),spareY].map(y=>upright?[fanX-.8,y-1.35,.4]:[fanX-2.7,y,y===spareY?1.6:2.2]),
  [fanX+1,-2.2,0],[17.6,-2.2,0]
 ]
 const surface=createStage({
  canvas,host,tags,build,moving,
  home:{distance:initialDistance,target:upright?[8.1,7.4,.1]:[8.2,6.45,.12],pitch:upright?60:47,yaw:upright?-7:-11,span:upright?[23.6,20]:[24,17.8],panLimit:10,perspective:true},
  tap(p){
   if(!p)return
   const [x,y]=p
   if(x>=0&&x<18&&(y>=0&&y<6||y>=9.2&&y<15.2))pick(Math.floor(x/6)+(y<6?3:0))
  },
  labels:()=>[...roomsUI,...drive,...airNotes].map((node,i)=>({node,at:anchors[i],beside:node===airNotes[0]?1:0})),
  posed({distance,perspective}){
   el('zoomLevel').hidden=Math.abs(distance-initialDistance)<.02
   el('zoomLevel').textContent=Math.round(100*initialDistance/distance)+'%'
   el('projection').value=perspective?'perspective':'orthographic'
  },
  active:()=>plant.ducts.some(d=>d.source!==2),
  lost(){plan=true;fallback()}
 })
 if(!surface)return ()=>{}
 const {orbit,refresh,face,box,disc,head,falling,chevron,cross,rotor,train}=surface
 const selectMode=value=>{
  plan=value
  host.hidden=plan;stage.toggleAttribute('hidden',!plan);el('camera').hidden=plan
  spare.setAttribute('aria-pressed',!plan);flat.setAttribute('aria-pressed',plan)
  surface.show(!plan)
 }
 const title=T('환기 설비 모형','Supply model','給気設備模型')
 canvas.setAttribute('aria-label',title)
 host.setAttribute('aria-label',title)
 spare.textContent='3D';flat.textContent=T('환기 도면','Diagram','系統図')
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
 el('touchHelp').textContent=T('옆으로 밀어 회전 · 두 손가락으로 이동·확대 · 방을 눌러 비교','Swipe across to orbit · Pinch to zoom · Tap a room','横ドラッグで回転・2本指で移動と拡大・部屋で比較')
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
 selectMode(false)

 const fanNames=[names.North+T(' 팬',' fan','ファン'),names.South+T(' 팬',' fan','ファン'),T('예비 팬','Spare fan','予備機')]
 return (r,equipment,focus,advance=[1,1])=>{
  fill=advance
  last=r;plant=equipment;chosen=focus
  roomsUI.forEach((btn,i)=>{
   const zone=r.zones[i],air=zone.stopped?2:source(i<3?0:1)
   const value=Math.round(zone.ppm)+' ppm'
   btn.dataset.air=air
   btn.classList.toggle('affected',zone.stopped&&zone.people>0)
   btn.setAttribute('aria-pressed',focus===i)
   btn.setAttribute('aria-label',names[zone.name]+' · '+zone.people+T('명',' people','人')+' · '+(zone.stopped?T('공기 끊김','no supply','給気停止'):T('공기 들어옴','supplied','給気中'))+' · CO₂ '+value)
   if(btn.lastChild.textContent!==value)btn.lastChild.textContent=value
  })
  drive.forEach((node,i)=>{
   const state=i<2?plant.fans[i]:plant.spare
   if(node.dataset.state===state)return
   node.dataset.state=state
   node.firstChild.textContent=fanNames[i]
   node.lastChild.textContent=i===2&&state==='failed'?states.noStart:states[state]
   surface.moved()
  })
  // The leaving-air note follows the nearest branch that still exchanges air.
  const near=r.zones.slice(3).some(z=>!z.stopped),exit=near?[17.6,-2.2,0]:[19.9,8.2,0]
  if(anchors.at(-1)[1]!==exit[1]){anchors[anchors.length-1]=exit;surface.moved()}
  airNotes[1].hidden=r.zones.every(z=>z.stopped)
  surface.update([chosen,JSON.stringify(plant),...r.offline].join('|'))
 }
}
