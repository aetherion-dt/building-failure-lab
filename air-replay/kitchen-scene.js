'use strict'

// The kitchen in 3D. One unit is one meter: 10 × 8 × 3 m holds the modelled 240 m³.
// Equipment positions are schematic. Green particles reach the hood, orange ones stay in the room.
function kitchenScene(host,T,controls){
 const canvas=host.querySelector('canvas'),tags=host.querySelector('.sceneTags')
 const steel=0x5b7689,dark=0x24404f,white=0xf6fbff,wall=0xe9f0f5,glass=0xb7dcef,wood=0xe2c39a,still=0xaebcc7
 const green=0x079b89,blue=0x337ae8,orange=0xe0662a,skin=0xe9bd9b,cloth=0x3d6c92
 const W=10,D=8,H=3,hoodX=1.7,hoodW=3.7,hoodY=3.1,hoodD=1.9,low=2.25,fan=[W,5.1,2.05],inlet=[0,5.1,.62]
 const pots=[[2.55,4.05],[3.55,4.05],[4.55,4.05]]
 const crew=[[2.3,2.35],[3.6,2.2],[4.9,2.4],[7,1.75],[8.4,1.75],[7,3.55],[8.5,3.55],[6.1,5.9]]
 const narrow=host.parentElement.clientWidth<520
 let state,cut=false
 const tag=(name,text='')=>{
  const node=document.createElement('span')
  node.className=name;node.innerHTML=text;tags.append(node)
  return node
 }
 const hood=tag('part hood','<b>'+T('후드','Hood','フード')+'</b><i></i>')
 const vent=tag('part fan','<b>'+T('환기팬','Room fan','換気扇')+'</b><i></i>')
 const reading=tag('part room','<b>'+T('8명이 마시는 공기','Air for 8 people','8人が吸う空気')+'</b><strong></strong>')
 const intake=tag('airNote',T('바깥 공기','Outdoor air','外気'))
 const beyond=tag('airNote faint',T('필터·배출 덕트는 모형 밖','Filter and duct not modelled','フィルター・排気はモデル外'))
 const cooking=()=>state.balance.emitted>0
 function build(){
  const {box,disc,plate,face}=stage
  const on=state.active,run=state.vent,hot=cooking()
  // Outdoor ground, slab and tiles
  box(-2.3,-.14,-.34,W+4.6,D+.28,.12,0xd8e9f2)
  box(-.14,-.14,-.22,W+.28,D+.28,.2,0x9fb4c4)
  box(0,0,-.03,W,D,.03,0xf2f6f9)
  for(let i=1;i<W;i++)box(i,.02,.001,.02,D-.04,.004,0xd3dfe7)
  for(let j=1;j<D;j++)box(.02,j,.001,W-.04,.02,.004,0xd3dfe7)
  // Back wall with windows, a cut wall on the left, a full wall behind the fan
  box(-.12,D,0,W+.24,.14,H,wall)
  for(let i=0;i<4;i++)box(.55+i*2.35,D-.03,1.35,1.9,.05,1.1,glass)
  box(-.12,-.1,0,.12,D+.1,1.05,wall)
  if(!cut)box(W,2.9,0,.12,D-2.9,H,wall);box(W,-.1,0,.12,3,1.05,wall)
  // Counter along the back wall
  box(.35,D-.75,0,W-1.6,.68,.88,0xcbd8e1);box(.3,D-.8,.88,W-1.5,.75,.06,white)
  box(W-1.1,D-.95,0,.95,.88,1.95,0xdde6ec);box(W-1.02,D-.98,.95,.79,.03,.03,steel)
  // Stove island, pots and burners
  box(1.85,3.35,0,3.4,1.4,.86,0xaebfca);box(1.78,3.28,.86,3.54,1.54,.07,steel)
  for(const [x,y] of pots){
   disc(x,y,.93,.36,.03,hot?orange:dark,18)
   disc(x,y,.94,.3,.24,dark,18);disc(x,y,1.18,.27,.02,hot?0xf3d2b8:0x5b7689,18)
  }
  // Work tables
  for(const [x,y,w,d] of [[6.2,2.2,3,.85]]){
   box(x,y,.8,w,d,.07,wood)
   for(const i of [.08,w-.16])for(const j of [.08,d-.16])box(x+i,y+j,0,.08,.08,.8,steel)
  }
  // Hood: lip, sloped canopy and the stub where the model ends
  const c=on?green:still,rim=on?0x067466:0x7f919e
  if(cut){
   // Remove the near face and leave the two side rails and rear lip.
   for(const x of [hoodX,hoodX+hoodW-.09])box(x,hoodY,low,.09,hoodD,.12,rim)
   box(hoodX,hoodY+hoodD-.09,low,hoodW,.09,.12,rim)
   for(const [x,y] of pots){
    disc(x,y,1.202,.26,.005,hot?0xffb552:steel,24)
    if(hot)disc(x,y,1.208,.18,.005,0xffefbd,24)
   }
   for(const [x,y] of crew)disc(x,y,.009,.34,.002,0xd5dfe8,20)
   for(const y of [4.32,5.84])box(W-.1,y,0,.12,.06,1.26,steel)
  }else box(hoodX,hoodY,low,hoodW,hoodD,.12,rim)
  const u=low+.12,a=[[hoodX,hoodY,u],[hoodX+hoodW,hoodY,u],[hoodX+hoodW,hoodY+hoodD,u],[hoodX,hoodY+hoodD,u]]
  const mx=hoodX+hoodW/2,my=hoodY+hoodD/2,n=.42
  const v=u+.48,b=[[mx-n,my-n,v],[mx+n,my-n,v],[mx+n,my+n,v],[mx-n,my+n,v]]
  for(let i=cut?1:0;i<4;i++)face(a[i],a[(i+1)%4],b[(i+1)%4],b[i],c,[.9,.74,.72,.97][i])
  box(mx-n,my-n,v,2*n,2*n,3.2-v,c)
  // Beyond the stub only an outline is drawn.
  for(let k=0;k<2;k++)for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]])box(mx+i*n-.03,my+j*n-.03,3.36+k*.46,.06,.06,.28,still)
  for(const [i,j,w,d] of [[-n,-n,2*n,.05],[-n,n-.05,2*n,.05],[-n,-n,.05,2*n],[n-.05,-n,.05,2*n]])box(mx+i,my+j,4.22,w,d,.05,still)
  // Fresh air louvre on the left wall
  box(-.17,inlet[1]-.62,.2,.2,1.24,.8,dark)
  for(let j=0;j<4;j++)box(-.21,inlet[1]-.58,.27+j*.19,.06,1.16,.08,white)
  // Fan in the right wall
  box(W-.1,fan[1]-.82,fan[2]-.82,.14,1.64,1.64,steel)
  plate(W-.12,fan[1],fan[2],.73,run?blue:0x90a2af);plate(W-.14,fan[1],fan[2],.62,dark)
  for(const [x,y] of crew){
   disc(x,y,0,.13,.62,dark,12,.17);disc(x,y,.62,.19,.46,cloth,12,.25);disc(x,y,1.08,.25,.12,cloth,12,.09)
   disc(x,y,1.2,.11,.09,skin,12,.16);disc(x,y,1.29,.16,.13,skin,12);disc(x,y,1.42,.165,.09,white,12);disc(x,y,1.51,.18,.1,white,12,.23);disc(x,y,1.61,.23,.08,white,12,.15)
  }
 }
 // Fixed directions keep each particle on its own path.
 const seed=(i,k)=>(.5+i*k)%1
 function moving(){
  const {rotor,dart,speck,train,phase}=stage
  const f=phase(),{balance:b,pm,active,vent:run}=state
  rotor(W-.17,fan[1],fan[2],run,run?white:still,1.02)
  if(run){
   train(-2.4,1.5,.98,x=>dart(x,inlet[1],.62,.66,.62,blue))
   train(7.5,9.6,.84,x=>dart(x,fan[1],fan[2],.54,.5,blue))
   train(W+.4,W+2.7,.98,x=>dart(x,fan[1],fan[2],.66,.62,blue))
  }
  // The room is well mixed, so dots fill it evenly. One dot is 5 µg/m³.
  const n=state.focus==='captured'?0:Math.min(320,Math.round(pm/DOT))
  for(let i=0;i<n;i++){
   const w=i*2.4+f*.35
   speck(.35+seed(i,.8191725)*9.3+.12*Math.sin(w),.3+seed(i,.6710436)*7.3+.12*Math.cos(w),.2+seed(i,.5497005)*2.6+.08*Math.sin(w*1.3),.08,orange)
  }
  // Parallel blue streamlines show exchange, never a particle count.
  if(cut&&run){
   const point=(u,lane)=>[.12+9.55*u,5.1+lane*(.22+1.1*Math.sin(Math.PI*u)),.62+1.43*u+.42*Math.sin(Math.PI*u)]
   for(const lane of [-1,0,1]){
    for(let i=0;i<48;i++){
     const a=point(i/48,lane),b=point((i+1)/48,lane)
     stage.face(a,b,[b[0],b[1],b[2]+.035],[a[0],a[1],a[2]+.035],0x72b6f5)
    }
    for(let i=0;i<4;i++)dart(...point(((i+f*.65)%4)/4,lane),.44,.32,blue)
   }
   // Mixed-room removal is independent of the current cooking source.
   if(b.carried>0&&state.focus!=='captured')for(let i=0;i<8;i++){
    const u=(f*.35+i/8)%1
    speck(7.25+5.25*u,5.1+.42*Math.cos(i*2),2.05+.26*Math.sin(i*2),.083,orange)
   }
  }
  if(!b.emitted)return
  // A ribbon of green markers converges on the hood and ends at the model boundary.
  if(active&&state.focus!=='room')for(let i=0;i<9;i++){
   const u=(f*.59+i/9)%1
   const y=cut?4.05:hoodY-.13+u*.58
   speck(hoodX+hoodW/2+(i%3-1)*(.96-.71*u),y,low+(cut?.94:.82)*u,.092,green)
  }
  // 48 marks share the release: 36 rise into the hood while it runs.
  for(let i=0;i<48;i++){
   const [x,y]=pots[i%3],u=(seed(i,.6180339)+f*.34)%1,side=seed(i,.7548777)*2-1,depth=seed(i,.5698403)*2-1
   const caught=active&&i%4!==0
   if(state.focus && state.focus!==(caught?'captured':'room'))continue
   // Tapered trails belong to release markers, not the room concentration dots.
   if(cut&&i%3===0)for(let k=1;k<=3;k++){
    const q=u-k*.045
    if(q<0)break
    const a=seed(i,.3819660)*2*Math.PI,r=q*q*2.3+.1
    if(caught)speck(x+side*.24,y+depth*.2,1.22+q*(low-1.2),.08-k*.017,green)
    else speck(x+side*.1+r*Math.cos(a),y+depth*.1+r*Math.sin(a)*.9,1.22+Math.sin(Math.min(1,q*1.5)*Math.PI/2)*(active?.75:1.05),.08-k*.017,orange)
   }
   if(caught)speck(x+side*.24,y+depth*.2,1.22+u*(low-1.2),.085,green)
   else{
    const a=seed(i,.3819660)*2*Math.PI,r=u*u*2.3+.1
    speck(x+side*.1+r*Math.cos(a),y+depth*.1+r*Math.sin(a)*.9,1.22+Math.sin(Math.min(1,u*1.5)*Math.PI/2)*(active?.75:1.05),.085,orange)
   }
  }
 }
 const stage=createStage({
  canvas,host,tags,build,moving,
  home:narrow?{distance:30,target:[4.95,3.9,1.3],pitch:27,minPitch:8,yaw:-24,span:[14.4,11],panLimit:6,perspective:true}
   :{distance:30,target:[5.2,3.9,.95],pitch:24,minPitch:8,yaw:-24,span:[16.4,9.1],panLimit:6,perspective:true},
  labels:()=>[
   {node:hood,at:[1.5,hoodY,2.75],beside:-1},{node:vent,at:[W+1.5,fan[1],3.5]},{node:reading,at:[8.1,-.5,-.55]},
   {node:intake,at:[-1.3,inlet[1]-1,.2]},{node:beyond,at:[mx0-.6,hoodY,4.05],beside:-1}
  ],
  active:()=>state.vent||state.balance.emitted>0||state.pm>8,
  lost:controls.lost
 })
 const mx0=hoodX+hoodW/2
 if(!stage)return null
 const strip=document.createElement('div')
 strip.id='flowCut'
 strip.translate=false
 strip.innerHTML='<button type="button" aria-pressed="false" aria-controls="spaceFrame" aria-describedby="cutReadout">'+T('흐름 단면','Flow cutaway','流れの断面')+'</button><div id="cutReadout"></div>'
 host.parentElement.append(strip)
 const toggle=strip.firstChild,readout=strip.lastChild
 const compare=document.createElement('div')
 compare.id='hoodPair'
 compare.translate=false
 const labels=[T('누적 포집','Captured to date','累積捕集'),T('실내 총량','Airborne now','室内総量')]
 compare.innerHTML=`<div><b></b><span>${labels[0]}</span><span>${labels[1]}</span></div>`+
  [true,false].map(on=>`<button type="button" data-hood="${on}"><b></b><span></span><span></span></button>`).join('')+
  '<small>'+T('같은 시각의 값입니다. 실내 총량에는 기존 입자도 포함됩니다. 행을 눌러 바꿔 보세요.','Same minute · Includes background air particles · Tap a row to switch','同じ時刻・室内総量は背景濃度分を含む・行を押して切替')+'</small>'
 host.parentElement.nextElementSibling.after(compare)
 const rows=[...compare.querySelectorAll('button')]
 rows.forEach((row,i)=>row.onclick=()=>{
  if(state.hood!==(i===0))document.getElementById('stHood').click()
 })
 function compareHoods(){
  compare.hidden=!cut
  if(!cut)return
  const {t,lag,release,hood,volume,hoodPM}=state
  const caught=routeMass(release,t,lag,true).captured/1000
  const indoor=hoodPM.map(pm=>pm*volume/1000)
  compare.querySelector('b').textContent=t+T('분',' min','分')+' · mg'
  rows.forEach((row,i)=>{
   const title=i?T('정지','Off','停止'):T('가동 +','On +','運転 +')+lag+T('분',' min','分')
   row.firstChild.textContent=title
   row.setAttribute('aria-pressed',String(hood===(i===0)))
   const values=[i?0:caught,indoor[i]]
   row.setAttribute('aria-label',title+' · '+values.map((v,j)=>labels[j]+' '+v.toFixed(1)+' mg').join(' · '))
   values.forEach((v,j)=>{
    const cell=row.children[j+1]
    cell.textContent=v.toFixed(1)
    // Each column uses its own fixed scale for the whole hour.
    const ceiling=release*25/1000+(j?Math.max(6,state.initialPM)*volume/1000:0)
    cell.style.setProperty('--share',100*v/ceiling+'%')
   })
  })
 }
 function updateCut(){
  compareHoods()
  const {captured,room,carried}=state.balance
  const rate=v=>Number((v/1000).toFixed(2))
  readout.textContent=cut?
   T('포집','Captured','捕集')+' '+rate(captured)+' · '+T('실내 유입','Into room','室内流入')+' '+rate(room)+' · '+
   (state.vent?T('환기 순배출','Net vent loss','換気純除去'):T('자연 환기 순배출','Passive loss','自然換気純除去'))+' '+rate(carried)+' mg/min':
   T('파란 화살표는 공기, 점은 입자입니다. 경로는 예시입니다.','Blue arrows show air, dots show particles. Paths are schematic.','青い矢印は空気、点は粒子です。経路は模式図です。')
  stage.update([state.active,state.vent,cooking(),state.focus,cut].join())
 }
 toggle.onclick=()=>{
  cut=!cut
  toggle.setAttribute('aria-pressed',String(cut))
  updateCut()
 }
 return {
  orbit:stage.orbit,show:stage.show,
  labels(){tags.hidden=!tags.hidden;stage.refresh();return !tags.hidden},
  draw(next){
   state=next
   const set=(node,text)=>{if(node.lastChild.textContent!==text){node.lastChild.textContent=text;stage.moved()}}
   set(hood,state.hoodText);set(vent,state.fanText);set(reading,'PM₂.₅ '+whole(state.pm)+' µg/m³')
   hood.dataset.state=state.active?'on':'off';vent.dataset.state=state.vent?'on':'off'
   intake.hidden=!state.vent
   updateCut()
  }
 }
}
