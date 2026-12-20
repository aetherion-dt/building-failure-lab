const assert = require('node:assert/strict')
const {chromium} = require('playwright')
async function test(){
  const browser = await chromium.launch({channel:'chrome'})
  try {
    for(const width of [320,390,768,1280]){
      const page=await browser.newPage({viewport:{width,height:844},hasTouch:true,isMobile:width<768})
      page.setDefaultTimeout(3000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.goto(require('node:url').pathToFileURL(require.resolve('./index.html')).href)
      const check=async values=>{
        assert.deepEqual((await page.locator('td.active').allTextContents()).slice(0,5),values)
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      }
      await check(['3','32','2220','0.6750','0.1500'])
      await page.tap('#failure')
      await check(['6','72','2820','0.0000','0.0000'])
      await page.tap('#success')
      await page.tap('[data-id="South"]')
      await check(['0','0','1180','1.4875','0.5250'])
      await page.tap('[data-id="Forum"]')
      await check(['1','24','2820','1.2625','0.5250'])
      await page.tap('#faults button:first-child')
      await check(['6','72','2820','0.0000','0.0000'])
      await page.tap('#reset')
      await page.locator('#duration').press('Home')
      await check(['0','0','842','0.3719','0.1313'])
      await page.reload()
      await page.tap('#timed')
      for(const success of [true,false]){
        await page.tap(success?'#success':'#failure')
        for(const minute of [0,10,20,44,45,60,90]){
          if([44,60].includes(minute)){
            await page.locator('#seek').fill(String(minute))
          }else await page.tap('[data-at="'+minute+'"]')
          const r=require('./model').timeline(['North','South'],minute,success)
          await check([String(r.count),String(r.people),String(Math.round(r.peak)),
            r.energy.toFixed(4),r.waste.toFixed(4)])
          assert.equal(await page.innerText('#metrics'),
            r.count+' offline · '+r.people+' affected · '+Math.round(r.peak)+' ppm max · '+r.energy.toFixed(4)+' kWh')
          assert.equal(await page.innerText('#status'),'Standby fan · '+r.status)
          const labels=await page.locator('[data-room] text:last-child').allTextContents()
          const nodes=await page.locator('[data-id] .meta').allTextContents()
          for(const [i,z] of r.zones.entries()){
            assert.equal(labels[(i+3)%6],Math.round(z.ppm)+' ppm')
            assert.equal(nodes[i+3],z.people+' ppl · '+Math.round(z.ppm))
          }
        }
      }
      await page.tap('#play')
      await page.waitForFunction(()=>+document.querySelector('#seek').value>=1 &&
        +document.querySelector('#seek').value<90)
      await page.tap('#play')
      assert.equal(await page.innerText('#play'),'Play')
      await page.tap('#success')
      await page.locator('#fan').fill('3')
      await page.locator('#duct').fill('2')
      await page.locator('#seek').fill('24')
      await check(['6','72','1295','0.2592','0.0900'])
      await page.tap('#arrivals button:first-child')
      assert.equal(await page.inputValue('#seek'),'25')
      await check(['3','32','1335','0.2704','0.0925'])
      await page.locator('#seek').fill('49')
      await check(['3','32','1826','0.5540','0.1588'])
      await page.tap('#arrivals button:last-child')
      assert.equal(await page.inputValue('#seek'),'50')
      await check(['0','0','1856','0.5788','0.1675'])
      assert.equal(await page.textContent('[data-room="Office"] text:last-child'),'1856 ppm')
      await page.tap('#failure')
      assert.ok(await page.isDisabled('#arrivals button:first-child'))
      await page.tap('#instant')
      await check(['6','72','2820','0.0000','0.0000'])
      assert.deepEqual(errors,[])
      await page.close()
      console.log(width,'passed')
    }
  } finally {await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
