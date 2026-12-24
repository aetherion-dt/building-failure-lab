// A printed difference equals the subtraction of the values printed next to it.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const link=file=>require('node:url').pathToFileURL(require('node:path').join(__dirname,file)).href+'?lang=en'
// Each check returns [difference, first value, value to subtract, ...] as printed, for every setting it visits.
const checks={
 'index.html':()=>{
  const rows=[]
  for(const metric of ['0','1','2']){
   set('#measure',metric,'change')
   for(let t=0;t<=90;t++){
    set('#seek',t)
    rows.push([text('#readPair strong'),...texts('#lines b')])
   }
  }
  return rows
 },
 'air-replay/index.html':()=>{
  const rows=[],amount=key=>text(`#balance [data-key=${key}] dd`).replace(/^−/,'')
  for(let lag=0;lag<=25;lag++){
   set('#stLag',lag)
   const [base,now]=['#peakBase','#peakNow'].map(id=>document.querySelector(id).lastChild.textContent)
   rows.push([text('#peakText').match(/^([\d,.]+) µg/)?.[1]??'0',now,base])
   for(let t=0;t<=60;t+=5){
    set('#stMin',t)
    rows.push([text('#balance [data-key=net] dd'),...['room','carried','settled'].map(amount)])
    rows.push([amount('room'),amount('emitted'),amount('captured')])
   }
  }
  return rows
 },
 'air-replay/index.html#records':()=>{
  const rows=[]
  set('#place','School kitchen','change')
  for(const vent of [true,false]){
   if(document.querySelector('#vent').checked!==vent)document.querySelector('#vent').click()
   for(let delay=0;delay<=25;delay++){
    set('#delay',delay)
    const [first,later,change]=[...document.querySelectorAll('#trialRows tr')].map(row=>[...row.cells].map(c=>c.textContent))
    for(const i of [1,2])rows.push([change[i],later[i],first[i]])
   }
  }
  const peak=(vent,series)=>[...document.querySelectorAll('#results tr')].find(r=>r.cells[0].textContent.startsWith(vent)&&r.cells[1].textContent===series).cells[2].textContent
  for(const line of texts('#guidance div'))rows.push([line.match(/gap ([\d.]+)/)[1],...['CO2 high','CO2 low'].map(s=>peak(/Vent on/.test(line)?'On':'Off',s))])
  return rows
 },
 'air-replay/index.html#week':()=>{
  const rows=[],root=document.querySelector('[data-week]').shadowRoot,cards=[...root.querySelectorAll('.cards button')]
  root.querySelector('details').open=true
  root.querySelector('#anchor').click()
  cards.forEach(card=>{
   card.click()
   for(let slot=0;slot<96;slot++){
    const slider=root.querySelector('input');slider.value=slot;slider.dispatchEvent(new Event('input'))
    const [other,gap]=root.querySelector('#pairNow').textContent.split('  /  ')
    if(!/\d/.test(card.lastChild.textContent)||gap.endsWith('—'))continue
    rows.push([gap.split('reference ')[1],card.lastChild.textContent,other.split(' · ')[2]])
   }
  })
  return rows
 },
 'air-replay/outdoor.html':()=>{
  const rows=[]
  for(const fault of ['both','fan','off'])for(const hours of ['2','3']){
   set('#roomScenario',fault,'change');set('#confirm',hours,'change')
   for(let t=0;t<=+document.querySelector('#seek').max;t++){
    set('#seek',t)
    for(const row of document.querySelectorAll('#pairedRows tr'))if(row.cells.length===5){
     const [,,run,paused,effect]=[...row.cells].map(c=>c.textContent)
     rows.push([effect,run,paused])
    }
   }
  }
  return rows
 },
 'campus/index.html':()=>{
  const rows=[]
  for(const room of document.querySelectorAll('#inbox [data-room]')){
   room.click()
   for(const key of ['co2','pm']){
    document.querySelector(`[data-metric=${key}]`).click()
    for(let t=30;t<=60;t++){
     set('#ahead',t)
     const [left,fixed,gap]=texts('#outcome b')
     rows.push([gap,fixed,left])
    }
   }
  }
  return rows
 },
 'campus/campus.html':()=>{
  const rows=[],cells=i=>[...document.querySelectorAll('#compare tbody tr')].map(r=>r.cells[i].textContent)
  for(const {value} of [...document.querySelectorAll('#unit option')])for(const key of ['co2','pm']){
   set('#unit',value,'change');set('#impactMetric',key,'change')
   const status=()=>{
    const shown=cells(key==='co2'?1:2)
    if(shown.length)rows.push([text('#impactStatus').split(' · ')[1],shown.at(-1),shown.at(-2)])
   }
   status()
   if(document.querySelector('#work').disabled)continue
   document.querySelector('#work').click();status()
   const parts=text('#compare p').split(' · ')
   for(const i of [1,2])rows.push([parts[i].replace(/^\D+₂(\.₅)? /,''),cells(i).at(-1),cells(i).at(-2)])
   document.querySelector('#work').click()
  }
  return rows
 }
}
async function test(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const context=await browser.newContext({viewport:{width:1440,height:900},offline:true}),failed=[]
  await context.addInitScript(()=>{
   window.text=s=>document.querySelector(s).textContent.trim()
   window.texts=s=>[...document.querySelectorAll(s)].map(e=>e.textContent.trim())
   window.set=(s,value,type='input')=>{const e=document.querySelector(s);e.value=value;e.dispatchEvent(new Event(type,{bubbles:true}))}
  })
  for(const [route,read] of Object.entries(checks)){
   const [file,hash]=route.split('#'),page=await context.newPage()
   page.setDefaultTimeout(5000)
   await page.goto(link(file)+(file==='campus/index.html'||file==='campus/campus.html'?'&role=desk':'')+(hash?'#'+hash:''))
   await page.waitForTimeout(300)
   if(hash==='records'){
    // The example leaves one count open, so the table holds a low and a high peak.
    await page.evaluate(()=>set('#place','School kitchen','change'))
    await page.evaluate(()=>document.querySelector('#example').click())
    await page.waitForSelector('#guidance tr',{state:'attached'})
   }
   const rows=await page.evaluate(read)
   assert.ok(rows.length>=20,route+' printed only '+rows.length+' differences')
   const wrong=rows.filter(row=>{
    const [gap,first,...rest]=row.map(s=>+s.replace(/,/g,'').replace('−','-').match(/[+-]?\d+(\.\d+)?/)[0])
    return Math.abs(gap-rest.reduce((a,b)=>a-b,first))>1e-6
   })
   console.log((wrong.length?'FAIL ':'PASS ')+route+' '+rows.length+' differences'+(wrong.length?', '+wrong.length+' do not add up, such as '+wrong[0].join(' | '):''))
   if(wrong.length)failed.push(route)
   await page.close()
  }
  assert.deepEqual(failed,[])
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
