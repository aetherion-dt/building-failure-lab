const assert=require('node:assert/strict')
const {simulateAir,records,replay,presets}=require('./air')
for(const place of Object.keys(presets)){
  const [v,n,release,ach]=presets[place]
  for(const vent of [true,false]){
    const open=simulateAir(place,false,vent),capture=simulateAir(place,true,vent)
    const k=(vent?ach:0.3)/60
    for(let t=0;t<=60;t++){
      const c=420+300*n/v/k*(1-Math.exp(-k*t))
      const d=k+.01
      const pm=release/v/d*(1-Math.exp(-d*Math.max(0,Math.min(25,t-10))))*Math.exp(-d*Math.max(0,t-35))
      assert.ok(Math.abs(c-open[t].co2)<1e-8)
      assert.equal(open[t].co2,capture[t].co2)
      assert.ok(Math.abs(open[t].pm-6-pm)<1e-8)
      assert.ok(Math.abs(capture[t].pm-6-pm*.25)<1e-8)
    }
  }
  const log=records(place)
  for(const t of [15,45]){
    const pending=replay(log,t+3).at(-1)
    assert.deepEqual(pending,{at:t,state:'Pending'})
    assert.equal(replay(log,t+4).at(-1).state,'Late')
    assert.equal(replay(log,t-1).some(r=>r.at===t),false)
  }
  assert.deepEqual(replay(log,60)[7],{at:35,state:'Missing'})
}
console.log('3 presets × 4 settings × 61 minutes and log checks passed')

const {reviews}=require('./air')
const log=records('Office')
const snapshot=JSON.stringify(log)
Object.freeze(log.map(Object.freeze))
Object.freeze(log)
const notes=Object.freeze([
  {scenario:'A',event:15,time:17,text:'pending'},
  {scenario:'A',event:15,time:19,text:'received'},
  {scenario:'B',event:15,time:17,text:'other'},
  {scenario:'A',event:35,time:35,text:'gap'}
].map(Object.freeze))
const history=t=>reviews(log,notes,'A',t)[0].history
assert.equal(reviews(log,notes,'A',14).length,0)
assert.equal(history(16).length,0)
assert.equal(history(17)[0].before.at,10)
assert.equal(history(19)[0].after,undefined)
assert.equal(history(19)[1].before.at,15)
assert.equal(history(20)[0].after.at,20)
assert.equal(history(20).length,2)
assert.equal(reviews(log,notes,'B',60)[0].history[0].note.text,'other')
assert.equal(reviews(log,notes,'A',40).find(c=>c.event.at===35).history[0].before.at,30)
assert.equal(reviews(log,notes,'A',40).find(c=>c.event.at===35).history[0].after.at,40)
assert.equal(history(17).length,1)
assert.equal(JSON.stringify(log),snapshot)
console.log('Review chronology, isolation and frozen source passed')

for(const place of Object.keys(presets)){
  const raw=records(place)
  const reversed=[...raw].reverse()
  for(let t=0;t<=60;t++)assert.deepEqual(replay(raw,t),replay(reversed,t))
  const row=(t,at)=>replay(raw,t).find(r=>r.at===at)
  assert.deepEqual(row(31,25),{at:25,state:'Pending'})
  assert.equal(row(32,25).state,'Late')
  assert.equal(row(32,25).arrival,32)
  assert.deepEqual(row(32,25).retries,[])
  assert.deepEqual(row(32,30).retries,[32])
  assert.deepEqual(row(33,25).retries,[33])
  assert.equal(replay(raw,60).length,13)
  const saved=[{scenario:'X',event:15,time:21},{scenario:'X',event:25,time:31}]
  for(const t of [30,31,32,33,35,60]){
    const cases=reviews(reversed,saved,'X',t)
    assert.equal(cases[0].history[0].after.at,30)
    if(t>=31){
      const h=cases[1].history[0]
      assert.equal(h.before.at,30)
      assert.equal(h.after?.at,t>=40?40:undefined)
    }
  }
}
console.log('Reversed input, simultaneous arrivals, retries and stable follow-ups passed')

