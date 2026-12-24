const get=id=>document.getElementById(id)
const mode=new URLSearchParams(location.search).get('role')
const owner=mode==='owner',field=mode==='field'
const model=campusState()
const units=model.units
const selector=get('unit')
let selected=null
if(owner||field||mode==='desk'){
  get('back').href='index.html?role='+mode
  get('back').textContent='Back to overview'
}
if(owner){
  get('title').textContent='Unresolved air handling faults'
  get('actions').remove()
}else if(field)get('title').textContent='Check one air handler'
function status(u){return model.pending(u)?'Open':model.reviewed(u)?'Modeled recovery':'Normal'}
function totals(){
  const pending=model.search('',true)
  const zones=pending.flatMap(u=>u.zones)
  const stats=assess(zones)
  get('totals').textContent=pending.length+' open faults · '+zones.length+' affected zones · '+(zones.length-stats.count)+' excluded'
  get('buildings').textContent=['A','B','C'].map(b=>b+' · '+pending.filter(u=>u.building===b).length+' open').join('   /   ')
}
function search(){
  const matches=model.search(get('query').value,false).sort((a,b)=>Number(model.pending(b))-Number(model.pending(a)))
  selector.replaceChildren(...matches.map(u=>new Option(u.id+' · '+status(u),u.id)))
  selector.disabled=!matches.length
  get('found').textContent=matches.length?matches.length+' matches':'No matching unit'
  get('help').textContent=matches.length?'Open faults first. Search includes all units.':'Try A-AHU-01 or reset the search.'
  show()
}
const impactLang=(new URLSearchParams(location.search).get('lang')||document.documentElement.lang).split('-')[0]
const localImpact=(en,ko,ja)=>impactLang==='ko'?ko:impactLang==='ja'?ja:en
const metric=get('impactMetric')
metric.setAttribute('aria-label',localImpact('Floor comparison metric','층별 비교 지표','階別比較の指標'))
function floorImpact(u,s,done,animate=false){
  const key=metric.value
  const tr=localImpact
  const phase=!s.count?'missing':!u.fault?'normal':done?'restored':'reduced'
  get('detail').dataset.phase=phase
  const unit=key==='co2'?' ppm':' µg/m³'
  const format=v=>(v>0?'+':'')+v.toFixed(1)
  const change=(a,b)=>+(a.toFixed(1)-b.toFixed(1)).toFixed(1)
  const base=u.fault?s.reduced:s.before
  const label=!u.fault?tr('Normal','정상','正常'):done?tr('Recovered','복구','復旧'):tr('Preview','복구 예측','復旧予測')
  get('impactStatus').textContent=s.count?label+' · '+format(change(s.restored[key],base[key]))+unit:tr('Comparison unavailable','비교 불가','比較不可')
  get('impactNote').textContent=tr('Simulated floor Δ · ','층별 모의 변화량 · ','階別の試算差 · ')+
    (u.fault?tr('Recovery − reduced at +15 min','15분 후 복구 − 저하 유지','15分後の復旧 − 低下継続'):tr('Normal at +15 min − snapshot','15분 후 정상 − 현재','15分後の正常 − 現在'))+
    tr(' · Bars scaled to largest absolute floor difference.',' · 가장 큰 층별 절댓값 기준',' · 階別の最大絶対値を基準に表示')
  const floors=[...get('floors').children]
  const values=floors.map((_,i)=>{
    const a=assess(u.zones.filter(z=>z.floor===u.first+3-i))
    return a.count?a.restored[key]-(u.fault?a.reduced:a.before)[key]:null
  })
  const max=Math.max(...values.map(Math.abs))||1
  floors.forEach((floor,i)=>{
    const effect=floor.querySelector('.effect')||document.createElement('span')
    effect.className='effect'
    effect.translate=false
    effect.textContent=values[i]===null?'—':format(values[i])
    effect.style.setProperty('--ratio',Math.abs(values[i])/max)
    if(!effect.parentNode)floor.append(effect)
  })
  if(!s.count)return
  const rows=get('compare').querySelectorAll('tbody tr')
  const active=done||!u.fault?rows.length-1:1
  const data=u.fault?[s.before,s.reduced,s.restored]:[s.before,s.restored]
  rows[active].setAttribute('data-active','')
  rows[active].setAttribute('aria-current','true')
  for(const [col,k] of ['co2','pm'].entries()){
    const max=Math.max(...data.map(d=>d[k]))||1
    rows.forEach((row,j)=>{
      const cell=row.cells[col+1]
      cell.classList.add('meter')
      cell.style.setProperty('--bar',j===0?'var(--ink)':j===1&&u.fault?'var(--reduced)':'var(--restored)')
      const end=data[j][k]/max
      cell.style.setProperty('--ratio',end)
      if(animate&&typeof KeyframeEffect!=="undefined"&&"pseudoElement" in KeyframeEffect.prototype&&j===active&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&cell.animate){
        const start=data[done?1:2][k]/max
        cell.animate([{transform:'scaleX('+start+')'},{transform:'scaleX('+end+')'}],
          {pseudoElement:'::after',duration:520,easing:'ease-out'})
      }
    })
  }
}
metric.onchange=()=>{if(selected)floorImpact(selected,assess(selected.zones),model.reviewed(selected))}
function show(message=''){
  selected=units.find(u=>u.id===selector.value)
  get('detail').hidden=!selected
  if(!selected)return
  const u=selected,zones=u.zones,s=assess(zones)
  const query=get('query').value.trim().toUpperCase()
  get('name').textContent=u.id
  get('state').textContent=status(u)
  get('scope').textContent='Floors '+u.first+'–'+(u.first+3)+' · '+zones.length+' zones · '+zones.filter(z=>z.meeting).length+' meeting'
  get('floors').innerHTML=[3,2,1,0].map(i=>'<div class="floor"><b>F'+(u.first+i)+'</b>'+
    zones.slice(i*6,i*6+6).map(z=>{
      const q=quality(z)
      const label=z.id+' '+q+(z.meeting?' meeting room':' workspace')
      return '<span role="img" aria-label="'+label+'" title="'+label+'" class="'+q+(query===z.id?' match':'')+'">'+
        (z.meeting?'M':'W')+z.id.slice(-2)+(q==='Missing'?'×':q==='Stale'?'!':'')+'</span>'
    }).join('')+'</div>').join('')
  get('coverage').textContent=s.count+' current · '+s.stale+' stale · '+s.missing+' missing'
  const row=(label,r)=>'<tr><td>'+label+'</td><td>'+r.co2.toFixed(1)+'</td><td>'+r.pm.toFixed(1)+'</td></tr>'
  const done=model.reviewed(u)
  get('compare').innerHTML=s.count?
    '<table><thead><tr><th>Zone mean</th><th>CO₂ ppm</th><th>PM₂.₅ µg/m³</th></tr></thead><tbody>'+
    row('Snapshot',s.before)+(u.fault?row('Reduced · +15 min',s.reduced):'')+
    row(!u.fault?'Normal · +15 min':done?'Recovered · +15 min':'Preview · +15 min',s.restored)+'</tbody></table>'+
    '<small>Same '+s.count+' zones · +15 min modeled</small>':
    '<p role="alert">No current readings. Comparison unavailable. Check data coverage.</p>'
  floorImpact(u,s,done,!!message)
  get('readings').open=false
  get('rows').innerHTML=zones.map(z=>'<tr><td>'+z.id+'</td><td>'+(z.age===null?'Missing':z.age+' min')+'</td>'+
    (quality(z)==='Current'?'<td>'+z.co2+'</td><td>'+z.pm+'</td>':'<td colspan="2">Excluded</td>')+'</tr>').join('')
  if(done){
    const difference=(key)=>(s.restored[key].toFixed(1)-s.reduced[key].toFixed(1)).toFixed(1)
    const result=document.createElement('p')
    result.textContent='Δ vs reduced · CO₂ '+difference('co2')+' ppm · PM₂.₅ '+difference('pm')+' µg/m³'
    get('compare').append(result)
  }
  if(!owner){
    get('notice').textContent=message
    get('work').disabled=!u.fault||!s.count
    get('work').textContent=done?'Roll back simulation':!u.fault?'No open fault':!s.count?'Await fresh readings':field?'Confirm simulated check':'Simulate recovery'
  }
}
if(!owner)get('work').onclick=()=>{
  const u=selected
  if(!u)return
  const done=model.reviewed(u)
  if(!(done?model.undo(u):model.apply(u)))return
  selector.selectedOptions[0].textContent=u.id+' · '+status(u)
  totals()
  show(done?'Prior state restored.':'Model updated only. No command sent.')
}
get('query').oninput=search
get('query').onkeydown=e=>{
  if(e.isComposing)return
  if(e.key==='Escape'){e.preventDefault();get('query').value='';search()}
  if(e.key==='Enter'&&selected){
    e.preventDefault()
    selector.focus({preventScroll:true})
  }
}
selector.onchange=()=>show()
get('clear').onclick=()=>{get('query').value='';search();get('query').focus()}
get('found').setAttribute('aria-live','polite')
totals()
search()
