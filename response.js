'use strict'

// Cache full trajectories and update only the cursor and readouts during playback.
function recoveryPlot(root, tr, onSeek){
 const find=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)]
 const names=[tr('최고 CO₂','Peak CO₂','最高CO₂'),tr('영향 인원','People affected','給気停止の影響人数'),tr('누적 전력량','Fan energy','ファン電力量')]
 const units=['ppm',tr('명','people','人'),'kWh']
 const metric=find('#measure'),bar=find('#plotSeek')
 metric.innerHTML=names.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')
 metric.setAttribute('aria-label',tr('분석 지표','Chart metric','分析項目'))
 bar.setAttribute('aria-label',tr('그래프에서 시간 이동','Scrub chart','グラフで時刻を選択'))
 bar.oninput=()=>onSeek(+bar.value)
 all('#lines span').forEach((s,k)=>s.textContent=k?tr('기동 실패','Failed start','起動失敗'):tr('기동 성공','Started','起動成功'))
 let signature='',curves,display,shown,x,y
 function prepare(timed,ids,fan,duct,focus){
  const kind=+metric.value
  const signatureNext=JSON.stringify([timed,ids,fan,duct,kind,kind===0?focus:-1])
  if(signatureNext===signature)return
  signature=signatureNext
  const first=timed?0:15,end=timed?90:180,step=timed?1:15
  bar.min=first;bar.max=end;bar.step=timed ? 0.05 : 15
  const fmt=v=>kind===2?v.toFixed(2):String(Math.round(v))
  display=v=>fmt(v)+' '+units[kind]
  shown=v=>+fmt(v)
  curves=[true,false].map(ok=>Array.from({length:1+(end-first)/step},(_,i)=>{
   const t=first+step*i
   const r=timed?timeline(ids,t,ok,fan,duct):simulate(ids,t,ok)
   return value(r,focus)
  }))
  const ceiling=Math.max(...curves.flat(),kind===2 ? 0.1 : 1)
  const lo=kind===0?400:0,round=kind===0?200:kind===1?10:.25
  const hi=Math.max(lo+round,Math.ceil(ceiling/round)*round)
  x=t=>540*(t-first)/(end-first)
  y=v=>144-140*(v-lo)/(hi-lo)
  all('polyline').forEach((line,i)=>line.setAttribute('points',curves[i].map((v,j)=>{
   const px=x(first+j*step)
   const edge=kind===1&&j?px+','+y(curves[i][j-1])+' ':''
   return edge+px+','+y(v)
  }).join(' ')))
  all('.axis span').forEach((el,i)=>el.textContent=fmt(hi-(hi-lo)*i/2))
  find('.ticks').innerHTML=(timed?[0,15,30,45,60,75,90]:[15,45,90,135,180]).map(t=>'<span style="left:'+x(t)/5.4+'%">'+t+'′</span>').join('')
  find('.interval').setAttribute('d',timed&&ids.length?'M60 4 H270 V144 H60Z':'')
 }
 function value(run,focus){
  if(+metric.value===0)return focus<0?run.peak:run.zones[focus].ppm
  return +metric.value===1?run.people:run.energy
 }
 return (timed,ids,fan,duct,focus,t,ok,runs)=>{
  prepare(timed,ids,fan,duct,focus)
  const readings=runs.slice(1).map(r=>value(r,focus))
  bar.value=t
  const cursor=find('line')
  cursor.setAttribute('x1',x(t));cursor.setAttribute('x2',x(t))
  // The drawing stretches with its frame, so the round marks stand above it.
  all('.dot').forEach((dot,j)=>{dot.style.left=x(t)/5.4+'%';dot.style.top=y(readings[j])/1.48+'%'})
  all('#lines b').forEach((el,j)=>el.textContent=display(readings[j]))
  root.dataset.active=ok?'success':'failure'
  // The difference matches a subtraction of the two readings as shown.
  const gap=shown(readings[0])-shown(readings[1]),v=display(Math.abs(gap))
  const zero=v.startsWith('0 ')||v.startsWith('0.00 ')
  find('#readPair strong').textContent=(zero?'':gap>0?'+':'−')+v
  bar.setAttribute('aria-valuetext',Math.floor(t)+'′ · '+readings.map(display).join(' / '))
 }
}
