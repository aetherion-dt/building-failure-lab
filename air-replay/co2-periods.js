;(()=>{
  function periods(values,limit){
    if(!Number.isFinite(limit))throw new RangeError('Invalid comparison level')
    const entries=[]
    let total=0,missing=0
    for(let i=0;i<values.length;){
      if(!Number.isFinite(values[i])){missing++;i++;continue}
      if(values[i]<limit){i++;continue}
      const start=i
      while(i<values.length && Number.isFinite(values[i]) && values[i]>=limit)i++
      const end=i===values.length?'end':Number.isFinite(values[i])?'below':'gap'
      const repeat=entries.length>0 && values[start-1]<limit && Number.isFinite(values[start-1])
      total+=i-start
      entries.push({start,stop:i,end,repeat})
    }
    return {entries,total,missing}
  }
  function weekly(archive,limit){
    return Object.entries(archive).map(([date,[values]])=>{
      const {entries,total,missing}=periods(values,limit)
      return {date,minutes:total*15,valid:values.length-missing,missing,intervals:entries.length,
        target:entries[0]?.start??Math.max(0,values.findIndex(Number.isFinite))}
    })
  }
  periods.weekly=weekly
  if(typeof module!=='undefined' && module.exports){module.exports=periods;return}
  const host=document.querySelector('#week[data-week="air"]')
  const root=host?.shadowRoot
  if(!root?.querySelector('.axis')||root.querySelector('#coPeriods'))return
  const lang=(new URLSearchParams(location.search).get('lang')||document.documentElement.lang).split('-')[0]
  const t=(en,ko,ja)=>lang==='ko'?ko:lang==='ja'?ja:en
  const date=root.querySelector('.line select'),slider=root.querySelector('input[type=range]')
  const co=root.querySelector('.cards button')
  const clock=i=>String(Math.floor(i/4)).padStart(2,'0')+':'+String(i%4*15).padStart(2,'0')
  const panel=document.createElement('details')
  panel.id='coPeriods'
  panel.translate=false
  panel.lang=lang
  const theme=()=>panel.classList.toggle('night',document.documentElement.dataset.theme==='dark')
  theme()
  new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
  const style=document.createElement('link')
  style.rel='stylesheet'
  style.href='co2-periods.css'
  root.append(style)
  const label=t('Comparison level (ppm)','비교 기준(ppm)','比較値（ppm）')
  const pick=t('Select interval','구간 선택','区間を選択')
  panel.innerHTML='<summary>'+t('Recorded CO₂ · intervals & recovery','실측 CO₂ · 구간과 회복','実測CO₂ · 区間と回復')+'</summary>'+
    '<div class="cpBody"><label>'+label+'<input type="number" min="0" max="9999" step="1" value="800" required></label>'+
    '<output class="cpNow"></output><div class="cpCount" role="status"></div><div class="cpTrack" aria-hidden="true"></div>'+
    '<div class="cpAxis"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>'+
    '<small>'+t('Solid: at or above · Line: below · Stripes: missing','채움: 기준 이상 · 선: 미만 · 빗금: 결측','塗り：以上 · 線：未満 · 斜線：欠測')+'</small>'+
    '<select aria-label="'+pick+'"></select><div class="cpActions"><button type="button">'+t('Start','시작 시각','開始時刻')+'</button><button type="button"></button></div>'+
    '<small>'+t('Each valid slot counts 15 min. Recovery is the first adjacent reading below the level. Gaps and day end leave recovery unknown. Selecting a period opens CO₂ replay. Recorded data only, separate from BIM. No health, legal or causal interpretation.',
    '유효 기록당 15분을 셉니다. 회복은 바로 이어진 첫 기준 미만 기록입니다. 결측이나 하루 종료 시 회복은 미확인입니다. 구간을 선택하면 CO₂ 기록으로 이동합니다. BIM 모의값과 별개이며 건강·법적 기준이나 원인을 판단하지 않습니다.',
    '有効な記録1件を15分とします。回復は直後の最初の基準未満の記録です。欠測や日末では回復は未確認です。区間選択でCO₂記録に移動します。BIMの模擬値とは別で、健康・法的基準や原因を判定しません。')+'</small></div>'
  // The replay and the week map sit side by side on wide screens. Extra comparisons fold below.
  const section=root.querySelector('section'),group=(name,parts)=>{
    const box=document.createElement('div')
    box.className=name
    box.append(...parts.map(part=>root.querySelector(part)))
    return box
  }
  const replay=group('replay',['.line','.cards','.stat','#largestHour','svg','input[type=range]','.axis','.comparison'])
  const side=group('side',['.weekly','.pulse','.peers'])
  section.prepend(replay,side,panel)
  const chart=root.querySelector('svg'),plot=document.createElement('div'),scale=document.createElement('div')
  plot.className='plot'
  scale.className='scale'
  scale.setAttribute('aria-hidden','true')
  chart.replaceWith(plot)
  plot.append(chart,scale)
  new ResizeObserver(()=>chart.style.setProperty('--round',chart.clientHeight/98/(chart.clientWidth/480))).observe(chart)
  // The chart runs from the lowest to the highest reading of the days it shows.
  function drawScale(){
    const metric=[...root.querySelectorAll('.cards button')].findIndex(b=>b.getAttribute('aria-pressed')==='true')
    const other=root.querySelector('.days [aria-pressed=true]')?.value
    const readings=[date.value,other].filter(Boolean).flatMap(day=>window.taltechWeek[day][metric]).filter(Number.isFinite)
    const top=Math.max(...readings),low=Math.min(...readings)
    const marks=top===low?[[89,low]]:[[11,top],[50,(top+low)/2],[89,low]]
    scale.innerHTML=marks.map(([at,v])=>'<span style="--at:'+at+'">'+Number(v.toFixed(metric?1:0))+'</span>').join('')+'<span style="--at:11">'+['ppm','°C','%','µg/m³'][metric]+'</span>'
  }
  const find=s=>panel.querySelector(s)
  const limit=find('input'),list=find('select'),track=find('.cpTrack')
  const [start,finish]=panel.querySelectorAll('button')
  const min=t(' min','분','分')
  const week=document.createElement('div')
  week.className='cpWeek'
  week.setAttribute('role','group')
  const caption=document.createElement('small')
  caption.textContent=t('Minutes at or above the level, by day','날짜별 기준 이상 시간(분)','日別の基準以上の時間（分）')
  week.setAttribute('aria-label',caption.textContent)
  find('.cpNow').before(caption,week)
  const buttons=Object.keys(window.taltechWeek).map(day=>{
    const button=document.createElement('button')
    button.type='button'
    button.innerHTML='<b></b><i></i><span>'+day.slice(5).replace('-','/')+'</span><span></span>'
    button.onclick=()=>{
      date.value=day
      date.dispatchEvent(new Event('change'))
      slider.value=button.dataset.target
      slider.dispatchEvent(new Event('input'))
      render()
    }
    week.append(button)
    return button
  })
  function drawDays(valid,n){
    const stats=weekly(window.taltechWeek,valid?n:Number.MAX_VALUE)
    const max=Math.max(1,...stats.map(d=>d.minutes))
    const current=stats.find(d=>d.date===date.value)
    summary.textContent=current.date+' · '+t('Intervals ','구간 ','区間 ')+(valid&&current.valid?current.intervals:'—')+' · '+t('Missing ','결측 ','欠測 ')+current.missing
    stats.forEach((d,i)=>{
      const b=buttons[i]
      const value=valid&&d.valid?d.minutes:'—'
      b.disabled=!valid
      b.dataset.target=d.target
      b.setAttribute('aria-pressed',String(date.value===d.date))
      b.firstChild.textContent=value
      b.lastChild.textContent=d.missing?d.valid+'/96':''
      b.style.setProperty('--fill',valid?100*d.minutes/max+'%':'0%')
      b.classList.toggle('partial',!!d.missing)
      b.title=d.date+' · '+value+min+' · '+d.valid+'/96 · '+t('Missing ','결측 ','欠測 ')+d.missing+
        (valid&&d.valid?' · '+t('Intervals ','구간 ','区間 ')+d.intervals:'')
      b.setAttribute('aria-label',b.title)
    })
  }
  let key,entries=[]
  function actions(){
    const e=entries[list.selectedIndex]
    start.disabled=!e
    finish.disabled=!e||e.end!=='below'
    finish.textContent=!e?'—':e.end==='gap'?t('Gap · unknown','결측 · 미확인','欠測 · 不明'):
      e.end==='end'?t('Day ended','관측 종료','観測終了'):t('Below ','회복 ','回復 ')+clock(e.stop)
    for(const cell of track.children)cell.classList.toggle('chosen',!!e&&+cell.dataset.i>=e.start&&+cell.dataset.i<e.stop)
  }
  function render(){
    drawScale()
    const slot=+slider.value
    track.style.setProperty('--time',(slot+.5)*100/96+'%')
    const ppm=window.taltechWeek[date.value][0][slot]
    find('.cpNow').textContent=clock(slot)+' · CO₂ '+(Number.isFinite(ppm)?ppm+' ppm':t('Missing','결측','欠測'))
    const next=date.value+'|'+limit.value
    if(next===key){
      const i=entries.findIndex(e=>slot>=e.start&&slot<e.stop)
      if(i>=0&&i!==list.selectedIndex){list.selectedIndex=i;actions()}
      return
    }
    key=next
    const a=window.taltechWeek[date.value][0],n=limit.valueAsNumber
    const valid=limit.validity.valid
    const result=valid?periods(a,n):{entries:[],total:0,missing:0}
    entries=result.entries
    drawDays(valid,n)
    limit.setAttribute('aria-invalid',String(!valid))
    find('.cpCount').textContent=!valid?t('Enter an integer 0–9999','0~9999 정수 입력','0～9999の整数を入力'):
      '≥ '+n+' ppm · '+(result.missing===96?'—':result.total*15+min)+' · '+t('Missing ','결측 ','欠測 ')+result.missing*15+min
    track.replaceChildren(...a.map((v,i)=>{
      const cell=document.createElement('i')
      cell.dataset.i=i
      cell.className=!valid?'':!Number.isFinite(v)?'gap':v>=n?'above':'below'
      return cell
    }))
    list.replaceChildren(...entries.map((e,i)=>new Option((i+1)+' · '+clock(e.start)+'–'+clock(e.stop)+' · '+(e.stop-e.start)*15+min+
      (e.repeat?t(' · Rise again',' · 재상승',' · 再上昇'):''),e.start)))
    list.disabled=!entries.length
    if(!entries.length)list.add(new Option(!valid?'—':result.missing===96?t('No readings','전체 결측','全件欠測'):t('No qualifying interval','기준 이상 구간 없음','該当区間なし')))
    const current=entries.findIndex(e=>slot>=e.start&&slot<e.stop)
    if(current>=0)list.selectedIndex=current
    actions()
  }
  function seek(end){
    const e=entries[list.selectedIndex]
    if(!e)return
    if(co.getAttribute('aria-pressed')!=='true')co.click()
    slider.value=end?e.stop:e.start
    slider.dispatchEvent(new Event('input'))
    actions()
  }
  panel.addEventListener('toggle',()=>{
    if(panel.open&&co.getAttribute('aria-pressed')!=='true')co.click()
  })
  for(const tab of root.querySelectorAll('.cards button')){
    if(tab!==co)tab.addEventListener('click',()=>{panel.open=false})
  }
  list.onchange=()=>seek(false)
  start.onclick=()=>seek(false)
  finish.onclick=()=>seek(true)
  limit.oninput=()=>{host.dispatchEvent(new Event('pauseArchive'));render()}
  const observer=new MutationObserver(render)
  observer.observe(slider,{attributes:true,attributeFilter:['aria-valuetext']})
  render()

  function openWeek(){
    if(location.hash!=='#week')return
    root.querySelector('details').open=true
    panel.open=true
    if(co.getAttribute('aria-pressed')!=='true')co.click()
    requestAnimationFrame(()=>host.scrollIntoView({block:'start'}))
  }
  window.addEventListener('hashchange',openWeek)
  openWeek()
})()
