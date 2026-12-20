if(typeof document!=='undefined')setupDesk()
function setupDesk(){
  const ko=directDemo&&((new URLSearchParams(location.search).get('lang')||navigator.language).startsWith('ko'))
  const rooms=Object.keys(presets)
  const runs=new Map(rooms.map(name=>[name,incident(name)]))
  const requests=new Map()
  const drafts=new Map()
  const role=demoRole
  const direct=directDemo
  const field=role==='field',guest=role==='guest',staff=role==='staff'
  let manager=false,room=rooms[0],checking=false
  const titles={desk:'Control room',field:'Field inspection',owner:'Building overview',staff:'My spaces',guest:'Visitor feedback'}
  if(direct){
    document.title=titles[role]+' · Aetherion'
    el('lab').hidden=el('views').hidden=el('links').hidden=true
    el('desk').className=role
    el('desk').hidden=false
    manager=field||role==='desk'
    el('intro').textContent='Synthetic demo · This tab only. No live devices or messages.'
    el('desk').querySelector('footer').textContent='Simulated view only. No identity or access checks. Reload resets this exercise.'
    if(manager||role==='owner'){
      const link=el('campusLink')
      link.hidden=false
      link.href='campus.html?role='+role
      link.textContent=field?'Find a unit to inspect →':manager?'Compare campus faults →':'View campus impact →'
      requests.set(rooms[0],{feel:'Stuffy',done:false})
      requests.set(rooms[1],{feel:'Odor noticeable',done:true})
      requests.set(rooms[2],{feel:'Stuffy',done:false})
    }
    if(staff)requests.set(rooms[0],{feel:'Stuffy',done:true})
    if(guest){
      el('zones').hidden=el('trace').hidden=el('flow').hidden=true
      el('intro').textContent='Synthetic visit · No sign-in or installation. Your choice stays in this tab.'
    }
    if(ko)localizeDesk()
    if(role==='owner'){
      el('deskTitle').textContent=titles.owner
      for(const id of ['zones','trace','feedback','deskActions','queue','room','flow'])el(id).remove()
      overview()
      ownerReview()
      return
    }
  }
  function ownerReview(){
    const panel=el('summaryPanel')
    const pending=rooms.filter(n=>!requests.get(n)?.done)
    const tr=(kr,en)=>ko?kr:en
    el('intro').textContent=tr('30분 시점 · 모의 데이터 · 조회 전용','At minute 30 · Simulated · Read only')
    const history=document.createElement('details')
    history.id='history'
    history.innerHTML='<summary>'+tr('전체 공간 수치와 검토 이력','All readings and review history')+'</summary>'
    history.append(...panel.childNodes)
    const names=ko?['사무실','공장','학교 조리실']:rooms
    panel.innerHTML='<h3>'+tr('검토가 남은 공간 '+pending.length+'곳',pending.length+' spaces awaiting review')+'</h3>'+
      '<p>'+pending.join(' · ')+'</p><div id="locations"></div><section id="forecast" aria-live="polite"></section>'
    panel.append(history,el('campusLink'))
    const buttons=rooms.map((name,i)=>{
      const b=document.createElement('button')
      b.textContent=names[i]
      b.onclick=()=>show(i)
      el('locations').append(b)
      return b
    })
    function show(i){
      buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
      const {base,restored,start}=runs.get(rooms[i])
      const metric=(key,title,unit,digits)=>{
        const fmt=v=>v.toFixed(digits)
        const a=base[45][key],b=restored[45][key],top=Math.max(1,a,b)
        const bar=(label,v,color)=>'<div class="measure"><span>'+label+'</span><span class="rail"><i style="width:'+100*v/top+'%;background:'+color+'"></i></span><strong>'+fmt(v)+'</strong></div>'
        return '<div class="metric"><strong>'+title+' · '+unit+'</strong><span>'+tr('현재 ','Now ')+fmt(base[30][key])+'</span></div>'+
          bar(tr('저하 유지','Reduced'),a,'#75899c')+bar(tr('환기 복구','Restored'),b,'#00756b')
      }
      el('forecast').innerHTML='<small>'+names[i]+' · '+tr(start+'분부터 환기 저하','Reduced ventilation from minute '+start)+'</small>'+
        '<h4>'+tr('지금 복구하면 15분 뒤에는?','What changes in 15 minutes if restored now?')+'</h4>'+
        metric('co2','CO₂','ppm',0)+metric('pm','PM₂.₅','µg/m³',1)+
        '<small>'+tr('같은 오염원 조건에서 비교한 모의 농도입니다. 검토 완료는 설비 복구를 의미하지 않습니다.','Simulated with equal sources. A completed review does not confirm equipment recovery.')+'</small>'
    }
    show(rooms.indexOf(pending.reduce((a,b)=>runs.get(a).start<=runs.get(b).start?a:b, pending[0]||rooms[0])))
  }
  function overview(){
    const panel=el('summaryPanel')
    panel.hidden=false
    const open=rooms.filter(n=>!requests.get(n)?.done)
    const header=role==='owner'?'Read-only · ':''
    panel.innerHTML='<p>'+header+'<strong>'+open.length+' unresolved</strong> of '+rooms.length+' · '+(open.join(', ')||'All reviewed')+'</p>'+
      '<small>Minutes 0 → 30 · CO₂ in ppm · PM₂.₅ in µg/m³. Review status is separate from modeled air conditions.</small>'+
      '<table><thead><tr><th>Space</th><th>CO₂</th><th>PM₂.₅</th><th>Review</th></tr></thead><tbody>'+
      rooms.map(name=>{
        const {base,start}=runs.get(name)
        const series=(key,digits)=>[0,30].map(i=>base[i][key].toFixed(digits)).join(' → ')
        return '<tr><td>'+name+'<small>Reduced at '+start+'′</small></td><td>'+series('co2',0)+'</td><td>'+series('pm',1)+'</td><td>'+(requests.get(name)?.done?'Done':'Open')+'</td></tr>'
      }).join('')+'</tbody></table>'
    if(role==='owner'){
      panel.insertAdjacentHTML('beforeend','<h3>Open reviews over time</h3><small>Three synthetic requests opened at 10′, 12′ and 18′. Factory reviewed at 30′.</small>'+
        '<svg role="img" aria-label="Open reviews rose from zero to three and fell to two" viewBox="0 0 360 114" font-size="12" fill="#254963">'+
        [0,1,2,3].map(i=>'<path stroke="#dbe5eb" d="M24 '+(86-i*24)+'H336"/><text x="6" y="'+(90-i*24)+'">'+i+'</text>').join('')+
        '<path d="M24 86H124V62H144V38H204V14H324V38H336" fill="none" stroke="#165c90" stroke-width="3"/>'+
        [0,10,20,30].map(t=>'<text text-anchor="middle" x="'+(24+t*10)+'" y="107">'+t+'′</text>').join('')+'</svg>')
    }
  }
  for(const name of rooms){
    const button=document.createElement('button')
    button.onclick=()=>{if(checking)return;room=name;draw()}
    el('zones').append(button)
  }
  for(const id of ['analysis','occupant','manager']){
    el(id).onclick=()=>{
      pause()
      for(const button of el('views').children)button.setAttribute('aria-pressed',button.id===id)
      manager=id==='manager'
      el('desk').hidden=id==='analysis'
      el('lab').hidden=!el('desk').hidden
      if(!el('desk').hidden)draw()
    }
  }
  function trace(){
    if(el('desk').hidden||guest)return
    const {base,start}=runs.get(room)
    const w=Math.max(260,el('trace').clientWidth)
    const x=t=>40+(w-58)*t/30
    let graph='<small>Minutes 0–30 · Shading marks reduced ventilation from minute '+start+'.</small>'
    for(const key of ['co2','pm']){
      const series=base.slice(0,31).map(r=>r[key])
      const gas=key==='co2', unit=gas?'ppm':'µg/m³'
      const top=Math.ceil(Math.max(...series)/(gas?100:10))*(gas?100:10)
      const y=v=>100-85*v/top
      const points=series.map((v,i)=>x(i)+','+y(v)).join(' ')
      const change=series[30]-series[start]
      const fmt=v=>v.toFixed(gas?0:1)
      const label=(gas?'CO₂':'PM₂.₅')+' · '+fmt(series[30])+' '+unit
      const delta=(change>=0?'+':'')+fmt(change)+' '+unit+' since '+start+'′'
      graph+='<div class="row"><strong>'+label+'</strong><span>'+delta+'</span></div>'
      graph+=`<svg viewBox="0 0 ${w} 128" role="img" aria-label="${label}, ${delta}" font-size="12" fill="#385469">
      <rect x="${x(start)}" y="10" width="${x(30)-x(start)}" height="90" fill="#fcf0dd"/>
      ${[0,10,20,30].map(t=>`<path d="M${x(t)} 10V100" stroke="#cedce5"/><text x="${x(t)}" y="119" text-anchor="middle">${t}′</text>`).join('')}
      ${[0,top].map(v=>`<text x="34" y="${y(v)+4}" text-anchor="end">${v}</text>`).join('')}
      <path d="M${x(start)} 10V100" stroke="#995013" stroke-dasharray="4 3"/>
      <polyline points="${points}" stroke="${gas?'#125b94':'#995013'}" stroke-width="3" fill="none"/></svg>`
    }
    el('trace').innerHTML=graph
  }
  function fieldVisit(request,pending){
    if(!el('visitStatus')){
      const panel=document.createElement('div')
      panel.id='visitStatus'
      el('zones').after(panel)
      panel.after(el('checkLine'),el('message'))
      el('desk').querySelector('footer').before(el('campusLink'))
      const next=document.createElement('button')
      next.id='nextVisit'
      el('deskActions').prepend(next)
      el('desk').classList.add('visit')
    }
    const next=rooms.find(n=>n!==room&&!requests.get(n)?.done)
    const jump=el('nextVisit')
    jump.hidden=!request.done||!next
    jump.textContent=(ko?'다음 점검 · ':'Next · ')+(next||'')
    jump.onclick=()=>{
      if(!next)return
      room=next
      draw()
      el('zones').querySelector('[aria-pressed=true]').focus({preventScroll:true})
      el('desk').scrollIntoView({block:'start'})
    }
    const sample=runs.get(room).base[30]
    el('room').textContent=(ko?'30분 시점':'At 30 min')
    el('queue').hidden=true
    el('visitStatus').innerHTML='<small>'+(ko?'남은 점검 '+pending+'곳':pending+' remaining')+'</small><strong>'+room+' · '+(request.done?(ko?'점검 완료':'Reviewed'):request.feel)+'</strong>'
    el('visitStatus').insertAdjacentHTML('beforeend','<div class="readings">CO₂ '+Math.round(sample.co2)+' ppm · PM₂.₅ '+sample.pm.toFixed(1)+' µg/m³</div>')
    el('intro').textContent=ko?'모의 점검 · 실제 설비는 바뀌지 않습니다.':'Practice only · No equipment changes.'
    el('respond').textContent=checking?(ko?'점검 완료':'Finish check'):(ko?'이 공간 점검하기':'Start check')
    el('respond').disabled=checking
    el('checkedRoom').onchange=()=>{el('respond').disabled=!el('checkedRoom').checked}
    el('checkLine').lastChild.textContent=ko?' 공간과 농도 추이를 확인했습니다':' I checked the space and its readings'
    el('undo').textContent=ko?'점검 되돌리기':'Undo review'
  }
  function compareAir(){
    const {base,restored}=runs.get(room)
    let box=el('recovery')
    if(!box){
      box=document.createElement('section')
      box.id='recovery'
      el('trace').before(box)
    }
    const lastKey=el('pollutant')?.value||'co2',lastMinute=el('minute')?.value||45
    box.innerHTML='<h3>'+(ko?'30분에 환기를 복구한다면?':'What if ventilation resumes at 30 min?')+'</h3>'+
      '<div class="row"><select id="pollutant" aria-label="'+(ko?'오염물질':'Pollutant')+'"><option value="co2">CO₂</option><option value="pm">PM₂.₅</option></select><strong id="difference"></strong></div>'+
      '<div id="paths"></div><input id="minute" type="range" min="30" max="60" value="45" style="width:100%;height:36px" aria-label="'+(ko?'경과 시간(분)':'Elapsed minutes')+'"><div class="row"><span>30′</span><b id="at"></b><span>60′</span></div><div id="values" class="row"></div>'
    function paint(){
      const key=el('pollutant').value, m=+el('minute').value
      const format=v=>v.toFixed(key==='pm'?1:0)+(key==='pm'?' µg/m³':' ppm')
      const series=[base,restored].map(a=>a.slice(30,61).map(v=>v[key]))
      const lo=Math.min(...series.flat()),range=Math.max(...series.flat())-lo||1
      const colors=['#9c4b16','#006e69'], x=i=>8+10*i,y=v=>102-92*(v-lo)/range
      const labels=ko?['환기 저하 유지','환기 복구']:['Reduced','Restored']
      const rounded=v=>Number(v.toFixed(key==='pm'?1:0))
      const diff=rounded(base[m][key])-rounded(restored[m][key])
      el('at').textContent=m+'′'
      el('difference').textContent=format(Math.abs(diff))+(diff>0?(ko?' 감소':' lower'):diff<0?(ko?' 증가':' higher'):(ko?' 차이':' difference'))
      el('paths').innerHTML='<svg viewBox="0 0 316 114" style="width:100%;max-height:180px;display:block" aria-hidden="true"><path d="M8 10H308M8 56H308M8 102H308M'+x(m-30)+' 4V110" stroke="#c6d4dc"/>'+
        series.map((a,i)=>'<polyline fill="none" stroke="'+colors[i]+'" stroke-width="2.5" stroke-dasharray="'+(i?'none':'6 4')+'" points="'+a.map((v,j)=>x(j)+','+y(v)).join(' ')+'"/><circle cx="'+x(m-30)+'" cy="'+y(a[m-30])+'" r="4" fill="'+colors[i]+'"/>').join('')+'</svg>'
      el('values').innerHTML=series.map((a,i)=>'<b style="color:'+colors[i]+'">'+(i?'━ ':'┄ ')+labels[i]+' '+format(a[m-30])+'</b>').join('')
    }
    el('minute').value=lastMinute
    el('pollutant').value=lastKey
    el('minute').oninput=el('pollutant').onchange=paint
    paint()
  }
  function draw(message=''){
    const request=requests.get(room)
    const {base,restored,start}=runs.get(room)
    el('deskTitle').textContent=direct?titles[role]:manager?'Ventilation review':'Space comfort'
    el('room').textContent=guest?room:room+' · Minute 30'
    if(role==='desk'){
      overview()
      if(!el('allRooms')){
        const list=document.createElement('details')
        list.id='allRooms'
        list.innerHTML='<summary style="cursor:pointer;padding:12px 0;font-weight:700">'+(ko?'전체 공간 비교':'Compare all spaces')+'</summary>'
        el('summaryPanel').before(list)
        list.append(el('summaryPanel'))
      }
    }
    el('checkLine').hidden=el('cancel').hidden=!checking
    el('checkedRoom').checked=false
    el('zones').hidden=guest||checking
    el('flow').textContent=ko?start+'분부터 '+presets[room][3]+' → 0.3회/h':presets[room][3]+' → 0.3 air changes/h at '+start+'′'
    rooms.forEach((name,i)=>{
      const button=el('zones').children[i],r=requests.get(name)
      button.setAttribute('aria-pressed',room===name)
      button.innerHTML=name+'<small>'+(r?(r.done?'Reviewed':'Requested'):manager?'No request':'No feedback')+'</small>'
    })
    trace()
    if(direct&&manager)compareAir()
    const pending=[...requests.values()].filter(r=>!r.done).length
    el('queue').textContent=(manager?pending+' pending · ':'')+(request?
      request.feel+' · '+(request.done?'Review complete':'Ventilation requested'):'No request for this space.')
    el('feedback').hidden=manager||!!request
    el('comfort').value=drafts.get(room)||''
    el('comfort').removeAttribute('aria-invalid')
    el('respond').hidden=manager?(!request||request.done):!!request?.done
    el('respond').textContent=manager?'Compare simulated recovery':request?'Withdraw request':'Request ventilation'
    el('undo').hidden=!manager||!request?.done
    el('outcome').innerHTML=''
    if(request?.done){
      const row=(name,r)=>'<tr><td>'+name+'</td><td>'+Math.round(r.co2)+'</td><td>'+r.pm.toFixed(1)+'</td></tr>'
      el('outcome').innerHTML='<h3>Simulated follow-up</h3><small>Restore '+presets[room][3]+' air changes/h at 30′. Same sources in both paths.</small><table><thead><tr><th>Scenario</th><th>CO₂ ppm</th><th>PM₂.₅ µg/m³</th></tr></thead><tbody>'+
        row('Before · 30′',base[30])+row('Reduced · 45′',base[45])+row('Restored · 45′',restored[45])+'</tbody></table>'
    }
    if(field){
      fieldVisit(request,pending)
      if(checking)el('queue').textContent='Checking '+room+' · '+request.feel
    }
    if(staff){
      if(request?.done){
        el('respond').hidden=false
        el('respond').textContent='New check-in'
      }
      if(!request)el('queue').textContent='Your response is remembered per space until reload.'
    }
    if(guest){
      let chart=el('guestAir')
      if(!chart){chart=document.createElement('div');chart.id='guestAir';el('queue').after(chart)}
      const peak=Math.max(...base.slice(0,31).map(r=>r.co2))
      chart.innerHTML='<strong>Office · CO₂ trend</strong><svg viewBox="0 0 310 84" style="width:100%;max-height:135px" role="img" aria-label="Simulated CO₂ trend"><path d="M5 60H305" stroke="#afc1ce"/><polyline fill="none" stroke="#007867" stroke-width="3" points="'+base.slice(0,31).map((r,i)=>(5+i*10)+','+(58-52*(r.co2-400)/Math.max(1,peak-400))).join(' ')+'"/><g fill="#214154" font-size="13"><text x="5" y="79">0 min · '+Math.round(base[0].co2)+' ppm</text><text text-anchor="end" x="305" y="79">30 min · '+Math.round(base[30].co2)+' ppm</text></g></svg>'
      el('queue').textContent=request?'Saved locally · '+request.feel:'No personal details needed.'
      el('respond').textContent=request?'Remove feedback':'Save feedback'
    }
    el('message').textContent=field&&checking?'':message
  }
  el('comfort').onchange=()=>{drafts.set(room,el('comfort').value);el('comfort').removeAttribute('aria-invalid');el('message').textContent=''}
  el('respond').onclick=()=>{
    const r=requests.get(room)
    if(manager){
      if(!r||r.done)return
      if(field&&!checking){
        checking=true
        draw('Check the selected room before finishing.')
        el('checkedRoom').focus()
        return
      }
      if(field&&!el('checkedRoom').checked){
        el('message').textContent='Confirm the room review or cancel.'
        el('checkedRoom').focus()
        return
      }
      checking=false
      r.done=true
      draw(field?(ko?'점검을 기록했습니다. 실제 설비는 바뀌지 않습니다.':'Review recorded. Equipment unchanged.'):'Simulation complete. No device was changed.')
      if(field){
        const target=el('nextVisit').hidden?el('undo'):el('nextVisit')
        target.focus({preventScroll:true})
        el('desk').scrollIntoView({block:'start'})
      }else el('undo').focus()
    }else if(r){
      requests.delete(room)
      draw(guest?'Feedback removed.':r.done?'Ready for another check-in.':'Request withdrawn.')
    }else{
      const feel=el('comfort').value
      if(!feel){
        el('message').textContent='Choose a comfort response first.'
        el('comfort').setAttribute('aria-invalid','true')
        el('comfort').focus()
        return
      }
      requests.set(room,{feel,done:false})
      draw(direct?'Saved in this demo only.':'Saved locally. Open Manager to review.')
    }
  }
  el('undo').onclick=()=>{
    requests.get(room).done=false
    draw('Review undone. The request is pending.')
    el('respond').focus()
  }
  el('cancel').onclick=()=>{
    checking=false
    draw('Check cancelled. Request still pending.')
    el('respond').focus()
  }
  if(direct)draw()
  let width=0
  new ResizeObserver(([e])=>{
    if(e.contentRect.width && width!==e.contentRect.width){width=e.contentRect.width;trace()}
  }).observe(el('trace'))
}

