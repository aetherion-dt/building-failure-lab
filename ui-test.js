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
      assert.deepEqual(errors,[])
      await page.close()
      console.log(width,'passed')
    }
  } finally {await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
