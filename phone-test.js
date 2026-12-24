// On touch phones no field may use text under 16 px: the browser would zoom the page when it is tapped.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const link=file=>require('node:url').pathToFileURL(require('node:path').join(__dirname,file)).href
const routes=['index.html','air-replay/index.html#flow','air-replay/index.html#week','air-replay/index.html#records','air-replay/outdoor.html','campus/index.html','campus/campus.html']
async function test(){
 const browser=await chromium.launch({channel:'chrome'}),wrong=[]
 let fields=0
 try{
  for(const width of [320,390])for(const route of routes){
   const [file,hash]=route.split('#'),page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true,offline:true})
   await page.goto(link(file)+'?lang=en'+(hash?'#'+hash:''))
   await page.waitForTimeout(300)
   await page.evaluate(()=>document.querySelectorAll('details').forEach(d=>{d.open=true}))
   const found=await page.evaluate(()=>[...document.querySelectorAll('main :is(input:not([type=range],[type=checkbox],[type=radio],[type=file]),select,textarea)')].filter(e=>e.getClientRects().length).map(e=>[e.id,parseFloat(getComputedStyle(e).fontSize)]))
   fields+=found.length
   for(const [id,size] of found)if(size<16)wrong.push(width+' '+route+' '+id+' '+size)
   if(!await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth))wrong.push(width+' '+route+' is wider than the screen')
   await page.close()
  }
  assert.deepEqual(wrong,[])
  assert.ok(fields>=20,'only '+fields+' fields were visible')
  console.log('PASS '+fields+' fields on '+routes.length+' views keep the phone from zooming')
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