const {parseWindow,bounds,compare,csv}=require('./air')
const contract='{"schema":"occupancy-window-v1","source":"synthetic","zone":"F3","start":"12:15","stepMinutes":15,"counts":[null,0,3,4]}'
const w=parseWindow(contract)
for(const override of [{source:'live'},{zone:'F6'},{zone:['F1']},{start:'9:15'},{start:'24:00'},{start:'12:16'},
  {stepMinutes:10},{counts:[0,1,2]},{counts:[-1,0,1,2]},{counts:[41,null,0,0]},{counts:[0,0,0,0.1]},
  {counts:[false,1,2,3]},{extra:1},{schema:'v2'}])
  assert.throws(()=>parseWindow(JSON.stringify({...w,...override})))
assert.throws(()=>parseWindow('{'))
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7)
for(const place of Object.keys(presets)){
  const [v,,,ach]=presets[place]
  const before=JSON.stringify(records(place))
  const rows=compare(place,w)
  assert.equal(rows.length,12)
  assert.equal(csv(place,w,rows).split('\r\n').length,13)
  for(const vent of [true,false])for(const hood of [true,false]){
    const k=(vent?ach:0.3)/60
    const s=bounds(place,hood,vent,w)
    const fixed=simulateAir(place,hood,vent)
    for(let t=0;t<=60;t++){
      assert.equal(s[t].pm,fixed[t].pm)
      for(const upper of [false,true]){
        let c=420
        for(let j=0;j<4;j++){
          const duration=Math.min(15,Math.max(0,t-15*j))
          const source=(w.counts[j]??(upper?40:0))*300/v
          c+=source/k*(1-Math.exp(-duration*k))*Math.exp(-Math.max(0,t-15*j-15)*k)
        }
        close(c,upper?s[t].upper:s[t].co2)
      }
    }
    const [lo,hi,pm]=rows.filter(r=>r.vent===vent&&r.hood===hood)
    close(lo.peak,s[60].co2)
    close(lo.recovery,Math.log(10)/k)
    close(hi.area,s.reduce((sum,r,i)=>sum+r.upper*(i===0||i===60?.5:1),0))
    close(pm.peak,s[35].pm)
    close(pm.recovery,Math.max(0,Math.log(10)/(k+.01)-25))
  }
  assert.equal(JSON.stringify(records(place)),before)
}
assert.equal(JSON.stringify(w),contract)
assert.equal(compare('Office',{counts:[0,0,0,0]})[0].recovery,0)
console.log('Occupancy validation, piecewise bounds, integrals, recovery and fixed logs passed')
assert.throws(()=>parseWindow(contract.replace('"zone"', '"zone":"F2","zone"')))

const {peakGuidance}=require('./air')
for(const vent of [true,false]){
  const one=peakGuidance('School kitchen',w,vent)
  close(one.gap,vent?376.0885187748643:600.0319906154026)
  close(one.gain,one.gap)
  assert.deepEqual(one.blocks,[0])
  const two=peakGuidance('School kitchen',{counts:[null,null,0,0]},vent)
  assert.deepEqual(two.blocks,[1])
  close(two.gain,vent?318.03062778145215:720.0666555489844)
  assert.equal(peakGuidance('Office',{counts:[0,1,2,3]},vent),null)
}
assert.equal(JSON.stringify(w),contract)
console.log('Peak gaps, observation ranking and unchanged contract passed')

const {kitchenTrial}=require('./air')
for(const vent of [true,false]){
  const k=(vent?5:.3)/60+.01
  const pulse=(t,end)=>75/k*(1-Math.exp(-k*Math.max(0,Math.min(t,end)-10)))*Math.exp(-k*Math.max(0,t-end))
  for(let delay=0;delay<=25;delay++){
    const {immediate,delayed}=kitchenTrial(vent,w,delay)
    const pm=Array.from({length:61},(_,t)=>6+.25*pulse(t,35)+.75*pulse(t,10+delay))
    close(delayed.peak,Math.max(...pm))
    close(delayed.area,pm.reduce((sum,v)=>sum+v,0)-(pm[0]+pm[60])/2)
    if(!delay)assert.deepEqual(immediate,delayed)
    if(delay===25)close(delayed.peak,simulateAir('School kitchen',false,vent)[35].pm)
  }
}
console.log('52 kitchen delay trials passed')
