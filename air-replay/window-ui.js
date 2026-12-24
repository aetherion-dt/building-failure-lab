const example=parseWindow('{"schema":"occupancy-window-v1","source":"synthetic","zone":"F3","start":"12:15","stepMinutes":15,"counts":[null,0,3,4]}')
let occupancy=null,loadId=0
function download(name,text,type){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([text],{type}))
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function applyWindow(w){
  loadId++
  pause()
  occupancy=w
  el('error').textContent=''
  render()
}
function bindWindow(){
  el('occupancyFile').onchange=async e=>{
    const file=e.target.files[0]
    if(!file)return
    e.target.value=''
    const id=++loadId
    try{
      if(file.size>16384)throw Error()
      const w=parseWindow(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()))
      if(id===loadId)applyWindow(w)
    }catch{
      if(id===loadId)el('error').textContent='Rejected. Expected a synthetic occupancy-window-v1 JSON file up to 16 KiB. Current input unchanged.'
    }
  }
  el('example').onclick=()=>applyWindow(example)
  el('preset').onclick=()=>applyWindow(null)
  el('json').onclick=()=>download('occupancy-window.json',JSON.stringify(occupancy||example),'application/json')
  el('csv').onclick=()=>{
    const place=el('place').value
    download('air-comparison.csv',csv(place,occupancy,compare(place,occupancy)),'text/csv')
  }
}
function summary(place,log){
  const w=occupancy
  showGuidance(place,w)
  showTrial()
  el('json').textContent=w?'Export JSON':'Example JSON'
  el('window').textContent=w?w.zone+' · '+w.start+' · 15 min blocks · '+w.counts.map(n=>n??'Unknown (0–40)').join(' / ')+' people':
    'Preset occupancy · '+presets[place][1]+' people'
  el('uncertain').hidden=!w?.counts.includes(null)
  const samples=log.filter(r=>r.arrival!=null)
  const a=samples.at(-2),b=samples.at(-1)
  const quality=['Late','Pending','Missing'].map(s=>s+' '+log.filter(r=>r.state===s).length)
  const delta=k=>((b[k]-a[k])/(b.at-a.at)).toFixed(2)
  el('quality').textContent='Received '+samples.length+'/'+log.length+' · '+quality.join(' · ')+
    ' · Repeats '+log.reduce((n,r)=>n+(r.retries?.length||0),0)
  el('gaps').textContent=log.filter(r=>r.state!=='On time').map(r=>{
    const end=r.state==='Late'?r.arrival:r.state==='Pending'?+el('seek').value:Math.min(+el('seek').value,r.at+5)
    return r.state+' '+r.at+'–'+end+' min'
  }).join(' · ')
  el('trend').textContent=a?'Last two received samples by collection time · '+a.at+'–'+b.at+' min · CO₂ '+delta('co2')+' ppm/min · PM₂.₅ '+delta('pm')+' µg/m³/min'+(b.at-a.at>5?' · gap spanned':''):'Trend requires two samples.'
  const on=v=>v?'On':'Off'
  el('results').innerHTML=compare(place,w).map(r=>{
    const active=r.vent===el('vent').checked&&r.hood===el('hood').checked
    return '<tr class="'+(active?'chosen':'')+'"><td>'+on(r.vent)+' / '+on(r.hood)+'</td><td>'+r.metric+'</td>'+
      [r.peak,r.area,r.recovery].map(n=>'<td>'+n.toFixed(1)+'</td>').join('')+'</tr>'
  }).join('')
}

let lastGuide=''
function showGuidance(place,w){
  const key=JSON.stringify([place,w,el('vent').checked])
  if(lastGuide===key)return
  lastGuide=key
  const target=el('guidance')
  target.replaceChildren()
  el('method').hidden=!w?.counts.includes(null)
  if(el('method').hidden)return
  const [h,m]=w.start.split(':').map(Number)
  const clock=i=>{
    const t=h*60+m+i*15
    return String(Math.floor(t/60)%24).padStart(2,'0')+':'+String(t%60).padStart(2,'0')+(t>=1440?' (+1d)':'')
  }
  for(const vent of [true,false]){
    const {gap,gain,blocks,peaks}=peakGuidance(place,w,vent)
    // The gap matches a subtraction of the two peaks in the table above.
    const shown=(peaks[1].toFixed(1)-peaks[0].toFixed(1)).toFixed(1)
    const tr=target.insertRow()
    if(vent===el('vent').checked)tr.className='chosen'
    const cell=tr.insertCell()
    cell.colSpan=5
    const title=document.createElement('div')
    title.textContent='Vent '+(vent?'on':'off')+' · Either hood setting · CO₂ peak gap '+shown+' ppm'
    cell.append(title)
    const detail=document.createElement('small')
    detail.textContent=blocks.length?'Observe '+blocks.map(i=>clock(i)+'–'+clock(i+1)).join(' or ')+
      ' · Mean gap reduction '+(gap-gain<1e-8?shown:gain.toFixed(1))+' ppm':'No single observation narrows the peak gap.'
    cell.append(detail)
  }
}

function showTrial(){
  const trial=el('trial')
  trial.hidden=el('place').value!=='School kitchen'
  if(trial.hidden)return
  const delay=+el('delay').value, vent=el('vent').checked
  const {immediate:a,delayed:b}=kitchenTrial(vent,occupancy,delay)
  el('lag').textContent=delay+' min'
  el('trialInfo').textContent='Ventilation '+(vent?'on':'off')+' · Same occupancy and release (minutes 10–35) · Both runs use a hood.'
  const row=(label,p,i)=>'<tr><td>'+label+'</td><td>'+p.toFixed(1)+'</td><td>'+i.toFixed(1)+'</td></tr>'
  const change=key=>b[key].toFixed(1)-a[key].toFixed(1)
  el('trialRows').innerHTML=row('10 · Immediate',a.peak,a.area)+row((10+delay)+' · Selected',b.peak,b.area)+
    row('Change',change('peak'),change('area'))
}
