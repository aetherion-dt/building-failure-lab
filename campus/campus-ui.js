'use strict'

// Six of 75 air handlers bring in a tenth of their normal air. Which one comes first, and what does a repair change?
// campus.js holds the synthetic readings and the 15-minute projection. Nothing leaves this tab.
;(()=>{
 const query=new URLSearchParams(location.search)
 const lang=(window.labLocale?.lang||query.get('lang')||document.documentElement.lang||'en').slice(0,2)
 const T=(ko,en,ja)=>lang==='ko'?ko:lang==='ja'?ja:en
 const get=id=>document.getElementById(id)
 const put=(node,text)=>{if(node.textContent!==text)node.textContent=text}
 const whole=v=>Math.round(v).toLocaleString('en')
 const plain=s=>+s.replace(/,/g,'')
 // A difference is always taken from the two values on screen.
 const change=(from,to)=>{const d=plain(whole(to))-plain(whole(from));return (d>0?'+':d<0?'−':'')+whole(Math.abs(d))}
 const model=campusState(),units=model.units,faults=ranked(units.filter(u=>u.fault))
 const role=['owner','field','desk'].find(r=>r===query.get('role'))||'',owner=role==='owner',field=role==='field'

 // A unit is called by the floors it serves. Its equipment code stands next to the name.
 const range=(a,b)=>T(`${a}~${b}`,`${a}–${b}`,`${a}〜${b}`)
 const building=b=>T(b+'동','Building '+b,b+'棟')
 const floors=u=>T(range(u.first,u.first+3)+'층','floors '+range(u.first,u.first+3),range(u.first,u.first+3)+'階')
 const unitCode=u=>T('공조기 ','Air handler ','空調機 ')+u.id
 const place=u=>building(u.building)+T(' ',', ',' ')+floors(u)
 const brief=u=>lang==='en'?u.building+' · '+floors(u):place(u)
 const number=z=>+z.id.split('-Z')[1]
 const spread=zones=>range(number(zones[0]),number(zones.at(-1)))
 const zones=n=>T(n+'곳',n===1?'1 zone':n+' zones',n+'区画'),people=n=>T(n+'명',n===1?'1 person':n+' people',n+'人')
 const known=z=>quality(z)==='Current'

 const state={unit:units.find(u=>u.id===query.get('unit'))||faults[0],zone:null}
 const fixed=u=>model.reviewed(u),blind=u=>!assess(u.zones).count
 const air=u=>u.fault&&!fixed(u)?reducedAir:normalAir
 const next=()=>faults.find(u=>u!==state.unit&&model.pending(u))

 const titles={'':T('100층 건물의 환기 장애','Ventilation faults on 100 floors','100階建ての換気障害'),desk:T('미해결 공조 장애','Unresolved air handling faults','未解決の空調障害'),
  owner:T('미해결 공조 장애','Unresolved air handling faults','未解決の空調障害'),field:T('공조기 한 대 점검','Check one air handler','空調機を1台点検')}
 document.documentElement.lang=lang
 document.title=titles[role]+' · Aetherion'
 put(get('pageTitle'),titles[role])
 put(get('ranksTitle'),T('먼저 볼 공조기','Check these first','先に見る空調機'))
 put(get('source'),T('모의 데이터','Synthetic data','模擬データ'))
 get('rule').innerHTML=`<span class="long">${T('공조기 한 대가 네 층, 24구역에 바깥공기를 보냅니다. 15분 뒤 CO₂가 1,000 ppm을 넘는 구역에 사람이 많은 순서입니다.','One air handler brings outdoor air to 24 zones on four floors. Sorted by the people in zones over 1,000 ppm CO₂ in 15 minutes.','空調機1台が4フロアの24区画に外の空気を送ります。15分後にCO₂が1,000 ppmを超える区画にいる人が多い順です。')}</span>`+
  `<span class="short">${T('15분 뒤 CO₂가 1,000 ppm을 넘는 곳에 사람 많은 순','Most people over 1,000 ppm CO₂ in 15 min','CO₂が15分後に1,000 ppm超の区画の人数順')}</span>`
 get('faults').innerHTML=faults.map(u=>`<button data-unit="${u.id}"><i class="order"></i><b>${brief(u)}</b><span class="why"></span><span class="high"></span></button>`).join('')
 put(get('undo'),T('되돌리기','Undo','元に戻す'))
 put(get('share'),T('링크 복사','Copy link','リンクをコピー'))
 if(owner){get('work').remove();get('undo').remove();get('repair').classList.add('viewOnly')}

 // Drawings. Positions are screen pixels, so the text keeps its size at every width.
 const words=(x,y,text,kind='',anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" class="${kind}">${text}</text>`
 const mark=u=>blind(u)?'?':fixed(u)?'✓':faults.indexOf(u)+1
 // Three buildings to one scale. One cell is one air handler: four floors by six zones.
 function towers({x,base,col,row,gap,labels}){
  let left=x,chosen
  const art=['A','B','C'].map(b=>{
   const own=units.filter(u=>u.building===b),height=own.length/3*row,start=left
   left+=3*col+gap
   const cells=own.map((u,i)=>{
    const cx=start+i%3*col,cy=base-(Math.floor(i/3)+1)*row,stage=!u.fault?'':fixed(u)?'fixed':blind(u)?'blind':'broken'
    if(u===state.unit)chosen={x:cx,y:cy}
    return `<g class="cell ${stage}"${u.fault?` data-unit="${u.id}"`:''}><rect x="${cx+.75}" y="${cy+.75}" width="${col-1.5}" height="${row-1.5}" rx="1.5"/>${labels&&u.fault?words(cx+col/2,cy+row/2+4.5,mark(u)):''}</g>`
   }).join('')
   return `<rect class="hull" x="${start-1.5}" y="${base-height-1.5}" width="${3*col+3}" height="${height+3}" rx="3"/>${cells}`+
    (labels?words(start+1.5*col,base+17,building(b).replace('Building ',''),'tower')+words(start+1.5*col,base-height-7,T(own.length/3*4+'층',own.length/3*4+' floors',own.length/3*4+'階'),'quiet'):'')
  }).join('')
  return {art:art+`<rect class="chosen" x="${chosen.x}" y="${chosen.y}" width="${col}" height="${row}" rx="2.5"/>`,chosen,right:left-gap}
 }
 function level(z){
  if(!known(z))return 'unknown'
  if(passes(z,air(state.unit)))return 'over'
  return fixed(state.unit)&&passes(z,reducedAir)?'eased':z.people?'':'empty'
 }
 const reading=z=>known(z)?whole(later(z,air(state.unit)).co2)+' ppm':T('계산에서 제외','left out','計算から除外')
 const age=z=>z.age===null?T('기록 없음','no reading','記録なし'):T(z.age+'분 전 기록',z.age+' min old',z.age+'分前の記録')
 const named=z=>T(`${z.floor}층 ${number(z)}구역`,`Floor ${z.floor}, zone ${number(z)}`,`${z.floor}階 ${number(z)}区画`)+' · '+(z.meeting?T('회의실','meeting room','会議室'):T('업무 공간','work area','執務エリア'))
 function draw(){
  const box=get('floors'),svg=box.firstElementChild,u=state.unit,w=Math.max(240,box.clientWidth),wide=w>=630,tight=w<320
  const full=air(u)===normalAir
  // Three sizes: with the buildings beside the floors, the floors alone, and a phone.
  const L=wide?{left:222,label:44,duct:62,pipe:14,cells:94,out:46,top:34,row:50,gap:4,fan:14,band:46,first:21,second:40}:
   w>=420?{left:0,label:34,duct:50,pipe:12,cells:76,out:34,top:22,row:46,gap:4,fan:13,band:34,first:19,second:37}:
   {left:0,label:tight?21:25,duct:tight?28:34,pipe:tight?7:9,cells:tight?41:50,out:tight?16:20,top:17,row:32,gap:3,fan:10,band:26,first:13.5,second:27}
  const h=L.top+4*L.row+3*L.gap+L.band
  const x=L.left+L.cells,cell=(w-L.out-x)/6,y=i=>L.top+i*(L.row+L.gap),bottom=y(3)+L.row,fan=bottom+L.band/2+(wide?0:2),duct=L.left+L.duct
  svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.style.height=h+'px'
  let out=''
  if(wide){
   const site=towers({x:4,base:h-26,col:15,row:19,gap:21,labels:true})
   out+=`<path class="lens" d="M${site.chosen.x+15} ${site.chosen.y}L${L.left} 2V${h-2}L${site.chosen.x+15} ${site.chosen.y+19}Z"/><rect class="frame" x="${L.left}" y="1.5" width="${w-L.left-1.5}" height="${h-3}" rx="10"/>`+site.art
  }
  // Column heads name the zones, so no cell needs a code.
  const top=u.zones.slice(0,6),work=T('업무 공간','Work areas','執務エリア')+' '+spread(top.slice(0,4)),meet=T('회의실',wide?'Meeting rooms':'Meeting','会議室')+' '+spread(top.slice(4))
  out+=words(x+2*cell,L.top-(wide?11:5),work,'quiet')+words(x+5*cell,L.top-(wide?11:5),meet,'quiet')
  if(lang==='en')out+=words(wide?L.left+L.label:0,L.top-(wide?11:5),'Floor','quiet',wide?'end':'start')
  // Outdoor air rises past the fan and enters each floor. The stream is as wide as its share of normal air.
  const stream=full?L.pipe:Math.max(1.5,L.pipe/10)
  out+=`<g class="supply${full?'':' short'}"><path class="pipe" stroke-width="${L.pipe}" d="M${duct} ${fan}V${y(0)+L.row/2-L.pipe/2}"/><path class="stream" stroke-width="${stream}" d="M${duct} ${fan}V${y(0)+L.row/2-stream/2}"/>`
  for(let i=0;i<4;i++){
   const mid=y(i)+L.row/2,tip=x-3
   out+=`<path class="stream" stroke-width="${full?L.pipe*.55:1.5}" d="M${duct} ${mid}H${tip-(full?6:4)}"/><path class="head" d="M${tip} ${mid}l${full?-8:-5} ${full?-L.pipe*.6:-3}v${full?L.pipe*1.2:6}z"/>`
   const edge=w-L.out+2,end=w-(wide?14:3)
   out+=`<path class="leave" stroke-width="${full?L.pipe*.42:1.5}" d="M${edge} ${mid}H${end-(full?6:4)}"/><path class="leaveHead" d="M${end} ${mid}l${full?-8:-5} ${full?-L.pipe*.55:-3}v${full?L.pipe*1.1:6}z"/>`
   if(full&&wide)out+=`<path class="chevron" d="M${duct-4} ${mid+22}l4-5 4 5"/>`
  }
  out+=`<path class="stream" stroke-width="${stream}" d="M${L.left+(wide?16:2)} ${fan}H${duct}"/></g>
   <g class="fan ${full?'running':'failing'}" transform="translate(${duct} ${fan})"><circle r="${L.fan}"/>${[0,72,144,216,288].map(a=>`<path transform="rotate(${a}) scale(${L.fan/24})" d="M-2 0C-13-12-11-18-1-18Q4-18 1-11L2 0Z"/>`).join('')}</g>`
  const share=T(tight?'들어오는 공기 · ':'들어오는 바깥공기 · ',tight?'Air in · ':'Outdoor air in · ','入る外気・')+(!u.fault?T('정상','normal','正常'):full?T('복구됨','restored','復旧'):T('평소의 1/10','1/10 of normal','通常の1/10'))
  out+=words(duct+L.fan+6,fan+4.5,share,full?'good':'bad','start')+words(w-(wide?14:2),fan+4.5,T(tight?'나가는 공기':'나가는 실내공기',tight?'Air out':'Room air out','出る室内空気'),'quiet','end')
  u.zones.forEach((z,k)=>{
   const i=3-Math.floor(k/6),j=k%6,cx=x+j*cell,mid=cx+cell/2,kind=level(z),lines=!known(z)?(z.age===null?T(['기록','없음'],['no','data'],['記録','なし']):T(['오래된','기록'],['old','data'],['古い','記録'])):null
   const first=y(i)+L.first,second=y(i)+L.second
   if(j===0)out+=words(L.left+L.label,y(i)+L.row/2+4.5,T(z.floor+'층',z.floor,z.floor+'階'),'floor','end')
   out+=`<g class="zone ${kind}${state.zone===z?' found':''}" data-zone="${z.id}"><title>${named(z)} · ${people(z.people)} · ${age(z)} · ${T('15분 뒤 ','in 15 min ','15分後 ')}${reading(z)}</title><rect x="${cx+1}" y="${y(i)}" width="${cell-2}" height="${L.row}" rx="${wide?6:4}"/>`+
    (lines?words(mid,first,lines[0],'none')+words(mid,second,lines[1],'none'):words(mid,first,tight?Math.round(later(z,air(u)).co2):whole(later(z,air(u)).co2),'value')+((z.people||tight)&&lang==='en'?`<path class="who" d="M${mid-7} ${second-9.5}a2.4 2.4 0 1 1-.01 0M${mid-11} ${second}v-1.4a4 3.2 0 0 1 8 0v1.4z"/>`+words(mid+1,second,z.people,'crowd','start'):words(mid,second,z.people?people(z.people):T('빈 곳','empty','空き'),'crowd')))+'</g>'
  })
  svg.innerHTML=out
  const over=exposure(u,air(u))
  svg.setAttribute('aria-label',place(u)+'. '+(blind(u)?T('쓸 수 있는 기록이 없습니다.','No usable readings.','使える記録がありません。'):T(`15분 뒤 1,000 ppm을 넘는 곳 ${over.zones}곳, 사람 ${over.people}명.`,`${zones(over.zones)} with ${people(over.people)} pass 1,000 ppm in 15 minutes.`,`15分後に1,000 ppmを超えるのは${over.zones}区画、${over.people}人。`))+' '+share+'.')
  // Without room for the buildings, their small picture stands beside the name.
  const mini=towers({x:2,base:40,col:5.2,row:3.1,gap:5,labels:false})
  get('locator').innerHTML=wide?'':`<svg viewBox="0 0 61 42">${mini.art}</svg>`
 }

 // Results
 const step=(from,to,unit)=>from===to?`<b>${to}</b>${unit}`:`${from} → <b>${to}</b>${unit}`
 function render(){
  const u=state.unit,s=assess(u.zones),now=exposure(u,reducedAir),done=fixed(u),open=faults.filter(model.pending)
  for(const button of get('faults').children){
   const v=units.find(i=>i.id===button.dataset.unit),e=exposure(v,air(v)),lost=blind(v),[order,,why,high]=button.children
   button.setAttribute('aria-pressed',String(v===u))
   button.dataset.stage=fixed(v)?'fixed':lost?'blind':'broken'
   put(order,String(mark(v)))
   put(why,lost?T('기록 없음','No data','記録なし')+' · '+people(v.zones.reduce((n,z)=>n+z.people,0)):zones(e.zones)+' · '+people(e.people))
   put(high,lost?T('현장 확인','Check on site','現地で確認'):T('최고 ','up to ','最高 ')+whole(e.highest)+' ppm')
  }
  put(get('unitName'),place(u))
  put(get('unitCode'),unitCode(u))
  put(get('caption'),(!u.fault?T('정상 가동 중 ','No fault: ','正常運転 '):done?T('복구하면 ','Repaired: ','復旧すると '):T('그대로 두면 ','As is: ','このままだと '))+T('15분 뒤 CO₂ (ppm)','CO₂ in 15 min (ppm)','15分後のCO₂ (ppm)'))
  const over=!blind(u)&&u.fault
  get('key').innerHTML=over?`<i></i>${done?T('1,000 아래로','Under 1,000','1,000未満に'):T('1,000 초과','Over 1,000','1,000超')}<span>${T(' · 사람 있음',' · occupied','・人あり')}</span>`:''
  // Beside the button: the whole campus. Below: the selected floors.
  const total=faults.length*24,rest=open.length*24,unknown=T('알 수 없음','Unknown','不明')
  const mean=u.fault?s.reduced:s.restored
  const all=`<span>${T(' · 전체',' in total','・全体')}</span>`
  const list=rows=>rows.map(([name,value])=>`<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')
  get('gains').innerHTML=list([
   [T('고장','Faults','故障')+all,step(faults.length,open.length,T('대','','台'))],
   [T('영향 구역','Affected zones','影響区画')+all,step(total,rest,T('곳','',''))]])
  get('here').innerHTML=list([
   [T('<span>이곳 </span>1,000 ppm 초과','Over 1,000 ppm<span> here</span>','<span>ここの</span>1,000 ppm超'),blind(u)?unknown:step(u.fault?now.zones:exposure(u,normalAir).zones,exposure(u,air(u)).zones,T('곳','','区画'))],
   [T('<span>이곳 </span>평균 CO₂','Average CO₂<span> here</span>','<span>ここの</span>平均CO₂'),blind(u)?unknown:step(whole(mean.co2),whole((air(u)===reducedAir?s.reduced:s.restored).co2),' ppm')]])
  get('unitCard').dataset.stage=blind(u)?'blind':u.fault&&!done?'broken':'fixed'
  put(get('told'),told(u,s,now,done))
  if(!owner){
   const move=(done||!u.fault)&&next()
   get('work').dataset.next=move?move.id:''
   get('work').disabled=!move&&(done||!u.fault||blind(u))
   put(get('work'),move?blind(move)?T('다음 · 현장 확인','Next: no data','次は現地確認'):T(`다음 · ${mark(move)}번 보기`,`Next: number ${mark(move)}`,`次は${mark(move)}番を見る`):done||!u.fault?T('남은 고장 없음','No faults left','残りの故障なし'):field?T('모의 점검 확인','Confirm simulated check','模擬点検を確定'):T('복구해 보기','Try the repair','復旧を試す'))
   get('undo').dataset.off=String(!done);get('undo').disabled=!done
  }
  draw();details(u,s)
 }
 function told(u,s,now,done){
  if(!u.fault)return T('고장이 아닌 공조기입니다.','This air handler has no fault.','故障していない空調機です。')
  if(blind(u))return T('기록이 없어 결과를 계산할 수 없습니다. 먼저 현장에서 확인하세요.','No readings, so no result can be calculated. Check on site first.','記録がなく結果を計算できません。まず現地で確認してください。')
  if(!done)return s.count===24?'':T(`24구역 중 기록이 있는 ${s.count}구역으로 계산합니다.`,`Calculated from the ${s.count} of 24 zones with a current reading.`,`24区画のうち記録のある${s.count}区画で計算します。`)
  const drop=whole(plain(whole(s.reduced.co2))-plain(whole(s.restored.co2)))
  return T(`${now.zones}곳이 모두 1,000 ppm 아래로 내려가고 평균은 ${drop} ppm 낮아집니다.`,`All ${now.zones} zones stay under 1,000 ppm. The average is ${drop} ppm lower.`,`${now.zones}区画すべてが1,000 ppmを下回り、平均は${drop} ppm低くなります。`)
 }

 // Floor averages and zone readings, folded below the main view.
 function details(u,s){
  const before=u.fault?'reduced':'before',heads=u.fault?T(['그대로','복구','차이'],['As is','Fixed','Diff.'],['このまま','復旧','差']):T(['지금','15분 뒤','차이'],['Now','+15 min','Diff.'],['現在','15分後','差'])
  const row=(name,a)=>`<tr><td>${name}</td>`+['co2','pm'].map(k=>a.count?`<td>${whole(a[before][k])}</td><td>${whole(a.restored[k])}</td><td>${change(a[before][k],a.restored[k])}</td>`:'<td>—</td><td>—</td><td>—</td>').join('')+'</tr>'
  const each=[3,2,1,0].map(i=>row(T(u.first+i+'층','Floor '+(u.first+i),u.first+i+'階'),assess(u.zones.slice(i*6,i*6+6)))).join('')
  get('readings').lastElementChild.innerHTML=`<h3>${u.fault?T('15분 뒤 층별 평균','Floor averages in 15 minutes','15分後の階別平均'):T('층별 평균','Floor averages','階別平均')}</h3>
   <div class="sheet"><table id="means"><thead><tr><th rowspan="2">${T('층','Floor','階')}</th><th colspan="3">CO₂ ppm</th><th colspan="3">PM₂.₅ µg/m³</th></tr><tr>${heads.concat(heads).map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${each}${row(T('평균','All four','平均'),s)}</tbody></table></div>
   <h3>${T('구역별 현재 기록','Current zone readings','区画別の現在の記録')}</h3>
   <div class="sheet"><table id="rows"><thead><tr><th>${T('구역','Zone','区画')}</th><th>${T('사람','People','人')}</th><th>${T('기록','Age','記録')}</th><th>CO₂ ppm</th><th>PM₂.₅ µg/m³</th></tr></thead><tbody>${u.zones.map(z=>
    `<tr${state.zone===z?' class="found"':''}><td>${named(z).replace(/ · .*/,'<span>$&</span>')}</td><td>${z.people}</td><td>${z.age===null?T('없음','none','なし'):T(z.age+'분 전',z.age+' min',z.age+'分前')}</td>${known(z)?`<td>${whole(z.co2)}</td><td>${whole(z.pm)}</td>`:`<td colspan="2">${T('계산에서 제외','Left out','計算から除外')}</td>`}</tr>`).join('')}</tbody></table></div>`
 }

 // Selection. The address keeps the unit, so a copied link opens the same floors.
 function address(){const url=new URL(location.href);url.searchParams.set('unit',state.unit.id);return url}
 function choose(u,zone=null){
  state.unit=u;state.zone=zone
  try{history.replaceState(null,'',address())}catch{}
  get('unit').value=u.id
  render()
 }
 get('faults').onclick=e=>{const b=e.target.closest('button');if(b)choose(units.find(u=>u.id===b.dataset.unit))}
 get('faults').onkeydown=e=>{
  const go={ArrowDown:1,ArrowUp:-1}[e.key],list=[...get('faults').children],to=list[list.indexOf(document.activeElement)+go]
  if(!go)return
  e.preventDefault()
  if(to){to.focus();to.click()}
 }
 get('floors').onclick=e=>{const g=e.target.closest('[data-unit]');if(g)choose(units.find(u=>u.id===g.dataset.unit))}
 if(!owner){
  get('work').onclick=()=>{
   const to=units.find(u=>u.id===get('work').dataset.next)
   if(to)return choose(to)
   if(model.apply(state.unit)){render();get('unitCard').classList.add('eased')}
  }
  get('undo').onclick=()=>{if(model.undo(state.unit)){get('unitCard').classList.remove('eased');render();get('work').focus({preventScroll:true})}}
 }
 let copied
 get('share').onclick=async()=>{
  const url=address().href,button=get('share')
  let text=T('복사함','Copied','コピー済み')
  button.style.minWidth=button.offsetWidth+'px'
  try{await navigator.clipboard.writeText(url)}
  catch{
   history.replaceState(null,'',url);text=T('복사 안 됨','Not copied','コピー不可')
   put(get('unitCode'),T('주소창에서 복사','Use address bar','アドレス欄から'))
  }
  put(button,text)
  clearTimeout(copied);copied=setTimeout(()=>{put(button,T('링크 복사','Copy link','リンクをコピー'));put(get('unitCode'),unitCode(state.unit))},2400)
 }

 // Search covers every unit and zone, by code or by plain words such as "C 48 18".
 get('finder').firstElementChild.innerHTML=T('다른 공조기나 구역 찾기','Find another air handler or zone','ほかの空調機や区画を探す')+` <small>${T('공조기 75대 · 1,800구역','75 air handlers · 1,800 zones','空調機75台・1,800区画')}</small>`
 get('finder').lastElementChild.innerHTML=`<label for="query">${T('건물, 층, 구역','Building, floor, zone','棟、階、区画')}</label><input id="query" type="search" autocomplete="off" enterkeyhint="search" placeholder="${T('C동 48층 18구역','C 48 18','C棟 48階 18区画')}">
  <label for="unit">${T('공조기','Air handler','空調機')}</label><select id="unit"></select><button id="clear">${T('지우기','Clear','消去')}</button><p id="found" role="status"></p>`
 function match(value){
  const text=value.trim().toUpperCase().replace('BUILDING','').trim()
  if(!text)return {list:units,zone:null}
  const m=!/AHU|^Z/.test(text)&&text.match(/^([ABC])?\D*(\d{1,2})?(?:\D+(\d{1,2}))?\D*$/)
  if(m&&(m[1]||m[2])){
   const [,b,f,n]=m,inside=z=>(!f||z.floor===+f)&&(!n||number(z)===+n)
   const list=units.filter(u=>(!b||u.building===b)&&u.zones.some(inside))
   return {list,zone:b&&f&&n&&list.length===1?list[0].zones.find(inside):null}
  }
  return {list:model.search(text,false),zone:null}
 }
 function fill(list){
  const order=u=>u.fault?faults.indexOf(u)-units.length:0
  get('unit').replaceChildren(...[...list].sort((a,b)=>order(a)-order(b)).map(u=>new Option(`${brief(u)} · ${spread(u.zones.slice(0,6))}${T('구역','','区画')}${u.fault?T(' · 고장',' · fault','・故障'):''} · ${u.id}`,u.id)))
 }
 get('query').oninput=()=>{
  const {list,zone}=match(get('query').value),typed=get('query').value.trim()
  if(!list.length)return put(get('found'),T('찾는 곳이 없습니다. C동 48층처럼 입력하세요.','Nothing found. Try C 48.','見つかりません。C棟 48階のように入力してください。'))
  fill(list)
  put(get('found'),typed?T(`공조기 ${list.length}대를 찾았습니다.`,list.length===1?'1 air handler found.':list.length+' air handlers found.',`空調機${list.length}台が見つかりました。`)+(zone?' '+named(zone)+' · '+T('15분 뒤 ','in 15 min ','15分後 ')+reading(zone):''):'')
  if(typed)choose(units.find(u=>u.id===get('unit').options[0].value),zone)
  else{state.zone=null;get('unit').value=state.unit.id;render()}
 }
 get('query').onkeydown=e=>{if(e.key==='Escape'&&!e.isComposing){e.preventDefault();get('query').value='';get('query').oninput()}}
 get('unit').onchange=()=>choose(units.find(u=>u.id===get('unit').value))
 get('clear').onclick=()=>{get('query').value='';get('query').oninput();get('query').focus()}

 put(get('readings').firstElementChild,T('층별 평균과 구역별 기록 보기','Floor averages and zone readings','階別平均と区画別の記録'))
 put(get('method').firstElementChild,T('계산 방법과 한계','How it is calculated','計算方法と限界'))
 put(get('method').querySelector('p'),T(
  '세 동을 합쳐 100층, 1,800구역, 공조기 75대인 가상 건물입니다. 공조기 한 대는 네 층에서 층마다 여섯 구역을 맡습니다. 구역은 100 m², 천장 높이 3 m이며 사람 수와 기록은 정해진 규칙으로 만든 예시 값입니다. 5분이 지났거나 CO₂와 PM₂.₅ 중 하나라도 빠진 기록은 계산에서 뺍니다. 고장이 나면 시간당 공기 교환이 3회에서 0.3회로 줄어든다고 봅니다. 15분 동안 사람 수는 그대로이고 한 사람이 CO₂를 초당 0.005 L 내보내며 새로 생기는 입자는 없다고 가정합니다. PM₂.₅는 1분에 1%씩 가라앉습니다. 바깥공기는 CO₂ 420 ppm, PM₂.₅ 6 µg/m³입니다. 평균은 모든 구역을 같은 비중으로 셉니다.',
  'A virtual campus of three buildings with 100 floors, 1,800 zones and 75 air handlers. Each unit serves six zones per floor on four floors. A zone is 100 m² with a 3 m ceiling. Headcounts and readings are example values made by a fixed rule. Readings older than 5 minutes, or missing CO₂ or PM₂.₅, are left out. A fault lowers the air change rate from 3 to 0.3 per hour. For 15 minutes the headcount stays the same, each person gives off 0.005 L of CO₂ per second and no new particles appear. PM₂.₅ settles at 1% per minute. Outdoor air has 420 ppm CO₂ and 6 µg/m³ PM₂.₅. Averages count every zone equally.',
  '3棟を合わせて100フロア、1,800区画、空調機75台の仮想の建物です。空調機1台が4フロアで各階6区画を受け持ちます。区画は100 m²、天井高3 mで、人数と記録は決まった規則で作った例の値です。5分を過ぎた記録や、CO₂とPM₂.₅のどちらかが欠けた記録は計算から除きます。故障すると換気回数は毎時3回から0.3回に下がるとします。15分間は人数が変わらず、1人が毎秒0.005 LのCO₂を出し、新しい粒子は発生しないと仮定します。PM₂.₅は1分に1%ずつ沈着します。外気はCO₂ 420 ppm、PM₂.₅ 6 µg/m³です。平均は全区画を同じ重みで数えます。'))
 put(get('limits'),T('모의 데이터로 계산한 결과이며 실제 설비와 연결되지 않습니다. 새로고침하면 처음으로 돌아갑니다. 1,000 ppm은 순서를 정하려고 고른 비교선이며 건강 기준이 아닙니다.','Calculated from synthetic data, with no link to real equipment. Reloading starts over. 1,000 ppm is a comparison line chosen to set the order, not a health limit.','模擬データによる計算で、実際の設備とはつながっていません。再読み込みすると最初に戻ります。1,000 ppmは順番を決めるための比較線で、健康基準ではありません。'))
 experimentLinks(get('related'),'../','campus/campus.html',lang)
 if(role){
  const back=get('related').querySelector('a[href*="/campus/?"]')
  back.id='back';back.href='index.html?role='+role+(query.get('lang')?'&lang='+encodeURIComponent(query.get('lang')):'')
 }
 fill(units);get('unit').value=state.unit.id
 render()
 let width=0
 new ResizeObserver(([e])=>{if(e.contentRect.width&&e.contentRect.width!==width){width=e.contentRect.width;draw()}}).observe(get('floors'))
})()
