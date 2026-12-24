// Korean pages keep words whole and call incoming air by plain words. Other languages keep their own line breaking.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const routes=['index.html','air-replay/index.html','air-replay/index.html#flow','air-replay/index.html#week','air-replay/index.html#records','air-replay/outdoor.html','campus/index.html','campus/campus.html']
async function test(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  for(const lang of ['ko','ja']){
   const page=await browser.newPage({viewport:{width:390,height:844}})
   for(const route of routes){
    const [file,hash]=route.split('#'),url=pathToFileURL(path.join(__dirname,file)).href+'?lang='+lang+(hash?'#'+hash:'')
    await page.goto('about:blank')
    await page.goto(url)
    await page.evaluate(value=>{document.documentElement.lang=value},lang)
    await page.waitForTimeout(300)
    const found=await page.evaluate(()=>{
     const broken=new Set(),trade=new Set(),walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
     while(walk.nextNode()){
      const box=walk.currentNode.parentElement,text=walk.currentNode.data.trim()
      if(!text||box.closest('script,style'))continue
      if(getComputedStyle(box).wordBreak!=='keep-all')broken.add((box.id||box.tagName)+' '+text.slice(0,24))
      if(text.includes('급기'))trade.add(text.slice(0,60))
     }
     document.querySelectorAll('[aria-label*="급기"],[title*="급기"]').forEach(box=>trade.add(box.getAttribute('aria-label')||box.title))
     return {broken:[...broken],trade:[...trade]}
    })
    if(lang==='ko'){assert.deepEqual(found.broken,[],route);assert.deepEqual(found.trade,[],route)}
    else assert.ok(found.broken.length>5,route+' must not keep Japanese lines whole')
   }
   await page.close()
   console.log(lang+' word breaking and wording checks passed on '+routes.length+' views')
  }
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
