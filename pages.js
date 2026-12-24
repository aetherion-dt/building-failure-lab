'use strict'
// Five experiments share this folder. Each page links to the other four in its own language.
function experimentLinks(nav,root,current,lang){
 const i=Math.max(0,['ko','en','ja'].indexOf(lang))
 const pages=[
  ['','환기팬 고장과 복구','Fan failure and recovery','換気ファンの故障と復旧'],
  ['air-replay/','조리실 후드와 입자 농도','Kitchen hood and particles','調理室フードと粒子濃度'],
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
