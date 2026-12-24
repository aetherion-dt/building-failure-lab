'use strict'

// Branch supply: primary fan (0), standby fan (1) or no running fan (2).
// A running fan may still be filling a duct upstream of an unsupplied room.
function fanMode(run,k){
 const id=k?'South':'North'
 if(!run.offline.has(id))return run.backup===id?1:0
 if(run.event==='Supply in transit')return 0
 if(run.status==='Running · air in transit'&&(k===0||!run.offline.has('North')))return 1
 return 2
}

// What each unit is doing at one moment of a run. Both drawings read this record,
// so a picture cannot contradict the rooms that the model supplies.
// Fans: on, moving (air still in the duct), starting, ready, starved (no intake air), failed.
// Spare: idle, starting, moving, on, failed.
function equipment(run,faults,timed=true){
 const settled=timed&&(run.event==='Normal supply'||run.event==='Primary restored')
 const live=!settled&&faults.length>0
 const repaired=timed&&(run.event==='Primary restart'||run.event==='Supply in transit')
 const shut=live&&!repaired&&faults.includes('Intake')
 const branches=['North','South']
 const fans=branches.map(id=>{
  const own=faults.includes(id)
  if(!live||!own&&!faults.includes('Intake'))return 'on'
  if(!repaired)return own?'failed':'starved'
  if(run.backup===id)return 'ready'
  return run.event==='Supply in transit'?'moving':'starting'
 })
 const target=faults.includes('North')?0:faults.includes('South')?1:-1
 let spare='idle'
 if(live&&target>=0&&!faults.includes('Intake')){
  if(run.backup)spare='on'
  else if(run.status==='Starting')spare='starting'
  else if(run.status==='Running · air in transit')spare='moving'
  else if(run.status==='Start failed'||repaired)spare='failed'
 }
 return {intake:shut?'shut':'open',fans,spare,target:spare==='idle'?-1:target,
  ducts:branches.map((id,k)=>({source:fanMode(run,k),arrived:!run.offline.has(id)}))}
}

if(typeof module!=='undefined')module.exports={fanMode,equipment}