function localizeDesk(){
  document.documentElement.lang='ko'
  const terms={
    'Control room':'공기질 관제실','Field inspection':'환기 현장 점검','Building overview':'건물 공기질 요약','My spaces':'내 공간','Visitor feedback':'방문 공간 의견',
    'SYNTHETIC DATA ONLY':'모의 데이터','Synthetic demo · This tab only. No live devices or messages.':'모의 실험입니다. 실제 설비를 제어하거나 메시지를 보내지 않습니다.',
    'Synthetic visit · No sign-in or installation. Your choice stays in this tab.':'로그인이나 설치 없이 체험하세요. 응답은 이 탭에만 남습니다.',
    'Simulated view only. No identity or access checks. Reload resets this exercise.':'인증 없는 모의 화면입니다. 새로고침하면 초기화됩니다.',
    'Find a unit to inspect':'점검할 설비 찾기','Compare campus faults':'건물 전체 장애 비교','View campus impact':'건물 전체 영향 보기',
    'Read-only':'조회 전용','unresolved':'건 미검토',' of ':' / ','All reviewed':'모두 검토함',
    'Minutes 0 → 30 · CO₂ in ppm · PM₂.₅ in µg/m³. Review status is separate from modeled air conditions.':'0분 → 30분 · CO₂ (ppm) · PM₂.₅ (µg/m³). 검토 완료는 공기질 회복을 뜻하지 않습니다.',
    'Space':'공간','Review complete':'검토 완료','Reviewed':'검토함','Review undone. The request is pending.':'검토를 취소해 다시 대기 중입니다.','Review':'검토','Done':'완료','Open reviews over time':'미검토 요청 추이','Open':'대기',
    'Three synthetic requests opened at 10′, 12′ and 18′. Factory reviewed at 30′.':'10분, 12분, 18분에 접수된 모의 요청 중 공장은 30분에 검토했습니다.',
    'Office':'사무실','Factory':'공장','School kitchen':'학교 조리실','Requested':'요청함','No request for this space.':'이 공간에 요청이 없습니다.','No request':'요청 없음','No feedback':'의견 없음',
    'Minute 30':'30분 시점',' air changes/h at ':'회/h · 시점 ','Reduced at ':'환기 저하 ','Minutes 0–30 · Shading marks reduced ventilation from minute ':'0~30분 · 음영은 환기 저하 구간입니다. 시작 시점(분) ',
    ' since ':' · 기준 시점 ','pending':'건 대기','Stuffy':'답답해요','Odor noticeable':'냄새가 나요','Comfortable':'쾌적해요','Unsure':'잘 모르겠어요',
    'Ventilation requested':'환기 요청함','How does this space feel?':'공간이 어떻게 느껴지나요?','Choose a response':'응답 선택','I reviewed this space and its trend':'공간과 변화 추이를 확인했습니다',
    'Compare simulated recovery':'복구 결과 검토 완료','Withdraw request':'요청 철회','Request ventilation':'환기 요청','Undo review':'검토 되돌리기','Cancel':'취소',
    'Simulated follow-up':'모의 복구 결과','Restore ':'복구 환기량 ','. Same sources in both paths.':'. 오염원 조건은 동일합니다.','Scenario':'조건','Before':'복구 직전','Reduced':'저하 유지','Restored':'복구',
    'Finish check':'점검 완료','Start check':'점검 시작','Checking ':'점검 중 ','New check-in':'새 의견 남기기','Your response is remembered per space until reload.':'응답은 새로고침 전까지 공간별로 저장됩니다.',
    'CO₂ trend':'CO₂ 추이',' min · ':'분 · ','Saved locally':'이 탭에 저장함','No personal details needed.':'개인정보는 필요하지 않습니다.','Remove feedback':'의견 삭제','Save feedback':'의견 저장',
    'Check the selected room before finishing.':'완료 전에 선택한 공간을 확인하세요.','Confirm the room review or cancel.':'점검 확인란을 선택하거나 취소하세요.','Simulation complete. No device was changed.':'모의 실험 완료. 실제 설비는 변경되지 않았습니다.',
    'Feedback removed.':'의견을 삭제했습니다.','Ready for another check-in.':'새 의견을 남겨 주세요.','Request withdrawn.':'요청을 철회했습니다.','Choose a comfort response first.':'먼저 응답을 선택하세요.','Saved in this demo only.':'이 데모에만 저장했습니다.','Check cancelled. Request still pending.':'점검 취소. 요청은 대기 중입니다.'
  }
  for(const o of el('comfort').options)o.value=o.value
  const pairs=Object.entries(terms).sort((a,b)=>b[0].length-a[0].length)
  function translate(node){
    if(node.nodeType===3){
      const before=node.data
      if(!/[a-z]/i.test(before))return
      let after=before
      for(const [a,b] of pairs)after=after.replaceAll(a,b)
      if(after!==before)node.data=after
    }else for(const child of node.childNodes)translate(child)
  }
  for(const node of [document.querySelector('header'),document.querySelector('title'),el('desk')]){
    translate(node)
    new MutationObserver(records=>records.forEach(r=>r.addedNodes.forEach(translate))).observe(node,{childList:true,subtree:true})
  }
}
