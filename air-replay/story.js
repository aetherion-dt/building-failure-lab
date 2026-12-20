;(()=>{
 const root=document.getElementById('story'),kind=root.dataset.topic,air=kind==='air',people=kind==='people'
 const get=id=>document.getElementById(id)
 const spec=['공기질','후드를 5분 늦게 켜면 어떻게 될까요?','싱가포르 NEA · 실외 PM₂.₅','https://data.gov.sg/datasets/d_e1058d6974c877257e32048ab128ad83/view','실외 1시간 평균 · 실내 모의실험의 입력으로 사용하지 않습니다.']
 root.innerHTML=`<div id="stSensor" class="st-strip"></div><div class="st-main"><div><canvas id="stCanvas" width="1040" height="612" role="img" aria-label="${spec[0]} 모의 시각화"></canvas><div id="stControls" class="st-line"></div></div>
 <div class="st-guide"><div class="st-label">${spec[0]}　/　가상 체험</div><div class="st-title">${spec[1]}</div>
 <div id="stRead" class="st-kpi"></div><div id="stWhy" class="st-note"></div><div class="st-line" id="stActions"></div></div></div>
 <div class="st-nav"><b id="stStep"></b><span id="stHint" role="status"></span><button id="stBack">이전</button><button id="stNext" class="live">시작</button><button id="stAuto">자동 시연</button></div>
 <details id="stData"><summary><span>${spec[2]}</span><span id="stState">외부 자료</span></summary>
 <div class="st-fine" id="stStamp"></div><div id="stPlot"></div><div class="st-fine">${spec[4]}</div>
 <div class="st-line"><a target="_blank" rel="noopener" href="${spec[3]}">원본 출처 ↗</a><button id="stRefresh">다시 확인</button></div></details>`
 const canvas=get('stCanvas'),c=canvas.getContext('2d')
 c.scale(2,2)
 const ink='#143647',teal='#00796e',rust='#ad5425',gray='#637880',pale='#e9f2f2',blue='#286aa0'
 function rect(x,y,w,h,fill,r=4){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 function dot(x,y,r,fill){c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=fill;c.fill()}
 function text(s,x,y,size=18,color=ink,bold=600,align='left'){
  c.font=bold+' '+size+'px system-ui';c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y)
 }
 function line(x,y,u,v,color,width=1){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 let frame=0,step=-1,interval,anim=0,visible=false,last=0
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let initial=null
 const scene=create()
 const set=(id,val)=>get(id).textContent=val
 function repaint(){
  rect(0,0,520,306,'#eef5f5',0);scene.paint(frame)
 }
 function update(){
  root.hidden=scene.hidden?.()||false
  if(root.hidden){halt();return}
  scene.update();repaint()
 }
 function animate(now){
  anim=0
  if(!visible||document.hidden||reduce.matches||!scene.motion)return
  if(now-last>=65){frame+=Math.min(100,now-last)/1000;last=now;repaint()}
  anim=requestAnimationFrame(animate)
 }
 const start=()=>{if(!anim)anim=requestAnimationFrame(animate)}
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;start()}).observe(canvas)
 document.addEventListener('visibilitychange',start);reduce.addEventListener('change',start)
 function halt(){clearInterval(interval);interval=null;set('stAuto','자동 시연')}
 function take(i){
  step=i
  scene.steps[i][1]()
  update();set('stHint',scene.steps[i][0]);set('stStep',(i+1)+' / '+scene.steps.length)
  set('stNext',i===scene.steps.length-1?'처음부터':'다음')
  get('stBack').disabled=!i
 }
 function advanceTour(){take((step+1)%scene.steps.length)}
 get('stBack').disabled=true;set('stStep','가이드')
 set('stHint','시작을 누르거나 위 화면을 직접 조작하세요. 예시 조건만 바뀝니다.')
 get('stNext').onclick=()=>{halt();advanceTour()}
 get('stBack').onclick=()=>{halt();take(Math.max(0,step-1))}
 get('stAuto').onclick=()=>{
  if(interval)return halt()
  take(0);set('stAuto','시연 정지')
  interval=setInterval(()=>{
   if(document.hidden||!visible)return halt()
   advanceTour();if(step===scene.steps.length-1)halt()
  },3300)
 }
 function manual(e){
  if(e.target.closest('#stAuto,#stBack,#stNext,#stData'))return
  halt()
  if(step!==-1){step=-1;set('stStep','직접 체험');set('stHint','조건이 바뀌었습니다. 현재 결과를 확인하거나 안내를 다시 시작하세요.');get('stBack').disabled=true;set('stNext','다시 시작')}
 }
 for(const ev of ['input','click','change'])document.addEventListener(ev,manual,true)
 window.refreshStory=update
 update()
 const airLink='https://www.airgradient.com/documentation/kb/global-indoor-air-quality-dataset/'
 const dataPanel=get('stData')
 const link=get('stSensor')
 const local=location.origin==='http://127.0.0.1:18749'
 link.remove()
 const status=get('stState'),plot=get('stPlot'),fetchButton=get('stRefresh')
 status.textContent='원본 보기'
 fetchButton.hidden=true
 {
  const note=document.createElement('div')
  note.className='st-fine';dataPanel.append(note)
  note.innerHTML=
   '<a rel="noopener" target="_blank" href="'+airLink+'">AirGradient 실내 관측</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> · 최근 공개 표본의 중앙값은 소스에 포함된 reference.py로 확인할 수 있습니다.'
  get('stStamp').textContent='외부 조회 시 브라우저에서 싱가포르 NEA 공개 API에 연결합니다.'
  const add=(s)=>{const line=document.createElement('div');line.className='st-listed';line.textContent=s;plot.append(line)}
  const fmt=stamp=>new Date(stamp*1000).toISOString().slice(0,16).replace('T',' ')+' UTC'
  {
   fetchButton.hidden=false;fetchButton.textContent='실외 관측 조회'
   fetchButton.onclick=async()=>{
    fetchButton.disabled=true;status.textContent='조회 중'
    const controller=new AbortController(),id=setTimeout(()=>controller.abort(),10000)
    try{
     const response=await fetch('https://api-open.data.gov.sg/v2/real-time/api/pm25',{credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal})
     const row=(await response.json()).data.items[0],timestamp=Date.parse(row.timestamp)
     const readings=['north','east','central','west','south'].map(k=>row.readings.pm25_one_hourly[k])
     if(!response.ok||!Number.isFinite(timestamp)||timestamp>Date.now()+300000||!readings.every(v=>Number.isFinite(v)&&v>=0))throw Error()
     plot.replaceChildren()
     readings.forEach((v,i)=>add(['북부','동부','중부','서부','남부'][i]+'　'+v+' µg/m³'))
     status.textContent=Date.now()-timestamp>7200000?'이전 관측':'관측 수신'
     get('stStamp').textContent='관측 '+fmt(timestamp/1000)+' · 수신 '+fmt(Date.now()/1000)
     const attribution=document.createElement('p')
     attribution.innerHTML='Contains information from PM2.5 (API) accessed on '+new Date().toISOString().slice(0,10)+' from <a href="https://data.gov.sg/datasets/d_e1058d6974c877257e32048ab128ad83/view">NEA via data.gov.sg</a> under the <a href="https://developers.data.gov.sg/open-data-licence">Singapore Open Data Licence</a>.'
     plot.append(attribution)
    }catch{status.textContent='수신 실패';plot.replaceChildren()}
    finally{clearTimeout(id);fetchButton.disabled=false}
   }
  }
  if(local){
   const check=document.createElement('button'),box=document.createElement('div')
   check.textContent=air?'실내 표본 조회':'공개 일정 조회'
   dataPanel.append(check,box)
   check.onclick=async()=>{
    check.disabled=true;box.textContent='조회 중'
    try{
     const row=await (await fetch('/reference')).json()
     if(!row.ok)throw Error()
     box.textContent='수신 '+fmt(row.received)
     {
      const apply=document.createElement('button')
      apply.textContent='모의 시작값으로 사용'
      apply.onclick=()=>{
       initial=initial?null:{co2:row.co2,pm:row.pm,stamp:row.stamp}
       apply.textContent=initial?'기본값으로 복원':'모의 시작값으로 사용'
       pause();get('seek').value=0;render();update()
      }
      box.append(document.createElement('br'),'AirGradient · '+row.count+'곳 중앙값 · CO₂ '+row.co2+' ppm / PM₂.₅ '+row.pm+' µg/m³ · 관측 '+fmt(row.first)+' – '+fmt(row.stamp),document.createElement('br'),apply)
     }
    }catch{box.textContent='자료 수신 실패';if(!air)plot.replaceChildren()}
    finally{check.disabled=false}
   }
  }
 }
function create(){
 const delay=get('delay'),seek=get('seek'),hood=get('hood'),vent=get('vent'),place=get('place')
 get('stControls').innerHTML='<label for="stMin">시간 이동</label><input id="stMin" type="range" min="0" max="60" aria-label="실험 시각(분)">'
 get('stActions').innerHTML='<button id="stRun">재생</button><button id="stHood"></button><button id="stVent"></button><label id="stLagLabel">후드 지연 <select id="stLag"></select></label>'
 for(let i=0;i<=25;i++)get('stLag').add(new Option(i+'분',i))
 function commit(){pause();render();showTrial();update()}
 function setCase(t,lag,v=true){place.value='School kitchen';seek.value=t;delay.value=lag;vent.checked=v;hood.checked=true;commit()}
 get('stMin').oninput=e=>{seek.value=e.target.value;commit()}
 get('stHood').onclick=()=>{hood.checked=!hood.checked;commit()}
 get('stVent').onclick=()=>{vent.checked=!vent.checked;commit()}
 get('stLag').onchange=e=>{delay.value=e.target.value;commit()}
 get('stRun').onclick=()=>{get('play').click();update()}
 let t,p,q,lag,active,source
 function values(){
  t=+seek.value;lag=place.value==='School kitchen'?+delay.value:0
  const counts=occupancy?.counts
  p=simulateAir(place.value,true,vent.checked,counts,0,0,initial)
  q=simulateAir(place.value,hood.checked,vent.checked,counts,0,lag,initial)
  source=t>=10&&t<35
  active=hood.checked&&t>=10+lag
  get('stMin').value=t;get('stLag').value=lag;get('stLagLabel').hidden=place.value!=='School kitchen'||!hood.checked
  set('stRun',timer?'정지':'재생');set('stHood',hood.checked?'후드 끄기':'후드 켜기');set('stVent',vent.checked?'환기 끄기':'환기 켜기')
  const peak=x=>Math.max(...x.map(r=>r.pm))
  set('stRead',t+'분 · PM₂.₅ '+q[t].pm.toFixed(1)+' µg/m³'+(initial?' · CO₂ '+q[t].co2.toFixed(0)+' ppm':''))
  set('stWhy',(initial?'관측 중앙값으로 시작한 모의 예측 · '+new Date(initial.stamp*1000).toLocaleTimeString('ko-KR',{timeZone:'Asia/Seoul'})+' KST 기준. ':'')+(place.value==='School kitchen'?'조리실':place.value==='Office'?'사무실':'공장')+' · '+(source?'입자 발생 중':t<10?'발생 전':'발생 종료')+' · '+(active?'후드 가동':hood.checked?'후드 대기':'후드 꺼짐')+' · '+(vent.checked?'환기 켜짐':'기본 환기만')+'. 60분 피크는 즉시 가동 시 '+peak(p).toFixed(1)+', 선택 조건에서 '+peak(q).toFixed(1)+' µg/m³입니다. 아래 기본 그래프는 원래 초기값과 즉시 가동 조건을 따릅니다.')
 }
 function paint(f){
  const n=q[t].pm
  text('PM₂.₅',18,29,18);text('발생 10–35분  ·  입자 표현은 개념도',503,28,16,gray,500,'right')
  rect(16,42,488,126,'#dce9e9',8)
  rect(38,137,160,22,'#809a9e');rect(68,128,94,12,ink)
  rect(99,42,29,27,ink);rect(47,64,133,14,active?teal:gray)
  rect(410,62,72,61,'#fff',6)
  for(let j=0;j<4;j++){
   const a=(vent.checked?f*2:0)+j*Math.PI/2
   line(446,93,446+21*Math.cos(a),93+21*Math.sin(a),vent.checked?teal:gray,8)
  }
  for(let j=0;j<Math.min(135,Math.round(n*.28));j++){
   const x=(j*53+f*(vent.checked?29:4))%465
   dot(25+x,53+(j*23)%103+Math.sin(j+f)*4,2.9,'#ac5628a0')
  }
  if(source)for(let j=0;j<25;j++){
   const m=(j*.037+f*.48)%1
   dot(85+j%7*9+m*m*(active?3:163),125-m*45,2.7,rust)
  }
  if(active)for(let i=0;i<3;i++){let y=91+(f*25)%17;line(77+i*36,y+8,77+i*36,y-7,teal,3)}
  text('즉시 가동',18,194,17,teal);text('선택 조건',126,194,17,rust);text('60분 예측',500,194,16,gray,500,'right')
  const max=Math.max(...q.map(a=>a.pm),...p.map(a=>a.pm),1)
  const x=i=>22+i*7.9,y=n=>272-65*n/max
  rect(x(10),202,x(35)-x(10),73,'#f6e8d4',0)
  for(const [arr,col] of [[q,rust],[p,teal]]){
   for(let i=1;i<=60;i++)line(x(i-1),y(arr[i-1].pm),x(i),y(arr[i].pm),col,3)
   dot(x(t),y(arr[t].pm),5,col)
  }
  line(x(t),201,x(t),277,ink,1.5)
  for(let i=0;i<=60;i+=15)text(i+'′',x(i),297,16,gray,500,'center')
 }
 return {motion:true,update:values,paint,steps:[
 ['발생 전입니다. 10분부터 입자가 발생합니다. 아래 두 선에서 이후 변화를 미리 보세요.',()=>setCase(9,5)],
 ['발생 후 5분 동안 후드가 늦게 켜집니다. 두 곡선의 간격이 커지는 지점을 확인하세요.',()=>setCase(15,5)],
 ['같은 시각에 후드를 즉시 켰을 때의 농도와 비교하세요. 두 선이 겹칩니다.',()=>setCase(15,0)],
 ['발생이 끝나도 입자는 남습니다. 환기 켜기를 눌러 회복 속도를 비교해 보세요.',()=>setCase(45,5,false)]
 ]}
}

})()
