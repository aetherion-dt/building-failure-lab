'use strict'

// One ventilation fault, seen by the people in the room and by the people who answer them.
// air.js simulates three rooms up to minute 60. "Now" is minute 30. Nothing leaves this tab.
;(()=>{
 const query=new URLSearchParams(location.search)
 const lang=(window.labLocale?.lang||query.get('lang')||document.documentElement.lang||'en').slice(0,2)
 const T=(ko,en,ja)=>lang==='ko'?ko:lang==='ja'?ja:en
 const get=id=>document.getElementById(id)
 const put=(node,text)=>{if(node.textContent!==text)node.textContent=text}
 const names=[T('사무실','Office','オフィス'),T('공장','Factory','工場'),T('학교 조리실','School kitchen','学校調理室')]
 const rooms=Object.keys(presets).map((key,i)=>({name:names[i],people:presets[key][1],ach:presets[key][3],...incident(key)}))
 const feelings=[
  {name:T('답답해요','Stuffy','息苦しい'),ask:true},{name:T('냄새가 나요','It smells','においがする'),ask:true},
  {name:T('쾌적해요','Fresh','快適'),ask:false},{name:T('잘 모르겠어요','Not sure','わからない'),ask:false}
 ]
 const role=['owner','field','desk','guest','staff'].find(r=>r===query.get('role'))||''
 const inside=!role||role==='guest'||role==='staff',answering=!role||role==='desk'||role==='field'||role==='owner'
 const field=role==='field',owner=role==='owner',guest=role==='guest'
 const metrics={co2:{name:'CO₂',unit:' ppm',digits:0,step:100},pm:{name:'PM₂.₅',unit:' µg/m³',digits:1,step:10}}
 const amount=(v,key)=>v.toLocaleString('en',{minimumFractionDigits:metrics[key].digits,maximumFractionDigits:metrics[key].digits})
 const NOW=30

 // A request holds the feeling index and whether someone has reviewed it.
 const requests=new Map()
 if(role==='desk'||field||owner){requests.set(0,{feel:0});requests.set(1,{feel:1,done:true});requests.set(2,{feel:0})}
 else if(role==='staff')requests.set(0,{feel:0,done:true})
 else if(!role)requests.set(2,{feel:0})
 const state={room:0,draft:null,key:'co2',minute:45,side:'occupant'}
 const waiting=r=>!!r&&feelings[r.feel].ask&&!r.done
 const open=()=>rooms.map((_,i)=>i).filter(i=>waiting(requests.get(i)))

 const titles={'':T('환기 요청과 점검','Ventilation requests and checks','換気の依頼と点検'),desk:T('공기질 관제실','Air quality desk','空気質の管理室'),field:T('환기 현장 점검','Field check','換気の現場点検'),
  owner:T('건물 공기질 요약','Building overview','建物の空気質の概要'),staff:T('내 공간의 공기','Air in my space','自分の空間の空気'),guest:T('방문 공간 의견','Visitor feedback','訪問先への意見')}
 document.documentElement.lang=lang
 document.title=titles[role]+' · Aetherion'
 put(get('pageTitle'),titles[role])
 put(get('occupant'),T('이용자 화면','Occupant','利用者画面'));put(get('manager'),T('관리자 화면','Manager','管理者画面'))
 get('sides').setAttribute('aria-label',T('화면 선택','Choose a view','画面の選択'))
 get('sides').hidden=!!role
 const desk=get('desk')
 desk.dataset.role=role||'both'
 const roomButtons=kind=>rooms.map((r,i)=>`<button data-room="${i}" class="${kind}"></button>`).join('')
 desk.innerHTML=(inside?`<section id="occupantPane" class="card" aria-labelledby="occupantTitle">
   <div class="head"><h2 id="occupantTitle">${role?titles[role]:T('이용자 화면','Occupant','利用者画面')}</h2><small>${guest?T('로그인 없이 의견을 남깁니다','No sign-in needed','ログイン不要'):T('공간에 있는 사람이 봅니다','For people in the room','空間にいる人向け')}</small></div>
   <div class="seg" role="group" aria-label="${T('공간 선택','Choose a space','空間の選択')}"${guest?' hidden':''}>${roomButtons('pickRoom')}</div>
   <div class="airNow"><p>${T('지금 공기 · 모의 30분','Air now · simulated minute 30','いまの空気・模擬30分')}</p>${['co2','pm'].map(k=>`<div data-key="${k}"><span>${metrics[k].name}</span><b></b><svg viewBox="0 0 120 34" preserveAspectRatio="none" aria-hidden="true"><path/></svg><small></small></div>`).join('')}</div>
   <fieldset id="feel"><legend>${T('이 공간은 어떤가요?','How does this space feel?','この空間はいかがですか？')}</legend><div class="choices">${feelings.map((f,i)=>`<label><input type="radio" name="feel" value="${i}"><span>${f.name}</span></label>`).join('')}</div></fieldset>
   <button id="sendRequest" class="primary"></button>
   <ol id="progress"><li><b>${T('요청','Request','依頼')}</b><span></span></li><li><b>${T('관리자 점검','Check','管理者の点検')}</b><span></span></li><li><b>${T('결과','Result','結果')}</b><span></span></li></ol>
   <div class="bar" id="reply"><p id="said" class="grow" role="status"></p><button id="follow" hidden>${T('관리자 화면 보기','Manager view','管理者画面へ')} →</button></div>
  </section>`:'')+(answering?`<section id="managerPane" class="card" aria-labelledby="managerTitle">
   <div class="head"><h2 id="managerTitle">${role?titles[role]:T('관리자 화면','Manager','管理者画面')}</h2><b id="openCount" role="status"></b></div>
   <div id="inbox" role="group" aria-label="${T('공간별 요청','Requests by space','空間別の依頼')}">${roomButtons('ask')}</div>
   <div class="bar" id="subject"><p id="cause" class="grow"></p><div class="seg" role="group" aria-label="${T('지표','Measure','指標')}">${['co2','pm'].map(k=>`<button data-metric="${k}">${metrics[k].name}</button>`).join('')}</div></div>
   <div id="forecast"><svg role="img"></svg></div>
   <div id="when"><b></b><input id="ahead" type="range" min="30" max="60" step="1" aria-label="${T('비교할 시각(분)','Minute to compare','比較する時刻（分）')}"></div>
   <div id="outcome">${[['left',T('그대로 두면','No change','このまま')],['fixed',T('지금 복구하면','Restored','いま復旧')],['gap',T('차이','Difference','差')]].map(([k,name])=>`<div class="${k}"><span>${name}</span><b></b> <small></small></div>`).join('')}</div>
   ${owner?`<details id="history" class="fold"><summary>${T('검토 대기 건수 추이','Requests awaiting review over time','点検待ち件数の推移')}</summary><div class="body"><svg viewBox="0 0 360 128" role="img" aria-label="${T('대기 요청이 3건까지 늘었다가 30분에 2건으로 줄었습니다','Requests rose to three and fell to two at minute 30','待ち件数は3件まで増え、30分に2件へ減少')}"></svg><p>${T('10분, 12분, 18분에 접수된 모의 요청입니다. 공장은 30분에 검토했습니다.','Synthetic requests arrived at minutes 10, 12 and 18. The factory was reviewed at minute 30.','10分、12分、18分に受けた模擬の依頼です。工場は30分に確認しました。')}</p></div></details>`:
   `${field?`<label id="checkLine"><input id="checkedRoom" type="checkbox"><span>${T('공간과 농도 추이를 확인했습니다','I checked the space and its trend','空間と濃度の推移を確認しました')}</span></label>`:''}
   <div class="bar" id="action"><button id="markDone" class="primary"></button><button id="undo">${T('되돌리기','Undo','元に戻す')}</button><p id="noted" class="grow" role="status"></p></div>`}
  </section>`:'')

 // Drawings
 const line=(values,x,y)=>values.map((v,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(v).toFixed(1)).join('')
 function spark(node,r,key){
  const values=r.base.slice(0,NOW+1).map(p=>p[key]),low=Math.min(...values),range=Math.max(...values)-low||1
  node.querySelector('path').setAttribute('d',line(values,i=>2+116*i/NOW,v=>30-26*(v-low)/range))
 }
 const frame={left:48,right:14,top:24,bottom:24}
 function forecast(r){
  const box=get('forecast'),svg=box.firstElementChild,{key,minute}=state,m=metrics[key]
  const w=Math.max(230,box.clientWidth),h=box.clientHeight||190
  const past=r.base.slice(0,NOW+1).map(p=>p[key]),reduced=r.base.slice(NOW,61).map(p=>p[key]),restored=r.restored.slice(NOW,61).map(p=>p[key])
  const top=Math.ceil(Math.max(...past,...reduced)*1.05/(m.step*2))*m.step*2,low=key==='co2'?400:0,floor=h-frame.bottom
  const x=t=>frame.left+(w-frame.left-frame.right)*t/60,y=v=>floor-(floor-frame.top)*(v-low)/(top-low)
  const at=[reduced[minute-NOW],restored[minute-NOW]]
  svg.setAttribute('viewBox',`0 0 ${w} ${h}`)
  svg.innerHTML=`<rect class="fault" x="${x(r.start)}" y="${frame.top}" width="${x(NOW)-x(r.start)}" height="${floor-frame.top}"/>
   ${[low,(low+top)/2,top].map(v=>`<path class="grid" d="M${frame.left} ${y(v)}H${w-frame.right}"/><text x="${frame.left-7}" y="${y(v)+4}" text-anchor="end">${v.toLocaleString('en')}</text>`).join('')}
   ${[0,10,20,30,40,50,60].map(t=>`<text x="${x(t)}" y="${h-6}" text-anchor="middle">${t}′</text>`).join('')}
   <text x="${frame.left-7}" y="11" text-anchor="end">${m.unit}</text>
   <text class="faultText" x="${x(NOW)-5}" y="${frame.top-7}" text-anchor="end">${T('환기 저하','Low airflow','換気低下')}</text>
   <path class="now" d="M${x(NOW)} ${frame.top-4}V${floor}"/><text class="nowText" x="${x(NOW)+5}" y="${frame.top-7}">${T('지금','Now','現在')}</text>
   <path class="past" d="${line(past,x,y)}"/><path class="reduced" d="${line(reduced,i=>x(i+NOW),y)}"/><path class="restored" d="${line(restored,i=>x(i+NOW),y)}"/>
   <path class="pick" d="M${x(minute)} ${y(at[0])}V${y(at[1])}"/><circle class="reducedDot" cx="${x(minute)}" cy="${y(at[0])}" r="5"/><circle class="restoredDot" cx="${x(minute)}" cy="${y(at[1])}" r="5"/>`
  svg.setAttribute('aria-label',`${r.name} · ${m.name} · ${minute}′ · ${T('그대로 두면 ','If nothing changes ','そのまま ')}${amount(at[0],key)}${m.unit} · ${T('30분에 복구하면 ','Restored at minute 30 ','30分に復旧 ')}${amount(at[1],key)}${m.unit}`)
  // The slider covers the half of the axis after "now". Its minute stands in the other half.
  get('when').style.gridTemplateColumns=x(NOW)-9+'px '+(x(60)-x(NOW)+18)+'px'
  put(get('when').firstChild,T(`${minute}분 예상`,`At minute ${minute}`,`${minute}分の予測`))
  // The difference matches a subtraction of the two values as shown.
  const pair=at.map(v=>amount(v,key)),[left,fixed]=pair.map(v=>+v.replace(/,/g,'')),diff=fixed-left
  ;[...pair,(diff>0?'+':diff<0?'−':'')+amount(Math.abs(diff),key)].forEach((value,i)=>{
   put(get('outcome').children[i].children[1],value);put(get('outcome').children[i].children[2],m.unit.trim())
  })
 }
 if(owner){
  const x=t=>30+t*10,y=n=>96-n*26
  get('history').querySelector('svg').innerHTML=[0,1,2,3].map(n=>`<path class="grid" d="M30 ${y(n)}H346"/><text x="20" y="${y(n)+4}" text-anchor="end">${n}</text>`).join('')+
   [0,10,20,30].map(t=>`<text x="${x(t)}" y="120" text-anchor="middle">${t}′</text>`).join('')+`<path class="past" d="M${x(0)} ${y(0)}H${x(10)}V${y(1)}H${x(12)}V${y(2)}H${x(18)}V${y(3)}H${x(30)}V${y(2)}H346"/>`
 }

 function render(){
  const r=rooms[state.room],request=requests.get(state.room)
  for(const button of desk.querySelectorAll('[data-room]')){
   const i=+button.dataset.room,q=requests.get(i),stage=!q?'none':!feelings[q.feel].ask?'note':q.done?'done':'wait'
   button.setAttribute('aria-pressed',String(i===state.room))
   if(button.dataset.stage==='none'&&stage==='wait')button.classList.add('arrived')
   else if(stage!=='wait')button.classList.remove('arrived')
   button.dataset.stage=stage
   const tag={none:T('요청 없음','No request','依頼なし'),note:T('의견만','Comment','意見のみ'),done:T('점검 완료','Checked','点検済み'),wait:T('점검 대기','Waiting','点検待ち')}[stage]
   const html=button.classList.contains('ask')?`<b>${rooms[i].name}</b><span>${q?feelings[q.feel].name:'—'}</span><i>${tag}</i>`:rooms[i].name
   if(button.innerHTML!==html)button.innerHTML=html
  }
  if(inside){
   for(const box of desk.querySelectorAll('.airNow [data-key]')){
    const key=box.dataset.key,now=r.base[NOW][key],before=r.base[0][key]
    put(box.querySelector('b'),amount(now,key)+metrics[key].unit)
    put(box.querySelector('small'),T('30분 전 ','30 min ago ','30分前 ')+amount(before,key))
    spark(box,r,key)
   }
   const pick=request?request.feel:state.draft
   for(const input of desk.querySelectorAll('[name=feel]')){input.checked=pick===+input.value;input.disabled=!!request}
   const ask=request&&feelings[request.feel].ask
   const send=get('sendRequest')
   put(send,request?waiting(request)?T('요청 취소','Withdraw the request','依頼を取り消す'):T('새 의견 남기기','Leave a new comment','新しい意見を送る'):
    pick!==null&&!feelings[pick].ask?T('의견 보내기','Send the comment','意見を送る'):T('환기 요청 보내기','Request ventilation','換気を依頼する'))
   send.classList.toggle('primary',!request)
   const steps=[...get('progress').children]
   const now=!request?-1:!ask?-1:request.done?2:1
   steps.forEach((li,i)=>{li.dataset.step=i<now||now===2?'done':i===now?'now':'later'})
   put(steps[0].lastChild,ask?feelings[request.feel].name:'')
   put(steps[1].lastChild,!ask?'':request.done?T('확인했습니다','Checked','確認しました'):T('기다리는 중','Waiting','待っています'))
   const later=[r.restored[45].co2,r.base[45].co2].map(v=>amount(v,'co2'))
   put(steps[2].lastChild,ask&&request.done?T(`환기를 복구하면 15분 뒤 CO₂ ${later[0]} ppm, 그대로 두면 ${later[1]} ppm`,`In 15 minutes CO₂ is ${later[0]} ppm if restored, ${later[1]} ppm if not`,`15分後のCO₂は復旧で${later[0]} ppm、そのままで${later[1]} ppm`):'')
   get('follow').hidden=!!role||!waiting(request)
  }
  if(answering){
   const count=open().length
   put(get('openCount'),count?T(`점검 대기 ${count}곳`,`${count} waiting`,`点検待ち ${count}か所`):T('대기 없음','None waiting','待ちなし'))
   get('openCount').dataset.count=count
   put(get('cause'),T(`${r.name} ${r.people}명 · ${r.start}분부터 환기량이 시간당 ${r.ach}회에서 0.3회로 줄었습니다.`,`${r.name}, ${r.people} people · ${r.ach} → 0.3 air changes/h from minute ${r.start}.`,`${r.name} ${r.people}人・${r.start}分から換気が毎時${r.ach}回から0.3回に低下しました。`))
   for(const b of desk.querySelectorAll('[data-metric]'))b.setAttribute('aria-pressed',String(b.dataset.metric===state.key))
   get('ahead').value=state.minute
   get('ahead').setAttribute('aria-valuetext',state.minute+T('분',' min','分'))
   forecast(r)
   if(!owner){
    const review=get('markDone'),next=open().find(i=>i!==state.room),done=!!request?.done
    const move=(done||!waiting(request))&&next!==undefined
    review.dataset.next=move?next:''
    put(review,move?T(`다음 점검 · ${rooms[next].name}`,`Next · ${rooms[next].name}`,`次の点検・${rooms[next].name}`):T('점검 완료로 표시','Mark as checked','点検済みにする'))
    review.disabled=!move&&(!waiting(request)||field&&!get('checkedRoom').checked)
    get('undo').hidden=!done
    if(field){get('checkLine').dataset.off=String(!waiting(request));get('checkedRoom').disabled=!waiting(request);if(done)get('checkedRoom').checked=true}
    put(get('noted'),done?T('확인 기록을 남겼습니다. 실제 설비는 바뀌지 않습니다.','Recorded. No equipment was changed.','確認を記録しました。実際の設備は変わりません。'):
     waiting(request)?'':request?T('환기 요청이 아닌 의견입니다.','A comment, not a ventilation request.','換気の依頼ではなく意見です。'):T('이 공간에는 요청이 없습니다.','No request for this space.','この空間への依頼はありません。'))
   }
  }
  const badge=open().length
  put(get('manager'),T('관리자 화면','Manager','管理者画面')+(badge?' '+badge:''))
  desk.dataset.side=state.side
  for(const id of ['occupant','manager'])get(id).setAttribute('aria-pressed',String(state.side===id))
 }
 function select(i){state.room=i;state.draft=null;if(field)get('checkedRoom').checked=false;if(inside)put(get('said'),'');render()}
 desk.addEventListener('click',e=>{
  const button=e.target.closest('button')
  if(!button)return
  if(button.dataset.room)select(+button.dataset.room)
  else if(button.dataset.metric){state.key=button.dataset.metric;render()}
 })
 for(const id of ['occupant','manager'])get(id).onclick=()=>{state.side=id;render()}
 if(inside){
  get('feel').onchange=e=>{state.draft=+e.target.value;put(get('said'),'');render()}
  get('sendRequest').onclick=()=>{
   const request=requests.get(state.room)
   if(request){
    requests.delete(state.room);state.draft=null
    put(get('said'),waiting(request)?T('요청을 취소했습니다.','Request withdrawn.','依頼を取り消しました。'):'')
   }else if(state.draft===null){
    put(get('said'),T('먼저 느낌을 하나 고르세요.','Choose how it feels first.','先に感じ方を選んでください。'))
    desk.querySelector('[name=feel]').focus();return
   }else{
    requests.set(state.room,{feel:state.draft})
    put(get('said'),feelings[state.draft].ask?T('이 탭 안에서만 전달됩니다.','It stays inside this tab.','このタブ内だけで届きます。'):T('의견만 남겼습니다. 환기 요청은 아닙니다.','Saved as a comment, not a request.','意見として残しました。依頼ではありません。'))
   }
   render()
  }
  get('follow').onclick=()=>{state.side='manager';render();get('managerPane').scrollIntoView({block:'start'});get('inbox').children[state.room].focus({preventScroll:true})}
 }
 if(answering){
  get('ahead').oninput=e=>{state.minute=+e.target.value;render()}
  if(!owner){
   get('markDone').onclick=()=>{
    const next=get('markDone').dataset.next
    if(next!=='')return select(+next)
    requests.get(state.room).done=true;render()
   }
   get('undo').onclick=()=>{requests.get(state.room).done=false;if(field)get('checkedRoom').checked=false;render();(field?get('checkedRoom'):get('markDone')).focus()}
   if(field)get('checkedRoom').onchange=render
  }
  let width=0
  new ResizeObserver(([e])=>{if(e.contentRect.width&&e.contentRect.width!==width){width=e.contentRect.width;forecast(rooms[state.room])}}).observe(get('forecast'))
 }

 put(get('limits'),T('30분에 멈춘 모의 상황입니다. 로그인, 메시지 전송, 설비 제어가 없고 새로고침하면 처음으로 돌아갑니다. 농도는 계산값이며 건강 기준이 아닙니다.','A simulated situation held at minute 30. No sign-in, messages or equipment control. Reloading starts over. Levels are calculated and are not health ratings.','30分で止めた模擬の状況です。ログイン、メッセージ送信、設備制御はなく、再読み込みで最初に戻ります。濃度は計算値で、健康基準ではありません。'))
 const lead=query.get('lang')?'lang='+encodeURIComponent(query.get('lang')):''
 const link=(path,params,name,id='')=>`<a href="${path}${[params,lead].filter(Boolean).length?'?'+[params,lead].filter(Boolean).join('&'):''}"${id?` id="${id}"`:''}>${name}</a>`
 experimentLinks(get('related'),'../','campus/',lang)
 if(role){
  const both=T('이용자와 관리자 화면 함께 보기','Occupant and manager together','利用者と管理者を並べて見る')
  get('related').innerHTML=link('campus.html',answering?'role='+role:'',T('100층 건물의 환기 장애 보기','Faults on 100 floors','100階建ての換気障害を見る'),'campusLink')+link('index.html','',both)
 }
 get('roleViews').hidden=!!role
 put(get('roleViews').firstElementChild,T('역할별 단독 화면','One screen per role','役割ごとの画面'))
 get('roleViews').lastElementChild.innerHTML=['desk','field','owner','staff','guest'].map(r=>link('index.html','role='+r,titles[r])).join('')
 render()
})()
