const assert=require('node:assert/strict')
const {campusState,assess,quality}=require('./campus')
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
const t=performance.now()
for(const z of all)assert.equal(model.search(z.id)[0].zones.includes(z),true)
console.log('All 1800 lookups ms',Math.round(performance.now()-t),'open coverage',assess(model.search('',true).flatMap(u=>u.zones)))
async function test(){
 const browser=await chromium.launch({channel:'chrome'})
 const url=require('node:url').pathToFileURL(require.resolve('./index.html')).href
 try{
  for(const width of [390,820,1440]){
    const p=await browser.newPage({viewport:{width,height:900},isMobile:width<1000,hasTouch:width<1000,offline:true})
    const hit=s=>width<1000?p.tap(s):p.click(s)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(3000)
    for(const role of ['owner','field','desk']){
      await p.goto(url+'?role='+role)
      await hit('#campusLink')
      await p.waitForSelector('#floors span')
      assert.equal(await p.locator('#floors span[role=img]').count(),24)
      assert.match(await p.innerText('#coverage'),/21 current · 2 stale · 1 missing/)
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth))
      if(role==='owner'){
        assert.equal(await p.locator('#work').count(),0)
        continue
      }
      await p.fill('#query','XYZ')
      assert.ok(await p.isHidden('#detail'))
      await p.fill('#query','B-AHU-24')
      assert.ok(await p.isDisabled('#work'))
      assert.match(await p.innerText('#compare'),/No current/)
      await p.fill('#query','C-F48-Z18')
      assert.equal(await p.innerText('#name'),'C-AHU-36')
      assert.equal(await p.locator('.match').count(),1)
      const before=await p.innerText('#compare')
      await hit('#work')
      assert.match(await p.innerText('#totals'),/5 open faults · 120/)
      await hit('#work')
      assert.equal(await p.innerText('#compare'),before)
      assert.match(await p.innerText('#totals'),/6 open faults · 144/)
      await hit('#clear')
      if(role==='desk'){
        const times=await p.evaluate(()=>{
          const durations=[]
          for(let i=0;i<50;i++){
            const start=performance.now()
            const q=document.querySelector('#query')
            q.value=i%2?'A-AHU-01':'C-F48-Z18'
            q.dispatchEvent(new Event('input'))
            document.querySelector('#work').click()
            document.querySelector('#work').click()
            document.body.getBoundingClientRect()
            durations.push(performance.now()-start)
          }
          return durations.sort((a,b)=>a-b)
        })
        console.log(width,'50 search/apply/undo cycles ms median / p95',times[24].toFixed(1),times[47].toFixed(1))
      }
    }
    assert.deepEqual(errors,[])
    await p.close()
  }
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
