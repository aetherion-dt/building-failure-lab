'use strict'
// Five experiments share this folder. Each page links to the other four in its own language.
function experimentLinks(nav,root,current,lang){
 const i=Math.max(0,['ko','en','ja'].indexOf(lang))
 const pages=[
  ['','환기팬 고장과 복구','Fan failure and recovery','換気ファンの故障と復旧'],
  ['air-replay/','조리실 후드와 입자 농도','Kitchen hood and particles','調理室フードと粒子濃度'],
  ['air-replay/classroom/','세 교실의 위치별 CO₂ 변화','CO₂ by sensor in three classrooms','3教室の位置別CO₂変化'],
  ['air-replay/outdoor.html','외기 관측 끊김과 환기 재개','Outdoor data gaps and restart','外気データの途切れと換気再開'],
  ['campus/','환기 요청과 점검','Ventilation requests and checks','換気の依頼と点検'],
  ['campus/campus.html','100층 건물의 환기 장애','Ventilation faults on 100 floors','100階建ての換気障害']
 ]
 nav.setAttribute('translate','no')
 nav.setAttribute('aria-label',['다른 환기 실험','More ventilation experiments','ほかの換気実験'][i])
 nav.replaceChildren(...pages.filter(([path])=>path!==current).map(([path,...names])=>{
  const link=document.createElement('a')
  link.href=root+path+'?lang='+lang
  link.textContent=names[i]
  return link
 }))
}

// Keep the address in step with the page, so that a reload, another language or a copied link opens the same case.
// Browsers limit how often it may change, so a drag is written once it rests.
let addressTimer
function keepAddress(values){
 clearTimeout(addressTimer)
 addressTimer=setTimeout(()=>{
  const url=new URL(location.href)
  for(const [key,value] of Object.entries(values)){
   if(value===null)url.searchParams.delete(key)
   else url.searchParams.set(key,value)
  }
  try{history.replaceState(null,'',url)}catch{}
 },150)
}
// A whole number inside the limits, or the usual value.
function addressNumber(query,key,low,high,usual){
 const text=query.get(key),n=Number(text)
 return text&&Number.isInteger(n)&&n>=low&&n<=high?n:usual
}
