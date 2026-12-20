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
  get('readings').open=false
  get('rows').innerHTML=zones.map(z=>'<tr><td>'+z.id+'</td><td>'+(z.age===null?'Missing':z.age+' min')+'</td>'+
    (quality(z)==='Current'?'<td>'+z.co2+'</td><td>'+z.pm+'</td>':'<td colspan="2">Excluded</td>')+'</tr>').join('')
  if(done){
    const difference=(key)=>(s.restored[key]-s.reduced[key]).toFixed(1)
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
