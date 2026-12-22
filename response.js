'use strict'
// The two paths share demand, faults and delays. Cache the 91 minute profiles.
function recoveryPlot(){
 const chart=document.getElementById('response')
 const lang=document.documentElement.lang.slice(0,2)
 const t=(a,b,c)=>lang==='ko'?b:lang==='ja'?c:a
 const normal=t('Standby starts','예비 팬 기동','予備ファン起動')
 const failed=t('Start fails','기동 실패','起動失敗')
 const desc=t('Highest room CO₂ at each minute','분별 실내 CO₂ 최댓값','各分の室内CO₂最高値')
 chart.innerHTML=`<div class="row"><b>${desc}</b><output></output></div>
 <div class="legend"><span>━ ${normal}</span><span>┄ ${failed}</span></div>
 <svg aria-hidden="true" viewBox="0 0 540 84" preserveAspectRatio="none">
 <path d="M0 6 H540 M0 42 H540 M0 78 H540" stroke="#3c5150" fill="none"/>
 <path d="M60 0V84 M120 0V84 M270 0V84" stroke="#829f99" stroke-dasharray="2 4"/>
 <polyline stroke="#78e2bc"/><polyline stroke="#ffa67f" stroke-dasharray="5 4"/>
 <line y1="0" y2="84" stroke="#fff"/><circle r="4" fill="#fff"/></svg>
 <div class="row"><small>0′</small><small>30′</small><small>60′</small><small>90′</small></div>`
 const mark=chart.querySelector('line'),dot=chart.querySelector('circle')
 let prev,series,ordinate
 return function(ids,fan,duct,at,ok){
  const key=JSON.stringify([ids,fan,duct])
  if(key!==prev){
   prev=key
   series=[true,false].map(success=>Array.from({length:91},(_,m)=>timeline(ids,m,success,fan,duct).peak))
   const min=Math.min(...series.flat()),max=Math.max(...series.flat())
   ordinate=v=>78-72*(v-min)/Math.max(max-min,1)
   chart.querySelectorAll('polyline').forEach((line,k)=>line.setAttribute('points',series[k].map((v,i)=>6*i+','+ordinate(v)).join(' ')))
   chart.querySelector('output').textContent=Math.round(min)+' – '+Math.round(max)+' ppm'
  }
  chart.querySelectorAll('.legend span').forEach((el,k)=>el.textContent=(k?'┄ '+failed:'━ '+normal)+' '+Math.round(series[k][at])+' ppm')
  mark.setAttribute('x1',at*6);mark.setAttribute('x2',at*6)
  dot.setAttribute('cx',at*6);dot.setAttribute('cy',ordinate(series[ok?0:1][at]))
 }
}
