// Where particles go in one minute, in µg. The room is well mixed. It trades equal volumes with
// outdoor air, so `carried` is the net loss relative to the outdoor level.
function sourceBalance(release,ach,source,active,vent,excess=0,volume=0){
 const emitted=source?release:0
 const captured=active?emitted*.75:0
 const exchange=vent?ach:.3
 const room=emitted-captured
 const carried=excess*volume*exchange/60,settled=excess*volume*.01
 return {emitted,captured,room,exchange,carried,settled,net:room-carried-settled}
}
function routeMass(release,t,lag,hood){
 const elapsed=Math.max(0,Math.min(t,35)-10)
 const captured=sourceBalance(release,0,true,hood,false).captured*Math.max(0,elapsed-lag)
 return {captured,room:release*elapsed-captured}
}
// Follow only newly emitted mass (µg). The linear background response cancels.
function cookingLedger(release,ach,t,lag,hood,vent){
 if(!Number.isFinite(release)||release<0||!Number.isFinite(ach)||ach<0||
    !Number.isInteger(t)||t<0||t>60||!Number.isInteger(lag)||lag<0||lag>25||
    typeof hood!=='boolean'||typeof vent!=='boolean')throw RangeError('Invalid cooking scenario')
 const {captured,room}=routeMass(release,t,lag,hood)
 const exchange=(vent?ach:.3)/60,loss=exchange+.01
 let airborne=0
 for(let i=10;i<t;i++){
  const input=sourceBalance(release,ach,i<35,hood&&i>=10+lag,vent).room
  airborne+=(input-loss*airborne)*(-Math.expm1(-loss))/loss
 }
 const removed=room-airborne
 return {emitted:room+captured,captured,airborne,exhaust:removed*exchange/loss,settled:removed*.01/loss}
}
// First maximum of cumulative room entry, not the peak concentration.
function entryGap(release,lag){
 if(!Number.isFinite(release)||release<=0||!Number.isInteger(lag)||lag<1||lag>25)return null
 let best=null
 for(let minute=10;minute<=35;minute++){
  const gap=routeMass(release,minute,lag,true).room-routeMass(release,minute,0,true).room
  if(gap>0&&(!best||gap>best.gap))best={minute,gap}
 }
 return best
}
if(typeof module!=='undefined')module.exports={sourceBalance,routeMass,cookingLedger,entryGap}

