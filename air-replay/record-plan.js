// Inspection bookmarks are user annotations. They never populate the room simulation.
;(()=>{
 const root=document.querySelector('[data-week]')?.shadowRoot
 if(!root?.querySelector('.replay')||!window.taltechPlan)return
 const lang=(new URLSearchParams(location.search).get('lang')||document.documentElement.lang).split('-')[0]
 const t=(en,ko,ja)=>lang==='ko'?ko:lang==='ja'?ja:en
 const floors=window.taltechPlan(), levels=['B1','1F','2F','3F']
 const date=root.querySelector('.line select'), slider=root.querySelector('input[type=range]')
 const tabs=[...root.querySelectorAll('.cards button')]
 const chart=root.querySelector('.plot svg')
 const panel=document.createElement('details')
 panel.id='recordPlan'
 panel.translate=false
 panel.innerHTML=`<summary>${t('Mark a time on the floor plan','도면에 점검 시점 표시','平面図に点検時刻を記録')}</summary>
 <div class="rpBody">
 <small>${t('Choose a room to inspect. Sensor locations are unverified. Marks last until reload.',
 '점검할 방을 직접 고르세요. 센서 위치는 확인되지 않았습니다. 표시한 시점은 새로고침하면 사라집니다.',
 '点検する部屋を選んでください。センサーの設置場所は未確認です。再読み込みで記録は消えます。')}</small>
 <div><select aria-label="${t('Floor','층','階')}"></select><select aria-label="${t('Room','방','部屋')}"></select></div>
 <svg aria-hidden="true"></svg>
 <small>${t('Solid = selection · Diamond = bookmark','채움은 선택한 방 · ◆는 점검 표시','塗りつぶしは選択中の部屋 · ◆は点検の印')}</small>
 <div class="rpNow"></div>
 <button class="rpSave"></button>
 <select class="rpList" aria-label="${t('Bookmarks','점검 목록','点検記録')}"></select>
 <div><button class="rpGo">${t('Replay mark','표시한 시각으로','記録時刻へ')}</button>
 <button class="rpDelete">${t('Remove','삭제','削除')}</button></div>
 <small role="status"></small></div>`
 root.querySelector('.replay').append(panel)
 const $=s=>panel.querySelector(s)
 const [floor,room,list]=panel.querySelectorAll('select')
 const map=$('svg'), pins=new Map()
 const key=()=>floor.value+' · R'+room.value
 const rooms=()=>floors[floor.selectedIndex].rooms
 levels.forEach(name=>floor.add(new Option(name,name)))
 floor.value='2F'
 function loadRooms(){
  room.replaceChildren(...rooms().map(r=>new Option('R'+r.id+' · '+Math.round(r.area)+' m²',r.id)))
 }
 loadRooms()
 room.value='78'
 function draw(){
  const points=rooms().flatMap(r=>r.p)
  const xs=points.map(p=>p[0]),ys=points.map(p=>-p[1])
  const x=Math.min(...xs),y=Math.min(...ys)
  map.setAttribute('viewBox',[x-1,y-1,Math.max(...xs)-x+2,Math.max(...ys)-y+2].join(' '))
  map.innerHTML=rooms().map(r=>`<polygon data-room="${r.id}" points="${r.p.map(([a,b])=>a+','+(-b)).join(' ')}" fill="${r.id===+room.value?'var(--night-accent,#05766d)':'var(--night-line,#dce7eb)'}"><title>R${r.id}</title></polygon>`).join('')+
   [...pins.values()].filter(p=>p.floor===floor.value).map(p=>{
    const [a,b]=rooms().find(r=>r.id===+p.room).mid
    return `<path transform="translate(${a} ${-b})" d="M0 -1L1 0 0 1 -1 0Z" fill="#ed9029" stroke="#432900" stroke-width=".18" pointer-events="none"/>`
   }).join('')
  $('.rpSave').textContent=(pins.has(key())?t('Replace','시점 바꾸기','時刻を更新'):t('Mark','시점 표시','時刻を記録'))+' · '+key()
 }
 function current(){
  const m=tabs.findIndex(b=>b.getAttribute('aria-pressed')==='true'),i=+slider.value
  const row=window.taltechWeek[date.value][m],v=row[i],prev=row[i-1]
  const time=[Math.floor(i/4),i%4*15].map(n=>String(n).padStart(2,'0')).join(':')
  const unit=[' ppm',' °C',' %',' µg/m³'][m]
  const label=date.value.slice(5)+' '+time+' · '+['CO₂',t('Temp','온도','気温'),t('RH','습도','湿度'),'PM₂.₅'][m]+' '+(v==null?t('Missing','결측','欠測'):v+unit)
  const delta=v==null?'':!i?t('Day start','하루 시작','日付の境界'):prev==null?t('Previous reading missing','직전 기록 없음','直前は欠測'):
   t('15 min change ','15분 변화 ','15分の変化 ')+(v>prev?'+':'')+Number((v-prev).toFixed(2))+(m===2?' %p':unit)
  return {floor:floor.value,room:room.value,d:date.value,m,i,label,delta}
 }
 function update(){
  const p=current()
  $('.rpNow').textContent=[p.label,p.delta].filter(Boolean).join(' · ')
  chart.querySelectorAll('.rpTick').forEach(el=>el.remove())
  if(panel.open)for(const mark of pins.values()){
   if(mark.d===p.d&&mark.m===p.m){
    const x=4+mark.i*472/95
    chart.insertAdjacentHTML('beforeend',`<path class="rpTick" d="M${x} 10l-4 -9h8Z" fill="#ed9029" stroke="#432900" pointer-events="none"/>`)
   }
  }
 }
 function refresh(message=''){
  list.replaceChildren(...Array.from(pins,([k,p])=>new Option(k+' · '+p.label,k)))
  if(pins.has(key()))list.value=key()
  list.hidden=$('.rpGo').parentElement.hidden=!pins.size
  $('[role=status]').textContent=message
  draw()
  update()
 }
 floor.onchange=()=>{loadRooms();refresh()}
 room.onchange=()=>refresh()
 map.onclick=e=>{
  const id=e.target.dataset.room
  if(id){room.value=id;refresh()}
 }
 $('.rpSave').onclick=()=>{
  pins.set(key(),current())
  refresh(t('Marked','표시했습니다','記録しました')+' · '+key())
 }
 $('.rpGo').onclick=()=>{
  const p=pins.get(list.value)
  floor.value=p.floor
  loadRooms()
  room.value=p.room
  date.value=p.d
  date.dispatchEvent(new Event('change'))
  tabs[p.m].click()
  slider.value=p.i
  slider.dispatchEvent(new Event('input'))
  refresh(key()+' · '+p.label)
  slider.focus({preventScroll:true})
  chart.scrollIntoView({block:'center',behavior:'instant'})
 }
 $('.rpDelete').onclick=()=>{
  const k=list.value
  pins.delete(k)
  refresh(t('Removed','삭제했습니다','削除しました')+' · '+k)
  if(!pins.size)$('.rpSave').focus()
 }
 panel.ontoggle=update
 new MutationObserver(update).observe(slider,{attributes:true,attributeFilter:['aria-valuetext']})
 refresh()
})()
