const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(require.resolve('./index.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 for(const width of [390,820,1440])for(const lang of ['ko','en','ja']){
  const p=await browser.newPage({viewport:{width,height:844},offline:true,hasTouch:true,reducedMotion:width===820?'no-preference':'reduce'})
  p.setDefaultTimeout(4000)
  const errors=[]
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  await p.goto(url+'?lang='+lang)
  const button=p.locator('#flowCut button'),read=()=>p.innerText('#cutReadout')
  await button.tap()
  assert.match(await read(),/13.5.*4.5/)
  await p.fill('#stMin','14')
  assert.match(await read(),/ 0 .* 18 /)
  await p.fill('#stMin','35')
  assert.match(await read(),/ 0 .* 0 /)
  await p.tap('#stVent')
  assert.match(await read(),/자연|Passive|自然/)
  await p.tap('#flatView')
  assert(await button.isHidden())
  await p.tap('#spaceView')
  await button.press('Enter')
  assert.equal(await button.getAttribute('aria-pressed'),'false')
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.deepEqual(errors,[])
  console.log(width,lang,await p.evaluate(()=>document.querySelector('#stMin').getBoundingClientRect().bottom-document.querySelector('.stageBox').getBoundingClientRect().top))
  await p.close()
 }
 }finally{await browser.close()}
})()
