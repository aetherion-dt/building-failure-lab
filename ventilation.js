'use strict'
;(()=>{
 const root=document.documentElement
 const $=id=>document.getElementById(id)
 const all=s=>[...document.querySelectorAll('#vent '+s)]
 const set=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s}
 const request=new URLSearchParams(location.search)
 let stored,theme
 try{stored=localStorage.getItem('labs-language');theme=localStorage.getItem('labs-theme')}catch{}
 const lang=[request.get('lang'),stored,...(navigator.languages||[]),navigator.language].map(v=>v?.toLowerCase().split('-')[0]).find(s=>['ko','en','ja'].includes(s))||'en'
 const T=(ko,en,ja)=>({ko,en,ja})[lang]
 root.lang=lang
 const minute=T('분',' min','分'),people=T('명',' people','人')
 const names={
  Intake:T('외기','Intake','外気'),North:T('북측','North','北側'),South:T('남측','South','南側'),
  Studio:T('스튜디오','Studio','スタジオ'),Forum:T('강당','Forum','講堂'),Archive:T('기록실','Archive','資料室'),
  Lab:T('실험실','Lab','実験室'),Office:T('사무실','Office','事務室'),Gallery:T('전시실','Gallery','展示室')
 }
 const states=[T('정상','On','通常'),T('예비','Spare','予備'),T('중단','Off','停止'),T('송풍 중','Transit','送風中')]
 const success=T('기동 성공','Started','起動成功'),failure=T('기동 실패','Failed','起動失敗')
 const keys=Object.keys(names)
 const faults=new Set(['North','South'])
 const tab=(id,pressed)=>$(id).setAttribute('aria-pressed',String(pressed))
 let timed=request.get('mode')!=='instant',ok=true,focus=-1,frame=null,at=5,duration=60
 const seek=$('seek')

 const timeText=t=>[Math.floor(t),Math.floor(t*60+1e-6)%60].map(n=>String(n).padStart(2,'0')).join(':')
 const fanDelay=()=>+$('fan').value,ductDelay=()=>+$('duct').value
 $('fan').value=3;$('duct').value=2
 function paint(dark){
  root.dataset.theme=dark?'dark':'light'
  const label=dark?T('밝은 화면','Light theme','ライト表示'):T('어두운 화면','Dark theme','ダーク表示')
  set('skin',dark?'☀':'☾')
  $('skin').setAttribute('aria-label',label);$('skin').title=label
 }
 paint(theme==='dark')
 $('skin').onclick=()=>{paint(root.dataset.theme!=='dark');try{localStorage.setItem('labs-theme',root.dataset.theme)}catch{}}
 addEventListener('storage',e=>{if(e.key==='labs-theme')paint(e.newValue==='dark')})
 const title=T('환기 장애와 복구','Ventilation recovery','換気障害と復旧')
 document.querySelector('#vent h1').textContent=title
 document.title=title+' · Aetherion'
 set('eyebrow',T('모의 실험 · 방 6개 · 72명','Simulation · 6 rooms · 72 people','シミュレーション　/　6室・72人'))
 set('campus',T('100층 건물','100 floors','100階建て')+' ↗')
 set('air',T('실내 공기질 기록 보기','Indoor air replay','室内空気の記録を見る')+' →')
 for(const id of ['campus','air'])$(id).search='?lang='+lang
 set('timed',T('시간 재생','Timeline','時系列'))
 set('instant',T('고정 조건','Fixed run','固定条件'))
 set('success',T('예비 팬 기동','Fan starts','予備機起動'))
 set('failure',T('기동 실패','Start fails','起動失敗'))
 set('setup',T('장애 설정','Faults','障害設定'))
 set('faultTitle',T('장애를 일으킬 설비나 방을 선택하세요','Choose the fans or room terminals to disable','停止する設備や部屋を選択'))
 set('reset',T('장애 해제','Clear faults','解除'))
 set('returnScene',T('결과 보기','View results','結果を見る'))
 set('fanName',T('팬 기동 지연','Fan start delay','ファン起動の遅れ'))
 set('ductName',T('덕트 통과 시간','Duct transit','ダクト通過時間'))
 set('viewTitle',T('재실 · CO₂','Occupancy · CO₂','在室人数・CO₂'))
 set('primaryKey',T('주 팬','Primary','主機'))
 set('spareKey',T('예비 팬','Standby','予備機'))
 set('offKey',T('급기 중단','No supply','給気停止'))
 $('speed').setAttribute('aria-label',T('재생 속도','Playback speed','再生速度'))
 seek.setAttribute('aria-label',T('경과 시간','Elapsed time','経過時間'))
 $('instantTime').querySelector('label').textContent=T('고정 조건 유지 시간','Run duration','固定条件の継続時間')
 $('instantTime').querySelector('p').textContent=T('장애와 예비 팬 상태를 시작부터 고정합니다. 시간 재생의 기동 지연과 복구 과정은 제외합니다.','Faults and standby state stay fixed from the start. Startup delays and repairs are excluded.','障害と予備機の状態を開始時から固定し、起動の遅れと復旧は含めません。')
 $('speed').title=T('1배속에서 1초마다 모의 시간 1분이 흐릅니다.','At 1×, each second advances one simulated minute.','1倍速では1秒でシミュレーションが1分進みます。')
 const hint=T('방을 눌러 예비 팬 기동 여부에 따른 CO₂를 비교하세요.','Select a room to compare CO₂ for both outcomes.','部屋を選ぶと起動結果ごとのCO₂を比較できます。')
 const actions=[T('처음','Start','開始'),T('장애','Fault','障害'),T('기동 요청','Request','起動指令'),T('수리','Repair','修理'),T('종료','End','終了')]
 const buttons=all('[data-at]')
 buttons.forEach((b,i)=>{
  b.innerHTML='<span>'+b.dataset.at+'′</span>'+actions[i]
  b.onclick=()=>jump(+b.dataset.at)
 })
 const labels=[T('영향 인원','Affected','影響人数'),T('급기 중단','Rooms off','停止室数'),T('최고 CO₂','Peak CO₂','最高CO₂')]
 all('#metrics small').forEach((el,i)=>el.textContent=labels[i])
 set('plotTitle',T('기동 결과 비교','Compare starts','起動結果の比較'))
 all('#readPair span')[0].textContent=T('성공 시 차이 · 실패 대비','Started minus failed','起動成功時の差（失敗比）')
 set('roomTitle',T('공간 선택','Room','部屋を選択'))
 const peakLabel=T('최고 CO₂','Peak CO₂','最高CO₂')
 $('room').innerHTML='<option value="-1">'+T('전체 · 최고값','All · peak','全室・最高値')+'</option>'+rooms.map(([name],i)=>'<option value="'+i+'">'+names[name]+'</option>').join('')
 set('heading',T('정상 운전과 장애 결과 비교','Compare against normal operation','通常運転との比較'))
 set('interpret',T('급기가 끊기면 소비전력이 줄 수 있습니다. 중단으로 줄어든 전력은 절감 실적에 포함할 수 없습니다.','Fan use may fall during an interruption. Energy lost to a service outage should be excluded from savings.','給気が途絶えると消費電力が減る場合があります。停止による減少は節電実績から除外してください。'))
 $('supply').querySelector('summary').textContent=T('급기망에서 장애 설정하기','Change faults on the supply network','給気経路から障害を設定')
 $('supply').querySelector('p').textContent=T('노드를 누르면 장애를 켜거나 해제합니다. 외기 흡입구가 막히면 두 계통 모두 멈춥니다.','Toggle a node to change its fault state. A blocked intake interrupts both branches.','設備を選択して障害を切り替えます。外気取入口が塞がると両系統が停止します。')
 set('method',T('모의 데이터 · 재실 인원 고정, 완전 혼합, 정상 급기 시 시간당 3회 환기를 가정합니다. 예비 팬은 한 계통만 지원하며 북측을 우선합니다.','Simulation with fixed occupancy, ideal mixing and three air changes per hour during supply. One spare serves one branch, with North first.','在室人数は固定、完全混合、給気時は毎時3回の換気を仮定した模擬実験です。予備機は北側を優先し、1系統のみを支援します。'))
 const events={
  'Normal supply':T('정상 운전','Normal','通常運転'),
  'Fault window':T('장애 발생','Fault','障害発生'),
  'Transfer window':T('기동 대기','Waiting','起動待ち'),
  'Standby air in transit':T('예비 송풍','Air in transit','予備送風'),
  'Standby supply':T('예비 급기','Standby','予備給気'),
  'Primary restart':T('재기동','Restart','再起動'),
  'Supply in transit':T('주 팬 송풍','Air in transit','主機送風'),
  'Primary restored':T('복구 완료','Restored','復旧完了')
 }
 const nodeHtml=key=>'<button data-id="'+key+'"><span>'+names[key]+'</span><small class="meta"></small></button>'
 $('network').innerHTML=keys.map(nodeHtml).join('')
 $('faults').innerHTML=keys.map(k=>'<button data-fault="'+k+'">'+names[k]+'</button>').join('')
 const graphNodes=all('[data-id]'),faultNodes=all('[data-fault]')
 for(const btn of [...graphNodes,...faultNodes])btn.onclick=()=>{
  stop()
  const key=btn.dataset.fault||btn.dataset.id
  if(faults.has(key))faults.delete(key);else faults.add(key)
  render()
 }
 const rows=[labels[1],labels[0],peakLabel+' (ppm)',T('팬 전력량','Fan energy','電力量')+' (kWh)',T('빈방 전력량','Empty rooms','空室電力量')+' (kWh)',T('급기 중단 공간','Rooms offline','停止中の部屋')]
 $('comparison').innerHTML='<table><thead><tr>'+[T('지표','Metric','指標'),T('정상','Normal','通常'),success,failure].map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+rows.map(s=>'<tr><th>'+s+'</th><td></td><td></td><td></td></tr>').join('')+'</tbody></table>'
 function select(i){
  focus=focus===i?-1:i
  $('room').value=focus
  $('measure').value='0'
  render()
 }
 $('building').setAttribute('aria-label',T('방을 선택해 CO₂ 추이 보기','Select a room to plot CO₂','部屋を選択してCO₂推移を表示'))
 const timelineLabels={
  served:T('급기 인원','People served','給気あり'),
  flow:T('실내 급기량','Room airflow','室内給気量'),
  energy:T('팬 전력량','Fan energy','電力量'),
  air:T('최고 CO₂','Peak CO₂','最高CO₂'),
  next:T('다음','Next','次'),
  elapsed:T('모의 경과 시간','Simulated time','経過時間'),
  start:T('예비 팬 기동','Standby starts','予備機起動'),
  mains:T('주 팬 기동','Fans restart','主機再起動')
 }
 const unitSecond=T('초','s','秒')
 const unitMinute=T('분','m','分')
 set('elapsed',timelineLabels.elapsed)
 set('flowName',timelineLabels.flow)
 set('peopleName',timelineLabels.served)
 set('energyName',timelineLabels.energy)
 set('airName',timelineLabels.air)
 set('minuteUnit',unitMinute);set('secondUnit',unitSecond)
 const total=rooms.reduce((a,r)=>a+r[1],0)
 const maxFlow=rooms.reduce((a,r)=>a+3*r[2],0)
 let runKey='',path,chartY,nextAt
 const segments=Array.from({length:18},()=>document.createElement('i'))
 $('peopleStrip').append(...segments)
 $('upcoming').onclick=()=>jump(nextAt)
 function instrument(r,t,ids){
  const sec=Math.floor(t*60+1e-6)
  const [mins,secs]=timeText(t).split(':')
  set('mins',mins);set('secs',secs)
  $('clock').dateTime='PT'+sec+'S'
  seek.setAttribute('aria-valuetext',mins+unitMinute+' '+secs+unitSecond)
  const flow=r.zones.reduce((sum,z,i)=>sum+(z.stopped?0:rooms[i][2]*3),0)
  const served=total-r.people
  set('flowNow',flow.toLocaleString('en-US'))
  $('flowRing').style.setProperty('--share',100*flow/maxFlow+'%')
  set('peopleNow',served+' / '+total)
  segments.forEach((el,i)=>el.classList.toggle('on',i<Math.round(segments.length*served/total)))
  set('energyNow',r.energy.toFixed(3))
  set('peakNow',Math.round(r.peak))
  const key=JSON.stringify([ids,ok,fanDelay(),ductDelay()])
  if(runKey!==key){
   runKey=key
   const peak=Array.from({length:181},(_,i)=>timeline(ids,i/2,ok,fanDelay(),ductDelay()).peak)
   const max=Math.max(700,...peak)
   chartY=v=>36-32*(v-420)/(max-420)
   path=peak.map((v,i)=>[i*3,chartY(v)].join(',')).join(' ')
   $('airFull').setAttribute('points',path)
   $('airPast').setAttribute('d','M0 39 L'+path+' L540 39 Z')
  }
  const x=t*6
  $('traceClip').setAttribute('width',x)
  $('atLine').setAttribute('transform','translate('+x+' 0)')
  $('nowDot').setAttribute('cy',chartY(r.peak))
  const changes=[]
  if(ids.length){
   changes.push([10,actions[1]])
   if(ids.some(id=>['North','South'].includes(id))&&!ids.includes('Intake')){
    changes.push([20,actions[2]])
    if(r.spareArrival!=null){
     changes.push([r.spareArrival-ductDelay(),timelineLabels.start],[r.spareArrival,events['Standby supply']])
    }
   }
   changes.push([45,actions[3]])
   if(r.restored>45){
    if(r.restored-ductDelay()>45)changes.push([r.restored-ductDelay(),timelineLabels.mains])
    changes.push([r.restored,events['Primary restored']])
   }
  }
  changes.push([90,actions[4]])
  const next=changes.find(([when])=>when>t)
  nextAt=next?next[0]:0
  const remaining=nextAt*60-sec
  set('nextEvent',next?timelineLabels.next+' · '+next[1]:'↺ '+actions[0])
  set('countdown',next?timeText(remaining/60).replace(':',unitMinute+' ')+unitSecond+T(' 후','','後'):'')
  const upcoming=$('upcoming')
  upcoming.title=next?next[1]+' · '+nextAt+minute:actions[0]
  upcoming.setAttribute('aria-label',upcoming.title)
 }


 const drawBuilding=cutaway($('building'),names,states,select)
 const model=supplyScene(names,states,T,select)
 const plot=recoveryPlot($('response'),T,jump)
 $('room').onchange=e=>select(+e.target.value)
 $('measure').onchange=()=>{if(+$('measure').value!==0){focus=-1;$('room').value=-1}render()}


 function render(){
  const ids=[...faults],t=timed?at:duration
  const run=(list,start)=>timed?timeline(list,t,start,fanDelay(),ductDelay()):simulate(list,t,start)
  const runs=[run([],false),run(ids,true),run(ids,false)]
  const r=runs[ok?1:2]
  $('vent').classList.toggle('fixed',!timed)
  tab('instant',!timed);tab('timed',timed);tab('success',ok);tab('failure',!ok)
  $('transport').hidden=!timed
  $('instantTime').hidden=timed
  set('time',duration+minute)
  set('fanOut',fanDelay()+minute);set('ductOut',ductDelay()+minute)
  if(timed){
   seek.value=at
   instrument(r,at,ids)
   const eventText=r.status==='Start failed'?failure:r.event==='Transfer window'&&r.status!=='Starting'?events['Fault window']:events[r.event]
   set('phase',ids.length?eventText:events['Normal supply'])
   $('phase').dataset.motor=String(r.backup?1:r.count?2:0)
   const current=buttons.filter(b=>+b.dataset.at<=at).pop()
   buttons.forEach(b=>b.setAttribute('aria-current',b===current?'step':'false'))
   $('vent').style.setProperty('--position',at/90*100+'%')
   all('#arrivals button').forEach((el,i)=>{
    const when=i?r.restored:r.spareArrival
    const s=i?T('전체 급기','All supplied','全室給気'):T('예비 급기','Spare air','予備給気')
    el.disabled=when===null
    el.textContent=s+' '+(when===null?'—':when+minute)
    el.onclick=()=>{jump(when);openSetup(false)}
   })
  }
  const prefix=r.status
  const spare=r.backup&&names[r.backup]
  const active=!timed||at>=10&&r.event!=='Primary restored'
  const wantsFan=ids.some(id=>id==='North'||id==='South')
  const blocked=r.offline.has('Intake')
  let status=events['Normal supply']
  let insight=T('방을 누르면 해당 공간의 CO₂ 추이를 볼 수 있습니다.','Select a room to see its CO₂ over time.','部屋を選択するとCO₂の推移を確認できます。')
  if(timed&&at<10&&ids.length){
   insight=T('10분에 장애가 발생합니다. 급기가 끊기는 방을 살펴보세요.','At minute 10, watch which rooms lose air.','10分時点で給気が止まる部屋を確認します。')
  }else if(timed&&at>=10&&!active&&ids.length){
   status=events['Primary restored']
   insight=T('급기가 돌아와도 CO₂는 즉시 낮아지지 않습니다. 복구 전후를 비교하세요.','Air is back. Compare room CO₂ before and after supply returns.','給気再開後もCO₂はすぐには下がりません。復旧前後を比較してください。')
  }else if(active&&ids.length){
   if(timed&&r.event==='Supply in transit'){
    status=T('급기 재개 대기','Supply in transit','給気再開待ち')
    insight=T('주 팬은 돌고 있습니다. '+r.restored+'분부터 모든 방에 공기가 도착합니다.','The primary fans are running. Air reaches all rooms at minute '+r.restored+'.',r.restored+'分に全室へ空気が届きます。')
   }else if(timed&&r.event==='Primary restart'){
    status=T('주 팬 재기동 중','Primary restarting','主機の再起動中')
    insight=T('수리 뒤 팬이 기동하고 덕트를 지나 '+r.restored+'분에 급기가 복구됩니다.','Fan startup and duct transit delay full supply until minute '+r.restored+'.','起動とダクト通過を経て'+r.restored+'分に全室の給気が戻ります。')
   }else if(blocked){
    status=T('외기 흡입구 차단','Intake blocked','外気取入口の閉塞')
    insight=T('두 계통이 외기 흡입구를 공유해 예비 팬도 공기를 공급할 수 없습니다.','Both branches share one inlet. The standby fan cannot bypass it.','両系統が外気取入口を共有するため、予備機も給気できません。')
   }else if(spare){
    status=T(spare+' 예비 급기','Standby serving '+spare,spare+'に予備給気')
    insight=r.count?T('예비 팬은 한 계통만 맡습니다. 주황색으로 표시된 방은 여전히 급기가 끊겨 있습니다.','One spare covers one branch. Orange rooms still have no supply.','予備機は1系統のみを担当します。オレンジの部屋では給気が止まっています。'):T('예비 팬이 중단된 계통을 대신해 모든 방에 급기합니다.','The standby fan has restored air to all rooms.','予備機が停止した系統を補い、全室に給気しています。')
   }else if(!wantsFan){
    status=T('개별 급기구 장애','Room terminal fault','個別の給気口に障害')
    insight=T('방의 급기구가 막히면 팬을 바꿔도 그 방에는 공기가 들어가지 않습니다.','A blocked room terminal stays closed even if a fan starts.','給気口が塞がると、ファンが起動してもその部屋に空気は届きません。')
   }else if(prefix==='Start failed'){
    status=T('예비 팬 기동 실패','Standby start failed','予備機の起動失敗')
    insight=T('예비 팬 기동을 눌러 같은 시각에 몇 명이 다시 급기를 받는지 비교하세요.','Select Fan starts to compare how many occupants regain supply.','予備機起動に切り替えて給気が戻る人数を比較します。')
   }else if(prefix==='Waiting for start'){
    status=T('예비 팬 기동 전','Standby pending','予備機の起動前')
    insight=T('20분에 예비 팬을 요청합니다. 기동 결과를 바꿔 장애 이후의 차이를 비교하세요.','Standby is requested at minute 20. Compare the two start outcomes.','20分に予備機を起動します。起動成功と失敗を比較してください。')
   }else{
    status=prefix==='Starting'?T('예비 팬 기동 중','Standby starting','予備機の起動中'):T('덕트로 공기 이동 중','Air in transit','ダクト送風中')
    insight=T('예비 팬에서 나온 공기는 '+r.spareArrival+'분에 방에 도착합니다.','Standby air reaches the branch at minute '+r.spareArrival+'.',r.spareArrival+'分に予備機からの空気が届きます。')
   }
  }
  set('status',status);set('insight',insight)
  $('vent').dataset.condition=r.count?'out':spare?'spare':'normal'
  all('#metrics b').forEach((el,i)=>{
   const val=[r.people,r.count,Math.round(r.peak)][i]
   const unit=[people,' / 6',' ppm'][i]
   if(el.dataset.value!==String(val)){el.innerHTML=val+'<span>'+unit+'</span>';el.dataset.value=val}
  })
  drawBuilding(r,0,focus)
  model(r,focus)
  const caption=focus<0?peakLabel:names[rooms[focus][0]]+' CO₂'
  if($('measure').options[0].text!==caption)$('measure').options[0].text=caption
  plot(timed,ids,fanDelay(),ductDelay(),focus,t,ok,runs)
  if(focus<0)set('roomHint',hint)
  else{
   const pair=runs.slice(1).map(run=>Math.round(run.zones[focus].ppm))
   const line='<b>'+caption+'</b><span>'+T('성공','Start','成功')+' '+pair[0]+'</span><span>'+T('실패','Fail','失敗')+' '+pair[1]+' ppm</span>'
   if($('roomHint').innerHTML!==line)$('roomHint').innerHTML=line
  }
  const z=r.zones[focus]||r.zones.reduce((a,b)=>a.ppm>=b.ppm?a:b)
  set('roomState',(focus<0?T('최고 농도','Highest','最高値')+' · ':'')+names[z.name]+'　'+z.people+people+'　'+Math.round(z.ppm)+' ppm · '+(z.stopped?0:3*rooms.find(a=>a[0]===z.name)[2])+' m³/h')
  all('#comparison tbody tr').forEach((row,i)=>runs.forEach((rr,k)=>{
   const td=row.children[k+1]
   const v=[rr.count,rr.people,Math.round(rr.peak),rr.energy.toFixed(4),rr.waste.toFixed(4),rr.zones.filter(zone=>zone.stopped).map(zone=>names[zone.name]).join(', ')||'—'][i]
   if(td.textContent!==String(v))td.textContent=v
   td.classList.toggle('active',k===(ok?1:2))
  }))
  graphNodes.forEach((node,i)=>{
   const id=keys[i],zone=r.zones[i-3]
   const offline=r.offline.has(id)
   const state=offline?2:r.backup===id?1:0
   node.dataset.state=state
   const sub=zone?zone.people+people+' · '+Math.round(zone.ppm)+' ppm':states[state]
   if(node.lastChild.textContent!==sub)node.lastChild.textContent=sub
   for(const el of [node,faultNodes[i]])el.setAttribute('aria-pressed',faults.has(id))
  })
 }
 function openSetup(open){
  stop()
  $('settings').hidden=!open
  $('setup').setAttribute('aria-expanded',open)
  if(!open)$('setup').focus({preventScroll:true})
 }
 function playLabel(on){
  const name=on?T('일시정지','Pause','一時停止'):T('재생','Play','再生')
  set('play',on?'Ⅱ':'▶')
  $('play').setAttribute('aria-label',name)
  $('play').title=name
 }
 function stop(){
  cancelAnimationFrame(frame);frame=null
  playLabel(false)
  $('vent').classList.remove('playing')
 }
 function jump(t){
  stop()
  if(timed)at=Math.min(90,Math.max(0,t))
  else {duration=t;$('duration').value=t}
  render()
 }
 $('play').onclick=()=>{
  if(frame!==null)return stop()
  if(at>=90)at=0
  const bottom=$('events').getBoundingClientRect().bottom
  if(bottom>innerHeight-8){
   const view=document.querySelector('#vent .view').getBoundingClientRect()
   const dy=Math.min(view.top-58,bottom-innerHeight+12)
   if(dy>0)window.scrollBy({top:dy,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  }
  playLabel(true)
  $('vent').classList.add('playing')
  let last=performance.now(),stamp=last
  const tick=now=>{
   at=Math.min(90,at+Math.min(200,Math.max(0,now-last))*+$('speed').value/1000)
   last=now
   if(now-stamp>=32||at>=90){stamp=now;render()}
   if(at>=90)stop()
   else frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
 }
 $('setup').onclick=()=>openSetup($('settings').hidden)
 $('returnScene').onclick=()=>openSetup(false)
 $('reset').onclick=()=>{stop();faults.clear();render()}
 $('instant').onclick=()=>{stop();timed=false;render()}
 $('timed').onclick=()=>{stop();timed=true;render()}
 $('success').onclick=()=>{ok=true;render()}
 $('failure').onclick=()=>{ok=false;render()}
 $('duration').oninput=e=>jump(+e.target.value)
 seek.oninput=()=>jump(+seek.value)
 for(const slider of [$('fan'),$('duct')])slider.oninput=()=>{stop();render()}

 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 stop();render()
})()
