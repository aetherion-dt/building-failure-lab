const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {incident,presets}=require('./air')
const url=require('node:url').pathToFileURL(require.resolve('./index.html')).href
const names=Object.keys(presets)
async function check(){
  const browser=await chromium.launch({channel:'chrome'})
  try{
    for(const [width,lang] of [[1440,'ko'],[820,'en'],[390,'ja'],[320,'en']]){
      const small=width<900
      const page=await browser.newPage({viewport:{width,height:844},hasTouch:small,isMobile:small,offline:true})
      page.setDefaultTimeout(4000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      const press=s=>small?page.tap(s):page.click(s)
      const stage=i=>page.getAttribute(`#inbox [data-room="${i}"]`,'data-stage')
      const height=()=>page.evaluate(()=>document.documentElement.scrollHeight)
      const manager=async()=>{if(small)await press('#manager')}
      const occupant=async()=>{if(small)await press('#occupant')}
      // Nothing spills out of its box, text stays readable and touch targets stay large.
      const tidy=async where=>{
        const wrong=await page.evaluate(touch=>{
          const shown=e=>e.offsetWidth&&getComputedStyle(e).visibility!=='hidden'
          const out=[]
          if(document.documentElement.scrollWidth>document.documentElement.clientWidth)out.push('page wider than the screen')
          for(const e of document.querySelectorAll('#lab *')){
            if(!shown(e))continue
            const text=[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())
            if(text&&parseFloat(getComputedStyle(e).fontSize)<11.9)out.push('small text '+e.textContent)
            if(text&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline')out.push('clipped '+e.textContent)
            if(touch&&e.matches('button,a,summary,label')&&e.getBoundingClientRect().height<39.9)out.push('small target '+e.textContent)
          }
          // Status badges keep a contrast of 4.5 on their tinted background.
          const pen=Object.assign(document.createElement('canvas'),{width:1,height:1}).getContext('2d',{willReadFrequently:true})
          const light=(...layers)=>{
            for(const color of layers){pen.fillStyle=color;pen.fillRect(0,0,1,1)}
            const [r,g,b]=[...pen.getImageData(0,0,1,1).data].map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
            return .2126*r+.7152*g+.0722*b
          }
          for(const e of document.querySelectorAll('#inbox i')){
            if(!shown(e))continue
            const paper=getComputedStyle(e.closest('button')).backgroundColor,style=getComputedStyle(e)
            const pair=[light(paper,style.backgroundColor),light(style.color)].sort((x,y)=>y-x)
            if((pair[0]+.05)/(pair[1]+.05)<4.5)out.push('low contrast '+e.textContent)
          }
          const card=[...document.querySelectorAll('#desk .card')].filter(shown).map(c=>[c,c.getBoundingClientRect()])
          for(const [c,r] of card)for(const e of c.querySelectorAll('b,span,i,small,button')){
            const b=e.getBoundingClientRect()
            if(shown(e)&&(b.right>r.right+.5||b.left<r.left-.5))out.push('outside its card '+e.textContent)
          }
          for(const svg of document.querySelectorAll('#forecast svg')){
            const boxes=[...svg.querySelectorAll('text')].map(t=>[t.textContent,t.getBoundingClientRect()]).filter(([,b])=>b.width)
            boxes.forEach(([a,p],i)=>boxes.slice(i+1).forEach(([b,q])=>{if(p.left<q.right-1&&q.left<p.right-1&&p.top<q.bottom-2&&q.top<p.bottom-2)out.push('labels overlap '+a+' / '+b)}))
          }
          return out
        },small)
        assert.deepEqual(wrong,[],where+' '+width+' '+lang)
      }
      await page.goto(url+'?lang='+lang)
      assert.equal(await page.locator('input[type=file]').count(),0)
      assert.equal(await page.isVisible('#sides'),small)
      assert.equal(await page.isVisible('#managerPane'),!small)
      assert.equal(await page.locator('h1').count(),1)
      await tidy('start')

      // An empty form asks for the missing answer and sends nothing.
      await press('#sendRequest')
      assert.ok((await page.innerText('#said')).length)
      assert.equal(await page.evaluate(()=>document.activeElement.name),'feel')
      assert.equal(await stage(0),'none')

      // A request reaches the manager, and the check returns to the person who asked.
      const tall=await height()
      await press('#feel label:nth-child(1)')
      const feeling=await page.innerText('#feel label:nth-child(1)')
      await press('#sendRequest')
      assert.equal(await height(),tall,'sending moved the page')
      await tidy('sent')
      if(small)await press('#follow')
      assert.equal(await stage(0),'wait')
      assert.ok((await page.innerText('#inbox [data-room="0"]')).includes(feeling))
      assert.match(await page.innerText('#openCount'),/2/)
      await tidy('manager')
      await press('#markDone')
      assert.equal(await stage(0),'done')
      assert.match(await page.innerText('#openCount'),/1/)
      const office=incident('Office')
      const result=await page.textContent('#progress li:last-child span')
      for(const run of [office.restored,office.base])assert.ok(result.includes(run[45].co2.toLocaleString('en',{maximumFractionDigits:0})+' ppm'),result)
      await tidy('checked')
      await press('#undo')
      assert.equal(await stage(0),'wait')
      assert.equal(await page.evaluate(()=>document.activeElement.id),'markDone')
      await press('#markDone')
      await press('#markDone')
      assert.equal(await page.getAttribute('#inbox [data-room="2"]','aria-pressed'),'true')
      await press('#markDone')
      assert.equal(await page.getAttribute('#openCount','data-count'),'0')
      assert.ok(await page.isDisabled('#markDone'))

      // Forecast values are the simulated ones for every space, measure and minute.
      const steady=await height()
      for(let room=0;room<3;room++){
        const run=incident(names[room])
        await press(`#inbox [data-room="${room}"]`)
        for(const [key,digits] of [['co2',0],['pm',1]]){
          await press(`[data-metric=${key}]`)
          for(const t of [30,45,60]){
            await page.fill('#ahead',String(t))
            const text=v=>v.toLocaleString('en',{minimumFractionDigits:digits,maximumFractionDigits:digits})
            const a=run.base[t][key],b=run.restored[t][key]
            const drop=+(text(a).replace(',','')-text(b).replace(',','')).toFixed(digits)
            assert.deepEqual(await page.locator('#outcome b').allInnerTexts(),[text(a),text(b),(drop>0?'−':'')+text(drop)])
            assert.match(await page.innerText('#when b'),new RegExp(t))
            assert.equal(await height(),steady,'the forecast moved the page')
          }
          await tidy(names[room]+' '+key)
        }
      }

      // Withdrawing a request and leaving a comment do not leave work behind.
      await occupant()
      await press('.pickRoom[data-room="1"]')
      await press('#feel label:nth-child(3)')
      await press('#sendRequest')
      assert.equal(await stage(1),'note')
      assert.equal(await page.getAttribute('#openCount','data-count'),'0')
      await press('#sendRequest')
      assert.equal(await stage(1),'none')
      await press('#feel label:nth-child(2)')
      await press('#sendRequest')
      assert.equal(await stage(1),'wait')
      await press('#sendRequest')
      assert.equal(await stage(1),'none')
      await manager()
      assert.ok(await page.isVisible('#managerPane'))

      // Each role opens its own screen and keeps the language in its links.
      for(const role of ['desk','field','owner','staff','guest']){
        await page.goto(url+'?role='+role+'&lang='+lang)
        const answers=['desk','field','owner'].includes(role)
        assert.equal(await page.locator('#managerPane').count(),answers?1:0)
        assert.equal(await page.locator('#occupantPane').count(),answers?0:1)
        assert.ok(await page.isHidden('#sides'))
        assert.match(await page.getAttribute('#campusLink','href'),answers?new RegExp('role='+role+'.*lang='+lang):new RegExp('lang='+lang))
        assert.equal(await page.locator('#markDone').count(),role==='desk'||role==='field'?1:0)
        if(role==='guest')assert.ok(await page.isHidden('.pickRoom >> nth=0'))
        if(role==='owner')await press('#history summary')
        await tidy(role)
        if(role==='field'){
          assert.ok(await page.isDisabled('#markDone'))
          await press('#checkLine')
          await press('#markDone')
          assert.equal(await stage(0),'done')
          await press('#markDone')
          assert.equal(await page.isChecked('#checkedRoom'),false)
          assert.ok(await page.isDisabled('#markDone'))
        }
      }
      assert.deepEqual(errors,[])
      console.log('PASS '+width+'px '+lang)
      await page.close()
    }
  }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
