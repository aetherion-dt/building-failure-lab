const assert=require('node:assert/strict')
const {campusState,assess,quality,ranked,exposure}=require('./campus')
const {chromium}=require('playwright')
const model=campusState()
const all=model.units.flatMap(u=>u.zones)
assert.equal(new Set(all.map(z=>z.id)).size,1800)
for(const [b,n] of Object.entries({A:20,B:32,C:48})){
  for(let f=1;f<=n;f++){
    const floor=all.filter(z=>z.id.startsWith(b+'-F'+f+'-'))
    assert.equal(floor.length,18)
    assert.equal(floor.filter(z=>z.meeting).length,6)
  }
}
assert.equal(model.units.length,75)
assert.equal(model.search('',true).length,6)
const u=model.units[0],raw=JSON.stringify(model.units)
assert.equal(quality({...u.zones[0],age:5}),'Current')
const v=assess([{co2:1000,pm:20,age:5,people:0},{co2:99999,pm:999,age:6},{age:null}])
assert.deepEqual(v.before,{co2:1000,pm:20})
assert.ok(Math.abs(v.restored.co2-420-580*Math.exp(-.75))<1e-8)
assert.equal(model.apply(model.search('B-AHU-24')[0]),false)
assert.equal(model.apply(u),true)
assert.equal(model.apply(u),false)
assert.equal(model.search('',true).length,5)
assert.ok(model.undo(u))
assert.equal(model.search('',true).length,6)
assert.equal(JSON.stringify(model.units),raw)
// The order, written out again from the stated rules: each person adds 1 ppm a minute, outdoor air has 420 ppm.
const later=(z,changes)=>{const q=changes/60,steady=420+z.people/q;return steady+(z.co2-steady)*Math.exp(-q*15)}
const over=(u,changes)=>u.zones.filter(z=>z.age!==null&&z.age<=5&&z.people>0&&Math.round(later(z,changes))>1000)
const heads=list=>list.reduce((sum,z)=>sum+z.people,0)
const order=ranked(model.search('',true)),expected=[['B-AHU-01',14,81],['C-AHU-36',11,65],['A-AHU-15',10,61],['C-AHU-01',10,54],['A-AHU-01',8,37],['B-AHU-24',0,0]]
assert.deepEqual(order.map(u=>[u.id,over(u,.3).length,heads(over(u,.3))]),expected)
assert.deepEqual(order.map(u=>[u.id,exposure(u,.3).zones,exposure(u,.3).people]),expected)
for(const u of order.slice(0,5))assert.equal(over(u,3).length+exposure(u,3).zones,0)
assert.equal(exposure(order[5],.3).highest,null)
const t=performance.now()
for(const z of all)assert.equal(model.search(z.id)[0].zones.includes(z),true)
console.log('All 1800 lookups ms',Math.round(performance.now()-t),'open coverage',assess(model.search('',true).flatMap(u=>u.zones)))
async function test(){
 const browser=await chromium.launch({channel:'chrome'})
 const link=file=>require('node:url').pathToFileURL(require('node:path').join(__dirname,file)).href
 try{
  for(const [width,height] of [[320,700],[360,740],[375,667],[390,844],[820,1180],[1024,768],[1440,900]]){
    const phone=width<560
    const p=await browser.newPage({viewport:{width,height},isMobile:width<1000,hasTouch:width<1000,offline:true})
    const hit=s=>width<1000?p.tap(s):p.click(s)
    const read=s=>p.evaluate(s=>[...document.querySelectorAll(s)].map(e=>e.textContent.trim()),s)
    const boxes=()=>p.evaluate(()=>[scrollY,...['#ranks','#unitCard','#floors','#work','#gains','#told','#undo','#here','#finder'].flatMap(s=>{const b=document.querySelector(s).getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(Math.round)})])
    const shown=()=>p.evaluate(()=>['#ranks','#unitCard','#readings'].map(s=>document.querySelector(s).innerText).join())
    const outside=()=>p.evaluate(()=>[...document.querySelectorAll('#floors .zone')].flatMap(g=>{const r=g.querySelector('rect').getBoundingClientRect();return [...g.querySelectorAll('text')].filter(t=>{const b=t.getBoundingClientRect();return b.left<r.left-.5||b.right>r.right+.5}).map(t=>t.textContent)}))
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(3000)
    for(const role of ['owner','field','desk']){
      await p.goto(link('index.html')+'?role='+role)
      await hit('#campusLink')
      await p.waitForSelector('#floors .zone')
      assert.equal(await p.locator('#floors .zone').count(),24)
      assert.equal(await p.innerText('#unitName'),'Building B, floors 1–4')
      assert.match(await p.getAttribute('#back','href'),new RegExp('role='+role))
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth))
      if(role==='owner'){
        // The view without a button uses the full width for its counts.
        assert.equal(await p.locator('#work,#undo').count(),0)
        const [counts,card]=await p.evaluate(()=>[Math.max(...[...document.querySelectorAll('#repair dl')].map(e=>e.getBoundingClientRect().right)),document.querySelector('#floors').getBoundingClientRect().right])
        assert.ok(Math.abs(counts-card)<2&&(!phone||await p.evaluate(()=>document.querySelector('#gains').offsetWidth===document.querySelector('#floors').offsetWidth)))
        continue
      }
      assert.equal(await p.innerText('#work'),role==='field'?'Confirm simulated check':'Try the repair')
    }
    await p.goto(link('campus.html')+'?lang=en')
    // The first view says that the data is synthetic.
    const tag=await p.locator('#source').boundingBox()
    assert.equal(await p.innerText('#source'),'Synthetic data');assert.ok(tag.y+tag.height<120)
    // The reasons in the list are the counts from the rules.
    assert.deepEqual(await read('#faults .why'),['14 zones · 81 people','11 zones · 65 people','10 zones · 61 people','10 zones · 54 people','8 zones · 37 people','No data · 113 people'])
    assert.equal(await p.locator('#floors .zone.over').count(),14)
    assert.equal(await p.locator('#floors .zone.unknown').count(),2)
    // The list, the drawing, the button and the counts fit one screen. The site header takes 130 px.
    if(height>800){
      const [top,bottom]=await p.evaluate(()=>[document.querySelector('#ranks').getBoundingClientRect().top,Math.max(...['#floors','#work','#gains'].map(s=>document.querySelector(s).getBoundingClientRect().bottom))])
      assert.ok(bottom-top<=height-130,width+' needs '+Math.round(bottom-top)+' px')
    }
    const small=await p.evaluate(phone=>{
      const list=[],size=e=>+getComputedStyle(e).fontSize.slice(0,-2)
      for(const e of document.querySelectorAll('#lab *')){
        if(!e.getClientRects().length||![...e.childNodes].some(n=>n.nodeType===3&&n.data.trim()))continue
        if(size(e)<(e.closest('svg')||!phone?12:14))list.push(e.textContent.trim().slice(0,30)+' '+size(e))
      }
      for(const e of document.querySelectorAll('#lab :is(button,a,summary,input,select)')){const b=e.getBoundingClientRect();if(b.height&&(b.height<40||b.width<40)&&phone)list.push('target '+e.textContent.slice(0,20)+' '+b.width+'x'+b.height)}
      return list
    },phone)
    assert.deepEqual(small,[],width+' has small text or targets')
    // One press changes the counts in place, and undo restores every word.
    for(const lang of ['en','ko','ja']){
      await p.goto(link('campus.html')+'?lang='+lang)
      await p.locator('#readings summary').evaluate(e=>e.click())
      await p.locator('#told').scrollIntoViewIfNeeded()
      const words=await shown(),still=await boxes()
      assert.deepEqual(await outside(),[],width+' '+lang+' has text outside its cell')
      await hit('#work')
      const gains=(await read('#gains dd')).join(' | ')
      assert.match(gains,/^6 → 5\D* \| 144 → 120\D*$/)
      assert.match((await read('#here dd')).join(' | '),/^14 → 0\D* \| 1,084 → 774 ppm$/)
      assert.equal(await p.locator('#floors .zone.over').count(),0)
      assert.equal(await p.locator('#floors .zone.eased').count(),14)
      assert.match(await p.innerText('#told'),/310 ppm/)
      assert.deepEqual(await outside(),[],width+' '+lang+' has text outside its cell')
      assert.deepEqual(await boxes(),still,width+' '+lang+' moved')
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth))
      await hit('#undo')
      assert.equal(await shown(),words)
      assert.deepEqual(await boxes(),still)
    }
    // The button leads through the list and stops at the unit without readings.
    await p.goto(link('campus.html')+'?lang=en')
    for(const n of [2,3,4,5]){
      await hit('#work')
      assert.equal(await p.innerText('#work'),'Next: number '+n)
      await hit('#work')
      assert.equal(await p.locator('#faults [aria-pressed=true]').evaluate(e=>[...e.parentNode.children].indexOf(e)+1),n)
    }
    await hit('#work')
    assert.equal(await p.innerText('#work'),'Next: no data')
    await hit('#work')
    assert.equal(await p.innerText('#unitName'),'Building B, floors 29–32')
    assert.ok(await p.isDisabled('#work'))
    assert.match(await p.innerText('#told'),/No readings/)
    assert.deepEqual(await read('#here dd'),['Unknown','Unknown'])
    assert.deepEqual(await read('#gains dd'),['6 → 1','144 → 24'])
    // The address keeps the unit, and a copied link opens the same floors.
    assert.match(p.url(),/unit=B-AHU-24/)
    await p.goto(link('campus.html')+'?lang=en&unit=C-AHU-36')
    assert.equal(await p.innerText('#unitName'),'Building C, floors 45–48')
    await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.sent=text}}}))
    await hit('#share')
    assert.match(await p.evaluate(()=>window.sent),/campus\.html\?lang=en&unit=C-AHU-36$/)
    // Keyboard: arrows move through the list, Enter repairs.
    await p.focus('#faults [data-unit=C-AHU-36]')
    await p.keyboard.press('ArrowDown')
    assert.equal(await p.innerText('#unitName'),'Building A, floors 17–20')
    await p.keyboard.press('ArrowUp');await p.keyboard.press('ArrowUp')
    assert.equal(await p.evaluate(()=>document.activeElement.dataset.unit),'B-AHU-01')
    await p.focus('#work');await p.keyboard.press('Enter')
    assert.deepEqual(await read('#gains dd'),['6 → 5','144 → 120'])
    // Search takes codes and plain words, and keeps the view when nothing matches.
    await hit('#finder summary')
    for(const words of ['C-F48-Z18','c 48 18','C동 48층 18구역']){
      await p.fill('#query','');await p.fill('#query',words)
      assert.equal(await p.innerText('#unitCode'),'Air handler C-AHU-36')
      assert.deepEqual(await p.locator('#floors .zone.found').evaluateAll(list=>list.map(e=>e.dataset.zone)),['C-F48-Z18'])
    }
    await p.fill('#query','XYZ')
    assert.match(await p.innerText('#found'),/Nothing found/)
    assert.equal(await p.innerText('#unitCode'),'Air handler C-AHU-36')
    await p.fill('#query','B-AHU-24')
    assert.ok(await p.isDisabled('#work'))
    await p.fill('#query','A 5')
    assert.match(await p.innerText('#told'),/no fault/)
    assert.equal(await p.locator('#floors .zone.over').count(),0)
    assert.equal(await p.innerText('#work'),'Next: number 2')
    await p.keyboard.press('Escape')
    assert.equal(await p.inputValue('#query'),'')
    assert.equal(await p.locator('#unit option').count(),75)
    if(width!==320){
      const times=await p.evaluate(()=>{
        const durations=[],q=document.querySelector('#query')
        for(let i=0;i<50;i++){
          const start=performance.now()
          q.value=i%2?'A-AHU-01':'C-F48-Z18'
          q.dispatchEvent(new Event('input'))
          document.querySelector('#work').click()
          document.querySelector('#undo').click()
          document.body.getBoundingClientRect()
          durations.push(performance.now()-start)
        }
        return durations.sort((a,b)=>a-b)
      })
      console.log(width,'50 search/repair/undo cycles ms median / p95',times[24].toFixed(1),times[47].toFixed(1))
    }
    assert.deepEqual(errors,[])
    await p.close()
  }
  console.log('PASS order, repair, undo, links, keyboard, search and layout from 320 to 1440 px')
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
