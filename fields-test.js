// Text fields and drop-down lists on every page.
// A field with text under 16 px makes a touch phone zoom the page. A list with its native look ignores height and padding in Safari.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const link=file=>require('node:url').pathToFileURL(require('node:path').join(__dirname,file)).href
const routes=['index.html','air-replay/index.html','air-replay/index.html#flow','air-replay/index.html#week','air-replay/index.html#records','air-replay/outdoor.html','campus/index.html','campus/campus.html']
async function test(){
 const browser=await chromium.launch({channel:'chrome'}),wrong=[]
 let fields=0,lists=0
 try{
  for(const width of [320,390,1440])for(const route of routes){
   const phone=width<560,[file,hash]=route.split('#'),page=await browser.newPage({viewport:{width,height:844},isMobile:phone,hasTouch:phone,offline:true})
   await page.goto(link(file)+'?lang=en'+(hash?'#'+hash:''))
   await page.waitForTimeout(300)
   const found=await page.evaluate(()=>{
    const all=(root,list=[])=>{for(const e of root.querySelectorAll('*')){if(e.shadowRoot)all(e.shadowRoot,list);if(e.localName==='details')e.open=true;list.push(e)}return list}
    return all(document).filter(e=>e.matches('input:not([type=range],[type=checkbox],[type=radio],[type=file]),select,textarea')).map(e=>{
     const s=getComputedStyle(e),box=e.getBoundingClientRect()
     return {name:e.id||e.dataset.orbit||e.getAttribute('aria-label')||e.localName,list:e.localName==='select',shadow:e.getRootNode()!==document,shown:box.height>0,size:parseFloat(s.fontSize),height:box.height,own:s.appearance==='none'&&s.backgroundImage.startsWith('url('),room:parseFloat(s.paddingRight)}
    })
   })
   for(const f of found){
    const say=text=>wrong.push([width,route,f.name,text].join(' '))
    if(f.list&&(!f.own||f.room<15))say('keeps the native list')
    if(!f.shown)continue
    fields++;if(f.list)lists++
    if(phone&&!f.shadow&&f.size<16)say('has '+f.size+' px text')
    if(f.list&&f.height<(phone?38:33.9))say('is '+f.height+' px high')
   }
   if(!await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth))wrong.push(width+' '+route+' is wider than the screen')
   await page.close()
  }
  assert.deepEqual(wrong,[])
  assert.ok(lists>=30,'only '+lists+' lists were visible')
  console.log('PASS '+fields+' fields, '+lists+' of them lists, on '+routes.length+' views at 320, 390 and 1440 px')
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
