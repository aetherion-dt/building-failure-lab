const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {simulateAir,presets}=require('./air')
const {sourceBalance}=require('./air-flow')
const url=require('node:url').pathToFileURL(require.resolve('./index.html')).href
const [volume,,release,ach]=presets['School kitchen']
const wide={ko:1440,en:1240,ja:820},phone={ko:390,en:320,ja:320}
async function check(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const lang of ['ko','en','ja'])for(const width of new Set([wide[lang],phone[lang]])){
      const small=width<500
      const page=await browser.newPage({viewport:{width,height:844},hasTouch:small,isMobile:small,offline:true})
      page.setDefaultTimeout(4000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.clock.install()
      await page.goto(url+'?lang='+lang)
      const press=s=>small?page.tap(s):page.click(s)
      const text=s=>page.innerText(s)
      const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth))

      // The page opens on the 3D kitchen with one clock for every view.
      assert.equal(await page.getAttribute('#spaceView','aria-pressed'),'true')
      assert.ok(await page.isVisible('#spaceFrame [aria-hidden]'))
      assert.equal(await page.locator('#story [data-orbit=in]:visible').count(),1)
      assert.ok(await page.isHidden('#seek'))

      // Minutes and conditions change numbers, never the layout.
      const place=()=>page.evaluate(()=>['.stageBox','.keyRow','#stRun','#stTrace','#stMin','#scenes','#stLag','#stHood','#peaks','#balance','.limits','#week'].map(s=>{
        const r=document.querySelector(s).getBoundingClientRect()
        return s+' '+Math.round(r.top+scrollY)+' '+Math.round(r.height)
      }))
      const start=await place()
      const set=async(t,lag,hood,vent)=>{
        for(const [id,on] of [['#stHood',hood],['#stVent',vent]])if((await page.getAttribute(id,'aria-checked')==='true')!==on)await press(id)
        if(hood)await page.fill('#stLag',String(lag))
        await page.fill('#stMin',String(t))
      }
      await press('#flatView')
      assert.ok(await page.isHidden('#story [data-orbit=in]'))
      await set(15,5,true,true)
      const route=k=>'[data-route="'+k+'"]'
      assert.equal(await text(route('room')+' b'),'90.0 mg')
      await press(route('captured'))
      assert.equal(await page.getAttribute(route('captured'),'aria-pressed'),'true')
      assert.ok(await page.isHidden('#escaped'))
      await set(16,5,true,true)
      assert.equal(await text(route('captured')+' b'),'13.5 mg')
      await press('#spaceView')
      assert.equal(await page.getAttribute('#story','data-focus'),'captured')
      await press(route('room'))
      await press('#flatView')
      assert.ok(await page.isHidden('#captured'))
      await press(route('room'))
      assert.equal(await page.getAttribute('#story','data-focus'),'')
      await fits()
      const states=[[0,5,true,true],[10,5,true,true],[14,5,true,true],[15,5,true,true],[30,0,true,true],[34,25,true,true],[35,5,false,false],[60,5,true,false]]
      for(const [t,lag,hood,vent] of states){
        await set(t,lag,hood,vent)
        assert.deepEqual(await place(),start,'layout moved at '+t)
        // Every number in the drawing and the table comes from the simulation.
        const pm=simulateAir('School kitchen',hood,vent,null,0,hood?lag:5)[t].pm
        const active=hood&&t>=10+lag,cooking=t>=10&&t<35
        const b=sourceBalance(release,ach,cooking,active,vent,pm-6,volume)
        const shown=Math.round(pm).toLocaleString('en')+' µg/m³'
        assert.equal(await page.textContent('#value'),shown)
        // The reading card keeps clear of every other label.
        assert.deepEqual(await page.evaluate(()=>{
          const card=document.querySelector('#reading rect').getBoundingClientRect()
          return [...document.querySelector('#reading').ownerSVGElement.querySelectorAll('text')].filter(e=>!e.closest('#reading')&&e.textContent.trim()).filter(e=>{
            const r=e.getBoundingClientRect()
            return r.width&&r.left<card.right+3&&card.left-3<r.right&&r.top<card.bottom&&card.top<r.bottom
          }).map(e=>e.textContent)
        }),[])
        assert.ok((await text('#stateLine')).includes(shown))
        assert.equal(await page.locator('#cloud .on').count(),Math.round(pm/5))
        assert.equal(await page.getAttribute('#flatFrame','data-hood'),active?'on':'off')
        assert.equal(await page.getAttribute('#flatFrame','data-fan'),vent?'on':'off')
        assert.equal((await page.textContent('#captureShare')).slice(0,3),b.captured?'75%':'')
        assert.equal(parseInt(await page.textContent('#roomShare'))||0,cooking?active?25:100:0)
        const row=key=>text(`#balance [data-key=${key}] dd`)
        for(const key of ['emitted','captured','room','carried','settled'])assert.equal((await row(key)).replace('−',''),(b[key]/1000).toFixed(1))
        const net=+['room','carried','settled'].map(key=>+(b[key]/1000).toFixed(1)).reduce((a,c)=>a-c).toFixed(1)
        assert.equal(await row('net'),(net>0?'+':net<0?'−':'')+Math.abs(net).toFixed(1))
        // Labels stay inside the frame and clear of each other.
        assert.deepEqual(await page.evaluate(()=>{
          const frame=document.querySelector('#flatFrame').getBoundingClientRect()
          const rows=[...document.querySelectorAll('#flatFrame text')].filter(e=>e.textContent).map(e=>[e.textContent,e.getBoundingClientRect()])
          return rows.flatMap(([name,a],i)=>[
            ...(a.left<frame.left-1||a.right>frame.right+1||a.bottom>frame.bottom+1?['outside: '+name]:[]),
            ...rows.slice(i+1).flatMap(([other,c])=>Math.min(a.right,c.right)-Math.max(a.left,c.left)>2&&Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)>5?[name+' over '+other]:[])
          ])
        }),[],lang+' '+width+' at '+t)
        await fits()
      }
      // Reading size and touch size in each view
      for(const view of ['#flatView','#spaceView','#bimView']){
        await press(view)
        assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('#story *')].flatMap(e=>{
          const box=e.getBoundingClientRect()
          if(!box.width||![...e.childNodes].some(n=>n.nodeType===3&&n.data.trim()))return []
          const svg=e.ownerSVGElement
          const size=parseFloat(getComputedStyle(e).fontSize)*(svg?.viewBox.baseVal.width?svg.getBoundingClientRect().width/svg.viewBox.baseVal.width:1)
          return size<11.9?[e.textContent.trim()+' '+size.toFixed(1)]:[]
        })),[])
        if(small)assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('#story button,#story select,summary,#related a')].flatMap(e=>{
          const box=e.getBoundingClientRect()
          return box.height&&box.height<39.9?[(e.id||e.textContent)+' '+box.height]:[]
        })),[])
        await fits()
      }
      // The floor and room lists of the BIM view stand below the clock, so nothing moves between the views.
      assert.deepEqual((await place()).slice(1,6),start.slice(1,6))
      await press('#spaceView')
      assert.deepEqual(await place(),start)
      // The two peak values keep clear of both curves and of every other label, whatever the switches say.
      for(const vent of [true,false])for(const [hood,lags] of [[true,[2,5,8,10,14,19,23,25]],[false,[0]]])for(const lag of lags){
        await set(15,lag,hood,vent)
        assert.deepEqual(await page.evaluate(()=>{
          const svg=document.querySelector('#stTrace svg'),box=e=>{const b=e.getBBox();return [b.x,b.x+b.width,b.y+2,b.y+b.height-3]}
          const labels=[...svg.querySelectorAll('.baseText,.topText,.cookingText')].map(e=>[e.textContent,box(e)])
          const points=['.base','.chosen'].flatMap(s=>{const p=svg.querySelector(s),n=p.getTotalLength();return Array.from({length:601},(_,i)=>p.getPointAtLength(n*i/600))})
          return labels.flatMap(([name,[l,r,t,b]],i)=>[
            ...(points.some(p=>p.x>l&&p.x<r&&p.y>t&&p.y<b)?['curve through '+name]:[]),
            ...labels.slice(i+1).flatMap(([other,[l2,r2,t2,b2]])=>l<r2&&l2<r&&t<b2&&t2<b?[name+' over '+other]:[])
          ])
        }),[],[lang,width,'delay',lag,hood,vent].join(' '))
      }
      // The drawing, its clock and the time slider share one phone screen.
      if(small)assert.ok(await page.evaluate(()=>document.querySelector('#stMin').getBoundingClientRect().bottom-document.querySelector('.stageBox').getBoundingClientRect().top)<664)

      // Scenes, keys and the chart lead to the same clock.
      await press('[data-scene="1"]')
      assert.equal(await page.inputValue('#stMin'),'15')
      assert.equal(await page.getAttribute('[data-scene="1"]','aria-pressed'),'true')
      await page.focus('#stMin');await page.keyboard.press('ArrowRight')
      assert.match(await text('#stClock'),/^16 \/ 60/)
      await page.locator("#stTrace").scrollIntoViewIfNeeded()
      const chart=await page.locator('#stTrace').boundingBox()
      await page.mouse.click(chart.x+44+(chart.width-56)*.5,chart.y+60)
      assert.match(await text('#stClock'),/^30 \/ 60/)
      // The time line passes behind the chart labels.
      assert.ok(await page.evaluate(()=>[...document.querySelectorAll('#stTrace .topText,#stTrace .baseText,#stTrace .hoodStart text')].every(label=>document.querySelector('#stTrace .timeLine').compareDocumentPosition(label)&Node.DOCUMENT_POSITION_FOLLOWING)),'the time line covers a chart label')
      await press('#peakNow')
      assert.match(await text('#stClock'),/^15 \/ 60/)
      await page.focus('#stVent');await page.keyboard.press('Space')
      assert.equal(await page.getAttribute('#stVent','aria-checked'),'false')
      await page.keyboard.press('Space')

      // Playback runs to the end and can start again.
      await page.fill('#stMin','0')
      await press('#stRun')
      await page.clock.runFor(8000)
      const mid=+await page.inputValue('#stMin')
      assert.ok(mid>=18&&mid<=21,'about 20 minutes after 8 seconds: '+mid)
      assert.deepEqual(await place(),start)
      await page.clock.runFor(18000)
      assert.equal(await page.inputValue('#stMin'),'60')
      assert.deepEqual(await place(),start)
      await press('#stRun');await page.clock.runFor(900)
      assert.ok(+await page.inputValue('#stMin')<5)
      await press('#stRun')
      const held=await page.inputValue('#stMin')
      await page.clock.runFor(2000)
      assert.equal(await page.inputValue('#stMin'),held)
      await press('#autoDemo')
      const seen=[]
      for(let i=0;i<4;i++){seen.push(await page.locator('[data-scene][aria-pressed=true]').getAttribute('data-scene'));await page.clock.runFor(3300)}
      assert.deepEqual(seen,['0','1','2','3'])
      assert.equal(await page.getAttribute('#autoDemo','aria-pressed'),'false')
      assert.deepEqual(errors,[])
      await page.close()
      console.log(lang,width,'kitchen experiment checks passed')
    }

    // The address holds the conditions, so a reload or another language opens the same case.
    for(const lang of ['ko','en','ja']){
      const page=await browser.newPage({viewport:{width:390,height:844},offline:true})
      await page.goto(url+'?lang='+lang)
      const carried=page.locator('#balance [data-key=carried] dt'),usual=await carried.textContent()
      await page.fill('#stLag','0');await page.fill('#stMin','45');await page.click('#stVent');await page.click('#flatView')
      await page.waitForFunction(()=>location.search.endsWith('&t=45&delay=0&fan=off&view=flat'))
      // Without the fan the model keeps 0.3 air changes per hour and the row says so.
      assert.notEqual(await carried.textContent(),usual)
      assert.match(await carried.textContent(),/0\.3/)
      const shown=await page.innerText('#balance')
      await page.reload()
      assert.equal(await page.innerText('#balance'),shown)
      assert.ok(await page.isVisible('#flatFrame'))
      await page.goto(url+'?lang='+lang+'&t=-4&delay=99&view=none')
      assert.equal(await page.inputValue('#stMin'),'15')
      assert.equal(await page.inputValue('#stLag'),'5')
      assert.ok(await page.isVisible('#spaceFrame'))
      await page.close()
    }

    // Deep links and a browser without WebGL
    const page=await browser.newPage({viewport:{width:820,height:1100},offline:true})
    await page.goto(url+'?lang=en#flow')
    assert.ok(await page.isVisible('#flatFrame'))
    await page.goto('about:blank');await page.goto(url+'?lang=en#week')
    assert.ok(await page.isVisible('#week #coPeriods[open] button'))
    // The three lines of the seven-day chart carry their values, its marks are round and the dates keep off the cells.
    for(const width of [320,390,1440]){
      await page.setViewportSize({width,height:844})
      const week=()=>page.evaluate(()=>{
        const root=document.querySelector('#week').shadowRoot,range=document.createRange(),day=root.querySelectorAll('#matrix>span')[13]
        range.selectNodeContents(day)
        return {
          values:[...root.querySelectorAll('.scale span')].map(e=>e.textContent),
          oval:[...root.querySelectorAll('svg circle')].map(e=>e.getBoundingClientRect()).filter(r=>Math.abs(r.width-r.height)>.3).length,
          gap:day.nextElementSibling.getBoundingClientRect().left-range.getBoundingClientRect().right
        }
      })
      await page.waitForFunction(()=>{const r=document.querySelector('#week').shadowRoot.querySelector('svg circle').getBoundingClientRect();return Math.abs(r.width-r.height)<.3})
      const seen=await week()
      assert.deepEqual(seen.values,['1962','1185','408','ppm'])
      assert.equal(seen.oval,0)
      assert.ok(seen.gap>=4,width+' '+seen.gap)
    }
    await page.setViewportSize({width:820,height:1100})
    await page.goto('about:blank');await page.goto(url+'?lang=en#records')
    await page.waitForFunction(()=>{const r=document.querySelector('#records summary').getBoundingClientRect();return document.querySelector('#records').open&&r.top>=0&&r.top<200})
    assert.deepEqual(await page.locator('#related a').evaluateAll(links=>links.map(a=>new URL(a.href).pathname.split('/').slice(-2).join('/'))),['building-failure-lab/','classroom/','air-replay/outdoor.html','campus/','campus/campus.html'])
    await page.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(kind,...rest){return kind==='webgl'?null:get.call(this,kind,...rest)}
    })
    await page.goto('about:blank');await page.goto(url+'?lang=en')
    assert.ok(await page.isVisible('#flatFrame'))
    assert.ok(await page.isHidden('#spaceView'))
    console.log('Deep links and the 2D fallback passed')
  }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
