'use strict'
// Transit progress is elapsed duct delay. Room delivery stays zero until arrival.
function deliveryMeter(T,names,states){
 const box=document.createElement('div')
 box.className='deliveryMeter'
 box.setAttribute('role','group')
 box.setAttribute('aria-label',T('방에 도달한 바깥 공기의 양','Air delivered to rooms','各室に届く給気量'))
 const branches=['North','South'].map(id=>{
  const node=document.createElement('div')
  node.className='branchFlow'
  node.innerHTML='<div><b></b><span></span></div><i><em></em></i><strong></strong>'
  node.querySelector('b').textContent=names[id]
  box.append(node)
  return node
 })
 const audio=document.createElement('div')
 audio.className='routeTools'
 box.append(audio)
 document.getElementById('instantTime').after(box)
 const cue=replayCues(audio,T)
 const put=(el,t)=>{if(el.textContent!==t)el.textContent=t}
 let last=''
 return (r,plant,at,delay,play)=>{
  const signature=plant.ducts.map(d=>d.source+'-'+d.arrived).join()
  if(play&&last&&last!==signature)cue(plant.ducts.some(d=>d.source!==2&&!d.arrived)?'air':plant.ducts.every(d=>d.arrived)?'ready':r.event==='Fault window'?'stop':'air')
  last=signature
  return branches.map((el,k)=>{
   const d=plant.ducts[k]
   const transit=d.source!==2&&!d.arrived
   const when=d.source===1?r.spareArrival:r.restored
   const fraction=transit&&delay&&when!==null?Math.max(0,Math.min(1,1-(when-at)/delay)):d.arrived?1:0
   const ids=[3*k,3*k+1,3*k+2]
   const amount=ids.reduce((n,i)=>n+(r.zones[i].stopped?0:3*rooms[i][2]),0)
   const state=plant.target===k&&plant.spare==='starting'?states.starting:states[plant.fans[k]]
   const label=transit?T('이동 ','Transit ','送風 ')+Math.floor(100*fraction)+'%':
    !d.arrived?state:!amount?T('말단 정지','No outlets','末端停止'):d.source===1?T('예비 팬','Spare','予備機'):T('주 팬','Primary','主機')
   const kind=transit?'moving':amount>0?d.source?'spare':'normal':'off'
   if(el.dataset.state!==kind)el.dataset.state=kind
   const share=amount/ids.reduce((n,i)=>n+rooms[i][2]*3,0)
   el.style.setProperty('--delivered',(transit?fraction:share)*100+'%')
   put(el.querySelector('span'),label)
   put(el.querySelector('strong'),amount.toLocaleString('en-US')+' m³/h')
   return fraction
  })
 }
}

// Two independent scales: the source split and the removal rate from the room.
function captureMeter(T){
 const box=document.createElement('div')
 box.className='captureMeter'
 box.innerHTML='<div class="massSplit"><div><b></b><span></span></div><i><em></em><em></em></i></div><div class="massOut"><div><b></b><span></span></div><i><em></em></i></div><div class="routeTools"></div>'
 document.getElementById('stMin').after(box)
 const cue=replayCues(box.lastElementChild,T)
 const [split,out]=box.children
 let previous
 return (s,play)=>{
  if(play&&previous){
   if(!previous.active&&s.active)cue('air')
   else if(s.source!==previous.source)cue(s.source?'tap':'stop')
  }
  previous=s
  const {emitted,captured,room,carried}=s.balance
  const share=v=>emitted?Math.round(100*v/emitted):0
  const pct=v=>emitted?share(v)+'%':'—'
  split.querySelector('b').textContent=T('후드 ','Hood ','フード ')+pct(captured)
  split.querySelector('span').textContent=T('실내 ','Room ','室内 ')+pct(room)
  split.style.setProperty('--capture',share(captured)+'%')
  split.style.setProperty('--escape',share(room)+'%')
  out.querySelector('b').textContent=s.vent?T('환기 배출','Fan out','換気排出'):T('자연 교환','Passive','自然換気')
  out.querySelector('span').textContent=(carried/1000).toFixed(1)+' mg/'+T('분','min','分')
  out.style.setProperty('--out',Math.min(100,100*carried/s.release)+'%')
  out.title=T('조리 중 분당 발생량 대비 공기 교환으로 나가는 양','Removal by air exchange relative to the cooking emission rate','調理時の発生速度に対する空気交換による排出速度')
  out.dataset.fan=s.vent?'on':'off'
 }
}