// Outdoor air enters on the left, crosses a fan and a duct, and reaches three rooms per floor.
// The dashed strip carries the equal volume that leaves. Its route is outside the model.
function supplyDiagram(svg,names,states,T,onPick){
 const $=id=>svg.querySelector('#'+id)
 // Text stays close to its nominal size, so narrow screens get their own proportions.
 const wide={W:760,H:427,out:76,exit:694,trunk:102,fan:150,r:22,link:188,left:200,room:158,gap:6,
  floor:208,duct:28,pipe:17,top:68,height:108,strip:22,name:15.5,value:18,small:13,row:12,pitch:11.6,step:15,mouth:28,
  line:{name:23,crowd:47,base:96}}
 const slim={W:356,H:330,out:25,exit:335,trunk:40,fan:64,r:16,link:88,left:95,room:78,gap:3,
  floor:160,duct:20,pipe:12,top:42,height:92,strip:17,name:12.5,value:14.5,small:11.5,row:8,pitch:9,step:11.5,mouth:17,
  line:{name:15,crowd:29,count:68,base:85}}
 const branches=['North','South']
 const person='<path d="M0-12.2a2.7 2.7 0 1 1 0 5.4a2.7 2.7 0 1 1 0-5.4M-4 0v-2a4 4 0 0 1 8 0v2z"/>'
 const cross=r=>`<path class="cross" d="M${-r} ${-r}L${r} ${r}M${r} ${-r}L${-r} ${r}"/>`
 const rotor=r=>Array.from({length:5},(_,i)=>`<path transform="rotate(${72*i}) scale(${r/21})" d="M-2 0C-13-12-11-18-1-18Q4-18 1-11L2 0Z"/>`).join('')
 let plan,signature
 // A duct drawn in its own frame, with arrowheads that travel along the flow.
 function duct(x,y,u,v,size,kind,name=''){
  const length=Math.hypot(u-x,v-y),angle=Math.atan2(v-y,u-x)*180/Math.PI,h=size/2,step=22
  const marks=Array.from({length:Math.ceil(length/step)+1},(_,i)=>`<path d="M${i*step-15} ${2.6-h}l${h-2.6} ${h-2.6}l${2.6-h} ${h-2.6}"/>`).join('')
  return `<g class="duct ${kind}" ${name?`id="${name}"`:''} transform="translate(${x} ${y}) rotate(${angle})">
   <rect x="${-h}" y="${-h}" width="${length+size}" height="${size}" rx="${kind==='leaving'?0:3}"/>
   <svg x="${-h}" y="${-h}" width="${length+size}" height="${size}"><g transform="translate(0 ${h})"><g class="run">${marks}</g></g></svg></g>`
 }
 function build(L){
  plan=L
  svg.setAttribute('viewBox',`0 0 ${L.W} ${L.H}`)
  svg.classList.toggle('slim',L===slim)
  const label=(x,y,s,kind,anchor='middle',size=L.small,key='')=>`<text x="${x}" y="${y}" class="${kind}" text-anchor="${anchor}" font-size="${size}"${key?` data-key="${key}"`:''}>${s}</text>`
  const y=k=>k*(L.floor+6)+2
  const ductY=k=>y(k)+L.duct
  const spareY=(ductY(0)+ductY(1))/2-(L===wide?1:2)
  const right=L.exit
  let out=`<rect class="outside" width="${L.W}" height="${L.H}" rx="8"/>
   <path class="shell" d="M${L.out} ${y(0)}H${right}V${y(1)+L.floor}H${L.out}Z"/>
   <path class="slab" d="M${L.out} ${y(1)-3}H${right}"/>`
  // One opening feeds the shared trunk.
  const halfway=spareY+(ductY(1)-spareY)*.5
  out+=`<g id="mouth">
    ${duct(L===wide?12:5,halfway,L.trunk-6,halfway,L.mouth,'intakeAir','inflow')}
    <path class="louvre" d="M${L.out} ${halfway-L.mouth/2-3}v${L.mouth+6}"/>
    <g class="stop" transform="translate(${L.out-(L===wide?20:9)} ${halfway})">${cross(L===wide?9:6)}</g>
   </g>`
  if(L===wide){
   out+=label(L.out/2,halfway-38,T('바깥','Outdoor','屋外'),'place',undefined,14)+label(L.out/2,halfway-22,T('공기','air','の空気'),'place',undefined,14)
   out+=label(L.out/2,halfway+32,'CO₂ 420','note')+label(L.out/2,halfway+46,'ppm','note')
   out+=label((L.exit+L.W)/2,y(0)+L.top+L.height-6,T('바깥','Outdoor','屋外'),'place',undefined,14)
  }else if(T(0,1,0))out+=`<text class="place" font-size="12" transform="translate(17 ${halfway-16}) rotate(-90)">Outdoor air</text>`
  else out+=label(L.out/2,halfway-31,T('바깥','','屋外'),'place',undefined,11.5)+label(L.out/2,halfway-17,T('공기','','空気'),'place',undefined,11.5)
  out+=duct(L.trunk,halfway-8,L.trunk,spareY,L.pipe,'trunk','rise')+duct(L.trunk,spareY,L.trunk,ductY(0),L.pipe,'trunk','upper')
  out+=duct(L.trunk,halfway+8,L.trunk,ductY(1),L.pipe,'trunk','fall')
  // One spare can join either floor through its own link.
  out+=duct(L.trunk+8,spareY,L.fan-L.r,spareY,L.pipe-4,'link','spareIn')
  out+=duct(L.link,spareY-6,L.link,ductY(0)+L.pipe,L.pipe-4,'link','link0')+duct(L.link,spareY+6,L.link,ductY(1)-L.pipe,L.pipe-4,'link','link1')
  const unit=(key,cy,title)=>`<g class="unit" id="${key}"><g transform="translate(${L.fan} ${cy})">
    <circle class="case" r="${L.r}"/><g class="rotor">${rotor(L.r)}</g><circle class="hub" r="${L.r*.2}"/><g class="stop">${cross(L.r*.5)}</g></g>
    ${label(L.fan,cy+L.r+(L===wide?15:12),title,'unitName',undefined,L.small)}
    ${label(L.fan,cy+L.r+(L===wide?30:24),'','unitState',undefined,L===wide?12:10.5)}</g>`
  out+=unit('spareFan',spareY,T('예비 팬','Spare','予備機'))
  branches.forEach((branch,k)=>{
   const cy=ductY(k),top=y(k)+L.top,center=j=>L.left+j*(L.room+L.gap)+L.room/2
   out+=duct(L.trunk+8,cy,L.fan-L.r,cy,L.pipe-2,'trunk','feed'+k)
   out+=duct(L.fan+L.r,cy,center(2),cy,L.pipe,'main','main'+k)
   out+=unit('fan'+k,cy,names[branch]+T(' 팬',' fan','ファン'))
   // Leaving air: volume follows supply, route is not modelled.
   const low=top+L.height+4+L.strip/2
   const note=L===wide?T(224,276,270):T(154,168,172)
   out+=`<g class="exhaust" id="exhaust${k}"><rect class="exit" x="${L.left}" y="${low-L.strip/2}" width="${L.W-L.left-(L===wide?8:3)}" height="${L.strip}"/>
     ${duct(L.left+note,low,L.W-(L===wide?20:12),low,L.strip,'leaving')}
     ${label(L.left+(L===wide?10:6),low+4,L===wide?T('나가는 실내 공기 · 배기 경로는 모형에 없음','Room air leaving · exit route not modelled','出ていく室内空気・排気経路はモデル外'):T('나가는 공기 · 경로는 모형 밖','Leaving air · route not modelled','出ていく空気・経路はモデル外'),'routeNote','start',L===wide?12.5:11)}
     ${label(L.left+(L===wide?10:6),low+4,T('공기 교환 멈춤 → 사람이 있는 방은 CO₂ 상승','No air exchange → CO₂ rises where people are','換気停止 → 人がいる部屋でCO₂上昇'),'stallNote','start',L===wide?12.5:11)}</g>`
   for(let j=0;j<3;j++){
    const i=k*3+j,[name,people]=rooms[i],x=L.left+j*(L.room+L.gap),mid=center(j)
    const rows=Array.from({length:Math.ceil(people/L.row)},(_,r)=>Math.min(L.row,people-r*L.row))
    const crowd=rows.map((n,r)=>Array.from({length:n},(_,c)=>`<g transform="translate(${mid+(c-(n-1)/2)*L.pitch} ${top+L.line.crowd+r*L.step}) scale(${L===wide?1:.86})">${person}</g>`).join('')).join('')
    const edge=L===wide?10:6,count=people?people+T('명',' people','人'):T('빈방','Empty','空室')
    out+=`<g id="zone${i}" data-room="${name}" role="button" tabindex="0">
      <rect class="zoneTag" x="${x}" y="${top}" width="${L.room}" height="${L.height}" rx="6"/>
      ${duct(mid,cy+L.pipe/2,mid,top-5,L.pipe-3,'drop','drop'+i)}
      <path class="grille" d="M${mid-L.pipe} ${top}h${2*L.pipe}"/>
      <g class="stop" transform="translate(${mid} ${top-(L===wide?12:9)})">${cross(L===wide?7:5)}</g>
      ${label(x+edge,top+L.line.name,names[name],'roomName','start',L.name)}
      ${L===wide?label(x+L.room-edge,top+L.line.name,count,'headcount','end'):label(x+edge,top+L.line.count,count,'headcount','start')}
      <g class="crowd">${crowd}</g>
      ${L===wide?label(mid+L.pipe,top-9,'','roomFlow','start',12.5):''}
      ${label(x+edge,top+L.line.base,'','roomValue','start',L.value)}
     </g>`
   }
  })
  svg.innerHTML=out
  svg.querySelectorAll('[data-room]').forEach((g,i)=>{
   g.onclick=()=>onPick(i)
   g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onPick(i)}}
  })
 }
 let last
 function draw(run,plant,selected){
  last=[run,plant,selected]
  const L=svg.clientWidth&&svg.clientWidth<520?slim:wide
  const fresh=L!==plan
  if(fresh)build(L)
  const flow=(key,source,arrived=true)=>{const g=$(key);g.dataset.air=source;g.classList.toggle('filling',!arrived)}
  const next=JSON.stringify([plant,run.zones.map(z=>z.stopped),run.backup])
  if(fresh||next!==signature){
   signature=next
   // The shared trunk carries air only as far as a running fan draws it.
   const [north,south]=plant.ducts.map(d=>d.source===0)
   const helping=plant.spare==='on'||plant.spare==='moving'
   $('mouth').dataset.air=plant.intake==='open'?0:2
   flow('inflow',north||south||helping?0:2)
   flow('rise',north||helping?0:2);flow('upper',north?0:2);flow('fall',south?0:2)
   flow('spareIn',helping?0:2)
   for(let k=0;k<2;k++){
    const {source,arrived}=plant.ducts[k]
    flow('feed'+k,source===0?0:2)
    flow('main'+k,source,arrived)
    flow('link'+k,helping&&plant.target===k?1:2)
    // The model exchanges equal volumes, so nothing leaves a branch without supply.
    $('exhaust'+k).classList.toggle('idle',run.zones.slice(3*k,3*k+3).every(z=>z.stopped))
   }
   const units=[['fan0',plant.fans[0]],['fan1',plant.fans[1]],['spareFan',plant.spare]]
   for(const [key,state] of units){
    const g=$(key)
    g.dataset.state=state
    g.querySelector('.unitState').textContent=key==='spareFan'&&state==='failed'?states.noStart:states[state]
   }
  }
  run.zones.forEach((z,i)=>{
   const g=$('zone'+i),k=i<3?0:1,air=z.stopped?2:plant.ducts[k].source
   const ppm=Math.round(z.ppm)+' ppm'
   if(g.dataset.air!==String(air)){g.dataset.air=air;flow('drop'+i,air)}
   g.classList.toggle('affected',z.stopped&&z.people>0)
   g.classList.toggle('blocked',z.stopped&&plant.ducts[k].arrived)
   g.setAttribute('aria-pressed',i===selected)
   const text=names[z.name]+' · '+z.people+T('명',' people','人')+' · '+(z.stopped?T('급기 끊김','no supply','給気停止'):T('급기 중','supplied','給気中'))+' · '+ppm
   if(g.getAttribute('aria-label')!==text)g.setAttribute('aria-label',text)
   const value=g.querySelector('.roomValue'),rate=g.querySelector('.roomFlow')
   if(value.textContent!==ppm)value.innerHTML=ppm.replace(' ppm','<tspan> ppm</tspan>')
   if(rate){
    const supply=z.stopped?T('공기 없음','No air','空気なし'):3*rooms[i][2]+' m³/h'
    if(rate.textContent!==supply)rate.textContent=supply
   }
  })
 }
 new ResizeObserver(()=>{if(last&&svg.clientWidth)draw(...last)}).observe(svg)
 return draw
}
