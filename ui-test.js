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
      await page.goto(require('node:url').pathToFileURL(require.resolve('./index.html')).href+'?lang=en')
      const check=async values=>{
        assert.deepEqual((await page.locator('td.active').allTextContents()).slice(0,5),values)
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth))
      }
      // The drawing and its clock share one phone screen and stay put as the state changes.
      const place=()=>page.evaluate(()=>['.view','.stage','#play','#seek','#events','.inspector'].map(s=>{
        const r=document.querySelector(s).getBoundingClientRect()
        return [r.top+scrollY,r.height]
      }))
      // The spare fan label keeps to the column of the other two fans instead of standing in a room.
      assert.ok(await page.evaluate(()=>{
        const edges=[...document.querySelectorAll('#labels .drive')].map(e=>e.getBoundingClientRect()),[north,south,spare]=edges
        return !north.width||Math.abs(spare.left-north.left)<8&&spare.top>north.top&&spare.top<south.top
      }),'spare fan label at '+width)
      const start=await place()
      if(width<768)assert.ok(start[4][0]+start[4][1]-start[0][0]<664)
      // Text inside the scaled drawing counts at its size on screen.
      for(const view of ['#planView','#modelView']){
        await page.tap(view)
        assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('#vent *')].flatMap(e=>{
          const box=e.getBoundingClientRect()
          if(!box.width||![...e.childNodes].some(n=>n.nodeType===3&&n.data.trim()))return []
          const svg=e.ownerSVGElement&&e.closest('#building')
          const size=parseFloat(getComputedStyle(e).fontSize)*(svg?svg.getBoundingClientRect().width/svg.viewBox.baseVal.width:1)
          return size<(innerWidth<360?11:11.9)?[e.textContent.trim()+' '+size.toFixed(1)]:[]
        })),[])
        if(width<768)assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('#vent button:not(#labels button),#vent select')].flatMap(e=>{
          const box=e.getBoundingClientRect()
          return box.height&&box.height<39.9?[(e.id||e.textContent)+' '+box.height]:[]
        })),[])
      }
      for(const result of ['#success','#failure'])for(const t of [0,10,20,23,25,45,48,50]){
        await page.tap(result)
        await page.locator('#seek').fill(String(t))
        assert.deepEqual(await place(),start,'layout moved at '+t)
      }
      await page.tap('#success')
      await page.tap('#setup')
      await page.tap('#instant')
      await check(['3','32','2220','0.6750','0.1500'])
      await page.tap('#failure')
      await check(['6','72','2820','0.0000','0.0000'])
      await page.tap('#success')
      await page.tap('[data-id="South"]')
      await check(['0','0','1180','1.4875','0.5250'])
      await page.tap('[data-id="Forum"]')
      await check(['1','24','2820','1.2625','0.5250'])
      await page.tap('[data-id="Intake"]')
      await check(['6','72','2820','0.0000','0.0000'])
      await page.tap('#reset')
      await page.locator('#duration').press('Home')
      await check(['0','0','842','0.3719','0.1313'])
      await page.tap('#returnScene')
      await page.tap('#leaveFixed')
      assert.ok(await page.isVisible('#play'))
      // The address holds the case, so a reload or another language opens it again.
      await page.tap('#setup')
      await page.tap('[data-id="Forum"]')
      await page.locator('#fan').fill('6')
      await page.tap('#returnScene')
      await page.tap('#failure')
      await page.tap('[data-at="45"]')
      await page.waitForFunction(()=>location.search.slice(1).split('&').sort().join()==='fan=6,faults=Forum,hold=15,lang=en,start=fail,t=45')
      const kept=()=>page.evaluate(()=>[...document.querySelectorAll('#metrics b')].map(e=>e.dataset.value).concat(document.querySelector('#failure').getAttribute('aria-pressed'),document.querySelector('#seek').value))
      const chosen=await kept()
      await page.reload()
      assert.deepEqual(await kept(),chosen)
      await page.goto(page.url().replace('lang=en','lang=ko'))
      assert.deepEqual(await kept(),chosen)
      await page.goto(page.url().replace(/\?.*/,'?lang=en&faults=none&t=999&fan=x&room=Nowhere'))
      assert.deepEqual(await kept(),['0','0','597','false','5'])
      await page.goto(page.url().replace(/\?.*/,'?lang=en'))
      assert.equal(await page.getAttribute('#timed','aria-pressed'),'true')
      // Both marks are round and stand on their lines.
      await page.tap('[data-at="45"]')
      assert.deepEqual(await page.evaluate(()=>{
        const box=document.querySelector('.chart').getBoundingClientRect()
        return [...document.querySelectorAll('.chart .dot')].map((dot,i)=>{
          const r=dot.getBoundingClientRect(),x=(r.left+r.width/2-box.left)/box.width*540,y=(r.top+r.height/2-box.top)/box.height*148
          const line=document.querySelectorAll('.chart polyline')[i].getAttribute('points').split(' ').map(p=>p.split(',').map(Number)).find(p=>Math.abs(p[0]-x)<.6)
          return [Math.round(r.width),Math.round(r.height),Math.abs(line[1]-y)<.6]
        })
      }),[[10,10,true],[7,7,true]])
      assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('#modelFrame')).touchAction),'pan-y')
      if(width<768){
        // One finger up over the drawing scrolls the page and leaves the view alone. Sideways it turns the view.
        const touch=await page.context().newCDPSession(page)
        const swipe=async(dx,dy)=>{
          await page.locator('#modelFrame').evaluate(e=>e.scrollIntoView({block:'center'}))
          const frame=await page.locator('#modelFrame').boundingBox(),x=frame.x+frame.width/2,y=frame.y+frame.height*.7
          const marks=()=>page.locator('.roomMark').evaluateAll(nodes=>nodes.map(n=>n.style.left+n.style.top).join())
          const before=[await page.evaluate(()=>scrollY),await marks()]
          await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
          for(let i=1;i<=10;i++)await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i,y:y+dy*i}]})
          await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
          await page.waitForTimeout(200)
          return [await page.evaluate(()=>scrollY)-before[0]>60,await marks()!==before[1]]
        }
        assert.deepEqual(await swipe(0,-15),[true,false])
        assert.deepEqual(await swipe(10,0),[false,true])
        await page.tap('#homeView')
        await page.evaluate(()=>scrollTo(0,0))
      }
      await page.goto(page.url().replace(/\?.*/,'?lang=en'))
      for(const success of [true,false]){
        await page.tap(success?'#success':'#failure')
        for(const minute of [0,10,20,23,24,25,32,44,45,48,49,50,60,90]){
          if(![0,10,20,45,90].includes(minute)){
            await page.locator('#seek').fill(String(minute))
          }else await page.tap('[data-at="'+minute+'"]')
          const r=require('./model').timeline(['North','South'],minute,success,3,2)
          await check([String(r.count),String(r.people),String(Math.round(r.peak)),
            r.energy.toFixed(4),r.waste.toFixed(4)])
          assert.deepEqual(await page.locator('#metrics b').evaluateAll(nodes=>nodes.map(el=>+el.dataset.value)),
            [r.people,r.count,Math.round(r.peak)])
          const status=await page.innerText('#status')
          if(minute>=25&&minute<45)assert.equal(status,success?'Standby serving North':'Standby start failed')
          if(minute>=50)assert.equal(status,'Restored')
          const headline=await page.textContent('#viewTitle b')
          assert.equal(headline.includes(r.people+' people'),r.people>0)
          const drawn=await page.locator('[data-room]').evaluateAll(nodes=>nodes.map(g=>({
            ppm:g.querySelector('.roomValue').textContent,people:g.querySelectorAll('.crowd>g').length,
            affected:g.classList.contains('affected'),air:g.querySelector('.drop').dataset.air
          })))
          const nodes=await page.locator('[data-id] .meta').allTextContents()
          for(const [i,z] of r.zones.entries()){
            assert.equal(drawn[i].ppm,Math.round(z.ppm)+' ppm')
            assert.equal(drawn[i].people,z.people)
            assert.equal(drawn[i].affected,z.stopped&&z.people>0)
            assert.equal(drawn[i].air==='2',z.stopped)
            assert.equal(nodes[i+3],z.stopped?'Off':'On')
          }
          // Leaving air is drawn for a branch only while the model exchanges air there.
          assert.deepEqual(await page.locator('.exhaust').evaluateAll(nodes=>nodes.map(n=>n.classList.contains('idle'))),
            [0,3].map(k=>r.zones.slice(k,k+3).every(z=>z.stopped)))
        }
      }
      await page.tap('#play')
      await page.waitForFunction(()=>+document.querySelector('#seek').value>=1 &&
        +document.querySelector('#seek').value<90)
      await page.tap('#play')
      assert.equal(await page.getAttribute('#play','aria-label'),'Play')
      await page.tap('#success')
      await page.tap('#setup')
      await page.locator('#fan').fill('0')
      await page.locator('#duct').fill('0')
      await page.locator('#seek').fill('20')
      assert.equal(await page.getAttribute('#metrics b','data-value'),'32')
      await page.locator('#fan').fill('3')
      await page.locator('#duct').fill('2')
      await page.locator('#seek').fill('24')
      await check(['6','72','1295','0.2592','0.0900'])
      await page.tap('#arrivals button:first-child')
      assert.equal(await page.inputValue('#seek'),'25')
      await check(['3','32','1335','0.2704','0.0925'])
      await page.locator('#seek').fill('49')
      await check(['3','32','1826','0.5540','0.1588'])
      await page.tap('#setup')
      await page.tap('#arrivals button:last-child')
      assert.equal(await page.inputValue('#seek'),'50')
      await check(['0','0','1856','0.5788','0.1675'])
      assert.equal(await page.textContent('[data-room="Office"] text:last-child'),'1856 ppm')
      if(await page.isVisible('#modelFrame')){
        const position=()=>page.locator('.roomMark').evaluateAll(nodes=>nodes.map(n=>[n.style.left,n.style.top]))
        const home=await position()
        assert.equal(await page.inputValue('#projection'),'perspective')
        for(const key of ['ArrowLeft','ArrowUp','ArrowRight','ArrowDown']){
          await page.press('#modelFrame',key)
          await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r())))
          assert.ok(await page.evaluate(()=>{
            const shown=[...document.querySelectorAll('#labels>*')].filter(e=>getComputedStyle(e).visibility==='visible')
            const boxes=shown.map(e=>e.getBoundingClientRect())
            return shown.filter(e=>e.matches('.roomMark,.drive')).length===9 && boxes.every((r,i)=>boxes.slice(i+1).every(s=>
              s.left>=r.right||s.right<=r.left||s.top>=r.bottom||s.bottom<=r.top))
          }))
        }
        await page.tap('#zoomIn')
        await page.waitForSelector('#zoomLevel')
        assert.notDeepEqual(await position(),home)
        await page.selectOption('#projection','orthographic')
        await page.tap('#homeView')
        await page.waitForSelector('#zoomLevel',{state:'hidden'})
        assert.deepEqual(await position(),home)
        assert.equal(await page.inputValue('#projection'),'perspective')
        await page.tap('.roomMark[data-index="1"]')
        assert.equal(await page.inputValue('#room'),'1')
        await page.tap('#planView')
        assert.equal(await page.getAttribute('#zone1','aria-pressed'),'true')
        assert.equal(await page.inputValue('#seek'),'50')
        await page.tap('[data-room="Forum"] .zoneTag')
      }
      await page.tap('[data-room="Forum"] .zoneTag')
      assert.equal(await page.inputValue('#room'),'1')
      await page.selectOption('#measure','1')
      await page.locator('#plotSeek').fill('25')
      assert.deepEqual(await page.locator('#lines b').allTextContents(),['32 people','72 people'])
      await page.selectOption('#measure','2')
      assert.deepEqual(await page.locator('#lines b').allTextContents(),['0.27 kWh','0.25 kWh'])
      await page.tap('#skin')
      assert.equal(await page.getAttribute('html','data-theme'),'dark')
      await page.tap('#failure')
      await page.tap('#setup')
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
