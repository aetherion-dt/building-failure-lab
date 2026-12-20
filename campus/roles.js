if(typeof document!=='undefined')setupDesk()
function setupDesk(){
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
    if(role==='owner'){
      el('deskTitle').textContent=titles.owner
      for(const id of ['zones','trace','feedback','deskActions','queue','room','flow'])el(id).remove()
      overview()
      return
    }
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
  function draw(message=''){
    const request=requests.get(room)
    const {base,restored,start}=runs.get(room)
    el('deskTitle').textContent=direct?titles[role]:manager?'Ventilation review':'Space comfort'
    el('room').textContent=guest?room:room+' · Minute 30'
    if(role==='desk')overview()
    el('checkLine').hidden=el('cancel').hidden=!checking
    el('checkedRoom').checked=false
    el('zones').hidden=guest||checking
    el('flow').textContent=presets[room][3]+' → 0.3 air changes/h at '+start+'′'
    rooms.forEach((name,i)=>{
      const button=el('zones').children[i],r=requests.get(name)
      button.setAttribute('aria-pressed',room===name)
      button.innerHTML=name+'<small>'+(r?(r.done?'Reviewed':'Requested'):manager?'No request':'No feedback')+'</small>'
    })
    trace()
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
      el('respond').textContent=checking?'Finish check':'Start check'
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
    el('message').textContent=message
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
      draw('Simulation complete. No device was changed.')
      el('undo').focus()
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
