;(()=>{
 const get=id=>document.getElementById(id)
 const request=new URLSearchParams(location.search)
 const lang=(window.labLocale?.lang||request.get('lang')||document.documentElement.lang||'en').slice(0,2)
 const T=(ko,en,ja)=>lang==='ko'?ko:lang==='ja'?ja:en
 const root=get('story')
 const [volume,people,release,ach]=presets['School kitchen']
 root.lang=lang
 get('pageTitle').textContent=T('후드를 5분 늦게 켜면 조리실 공기는 어떻게 달라질까요?','What does a five-minute hood delay do to kitchen air?','フードの起動が5分遅れると調理室の空気はどう変わる？')
 const minute=T('분',' min','分')
 const scenes=[
  {t:9,lag:5,hood:true,vent:true,name:T('조리 직전','Before','調理直前')},
  {t:15,lag:5,hood:true,vent:true,name:T('5분 늦게','5 min late','5分遅れ')},
  {t:15,lag:0,hood:true,vent:true,name:T('동시에','On time','同時')},
  {t:45,lag:5,hood:true,vent:false,name:T('환기 끔','Fan off','換気停止')}
 ]
 root.innerHTML=`<div class="view">
  <div class="top"><div id="stateLine" role="status"><span></span><b></b></div>
   <div class="seg" role="group" aria-label="${T('보기','View','表示')}"><button id="spaceView">${T('3D 조리실','3D kitchen','3D調理室')}</button><button id="flatView">${T('2D 분석','2D analysis','2D分析')}</button><button id="bimView">BIM 3D</button></div></div>
  <div class="stageBox">
   <div id="spaceFrame" tabindex="0" role="group" aria-label="${T('3D 조리실 모형','3D kitchen model','3D調理室モデル')}"><canvas aria-hidden="true"></canvas><div class="sceneTags"></div></div>
   <svg id="flatFrame" role="img"></svg>
   <canvas id="stCanvas" width="1040" height="612" role="img" aria-label="${T('BIM 건물 도면에 모의 농도를 표시','Simulated level on a BIM floor','BIM平面に模擬濃度を表示')}"></canvas>
  </div>
  <div class="keyRow"><span class="kRoom">${T('실내 잔류 · 점당 5 µg/m³','In room · 5 µg/m³ per dot','室内残留・1点5 µg/m³')}</span><span class="kHood">${T('후드 포집','Hood capture','フード捕集')}</span><span class="kAir">${T('환기 방향','Ventilation air','換気の空気')}</span><span class="kNone">${T('계산 제외','Not modelled','モデル外')}</span></div>
  <div class="cameraRow"><p id="stageNote">${T('사람과 설비의 위치는 예시입니다.','Positions are schematic.','人と設備の位置は模式図です。')}</p><div id="orbitControls"></div></div>
 </div>
 <div class="time">
  <div class="routeHint" translate="no">${T('경로 선택 · 다시 누르면 모두 표시','Select a path · press again to show both','経路を選択・もう一度押すと両方表示')}</div>
  <div class="routeFocus" role="group" translate="no" aria-label="${T('누적 경로 강조, 다시 누르면 전체 보기','Highlight a cumulative path, press again to show both','累計経路を強調、再度押すと両方を表示')}">
   <button type="button" data-route="captured" aria-pressed="false">${T('후드가 잡은 양','Total captured','フード捕集累計')} <b></b></button>
   <button type="button" data-route="room" aria-pressed="false">${T('실내로 들어온 양','Total to room','室内流入累計')} <b></b></button>
  </div>
  <div class="clockLine"><button id="stRun" class="primary"></button><div class="now"><small>${T('모의 시간','Simulated time','模擬時刻')}</small><b id="stClock"></b></div><p id="stPhase"></p></div>
  <div id="stTrace"><svg role="img"></svg></div>
  <input id="stMin" type="range" min="0" max="60" step="1" aria-label="${T('실험 시각(분)','Experiment minute','実験時刻（分）')}">
  <div id="scenes" role="group" aria-label="${T('비교할 장면','Scenes to compare','比較する場面')}">${scenes.map((s,i)=>`<button data-scene="${i}"><span>${s.t}′</span>${s.name}</button>`).join('')}<button id="autoDemo"></button></div>
  <div id="bimSlot"></div>
 </div>
 <div class="side">
  <div class="group"><h2>${T('조건 바꾸기','Change the conditions','条件を変える')}</h2>
   <label class="delay" for="stLag"><span>${T('후드 지연','Hood delay','フードの遅れ')}</span><output id="lagText"></output></label>
   <input id="stLag" type="range" min="0" max="25" step="1">
   <div class="switches"><button id="stHood" role="switch"><span>${T('후드 사용','Use the hood','フードを使う')}</span></button><button id="stVent" role="switch"><span>${T('환기팬','Room fan','換気扇')}</span></button></div></div>
  <div class="group"><h2>${T('60분 최고 농도','Highest level in 60 minutes','60分間の最高濃度')} <small>PM₂.₅ µg/m³</small></h2>
   <div id="peaks"><button id="peakBase"><span>${T('조리와 동시에 켤 때','Hood on time','調理と同時に起動')}</span><i></i><b></b></button><button id="peakNow"><span></span><i></i><b></b></button></div>
   <p id="peakText"><span></span><span></span></p></div>
  <div class="group"><h2>${T('지금 입자가 가는 곳','Where particles go now','いま粒子が向かう先')} <small>mg/${T('분','min','分')}</small></h2>
   <dl id="balance">${[
    ['emitted',T('조리에서 나옴','Released by cooking','調理から発生')],
    ['captured',T('후드가 잡음','Captured by the hood','フードが捕集')],
    ['room',T('실내로 퍼짐','Spread into the room','室内に拡散')],
    ['carried',T('환기로 나감','Carried out by ventilation','換気で排出')],
    ['settled',T('벽·바닥에 붙음','Settled on surfaces','壁や床に付着')],
    ['net',T('실내 입자 변화','Change in the room','室内粒子の変化')]
   ].map(([id,name])=>`<div data-key="${id}"><dt>${name}</dt><dd></dd></div>`).join('')}</dl></div>
  <p class="limits">${T('가상 모형의 계산값입니다. 실내 공기가 고르게 섞인다고 가정합니다. 후드 뒤 필터와 배출 덕트, 보충 공기는 계산하지 않습니다.','Calculated by a virtual model that assumes well-mixed room air. It leaves out the filter, the discharge duct and make-up air.','仮想モデルの計算値です。室内の空気は均一に混ざると仮定し、フィルター、排気ダクト、補給空気は計算しません。')}</p>
 </div>`

 // The experiment keeps its own clock and conditions. The record lab below is independent.
 const state={focus:'',t:addressNumber(request,'t',0,60,15),lag:addressNumber(request,'delay',0,25,5),hood:request.get('hood')!=='off',vent:request.get('fan')!=='off'}
 let savedDelay=null
 let start=null,playing=null,demo=null,clock=state.t,mode='space'
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const put=(node,text)=>{if(node.textContent!==text)node.textContent=text}
 let runs,runKey
 function simulate(){
  const key=[state.lag,state.hood,state.vent,start?.pm,start?.co2].join()
  if(key===runKey)return
  runKey=key
  const series=(hood,lag)=>simulateAir('School kitchen',hood,state.vent,null,0,lag,start).map(r=>r.pm)
  const base=series(true,0),on=state.lag?series(true,state.lag):base,off=series(false,0)
  runs={base,on,off,now:state.hood?on:off}
  if(savedDelay!==null)runs.previous=series(true,savedDelay)
  runs.peak=values=>{const top=Math.max(...values);return [top,values.indexOf(top)]}
 }
 function describe(){
  const {t,lag,hood,vent}=state,pm=runs.now[t]
  const source=t>=10&&t<35,active=hood&&t>=10+lag,wait=10+lag-t
  const balance=sourceBalance(release,ach,source,active,vent,pm-6,volume)
  const slope=balance.net/volume
  const cause=t<10?T('조리 전 · 10분부터 입자가 나옴','Cooking starts at minute 10','調理前・10分から粒子が発生'):
   source?!hood?T('조리 중 · 후드 없이 모두 실내로 퍼짐','Cooking, no hood · all enters the room','調理中・フードなしで全量が室内へ'):
    !active?T(`후드 켜기 ${wait}분 전 · 모두 실내로 퍼짐`,`Hood starts in ${wait} min · all enters the room`,`フード起動の${wait}分前・全量が室内へ`):
    lag?T(`${lag}분 늦게 켠 후드가 75%를 잡음`,`Hood on, ${lag} min late · captures 75%`,`${lag}分遅れのフードが75%を捕集`):T('제때 켠 후드가 75%를 잡음','Hood on from the start · captures 75%','同時に起動したフードが75%を捕集'):
   vent?T('조리 끝 · 환기팬이 남은 입자를 내보냄','Cooking over · the fan clears the rest','調理終了・換気扇が残りを排出'):T('조리 끝 · 환기팬이 꺼져 천천히 줄어듦','Cooking over · fan off, clears slowly','調理終了・換気扇停止でゆっくり減少')
  const trend=slope>.5?T('늘어나는 중','rising','増加中'):slope<-.5?T('줄어드는 중','falling','減少中'):T('거의 그대로','steady','ほぼ一定')
  const effect=T('실내 PM₂.₅ ','Indoor PM₂.₅ ','室内PM₂.₅ ')+whole(pm)+' µg/m³ · '+trend
  return {...state,initialPM:runs.now[0],hoodPM:[runs.on[t],runs.off[t]],pm,source,active,balance,slope,trend,cause,effect,volume,release,
   label:t+minute+' · '+cause+' · '+effect,
   hoodText:active?T(source?'입자 75% 포집':'가동',source?'captures 75%':'on',source?'75%を捕集':'運転'):hood&&wait>0&&source?T(`${wait}분 뒤 켬`,`on in ${wait} min`,`${wait}分後に起動`):T('꺼짐','off','停止'),
   fanText:vent?T('실내 공기를 밖으로','room air out','室内の空気を外へ'):T('꺼짐','off','停止')}
 }

 // One time axis for every view: the selected run, the on-time run and the slider share it.
 const trace=root.querySelector('#stTrace svg'),plot={left:44,right:12,top:26,bottom:22}
 function drawTrace(s){
  const w=Math.max(240,get('stTrace').clientWidth),h=get('stTrace').clientHeight||132
  const x=m=>plot.left+(w-plot.left-plot.right)*m/60
  const [baseTop,baseAt]=runs.peak(runs.base),[nowTop,nowAt]=runs.peak(runs.now)
  const previous=savedDelay===null?null:runs.previous
  const bound=Math.max(baseTop,nowTop,...(previous||[]))*1.04
  const max=[400,800,1600,3200].find(v=>v>=bound)||Math.ceil(bound)
  const y=v=>h-plot.bottom-(h-plot.top-plot.bottom)*v/max
  const line=values=>values.map((v,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(v).toFixed(1)).join('')
  const same=Math.abs(baseTop-nowTop)<.05,floor=h-plot.bottom
  const at=clock,i=Math.min(59,Math.floor(at)),value=values=>values[i]+(values[i+1]-values[i])*(at-i)
  const on=10+s.lag,entry=gapAt()
  trace.setAttribute('viewBox',`0 0 ${w} ${h}`)
  trace.innerHTML=`<rect class="cooking" x="${x(10)}" y="${plot.top}" width="${x(35)-x(10)}" height="${floor-plot.top}"/>
   ${[0,.5,1].map(k=>`<path class="grid" d="M${plot.left} ${y(max*k)}H${w-plot.right}"/><text class="tick" x="${plot.left-7}" y="${y(max*k)+4}" text-anchor="end">${max*k}</text>`).join('')}
   <text class="tick" x="${plot.left-7}" y="11" text-anchor="end">µg/m³</text>
   ${[0,10,20,30,40,50,60].map(m=>`<text class="tick" x="${x(m)}" y="${h-5}" text-anchor="middle">${m}′</text>`).join('')}
   <text class="cookingText" x="${x(35)-5}" y="${plot.top-5}" text-anchor="end">${T('조리 10–35분','Cooking 10–35 min','調理 10–35分')}</text>
   ${previous?`<path class="priorDelay" stroke="currentColor" stroke-width="2" stroke-dasharray="3 4" d="${line(previous)}"/>`:''}
   <path class="base" d="${line(runs.base)}"/><path class="chosen" d="${line(runs.now)}"/>
   ${entry&&s.t===entry.minute?`<path class="gapLink" d="M${x(entry.minute)} ${y(runs.base[entry.minute])}V${y((previous||runs.now)[entry.minute])}"/>`:''}
   <path class="timeLine" d="M${x(at)} ${plot.top}V${floor}"/>
   ${s.hood?`<g class="hoodStart"><path d="M${x(on)} ${floor}l-5 8h10z"/>${same&&s.lag===0?'':`<path class="rise" d="M${x(on)} ${floor}V${y(runs.now[on])}"/><text x="${x(on)+6}" y="${floor-7}">${T('후드 켬','Hood on','フード起動')}</text>`}</g>`:''}
   ${same?'':`<text class="baseText">${T('동시에 켤 때 ','On time ','同時起動 ')}${whole(baseTop)}</text>`}
   <text class="topText">${T('최고 ','Peak ','最高 ')}${whole(nowTop)}</text>
   <circle class="baseDot" cx="${x(at)}" cy="${y(value(runs.base))}" r="4"/><circle class="dot" cx="${x(at)}" cy="${y(value(runs.now))}" r="5.5"/>`
  // Each value takes the first place that no curve and no other label crosses.
  const right=w-plot.right,placed=[...trace.querySelectorAll('.cookingText,.hoodStart text')].map(e=>{const b=e.getBBox();return [b.x,b.x+b.width,+e.getAttribute('y')]})
  const height=(run,px)=>{const m=Math.max(0,Math.min(60,(px-plot.left)*60/(right-plot.left))),i=Math.min(59,Math.floor(m));return y(run[i]+(run[i+1]-run[i])*(m-i))}
  const settle=(name,places)=>{
   const node=trace.querySelector(name)
   if(!node)return
   const long=node.getComputedTextLength(),spots=places(long).map(([left,base])=>[Math.min(left,w-long-3),base])
   const free=([left,base])=>base>=11&&base<floor&&placed.every(([a,b,other])=>b<=left||a>=left+long||Math.abs(other-base)>=12)&&[runs.base,runs.now,previous].filter(Boolean).every(run=>{
    const line=Array.from({length:Math.ceil(long/3)+2},(_,k)=>height(run,left-2+k*3))
    return Math.max(...line)<base-12||Math.min(...line)>base+3
   })
   const [left,base]=spots.find(free)??spots[0]
   node.setAttribute('x',left);node.setAttribute('y',base)
   placed.push([left,left+long,base])
  }
  const climb=(left,base)=>Array.from({length:60},(_,k)=>[left,base-k])
  settle('.topText',()=>[[x(nowAt)+7,Math.max(plot.top+11,y(nowTop)-6)],[x(nowAt)+7,y(nowTop)-6],[x(35)+2,y(nowTop)-6]])
  settle('.baseText',long=>[[x(36),y(runs.base[35])+18],[x(34)-long,y(runs.base[34])-6],...climb(x(36),y(runs.base[35])-8),...climb(right-long,floor-4)])
  trace.setAttribute('aria-label',T('60분 동안의 실내 PM₂.₅. ','Indoor PM₂.₅ over 60 minutes. ','60分間の室内PM₂.₅。')+T('최고 ','Peak ','最高 ')+nowTop.toFixed(1)+' µg/m³ · '+nowAt+minute)
 }
 const minuteAt=e=>{
  const box=get('stTrace').getBoundingClientRect()
  return Math.max(0,Math.min(60,Math.round((e.clientX-box.left-plot.left)*60/(box.width-plot.left-plot.right))))
 }

 // Views
 const flat=kitchenSection(get('flatFrame'),T)
 const lostSpace=()=>{get('spaceView').hidden=true;get('spaceFrame').hidden=true;if(mode==='space')show('flat')}
 const space=kitchenScene(get('spaceFrame'),T,{lost:lostSpace})
 const canvas=get('stCanvas'),paper=canvas.getContext('2d')
 paper.scale(2,2)
 const camera=window.attachOrbit(canvas,{lang,container:get('orbitControls'),onChange(){if(mode==='bim')paintBim()},onPick(x,y){if(mode==='bim')bim.pickAt(x,y)},onReset(){bim?.home()}})
 const angle=()=>{const v=camera.read(),k=Math.min(canvas.clientWidth/520,canvas.clientHeight/306)||1;return {...v,dx:v.dx/k,dy:v.dy/k}}
 const bim=window.taltechView?.(canvas,get('bimSlot'),()=>paintBim(),angle,()=>camera.reset())
 get('bimView').hidden=!bim
 const spaceBar=space&&orbitBar(get('spaceFrame'),{lang,container:get('orbitControls')},{turn:space.orbit.turn,zoom:space.orbit.zoom,reset:space.orbit.reset,labels:space.labels})
 let shown,frame=0,beat=0
 function paintBim(){
  if(!bim||!shown)return
  const s=shown
  paper.clearRect(0,0,520,306)
  bim.render(paper,{pm:s.pm,t:s.t,active:s.active,ventOn:s.vent,source:s.source},frame)
 }
 function show(next){
  if(next==='space'&&!space)next='flat'
  if(next==='bim'&&!bim)next='flat'
  mode=next
  for(const [id,name] of [['spaceView','space'],['flatView','flat'],['bimView','bim']])get(id).setAttribute('aria-pressed',String(mode===name))
  get('spaceFrame').hidden=mode!=='space';get('flatFrame').toggleAttribute('hidden',mode!=='flat');canvas.hidden=mode!=='bim'
  space?.show(mode==='space');camera.enable(mode==='bim')
  if(spaceBar)spaceBar.hidden=mode!=='space'
  get('stageNote').hidden=mode!=='flat'
  get('bimSlot').hidden=mode!=='bim'
  root.dataset.view=mode
  render();animate()
 }
 function animate(now=0){
  if(!beat&&mode==='bim'&&!reduce.matches&&!document.hidden)beat=requestAnimationFrame(t=>{beat=0;if(t-now>=65||!now){frame+=.065;paintBim();animate(t)}else animate(now)})
 }

 const trial=document.createElement('div')
 trial.id='delayTrial'
 trial.translate=false
 const parts=[T('후드 포집','Captured','フード捕集'),T('실내 잔류','Airborne','室内浮遊'),T('환기 배출','Air exchange','換気排出'),T('침착','Deposited','沈着')]
 trial.innerHTML='<button type="button" id="earlyHood"></button><b></b><div class="massBand" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="massParts">'+parts.map(name=>'<span>'+name+' <b></b></span>').join('')+'</div><small></small>'
 root.querySelector('.keyRow').after(trial)
 trial.lastChild.id='trialNote'
 const jump=document.createElement('button')
 jump.type='button'
 jump.id='entryGap'
 trial.append(jump)
 const early=trial.firstChild
 const gapAt=()=>state.hood?entryGap(release,savedDelay??state.lag):null
 jump.onclick=()=>change(()=>{
  const point=gapAt()
  if(point)seek(point.minute)
 })
 early.setAttribute('aria-describedby','trialNote stageNote')
 get('flatFrame').setAttribute('aria-describedby','stageNote')
 function restoreDelay(){
  if(savedDelay!==null)state.lag=savedDelay
  savedDelay=null
 }
 early.onclick=()=>change(()=>{
  seek(state.t)
  if(savedDelay!==null)restoreDelay()
  else{savedDelay=state.lag;state.lag=0}
 })
 function drawTrial(s){
  const preview=savedDelay!==null
  trial.dataset.preview=preview
  early.setAttribute('aria-pressed',String(preview))
  early.disabled=!s.hood||(!preview&&!s.lag)
  put(early,preview?T(`${savedDelay}분 지연으로 복귀`,`Restore ${savedDelay} min delay`,`${savedDelay}分遅れに戻す`):
   !s.hood?T('후드를 켜서 비교','Enable hood to compare','フード使用時に比較可能'):
   !s.lag?T('처음부터 켜짐','Already on time','同時起動中'):T('처음부터 켰다면?','Start with cooking?','調理と同時に起動？'))
  const m=cookingLedger(release,ach,s.t,s.lag,s.hood,s.vent)
  put(trial.children[1],T('조리 중 나온 양','Cooking emissions','調理発生量')+' '+amounts(m.emitted)+' mg · '+T('단위 mg','All in mg','単位 mg'))
  const values=[m.captured,m.airborne,m.exhaust,m.settled]
  values.forEach((v,i)=>{
   trial.children[2].children[i].style.width=(m.emitted?100*v/m.emitted:0)+'%'
   put(trial.children[3].children[i].firstElementChild,amounts(v)+(mode==='flat'?' mg':''))
  })
  const note=T('기존 입자를 빼고 반올림한 값입니다.','Background excluded · Rounded','背景分を除く・四捨五入')
  const diff=preview?amounts((runs.previous[s.t]-s.pm)*volume):''
  const point=gapAt()
  jump.disabled=!point
  if(point){
   const mg=amounts(point.gap),end=point.minute
   const description=T(`10~${end}분에 실내로 들어온 입자가 ${mg} mg 더 많습니다. 누적 차이가 처음 최대가 되는 ${end}분으로 이동`,`From minute 10 to ${end}, the delay adds ${mg} mg to room entry. Go to minute ${end}, the first maximum.`,`10～${end}分の室内流入量は遅れにより${mg} mg増えます。累積差が初めて最大になる${end}分へ移動`)
   jump.title=description
   jump.setAttribute('aria-label',description)
   put(jump,T('최대 유입 차이','Max entry gap','最大流入差')+'\n+'+mg+' mg\n10–'+end+minute+' →')
  }else{
   jump.removeAttribute('aria-label')
   jump.title=''
   put(jump,s.hood?T('차이 없음','No gap','差なし'):T('후드 꺼짐','Hood off','フード停止'))
  }
  put(get('trialNote'),preview?T(`점선은 원래 조건 · 실내에 ${diff} mg 적게 남음`,`Dotted curve: original delay · ${diff} mg less airborne`,`点線は元の条件・室内浮遊量は${diff} mg減`)+'\n'+note:note)
 }
 const capture=captureMeter(T)
 const amounts=v=>(v/1000).toFixed(1)
 function render(){
  simulate()
  const s=shown=describe()
  drawTrial(s)
  capture(s,!!playing)
  const mass=routeMass(release,s.t,s.lag,s.hood)
  root.dataset.focus=s.focus
  for(const button of root.querySelectorAll('[data-route]')){
   button.setAttribute('aria-pressed',String(button.dataset.route===s.focus))
   put(button.querySelector('b'),amounts(mass[button.dataset.route])+' mg')
  }
  get('stRun').setAttribute('aria-pressed',String(!!playing))
  const [cause,effect]=get('stateLine').children
  put(cause,s.cause);put(effect,s.effect);root.dataset.trend=s.slope>.5?'up':s.slope<-.5?'down':'flat'
  if(mode==='flat')flat(s)
  if(mode==='space')space.draw(s)
  if(mode==='bim')paintBim()
  put(get('stClock'),s.t+' / 60'+minute)
  put(get('stPhase'),s.t<10?T(`조리 시작 ${10-s.t}분 전`,`${10-s.t} min before cooking`,`調理${10-s.t}分前`):s.t<35?T(`조리 ${s.t-10}분째`,`${s.t-10} min into cooking`,`調理${s.t-10}分目`):T(`조리 후 ${s.t-35}분`,`${s.t-35} min after cooking`,`調理後${s.t-35}分`))
  get('stMin').value=s.t
  get('stMin').setAttribute('aria-valuetext',s.t+minute+' · '+s.effect)
  get('stLag').value=s.lag;get('stLag').disabled=!s.hood
  put(get('lagText'),!s.hood?T('사용 안 함','not used','使用しない'):s.lag?s.lag+minute:T('0분 · 동시에','0 min · on time','0分・同時'))
  for(const [id,on] of [['stHood',s.hood],['stVent',s.vent]])get(id).setAttribute('aria-checked',String(on))
  put(get('stRun'),playing?T('❚❚ 멈춤','❚❚ Pause','❚❚ 停止'):T('▶ 재생','▶ Play','▶ 再生'))
  put(get('autoDemo'),demo?T('시연 멈춤','Stop','停止'):T('자동 시연','Auto demo','自動再生'))
  get('autoDemo').setAttribute('aria-pressed',String(!!demo))
  scenes.forEach((c,i)=>root.querySelector(`[data-scene="${i}"]`).setAttribute('aria-pressed',String(['t','hood','vent'].every(k=>c[k]===s[k])&&c.lag===s.lag)))
  const [base,baseAt]=runs.peak(runs.base),[top,topAt]=runs.peak(runs.now),scale=Math.max(base,top)
  put(get('peakNow').firstChild,!s.hood?T('후드를 쓰지 않을 때','Without the hood','フードを使わない場合'):s.lag?T(`${s.lag}분 늦게 켤 때`,`Hood ${s.lag} min late`,`${s.lag}分遅れて起動`):T('선택한 조건 · 동시에','Selected · on time','選択条件・同時'))
  for(const [id,v,m] of [['peakBase',base,baseAt],['peakNow',top,topAt]]){
   get(id).style.setProperty('--share',v/scale)
   put(get(id).lastChild,whole(v))
   get(id).dataset.at=m;get(id).title=T(`${m}분으로 이동`,`Go to minute ${m}`,`${m}分へ移動`)
  }
  // Differences and sums use the rounded values on screen, so a reader can check them.
  const more=Math.round(top)-Math.round(base)
  const [gap,fan]=get('peakText').children
  put(gap,top-base<.05?T('두 조건이 같습니다.','Both runs are the same.','2つの条件は同じです。'):!more?T('차이가 1 µg/m³보다 작습니다.','They differ by less than 1 µg/m³.','差は1 µg/m³未満です。'):T(`${whole(more)} µg/m³ 더 높고 ${topAt}분에 나타납니다.`,`${whole(more)} µg/m³ higher, at minute ${topAt}.`,`${whole(more)} µg/m³高く、${topAt}分に現れます。`))
  put(fan,s.vent?'':T('두 경우 모두 환기팬이 꺼진 결과입니다.','The room fan is off in both runs.','どちらも換気扇を止めた結果です。'))
  const net=+['room','carried','settled'].map(key=>+amounts(s.balance[key])).reduce((a,b)=>a-b).toFixed(1)
  for(const row of get('balance').children){
   // The model keeps 0.3 air changes per hour when the room fan is off.
   if(row.dataset.key==='carried')put(row.firstChild,s.vent?T('환기로 나감','Carried out by ventilation','換気で排出'):T('팬 없이 새어 나감 · 시간당 0.3회','Leaks out, fan off · 0.3 per hour','すき間から排出・毎時0.3回'))
   const key=row.dataset.key,v=s.balance[key],out=key==='captured'||key==='carried'||key==='settled'
   put(row.lastChild,key==='net'?(net>0?'+':net<0?'−':'')+Math.abs(net).toFixed(1):(out&&v>49?'−':'')+amounts(v))
  }
  drawTrace(s)
  if(!playing&&!demo)keepAddress({t:s.t===15?null:s.t,delay:s.lag===5?null:s.lag,hood:s.hood?null:'off',fan:s.vent?null:'off',view:mode==='space'?null:mode})
 }
 function halt(){
  cancelAnimationFrame(playing);clearInterval(demo);playing=demo=null
 }
 function seek(t){clock=state.t=Math.max(0,Math.min(60,Math.round(t)))}
 function change(edit){halt();edit();render()}
 function play(){
  if(playing){halt();return render()}
  halt()
  if(state.t>=60)seek(0)
  // Bring a clipped picture back only when it fits together with the controls.
  const stage=root.querySelector('.stageBox').getBoundingClientRect()
  const foot=root.querySelector('.captureMeter').getBoundingClientRect().bottom
  const top=62
  if(stage.top<0&&foot-stage.top<innerHeight-top)
   window.scrollBy({top:stage.top-top,behavior:reduce.matches?'instant':'smooth'})
  let before=performance.now()
  const tick=now=>{
   // One model minute takes 0.4 seconds. Readings change on whole minutes.
   clock=Math.min(60,clock+Math.min(200,now-before)/400);before=now
   const next=Math.floor(clock+1e-6)
   playing=clock<60?requestAnimationFrame(tick):null
   if(next!==state.t||!playing){state.t=next;render()}else drawTrace(shown)
  }
  playing=requestAnimationFrame(tick)
  render()
 }
 const take=i=>{restoreDelay();const {t,lag,hood,vent}=scenes[i];Object.assign(state,{lag,hood,vent});seek(t)}
 for(const button of root.querySelectorAll('[data-route]')){
  button.onclick=()=>{
   state.focus=state.focus===button.dataset.route?'':button.dataset.route
   render()
  }
 }
 get('stRun').onclick=play
 get('stMin').oninput=e=>change(()=>seek(+e.target.value))
 get('stLag').oninput=e=>change(()=>{restoreDelay();state.lag=+e.target.value})
 get('stHood').onclick=()=>change(()=>{restoreDelay();state.hood=!state.hood})
 get('stVent').onclick=()=>change(()=>{state.vent=!state.vent})
 for(const id of ['peakBase','peakNow'])get(id).onclick=()=>change(()=>seek(+get(id).dataset.at))
 root.querySelectorAll('[data-scene]').forEach(b=>{b.onclick=()=>change(()=>take(+b.dataset.scene))})
 get('autoDemo').onclick=()=>{
  if(demo){halt();return render()}
  halt();let i=0;take(0)
  demo=setInterval(()=>{
   if(document.hidden)return
   if(++i<scenes.length)take(i);else halt()
   render()
  },3300)
  render()
 }
 const area=get('stTrace')
 area.onpointerdown=e=>{if(e.button)return;area.setPointerCapture(e.pointerId);change(()=>seek(minuteAt(e)))}
 area.onpointermove=e=>{if(area.hasPointerCapture(e.pointerId))change(()=>seek(minuteAt(e)))}
 get('spaceView').onclick=()=>show('space');get('flatView').onclick=()=>show('flat');get('bimView').onclick=()=>show('bim')
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){halt();render()}animate()})
 reduce.addEventListener('change',()=>animate())
 new ResizeObserver(()=>{if(shown)drawTrace(shown)}).observe(area)
 if(!space)lostSpace()
 show(location.hash==='#flow'?'flat':['flat','bim'].find(v=>v===request.get('view'))||'space')
 addEventListener('hashchange',()=>{if(location.hash==='#flow')show('flat')})
 const openRecords=()=>{
  if(location.hash!=='#records')return
  get('records').open=true
  requestAnimationFrame(()=>get('records').scrollIntoView())
 }
 addEventListener('load',openRecords);addEventListener('hashchange',openRecords)

 experimentLinks(get('related'),'../','air-replay/',lang)
 get('recordsTitle').innerHTML=T('기록 재생 실험실','Record replay lab','記録再生ラボ')+' <small>'+T('사무실·공장 조건, 재실 파일, 늦거나 빠진 측정값','Office and factory, occupancy files, late and missing samples','オフィスと工場、在室ファイル、遅れや欠けのある測定値')+'</small>'
 get('pickName').textContent=T('재실 JSON 열기','Open occupancy JSON','在室JSONを開く')
 get('records').ontoggle=()=>{if(!get('records').open)pause()}

 // Outdoor observations are fetched only on request and never enter the model.
 const data=get('stData')
 data.innerHTML=`<summary><span>${T('싱가포르 실외 PM₂.₅ 관측','Outdoor PM₂.₅ in Singapore','シンガポールの屋外PM₂.₅')} <small id="stState">${T('NEA 1시간 평균 · 누르면 조회 안내','NEA one-hour mean · open to look up','NEA 1時間平均・開いて照会')}</small></span></summary>
  <div class="body"><p id="stStamp">${T('조회를 누르면 브라우저가 싱가포르 NEA 공개 API에 연결합니다. 받은 값은 위 모의실험에 쓰지 않습니다.','Look up connects this browser to the public NEA API in Singapore. The readings are not used in the simulation above.','照会するとブラウザがシンガポールNEAの公開APIに接続します。取得した値は上の模擬実験には使いません。')}</p>
  <div id="stPlot"></div><div class="bar"><button id="stRefresh">${T('실외 관측 조회','Look up outdoor readings','屋外の観測値を照会')}</button>
  <a class="sourceLink" target="_blank" rel="noopener" href="https://data.gov.sg/datasets/d_e1058d6974c877257e32048ab128ad83/view">${T('원본 출처','Source','出典')} ↗</a></div>
  <p class="source"><a rel="noopener" target="_blank" href="https://www.airgradient.com/documentation/kb/global-indoor-air-quality-dataset/">AirGradient</a> ${T('실내 관측','indoor readings','室内観測')} · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> · ${T('최근 공개 표본의 중앙값은 소스의 reference.py로 확인합니다.','reference.py in the source reports the median of recent public samples.','最近の公開標本の中央値はソースのreference.pyで確認できます。')}</p></div>`
 const status=get('stState'),rows=get('stPlot')
 const stampText=seconds=>new Date(seconds*1000).toISOString().slice(0,16).replace('T',' ')+' UTC'
 get('stRefresh').onclick=async()=>{
  const button=get('stRefresh'),controller=new AbortController(),limit=setTimeout(()=>controller.abort(),10000)
  button.disabled=true;put(status,T('조회 중','Looking up','照会中'))
  try{
   const response=await fetch('https://api-open.data.gov.sg/v2/real-time/api/pm25',{credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal})
   const item=(await response.json()).data.items[0],time=Date.parse(item.timestamp)
   const values=['north','east','central','west','south'].map(k=>item.readings.pm25_one_hourly[k])
   if(!response.ok||!Number.isFinite(time)||time>Date.now()+300000||!values.every(v=>Number.isFinite(v)&&v>=0))throw Error()
   const names=[T('북부','North','北部'),T('동부','East','東部'),T('중부','Central','中部'),T('서부','West','西部'),T('남부','South','南部')]
   rows.innerHTML='<div class="sheet"><table><tbody>'+values.map((v,i)=>'<tr><td>'+names[i]+'</td><td>'+v+' µg/m³</td></tr>').join('')+'</tbody></table></div>'
   put(status,Date.now()-time>7200000?T('이전 관측','Older reading','以前の観測'):T('관측 수신','Received','受信'))
   put(get('stStamp'),T('관측 ','Observed ','観測 ')+stampText(time/1000)+' · '+T('수신 ','Received ','受信 ')+stampText(Date.now()/1000))
   const attribution=document.createElement('p')
   attribution.innerHTML='Contains information from PM2.5 (API) accessed on '+new Date().toISOString().slice(0,10)+' from <a href="https://data.gov.sg/datasets/d_e1058d6974c877257e32048ab128ad83/view">NEA via data.gov.sg</a> under the <a href="https://developers.data.gov.sg/open-data-licence">Singapore Open Data Licence</a>.'
   rows.append(attribution)
  }catch{put(status,T('수신 실패. 잠시 뒤 다시 눌러 주세요.','No answer. Try again later.','受信できません。後で再試行してください。'));rows.replaceChildren()}
  finally{clearTimeout(limit);button.disabled=false}
 }
 // reference.py serves this page with a median of recent indoor samples.
 if(location.origin==='http://127.0.0.1:18749'){
  const check=document.createElement('button'),box=document.createElement('p')
  check.textContent=T('실내 표본 조회','Look up indoor samples','室内標本を照会')
  data.querySelector('.body').append(check,box)
  check.onclick=async()=>{
   check.disabled=true;put(box,T('조회 중','Looking up','照会中'))
   try{
    const row=await (await fetch('/reference')).json()
    if(!row.ok||![row.pm,row.co2].every(v=>Number.isFinite(v)&&v>=0&&v<=Number.MAX_SAFE_INTEGER))throw Error()
    box.textContent=T('수신 ','Received ','受信 ')+stampText(row.received)+' · AirGradient · '+T(row.count+'곳 중앙값','median of '+row.count+' sites',row.count+'か所の中央値')+' · CO₂ '+row.co2+' ppm / PM₂.₅ '+row.pm+' µg/m³ · '+T('관측 ','observed ','観測 ')+stampText(row.first)+' – '+stampText(row.stamp)
    const apply=document.createElement('button'),name=()=>{apply.textContent=start?T('기본값으로 복원','Restore defaults','既定値に戻す'):T('모의 시작값으로 사용','Use as start values','模擬の初期値に使う')}
    apply.onclick=()=>change(()=>{start=start?null:{co2:row.co2,pm:row.pm};name();seek(0)})
    name();box.append(document.createElement('br'),apply)
   }catch{put(box,T('자료 수신 실패','No data received','受信できません'))}
   finally{check.disabled=false}
  }
 }
})()