// A kitchen cut from floor to roof. Green is captured by the hood, orange spreads through the room,
// blue is ventilation air. Dashed gray marks equipment that the model leaves out.
// Ribbon widths follow the release. One dot in the room stands for DOT µg/m³.
const DOT=5
const whole=v=>Math.round(v).toLocaleString('en')
function kitchenSection(svg,T){
 const $=id=>svg.querySelector('#'+id)
 // The text factor grows as the drawing shrinks, so labels stay at 12 screen pixels or more.
 const wide=f=>({f,W:800,H:396,left:92,right:708,roof:56,floor:360,cook:[182,164,296],pot:[84,34],hood:[180,172,134,72],stub:46,
  ribbon:44,crowd:[430,32,2.35],fan:[118,30],inlet:[306,30],tag:[494,70,168],turn:248,reach:480,
  quiet:(mid,mouth)=>[[mid-124,mouth+22,mid-24,mouth+66],[402,176,596,216],[590,92,680,142],[mid-112,100,mid-26,130],[96,250,140,340]]})
 const slim=f=>({slim:true,f,W:356,H:292+14*f,left:30,right:306,roof:38,floor:272,cook:[92,84,218],pot:[50,22],hood:[100,132,104,42],stub:26,
  ribbon:26,crowd:[182,15,1.3],fan:[128,17],inlet:[236,17],tag:[236,48,122],turn:194,reach:236,
  quiet:(mid,mouth)=>[[mid-54,mouth+22,mid-14,mouth+44],[164,152,250,172],[mid-96,68,mid-14,98],[30,196,88,256]]})
 // A standing cook, 32 units tall
 const person='<circle cy="-23.4" r="3.6"/><path d="M-5.6-15.6a3 3 0 0 1 3-3h5.2a3 3 0 0 1 3 3V-8.4a1.3 1.3 0 0 1-2.6 0V-14.6h-.5V-1.5a1.5 1.5 0 0 1-3 0V-8.2h-1V-1.5a1.5 1.5 0 0 1-3 0V-14.6h-.5V-8.4a1.3 1.3 0 0 1-2.6 0Z"/><path class="cap" d="M-2.9-25.4v-2.4a2.6 2.6 0 0 1 .4-4.3a3.7 2.4 0 0 1 5 0a2.6 2.6 0 0 1 .4 4.3v2.4z"/>'
 const blades=r=>Array.from({length:5},(_,i)=>`<path transform="rotate(${72*i}) scale(${r/21})" d="M-2 0C-13-12-11-18-1-18Q4-18 1-11L2 0Z"/>`).join('')
 let L,built,shown=0
 const text=(x,y,s,kind,anchor='middle',size=13,id='')=>`<text x="${x}" y="${y}" class="${kind}" text-anchor="${anchor}" font-size="${size*L.f}"${id?` id="${id}"`:''}>${s}</text>`
 // Round marks travel along a path. Their number across the ribbon follows its width.
 function stream(id,d,kind,tip){
  return `<g class="stream ${kind}" id="${id}"><path class="band" d="${d}"/>${[0,1,2].map(i=>`<path class="marks" d="${d}" style="animation-delay:${-.37*i}s"/>`).join('')}
   <path class="tip" d="M-9 7L0-9L9 7L0 3Z" transform="${tip}"/></g>`
 }
 function build(narrow,f){
  L=(narrow?slim:wide)(f)
  const large=!L.slim
  svg.setAttribute('viewBox',`0 0 ${L.W} ${L.H}`)
  svg.classList.toggle('slim',!large)
  const [cx,cw,top]=L.cook,mid=cx+cw/2,[potW,potH]=L.pot,[hoodW,mouth,neck,neckW]=L.hood
  const [fanY,r]=L.fan,[inY,inH]=L.inlet,[px,pitch,scale]=L.crowd
  // Low-discrepancy positions keep each dot in place while the count changes.
  // Dots stay clear of parts, so every one of them can be seen. Those near labels come last.
  const tagW=L.tag[2]*f/2,edge=large?10:7
  const solid=[[mid-L.stub/2,L.roof,mid+L.stub/2,neck],[mid-hoodW/2,neck,mid+hoodW/2,mouth+6],[mid-potW/2,mouth,mid+potW/2,top],[cx,top-5,cx+cw,L.floor],
   [L.tag[0]-tagW,L.tag[1],L.tag[0]+tagW,L.tag[1]+(large?56:44)*f],[px-4,L.floor-(large?48:26),px+8*pitch+4,L.floor]],labels=L.quiet(mid,mouth)
  const dots=[],late=[]
  for(let i=0;dots.length+late.length<320;i++){
   const x=L.left+10+(.5+i*.7548777)%1*(L.right-L.left-20),y=L.roof+10+(.5+i*.5698403)%1*(L.floor-L.roof-20)
   const near=list=>list.some(([a,b,c,d])=>x>a-edge&&x<c+edge&&y>b-edge&&y<d+edge)
   if(!near(solid))(near(labels)?late:dots).push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${large?3.1:2.3}"/>`)
  }
  dots.push(...late)
  const lane=large?1:.62
  svg.innerHTML=`<rect class="outside" x="-400" y="-200" width="${L.W+800}" height="${L.H+400}"/>
   <rect class="ground" x="-400" y="${L.floor}" width="${L.W+800}" height="400"/>
   <rect class="inside" x="${L.left}" y="${L.roof}" width="${L.right-L.left}" height="${L.floor-L.roof}"/>
   <g id="cloud">${[0,1,2,3].map(k=>`<g class="drift d${k}">${dots.filter((_,i)=>i%4===k).join('')}</g>`).join('')}</g>
   <g class="omitted"><path d="M${mid-L.stub/2} ${L.roof}V${large?8:5}M${mid+L.stub/2} ${L.roof}V${large?8:5}M${mid-L.stub/2} ${large?24:18}H${mid+L.stub/2}M${mid-L.stub/2} ${large?36:27}H${mid+L.stub/2}"/>
    ${text(mid+L.stub/2+(large?14:8),large?34:23,large?T('필터·배출 덕트는 모형에 없음','Filter and discharge duct are not modelled','フィルターと排気ダクトはモデル外'):T('필터·배출 덕트는 모형 밖','Filter and duct omitted','フィルター・排気は省略'),'faint','start')}</g>
   <path class="shell" d="M${L.left} ${L.floor}V${L.roof}H${L.right}V${L.floor}Z"/>
   <g id="exchange">
    <path class="opening" d="M${L.left} ${inY}v${inH}M${L.right} ${fanY-r}v${2*r}"/>
    ${stream('inflow',`M${large?8:2} ${inY+inH/2}H${L.left+(large?56:30)}`,'air',`translate(${L.left+(large?62:33)} ${inY+inH/2}) rotate(90) scale(${lane})`)}
    ${stream('outflow',`M${L.right-(large?116:60)} ${fanY+(large?30:20)}Q${L.right-(large?70:38)} ${fanY} ${L.right-r-4} ${fanY}`,'air',`translate(${L.right-r-2} ${fanY}) rotate(90) scale(${lane})`)}
    ${stream('outside',`M${L.right+r+2} ${fanY}H${L.W-(large?16:10)}`,'air',`translate(${L.W-(large?12:8)} ${fanY}) rotate(90) scale(${lane})`)}
    <path class="louvre" d="M${L.left} ${inY}v${inH}"/>
   </g>
   <g id="wallFan" transform="translate(${L.right} ${fanY})"><circle class="case" r="${r}"/><g class="blades">${blades(r)}</g><circle class="hub" r="${r*.2}"/></g>
   ${large?text(L.left/2,inY-24,T('바깥','Outdoor','屋外'),'place',undefined,14)+text(L.left/2,inY-7,T('공기','air','の空気'),'place',undefined,14)+text(L.left/2,inY+inH+17,'','faint',undefined,12.6,'volume')
     +text(L.right-r-8,fanY-r+2,T('환기팬','Room fan','換気扇'),'fanName','end',14)+text(L.right-r-8,fanY-r+19,'','fanState','end',13,'fanState')
     +text((L.right+L.W)/2,fanY+r+17,T('밖으로','To outdoors','屋外へ'),'airText')+text((L.right+L.W)/2,fanY+r+34,'','airText',undefined,12.6,'carried')
    :text(L.left+6,inY-14-14*f,T('바깥','Outdoor','屋外'),'place','start',12.4)+text(L.left+6,inY-14,T('공기','air','の空気'),'place','start',12.4)
     +text((L.right+L.W)/2+2,fanY+r+14*f,T('환기팬','Fan','換気扇'),'fanName',undefined,12.4)+text((L.right+L.W)/2+2,fanY+r+28*f,'','fanState',undefined,12.4,'fanState')}
   <g id="crowd">${Array.from({length:8},(_,i)=>`<g transform="translate(${px+i*pitch+pitch/2} ${L.floor-1}) scale(${scale})">${person}</g>`).join('')}</g>
   ${text(large?px+pitch*4:L.W-10,L.floor+(large?22:15*f),T('조리실에 있는 8명이 이 공기를 마십니다','8 people in the kitchen breathe this air','調理室の8人がこの空気を吸います'),'crowdText',large?'middle':'end',large?13:12.4)}
   <g id="hoodPart">
    <path class="duct" d="M${mid-L.stub/2} ${L.roof}h${L.stub}V${neck+2}h${-L.stub}Z"/>
    <path class="canopy" d="M${mid-neckW/2} ${neck}h${neckW}L${mid+hoodW/2} ${mouth}h${-hoodW}Z"/>
    <rect class="lip" x="${mid-hoodW/2-4}" y="${mouth}" width="${hoodW+8}" height="${large?9:6}" rx="2"/>
    ${text(mid,(neck+mouth)/2+4.6*f+(large?0:1),T('후드','Hood','フード'),'hoodName',undefined,large?15:12.6)}
    ${text(mid-L.stub/2-(large?9:5),neck-(large?9:6),'','hoodState','end',large?13:12.4,'hoodState')}
   </g>
   ${stream('captured',`M${mid} ${top-potH-3}V${mouth+(large?22:15)}`,'capture',`translate(${mid} ${mouth+(large?20:14)}) scale(${lane*1.15})`)}
   ${stream('escaped',`M${mid+potW/2-6} ${top-potH+4}C${mid+potW/2+(large?44:24)} ${top-potH-(large?30:18)} ${L.reach-(large?66:34)} ${L.turn+(large?10:6)} ${L.reach} ${L.turn-(large?8:5)}`,'room',`translate(${L.reach+3} ${L.turn-(large?11:7)}) rotate(66) scale(${lane*1.1})`)}
   <g id="stove"><rect class="counter" x="${cx}" y="${top}" width="${cw}" height="${L.floor-top}" rx="3"/><rect class="top" x="${cx-5}" y="${top-3}" width="${cw+10}" height="${large?8:6}" rx="2"/>
    <rect class="pot" x="${mid-potW/2}" y="${top-potH-2}" width="${potW}" height="${potH-3}" rx="${large?6:4}"/><path class="handle" d="M${mid-potW/2-(large?10:6)} ${top-potH+(large?8:5)}h${potW+(large?20:12)}"/>
    <path class="flame" d="M${mid-potW/2+5} ${top-3.5}h${potW-10}"/>
    ${text(mid,(top+L.floor)/2+(large?8:7),T('조리대','Stove','調理台'),'stoveName',undefined,large?13.5:12.4)}
    ${large?text(mid,(top+L.floor)/2+25,'','faint',undefined,12.6,'emitted'):''}</g>
   ${text(mid-(large?31:20),(mouth+top-potH)/2+(large?8:8),'','captureText','end',large?17:14,'captureShare')}
   ${large?text(mid-31,(mouth+top-potH)/2+26,'','captureText','end',12.6,'captureRate'):''}
   ${text(L.reach-(large?78:70),L.turn-(large?54:26),'','roomText','start',large?17:14,'roomShare')}
   ${large?text(L.reach-78,L.turn-36,'','roomText','start',12.6,'roomRate'):''}
   <g id="reading" transform="translate(${L.tag[0]} ${L.tag[1]})"><rect x="${-L.tag[2]*f/2}" width="${L.tag[2]*f}" height="${(large?56:44)*f}" rx="9"/>
    ${text(0,(large?20:15)*f,T('실내 PM₂.₅','Indoor PM₂.₅','室内PM₂.₅'),'readName',undefined,large?13:12.4)}
    ${text(0,(large?45:35)*f,'','readValue',undefined,large?23:18,'value')}</g>`
  shown=0
 }
 const width=(id,share)=>{
  const g=$(id),w=L.ribbon*share
  g.style.display=share?'':'none'
  g.style.setProperty('--w',w.toFixed(1))
  const lanes=share>.6?3:share>.3?2:1
  g.querySelectorAll('.marks').forEach((p,i)=>{
   p.style.display=i<lanes?'':'none'
   const off=lanes>1?(i-(lanes-1)/2)*w/lanes:0
   p.setAttribute('transform',id==='captured'?`translate(${off} 0)`:`translate(0 ${off})`)
  })
 }
 let last
 function draw(state){
  last=state
  const size=svg.clientWidth||svg.parentElement.clientWidth||760,narrow=size<520
  const f=Math.max(1,Math.ceil((narrow?346:764)/size*50)/50)
  if(built!==(built=(narrow?'slim ':'wide ')+f))build(narrow,f)
  const {balance:b,release,volume,pm,active,vent}=state
  const rate=v=>(v/1000).toFixed(1)+T(' mg/분',' mg/min',' mg/分')
  const put=(id,s)=>{const e=$(id);if(e&&e.textContent!==s)e.textContent=s}
  const share=v=>b.emitted?v/b.emitted:0
  width('captured',share(b.captured));width('escaped',share(b.room))
  svg.dataset.hood=active?'on':'off';svg.dataset.fan=vent?'on':'off';svg.dataset.source=b.emitted?'on':'off'
  const percent=v=>Math.round(100*share(v))+'%'
  put('captureShare',b.captured?percent(b.captured)+(L.slim?'':T(' 포집',' caught',' 捕集')):'')
  put('captureRate',b.captured?rate(b.captured):'')
  put('roomShare',b.room?percent(b.room)+(L.slim?T(' 실내로',' to room',' 室内へ'):T(' 실내로 퍼짐',' into the room',' 室内に拡散')):'')
  put('roomRate',b.room?rate(b.room):'');put('emitted',b.emitted?rate(b.emitted):'')
  put('carried',rate(b.carried));put('volume',whole(b.exchange*volume)+' m³/h')
  put('fanState',vent?T('가동','On','運転'):T('꺼짐','Off','停止'))
  put('hoodState',active?T('가동','On','運転'):state.hoodText)
  put('value',whole(pm)+' µg/m³')
  const n=Math.min(320,Math.round(pm/DOT))
  if(n!==shown){
   const groups=[...svg.querySelectorAll('.drift')].map(g=>g.children)
   for(let i=Math.min(n,shown);i<Math.max(n,shown);i++)groups[i%4][i>>2].classList.toggle('on',i<n)
   shown=n
  }
  if(svg.getAttribute('aria-label')!==state.label)svg.setAttribute('aria-label',state.label)
 }
 new ResizeObserver(()=>{if(last&&svg.clientWidth)draw(last)}).observe(svg)
 return draw
}
