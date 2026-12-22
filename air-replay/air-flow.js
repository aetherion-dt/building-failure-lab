// A source balance and an air exchange diagram. Paths illustrate routes, not trajectories.
function sourceBalance(release,ach,source,active,vent){
 const emitted=source?release:0
 const captured=active?emitted*.75:0
 return {emitted,captured,room:emitted-captured,exchange:vent?ach:.3}
}
if(typeof module!=='undefined')module.exports={sourceBalance}
if(typeof window!=='undefined')window.installAirFlow=function(canvas,seek){
 const c=canvas.getContext('2d')
 const lang=window.labLocale?.lang||new URLSearchParams(location.search).get('lang')||document.documentElement.lang
 const tr=(ko,en,ja)=>lang==='ko'?ko:lang==='ja'?ja:en
 const fmt=v=>(v/1000).toLocaleString(lang,{maximumFractionDigits:3})
 const note=document.createElement('div')
 note.id='airPath'
 note.lang=lang
 note.translate=false
 note.hidden=true
 note.innerHTML=`<div class="flowStats"><span></span><span></span><span></span></div>
 <div class="flowCaption"></div>`
 canvas.after(note)
 const stats=note.querySelectorAll('span'),caption=note.lastElementChild
 const put=(e,s)=>{if(e.textContent!==s)e.textContent=s}
 const min=tr('분',' min','分')
 const hoodName=tr('후드','Hood','フード')
 const fanName=tr('환기팬','Room fan','換気扇')
 const running=tr('가동','On','運転'),off=tr('정지','Off','停止')
 const gap=tr('후드 뒤 필터·배출 경로는 시뮬레이션에 포함되지 않습니다.',
  'The model stops at the hood. Filter and discharge paths are unspecified.',
  'フード以降のろ過と排出経路はモデルの対象外です。')
 const text=(s,x,y,size,fill,align='center',max=510,bold=650)=>{
   c.fillStyle=fill;c.font=bold+' '+size+'px system-ui';c.textAlign=align;c.fillText(s,x,y,max)
 }
 function box(x,y,w,h,color,r=0){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()
 }
 function dot(x,y,r,color){c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill()}
 function stroke(points,color,width,dash=[]){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
  c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([])
 }
 function arrow(x,y,angle,color,size=6){
  c.save();c.translate(x,y);c.rotate(angle)
  c.beginPath();c.moveTo(-size,-size*.72);c.lineTo(size*.38,0);c.lineTo(-size,size*.72)
  c.closePath();c.fillStyle=color;c.fill();c.restore()
 }
 function route(points,color,f,amount,duration){
  const at=u=>{
   const s=Math.max(0,Math.min(.99999,u))*(points.length-1),i=Math.floor(s)
   return points[i].map((v,j)=>v+(points[i+1][j]-v)*(s-i))
  }
  c.save();c.globalAlpha=.48;stroke(points,color,2,[4,4]);c.restore()
  const a=at(.94),b=at(1)
  arrow(...b,Math.atan2(b[1]-a[1],b[0]-a[0]),color,8)
  for(let i=0;i<amount;i++)dot(...at((i/amount+f/duration)%1),3.1,color)
 }
 function show(flat){
  note.hidden=!flat
  canvas.classList.toggle('flowView',flat)
  const height=flat?374:306
  if(canvas.height!==height*2){canvas.height=height*2;c.setTransform(2,0,0,2,0,0)}
 }
 canvas.addEventListener('click',e=>{
  if(note.hidden)return
  const b=canvas.getBoundingClientRect(),x=520*(e.clientX-b.left)/b.width,y=374*(e.clientY-b.top)/b.height
  if(y>=256&&x>=26&&x<=508)seek(Math.max(0,Math.min(60,Math.round((x-42)/7.65))))
 })
 function draw({q,p,t,active,vent,place,lag,source,hood},f){
  const night=document.documentElement.dataset.theme==='dark'
  const [,,rate,ach]=presets[place]
  const {emitted,captured,room,exchange}=sourceBalance(rate,ach,source,active,vent)
  const pending=hood&&!active&&10+lag>t
  const phase=pending?tr((10+lag-t)+'분 뒤', 'in '+(10+lag-t)+'m',(10+lag-t)+'分後'):active?running:off
  const ink=night?'#e2eff8':'#1a3648',muted=night?'#aac2d3':'#4e6977',paper=night?'#132638':'#f7fafb'
  const teal=night?'#54dcc0':'#007766',orange=night?'#ffa96c':'#bb4b13',blue=night?'#80c6ff':'#125fa9'
  const panel=night?'#20394b':'#e9f1f4',duct=night?'#304d5e':'#cddde3'
  const unit=' mg/min'
  const a=tr('발생','Source','発生')+' '+fmt(emitted)
  const b=tr('포집','Captured','捕集')+' '+fmt(captured)
  const d=tr('실내 유입','To room','室内へ')+' '+fmt(room)
  put(stats[0],a);put(stats[1],b);put(stats[2],d)
  const context=source?
   (active?tr('발생량의 75%를 후드가 포집하고 25%가 실내로 퍼집니다.','The hood captures 75% of emissions. The other 25% enters the room.','発生量の75%をフードが捕集し、25%が室内に広がります。'):
    tr('후드가 멈춰 발생량 전부가 실내로 퍼집니다.','The hood is off. All emissions enter the room.','フード停止中は全量が室内に広がります。')):
    t<10?tr('10분부터 입자가 발생합니다.','Emissions start at minute 10.','10分から粒子が発生します。'):
     tr('35분에 발생이 끝났습니다. 실내에 남은 입자를 확인하세요.','Emissions ended at minute 35. Residual particles can remain.','35分で発生が終了し、室内に残った粒子が減っていきます。')
  const status=tr('실내 공기 교환 ','Air exchange ','換気回数 ')+exchange+tr('회/시간.',' /h.','回/時。')
  const explanation=context+' '+status+' '+gap
  put(caption,explanation)
  const aria=[t+min,hoodName+' '+phase,fanName+' '+(vent?running:off),a+unit,b+unit,d+unit,explanation].join(' · ')
  if(note.dataset.description!==aria){note.dataset.description=aria;canvas.setAttribute('aria-label',aria)}
  c.save();c.lineJoin='round';c.lineCap='round'
  box(0,0,520,374,paper)
  box(9,40,502,180,panel,10)
  const hoodColor=active?teal:muted
  text(hoodName+' · '+phase,18,26,17,hoodColor,'left',155)
  text(tr('실내 확산','Into room','室内拡散'),260,26,16,orange,'center',127)
  text(fanName+' · '+(vent?running:off),503,26,17,vent?blue:muted,'right',163)
  // Hood plenum ends at the source-capture boundary.
  box(77,40,42,46,duct)
  box(80,41,36,42,active?(night?'#135951':'#acded4'):'#a3b6bb')
  c.beginPath();c.moveTo(74,74);c.lineTo(122,74);c.lineTo(164,96);c.lineTo(32,96);c.closePath()
  c.fillStyle=hoodColor;c.fill()
  box(29,94,138,10,ink,3)
  for(let j=0;j<12;j++)box(37+10.6*j,98,7,2,active?'#75ffe0':duct,1)
  if(active)route([[98,90],[98,70],[98,50]],night?'#abffe8':'#005249',f,source?3:0,1.1)
  const kitchen=place==='School kitchen'
  box(22,186,152,9,muted,3)
  box(29,195,138,25,duct,2)
  box(54,178,88,8,ink,3)
  if(kitchen){
   box(65,156,66,23,ink,7);box(65,156,66,4,muted,2)
   box(53,160,13,5,muted,2);box(130,160,13,5,muted,2)
   if(source)box(68,179,60,4,orange,2)
  }else{
   box(72,153,52,25,muted,4)
   for(let j=0;j<5;j++)box(78+j*9,157,4,12,ink,1)
  }
  text(kitchen?tr('조리대','Cooktop','調理台'):tr('발생원','Source','発生源'),98,214,16,ink,'center',130)
  if(active)for(let j=-1;j<=1;j++)route([[98+j*17,151],[98+j*22,132],[98+j*28,110]],teal,f+j*.18+1,source?3:0,1.45)
  if(source){
   const spill=[[121,151],[149,135],[177,121],[211,116],[243,120],[273,130]]
   route(spill,orange,f,active?3:11,2.7)
  }
  const qty=Math.max(0,q[t].pm-6)
  const count=Math.min(62,Math.ceil(qty*.115))
  c.save();c.globalAlpha=.72
  for(let i=0;i<count;i++){
   const u=200+(i*61%142),v=132+(i*29%58)
   dot(u+Math.sin(f*.75+i)*8,v+Math.cos(f*.87+i)*6,2+(i%3)*.35,orange)
  }
  c.restore()
  if(source){
   text((active?'25%':'100%')+' →',241,98,21,orange,'center',115,800)
   if(active)text('75%',98,89,15,night?'#073b34':'white','center',66,800)
  }else text(t<10?tr('발생 전','Not started','発生前'):tr('발생 종료','Source off','発生終了'),247,98,16,muted,'center',130)
  text('PM₂.₅  '+q[t].pm.toFixed(1)+' µg/m³',276,213,16,ink,'center',193)
  // The wall fan shows room exchange only. It has no connection to the hood duct.
  box(382,76,66,77,duct,8);box(440,98,68,31,duct,3)
  if(vent){
   route([[306,142],[328,130],[354,118],[384,114]],blue,f,qty>0?4:0,2.1)
   route([[439,114],[469,114],[501,114]],blue,f,qty>0?3:0,1.6)
  }
  dot(414,114,32,ink);dot(414,114,28,paper)
  c.save();c.translate(414,114)
  if(vent)c.rotate(f*2.95)
  for(let i=0;i<5;i++){
   c.rotate(2*Math.PI/5);c.beginPath();c.moveTo(-3,0);c.bezierCurveTo(-17,-10,-10,-27,4,-24);c.quadraticCurveTo(16,-21,3,0);c.fillStyle=vent?blue:muted;c.fill()
  }
  c.restore();dot(414,114,6,ink);dot(414,114,3,paper)
  text(vent?tr('실외 배기','Exhaust','屋外排気'):tr('자연 교환만','Passive only','自然換気のみ'),437,69,16,vent?blue:muted,'center',134)
  if(vent)route([[494,173],[437,173],[375,173]],blue,f,0,1)
  text(vent?tr('외기 유입','Fresh air','外気取入'):exchange+tr('회/시간',' /h','回/時'),436,202,16,vent?blue:muted,'center',128)
  text(tr('즉시 가동','Immediate','即時運転'),26,246,15,teal,'left',126)
  text(tr('선택 조건','Selected','選択条件'),160,246,15,orange,'left',112)
  text(t+min+'  /  60'+min,501,246,16,ink,'right',209)
  const max=Math.max(...q.map(a=>a.pm),...p.map(a=>a.pm),1)
  const x=i=>42+i*7.65,y=n=>339-69*n/max
  box(x(10),260,x(35)-x(10),79,night?'#392f2e':'#f9eadb',2)
  for(let i of [0,.5,1])stroke([[42,y(max*i)],[501,y(max*i)]],duct,1)
  text(Math.round(max),36,275,13,muted,'right',34)
  text('0',36,340,13,muted,'right')
  for(const [arr,col] of [[q,orange],[p,teal]]){
   stroke(arr.map((v,i)=>[x(i),y(v.pm)]),col,2.6,arr===p?[5,4]:[])
   dot(x(t),y(arr[t].pm),4.6,col)
  }
  stroke([[x(t),257],[x(t),342]],ink,1.5)
  for(const i of [0,10,20,35,45,60])text(i+'′',x(i),362,15,muted)
  c.restore()
 }
 return {show,draw}
}
