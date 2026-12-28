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
  Intake:T('외기 흡입구','Intake','外気取入口'),North:T('북측','North','北側'),South:T('남측','South','南側'),
  Studio:T('스튜디오','Studio','スタジオ'),Forum:T('강당','Forum','講堂'),Archive:T('기록실','Archive','資料室'),
  Lab:T('실험실','Lab','実験室'),Office:T('사무실','Office','事務室'),Gallery:T('전시실','Gallery','展示室')
 }
 const fanName=id=>names[id]+T(' 팬',' fan','ファン')
 const states=[T('정상','On','通常'),T('예비 팬','Spare fan','予備機'),T('중단','Off','停止')]
 const unitStates={
  on:T('가동','On','運転'),moving:T('송풍 시작','Filling duct','送風開始'),starting:T('기동 중','Starting','起動中'),
  ready:T('수리됨','Repaired','修理済'),starved:T('공기 없음','No air','空気なし'),failed:T('정지','Stopped','停止'),
  idle:T('대기','Standby','待機'),noStart:T('기동 실패','Start failed','起動失敗')
 }
 const success=T('기동 성공','Starts','起動成功'),failure=T('기동 실패','Start fails','起動失敗')
 const keys=Object.keys(names)
 const usual='North,South'
 const faults=new Set((request.get('faults')??usual).split(',').filter(id=>keys.includes(id)))
 const tab=(id,pressed)=>$(id).setAttribute('aria-pressed',String(pressed))
 const place=name=>rooms.findIndex(r=>r[0]===name)
 let timed=request.get('mode')!=='instant',ok=request.get('start')!=='fail',focus=place(request.get('room')),frame=null
 let at=addressNumber(request,'t',0,90,5),duration=Math.round(addressNumber(request,'hold',15,180,60)/15)*15
 const seek=$('seek')

 const timeText=t=>[Math.floor(t),Math.floor(t*60+1e-6)%60].map(n=>String(n).padStart(2,'0')).join(':')
 const fanDelay=()=>+$('fan').value,ductDelay=()=>+$('duct').value
 $('fan').value=addressNumber(request,'fan',0,10,3);$('duct').value=addressNumber(request,'duct',0,10,2);$('duration').value=duration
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
 experimentLinks($('related'),'','',lang)
 set('timed',T('시간 재생','Timeline','時系列'))
 set('instant',T('고정 조건','Fixed run','固定条件'))
 set('leaveFixed',T('시간 재생으로 돌아가기','Back to the timeline','時系列に戻る'))
 set('outcomeName',T('예비 팬','Spare fan','予備機'))
 set('success',success)
 set('failure',failure)
 set('setup',T('장애 설정','Faults','障害設定'))
 set('faultTitle',T('멈출 설비나 방을 누르세요','Choose what to disable','停止する設備や部屋を選択'))
 set('reset',T('모두 해제','Clear all','すべて解除'))
 set('returnScene',T('설정 닫기','Done','設定を閉じる'))
 set('fanName',T('팬 기동 지연','Fan start delay','ファン起動の遅れ'))
 set('ductName',T('덕트 통과 시간','Duct transit','ダクト通過時間'))
 set('primaryKey',T('주 팬 공기','Main fan','主機の空気'))
 set('spareKey',T('예비 팬 공기','Spare fan','予備機の空気'))
 set('offKey',T('정지·영향','Stopped','停止・影響'))
 set('exitKey',T('나가는 공기','Leaving air','出ていく空気'))
 $('speed').setAttribute('aria-label',T('재생 속도','Playback speed','再生速度'))
 seek.setAttribute('aria-label',T('경과 시간','Elapsed time','経過時間'))
 $('instantTime').querySelector('label').textContent=T('고정 조건 유지 시간','Run duration','固定条件の継続時間')
 $('instantTime').querySelector('p').textContent=T('장애와 예비 팬 상태를 시작부터 고정합니다. 시간 재생의 기동 지연과 복구 과정은 제외합니다.','Faults and standby state stay fixed from the start. Startup delays and repairs are excluded.','障害と予備機の状態を開始時から固定し、起動の遅れと復旧は含めません。')
 $('speed').title=T('1배속에서 1초마다 모의 시간 1분이 흐릅니다.','At 1×, each second advances one simulated minute.','1倍速では1秒でシミュレーションが1分進みます。')
 const actions=[T('처음','Start','開始'),T('장애','Fault','障害'),T('기동 요청','Request','起動指令'),T('수리','Repair','修理'),T('종료','End','終了')]
 const buttons=all('[data-at]')
 buttons.forEach((b,i)=>{
  b.innerHTML='<span>'+b.dataset.at+'′</span>'+actions[i]
  b.onclick=()=>jump(+b.dataset.at)
 })
 const labels=[T('영향 인원','Affected','影響人数'),T('공기 끊긴 방','Rooms off','給気停止の部屋'),T('최고 CO₂','Peak CO₂','最高CO₂')]
 all('#metrics small').forEach((el,i)=>el.textContent=labels[i])
 set('plotTitle',T('기동 결과 비교','Compare starts','起動結果の比較'))
 all('#readPair span')[0].textContent=T('성공 시 차이 · 실패 대비','Started minus failed','起動成功時の差（失敗比）')
 set('roomTitle',T('공간 선택','Room','部屋を選択'))
 const peakLabel=T('최고 CO₂','Peak CO₂','最高CO₂')
 $('room').innerHTML='<option value="-1">'+T('전체 · 최고값','All · peak','全室・最高値')+'</option>'+rooms.map(([name],i)=>'<option value="'+i+'">'+names[name]+'</option>').join('')
 set('heading',T('정상 운전과 장애 결과 비교','Compare against normal operation','通常運転との比較'))
 set('interpret',T('팬이 멈추면 소비전력이 줄 수 있습니다. 고장으로 줄어든 전력은 절감 실적에 넣을 수 없습니다.','Fan use may fall during an interruption. Energy lost to a service outage should be excluded from savings.','給気が途絶えると消費電力が減る場合があります。停止による減少は節電実績から除外してください。'))
 set('method',T('모의 데이터입니다. 재실 인원 고정, 완전 혼합, 공기가 들어올 때 시간당 3회 환기를 가정합니다. 예비 팬은 한 계통만 지원하며 북측을 우선합니다. 들어온 만큼 공기가 나간다고 보며, 배기 팬과 나가는 경로는 계산하지 않습니다.','Simulated data. The model assumes fixed occupancy, ideal mixing and three air changes per hour during supply. One spare serves one branch, with North first. Equal volumes enter and leave a supplied room; exhaust fans and the exit route are not modelled.','模擬データです。在室人数は固定、完全混合、給気時は毎時3回の換気を仮定します。予備機は北側を優先し、1系統のみを支援します。入った分と同量の空気が出ると仮定し、排気ファンと出口の経路は計算しません。'))
 const events={
  normal:T('정상 운전','Normal','通常運転'),
  arrives:T('예비 팬 공기 도착','Spare air arrives','予備給気'),
  restored:T('복구 완료','Restored','復旧完了')
 }
 $('network').innerHTML=keys.map(key=>'<button data-id="'+key+'"><span>'+(key==='North'||key==='South'?fanName(key):names[key])+'</span><small class="meta"></small></button>').join('')
 const graphNodes=all('[data-id]')
 for(const btn of graphNodes)btn.onclick=()=>{
  stop()
  const key=btn.dataset.id
  if(faults.has(key))faults.delete(key);else faults.add(key)
  render()
 }
 const rows=[labels[1],labels[0],peakLabel+' (ppm)',T('팬 전력량','Fan energy','電力量')+' (kWh)',T('빈방 전력량','Empty rooms','空室電力量')+' (kWh)',T('공기 끊긴 방','Rooms offline','停止中の部屋')]
 $('comparison').innerHTML='<table><thead><tr>'+[T('지표','Metric','指標'),T('정상','Normal','通常'),success,failure].map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+rows.map(s=>'<tr><th>'+s+'</th><td></td><td></td><td></td></tr>').join('')+'</tbody></table>'
 function select(i){
  focus=focus===i?-1:i
  $('room').value=focus
  $('measure').value='0'
  render()
 }
 $('building').setAttribute('aria-label',T('방을 선택해 CO₂ 추이 보기','Select a room to plot CO₂','部屋を選択してCO₂推移を表示'))
 const timelineLabels={
  next:T('다음','Next','次'),
  start:T('예비 팬 기동','Spare starts','予備機起動'),
  mains:T('주 팬 기동','Fans restart','主機再起動')
 }
 const unitSecond=T('초','s','秒')
 const unitMinute=T('분','m','分')
 set('elapsed',T('모의 경과 시간','Simulated time','経過時間'))
 set('flowName',T('들어오는 공기','Air supplied','給気量'))
 set('energyName',T('팬 전력량','Fan energy','電力量'))
 set('airName',T('최고 CO₂ 추이','Peak CO₂','最高CO₂の推移'))
 set('minuteUnit',unitMinute);set('secondUnit',unitSecond)
 const maxFlow=rooms.reduce((a,r)=>a+3*r[2],0)
 let runKey='',path,chartY,nextAt
 $('upcoming').onclick=()=>jump(nextAt)
 function instrument(r,t,ids){
  const sec=Math.floor(t*60+1e-6)
  const [mins,secs]=timeText(t).split(':')
  set('mins',mins);set('secs',secs)
  $('clock').dateTime='PT'+sec+'S'
  seek.setAttribute('aria-valuetext',mins+unitMinute+' '+secs+unitSecond)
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
  // The trace is 39 px high for 40 units.
  $('nowDot').style.left=x/5.4+'%';$('nowDot').style.top=chartY(r.peak)*39/40+'px'
  const changes=[]
  if(ids.length){
   changes.push([10,actions[1]])
   if(ids.some(id=>['North','South'].includes(id))&&!ids.includes('Intake')){
    changes.push([20,actions[2]])
    if(r.spareArrival!=null){
     changes.push([r.spareArrival-ductDelay(),timelineLabels.start],[r.spareArrival,events.arrives])
    }
   }
   changes.push([45,actions[3]])
   if(r.restored>45){
    if(r.restored-ductDelay()>45)changes.push([r.restored-ductDelay(),timelineLabels.mains])
    changes.push([r.restored,events.restored])
   }
  }
  changes.push([90,actions[4]])
  const next=changes.find(([when])=>when>t)
  nextAt=next?next[0]:0
  const remaining=nextAt*60-sec
  const coming=next?'<i>'+timelineLabels.next+' · </i>'+next[1]:'↺ '+actions[0]
  if($('nextEvent').innerHTML!==coming)$('nextEvent').innerHTML=coming
  const [left,rest]=timeText(remaining/60).split(':')
  set('leftMinutes',next?left+unitMinute:'');set('leftSeconds',next?' '+rest+unitSecond:'')
  set('leftAfter',next?T(' 후','','後'):'')
  const upcoming=$('upcoming')
  upcoming.title=next?next[1]+' · '+nextAt+minute:actions[0]
  upcoming.setAttribute('aria-label',upcoming.title)
 }

 // One sentence: what changed, then who is without outdoor air.
 function headline(r,plant){
  const stopped=plant.fans.filter(s=>s==='failed'||s==='starved').length
  const branch=names[r.backup]
  const cause=plant.intake==='shut'?T('외기 흡입구 막힘','Outdoor intake blocked','外気取入口が閉塞'):
   plant.spare==='on'?T('예비 팬이 '+branch+'에 공급','Spare fan serves '+branch,'予備機が'+branch+'へ給気'):
   plant.fans.includes('starting')?T('수리한 팬을 다시 켜는 중','Repaired fans starting','修理したファンを再起動中'):
   plant.fans.includes('moving')?T('수리한 팬의 공기가 이동 중','Repaired fans fill ducts','修理したファンの空気が移動中'):
   plant.spare==='failed'?T('예비 팬도 켜지지 않음','Spare fan did not start','予備機も起動せず'):
   plant.spare==='starting'?T('예비 팬을 켜는 중','Spare fan starting','予備機を起動中'):
   plant.spare==='moving'?T('예비 팬의 공기가 이동 중','Spare fan filling duct','予備機の空気が移動中'):
   stopped?T('팬 '+stopped+'대 정지',stopped+(stopped>1?' fans stopped':' fan stopped'),'ファン'+stopped+'台停止'):
   r.count?T('방 공기 입구 막힘','Room supply blocked','部屋の給気口が閉塞'):''
  const restored=r.event==='Primary restored'&&faults.size
  const effect=r.people?T(r.people+'명은 바깥 공기 공급이 끊김',r.people+' people without supply air',r.people+'人に外気が届かない'):
   r.count?T('빈방 '+r.count+'곳만 끊김',r.count+' empty room'+(r.count>1?'s':'')+', no supply','空室'+r.count+'室のみ停止'):
   restored?T('모든 방에 바깥 공기 공급 재개','All rooms get air again','全室で外気の供給が再開'):
   T('모든 방에 바깥 공기 공급 중','All rooms get outdoor air','全室に外気を供給中')
  return cause?[cause,effect]:['',effect]
 }

 const delivery=deliveryMeter(T,names,unitStates)
 const drawBuilding=supplyDiagram($('building'),names,unitStates,T,select)
 const model=supplyScene(names,unitStates,T,select)
 const plot=recoveryPlot($('response'),T,jump)
 $('room').onchange=e=>select(+e.target.value)
 $('measure').onchange=()=>{if(+$('measure').value!==0){focus=-1;$('room').value=-1}render()}
 const flatHint=T('방을 누르면 예비 팬 결과에 따른 CO₂를 비교합니다.','Select a room to compare CO₂ for both outcomes.','部屋を押すと起動結果ごとのCO₂を比較できます。')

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
   const current=buttons.filter(b=>+b.dataset.at<=at).pop()
   buttons.forEach(b=>b.setAttribute('aria-current',b===current?'step':'false'))
   $('vent').style.setProperty('--position',at/90*100+'%')
   all('#arrivals button').forEach((el,i)=>{
    const when=i?r.restored:r.spareArrival
    const s=i?T('모든 방 공급','All supplied','全室給気'):T('예비 공급','Spare air','予備給気')
    el.disabled=when===null
    el.textContent=s+' '+(when===null?'—':when+minute)
    el.onclick=()=>{jump(when);openSetup(false)}
   })
  }
  const flow=r.zones.reduce((sum,z,i)=>sum+(z.stopped?0:rooms[i][2]*3),0)
  set('flowNow',flow.toLocaleString('en-US')+' / '+maxFlow.toLocaleString('en-US')+' m³/h')
  set('energyNow',r.energy.toFixed(3)+' kWh')
  const prefix=r.status
  const spare=r.backup&&names[r.backup]
  const active=!timed||at>=10&&r.event!=='Primary restored'
  const wantsFan=ids.some(id=>id==='North'||id==='South')
  const blocked=r.offline.has('Intake')
  let status=events.normal
  let insight=T('방을 누르면 해당 공간의 CO₂ 추이를 볼 수 있습니다.','Select a room to see its CO₂ over time.','部屋を選択するとCO₂の推移を確認できます。')
  if(timed&&at<10&&ids.length){
   insight=T('10분에 장애가 발생합니다. 바깥공기가 끊기는 방을 살펴보세요.','At minute 10, watch which rooms lose air.','10分時点で給気が止まる部屋を確認します。')
  }else if(timed&&at>=10&&!active&&ids.length){
   status=events.restored
   insight=T('공기가 다시 들어와도 CO₂는 바로 낮아지지 않습니다. 복구 전후를 비교하세요.','Air is back. Compare room CO₂ before and after supply returns.','給気再開後もCO₂はすぐには下がりません。復旧前後を比較してください。')
  }else if(active&&ids.length){
   if(timed&&r.event==='Supply in transit'){
    status=T('공기 도착 대기','Supply in transit','給気再開待ち')
    insight=T('주 팬은 돌고 있습니다. '+r.restored+'분부터 모든 방에 공기가 도착합니다.','The primary fans are running. Air reaches all rooms at minute '+r.restored+'.',r.restored+'分に全室へ空気が届きます。')
   }else if(timed&&r.event==='Primary restart'){
    status=T('주 팬 재기동 중','Primary restarting','主機の再起動中')
    insight=T('수리한 팬이 돌고 공기가 덕트를 지나 '+r.restored+'분에 모든 방에 들어옵니다.','Fan startup and duct transit delay full supply until minute '+r.restored+'.','起動とダクト通過を経て'+r.restored+'分に全室の給気が戻ります。')
   }else if(blocked){
    status=T('외기 흡입구 차단','Intake blocked','外気取入口の閉塞')
    insight=T('두 계통이 외기 흡입구를 공유해 예비 팬도 공기를 공급할 수 없습니다.','Both branches share one inlet. The standby fan cannot bypass it.','両系統が外気取入口を共有するため、予備機も給気できません。')
   }else if(spare){
    status=T(spare+'에 예비 팬 공급','Standby serving '+spare,spare+'に予備給気')
    insight=r.count?T('예비 팬은 한 계통만 맡습니다. 주황색 사람이 있는 방에는 아직 바깥공기가 들어오지 않습니다.','One spare covers one branch. People shown in orange still have no supply.','予備機は1系統のみを担当します。オレンジの人がいる部屋では給気が止まっています。'):T('예비 팬이 멈춘 계통을 대신해 모든 방에 공기를 보냅니다.','The standby fan has restored air to all rooms.','予備機が停止した系統を補い、全室に給気しています。')
   }else if(!wantsFan){
    status=T('방 하나의 공기 입구 막힘','Room terminal fault','個別の給気口に障害')
    insight=T('방의 공기 입구가 막히면 팬을 바꿔도 그 방에는 공기가 들어가지 않습니다.','A blocked room terminal stays closed even if a fan starts.','給気口が塞がると、ファンが起動してもその部屋に空気は届きません。')
   }else if(prefix==='Start failed'){
    status=T('예비 팬 기동 실패','Standby start failed','予備機の起動失敗')
    insight=T('기동 성공을 눌러 같은 시각에 몇 명의 방에 공기가 다시 들어오는지 비교하세요.','Select Starts to compare how many occupants regain supply.','起動成功に切り替えて給気が戻る人数を比較します。')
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
  const plant=equipment(r,ids,timed)
  const advance=delivery(r,plant,t,ductDelay(),frame!==null)
  const [cause,effect]=headline(r,plant)
  const line=(cause?'<span>'+cause+'</span> ':'')+'<b>'+effect+'</b>'
  if($('viewTitle').dataset.line!==line){$('viewTitle').innerHTML=line;$('viewTitle').dataset.line=line}
  drawBuilding(r,plant,focus,advance)
  model(r,plant,focus,advance)
  const caption=focus<0?peakLabel:names[rooms[focus][0]]+' CO₂'
  if($('measure').options[0].text!==caption)$('measure').options[0].text=caption
  plot(timed,ids,fanDelay(),ductDelay(),focus,t,ok,runs)
  $('vent').classList.toggle('chosen',focus>=0)
  if(focus<0)set('roomHint',flatHint)
  else{
   const pair=runs.slice(1).map(run=>Math.round(run.zones[focus].ppm))
   const line='<b>'+caption+'</b><span>'+success+' '+pair[0]+'</span><span>'+failure+' '+pair[1]+' ppm</span>'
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
   const id=keys[i],state=r.offline.has(id)?2:r.backup===id?1:0
   node.dataset.state=state
   if(node.lastChild.textContent!==states[state])node.lastChild.textContent=states[state]
   node.setAttribute('aria-pressed',faults.has(id))
  })
  if(frame===null)remember()
 }
 const measures=[null,'people','energy']
 function remember(){
  const list=keys.filter(id=>faults.has(id)).join(',')
  keepAddress({faults:list===usual?null:list||'none',start:ok?null:'fail',fan:fanDelay()===3?null:fanDelay(),duct:ductDelay()===2?null:ductDelay(),
   mode:timed?null:'instant',t:Math.floor(at)===5?null:Math.floor(at),hold:duration===60?null:duration,
   room:focus<0?null:rooms[focus][0],measure:measures[+$('measure').value]})
 }
 function openSetup(open){
  stop()
  $('settings').hidden=!open
  $('setup').setAttribute('aria-expanded',open)
  if(open)$('settings').scrollIntoView({block:'nearest',behavior:calm()?'instant':'smooth'})
  else $('setup').focus({preventScroll:true})
 }
 const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
 function playLabel(on){
  const name=on?T('일시정지','Pause','一時停止'):T('재생','Play','再生')
  $('play').innerHTML='<i>'+(on?'Ⅱ':'▶')+'</i>'+name
  $('play').setAttribute('aria-label',name)
  $('play').setAttribute('aria-pressed',String(on))
 }
 function stop(){
  cancelAnimationFrame(frame);frame=null
  playLabel(false)
  $('vent').classList.remove('playing')
  remember()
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
  // The drawing sits above this button. Bring it back only when most of it has been scrolled away.
  const drawing=$('modelFrame').getBoundingClientRect(),top=58+(narrow.matches?$('metrics').offsetHeight+8:0)
  if(drawing.top+drawing.height/2<top)window.scrollBy({top:drawing.top-top,behavior:calm()?'instant':'smooth'})
  const r=$('vent').querySelector('.view').getBoundingClientRect()
  if(r.top>top&&r.bottom>innerHeight&&drawing.top+drawing.height/2>=top){
   window.scrollBy({top:Math.min(r.top-top,r.bottom-innerHeight+12),behavior:calm()?'instant':'smooth'})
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
 $('timed').onclick=$('leaveFixed').onclick=()=>{stop();timed=true;render()}
 $('success').onclick=()=>{ok=true;render()}
 $('failure').onclick=()=>{ok=false;render()}
 $('duration').oninput=e=>jump(+e.target.value)
 seek.oninput=()=>jump(+seek.value)
 for(const slider of [$('fan'),$('duct')])slider.oninput=()=>{stop();render()}

 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 // One column: the readings stay beside the switch that changes them, above the drawing.
 const inspector=document.querySelector('.inspector'),narrow=matchMedia('(max-width:899px)')
 const arrange=()=>narrow.matches?$('scene').before($('metrics')):inspector.prepend($('metrics'))
 narrow.addEventListener('change',arrange);arrange()
 $('vent').classList.toggle('framed',self!==top)
 $('room').value=focus
 if(focus<0)$('measure').value=Math.max(0,measures.indexOf(request.get('measure')))
 stop();render()
})()
