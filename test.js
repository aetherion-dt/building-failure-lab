const assert = require('node:assert/strict')
const simulate = require('./model')
const expected = {
  '': [0, ''], Intake: [72,'Studio Forum Archive Lab Office Gallery'],
  North: [40,'Studio Forum Archive'], South: [32,'Lab Office Gallery'],
  Studio:[16,'Studio'], Forum:[24,'Forum'], Archive:[0,'Archive'],
  Lab:[12,'Lab'], Office:[20,'Office'], Gallery:[0,'Gallery']
}
for(const [id,[people,list]] of Object.entries(expected)){
  const r=simulate(id)
  assert.equal(r.people,people)
  assert.equal(r.zones.filter(z=>z.stopped).map(z=>z.name).join(' '),list)
}
assert.equal(simulate('North').peak,2820)
assert.equal(simulate('Forum',30).peak,1620)
assert.equal(Math.round(simulate().peak),1180)
assert.equal(simulate().waste,0.525)
assert.equal(simulate('North').waste,0.375)
assert.equal(simulate('Intake').waste,0)
assert.throws(()=>simulate('Missing'))
assert.throws(()=>simulate('',0))
console.log('10 states and model checks passed')

const ids = ['Intake','North','South','Studio','Forum','Archive','Lab','Office','Gallery']
const occupants = [16,24,0,12,20,0]
const hourly = [.3,.225,.15,.1875,.25,.375]
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-9, a+' != '+b)
for(let mask=0;mask<512;mask++){
  const faults = ids.filter((_,i)=>mask & (1<<i))
  for(const success of [false,true]){
    const r=simulate(faults,60,success)
    // Independent truth table for branch availability, indexed by intake/N/S bits.
    const available=(success ? ['NS','','NS','','NS','','N',''] :
      ['NS','','S','','N','','',''])[mask & 7]
    const down=ids.slice(3).map((id,i)=>!available.includes(i<3?'N':'S') || faults.includes(id))
    assert.deepEqual(r.zones.filter(z=>z.stopped).map(z=>z.name),ids.slice(3).filter((_,i)=>down[i]))
    assert.equal(r.count,down.filter(Boolean).length)
    assert.equal(r.people,occupants.reduce((s,n,i)=>s+(down[i]?n:0),0))
    close(r.energy,hourly.reduce((s,n,i)=>s+(down[i]?0:n),0))
    close(r.waste,(down[2]?0:.15)+(down[5]?0:.375))
    const ppm=down.map((d,i)=> (d?[1620,2820,420,1860,2220,420]:
      [800,1180,420,876,990,420])[i])
    assert.deepEqual(r.zones.map(z=>Math.round(z.ppm)),ppm)
    assert.equal(Math.round(r.peak),Math.max(...ppm))
  }
}
close(simulate(['South','North','North'],30,true).energy,.3375)
assert.throws(()=>simulate(['North','Missing']))
console.log('512 combinations × 2 transfer outcomes passed')

const {timeline} = simulate
const both = ['North','South']
for (const [minute,start,people,peak,energy,idle] of [
  [0,true,0,420,0,0],
  [10,true,72,735,1.4875/6,.525/6],
  [20,true,32,1135,1.4875/6,.525/6],
  [44,true,32,1676,1.4875/6+.675*.4,.525/6+.15*.4],
  [45,true,0,1706,1.4875/6+.675*25/60,.15],
  [60,true,0,1344,1.4875*25/60+.675*25/60,.28125],
  [45,false,0,2135,1.4875/6,.525/6],
  [90,false,0,1316,1.4875*55/60,.525*55/60]
]){
  const r=timeline(both,minute,start)
  assert.equal(r.people,people)
  assert.equal(Math.round(r.peak),peak)
  close(r.energy,energy)
  close(r.waste,idle)
}
for(const t of [10,20,45]){
  const before=timeline(both,t-1e-8,true)
  timeline(both,t,true).zones.forEach((z,i)=>assert.ok(Math.abs(z.ppm-before.zones[i].ppm)<1e-6))
}
assert.equal(timeline(['North','Intake'],30,true).people,72)
assert.equal(timeline(['North','Forum'],30,true).people,24)
assert.throws(()=>timeline(both,91,true))
console.log('Timeline checkpoints, continuity and blocked paths passed')

const delayed = (minute,ok=true)=>timeline(both,minute,ok,3,2)
assert.equal(delayed(0).spareArrival,25)
assert.equal(delayed(0).restored,50)
assert.equal(delayed(24).people,72)
assert.equal(delayed(25).people,32)
assert.equal(delayed(49).people,32)
assert.equal(delayed(50).people,0)
assert.equal(delayed(49,false).people,72)
assert.equal(delayed(50,false).people,0)
assert.equal(delayed(25,false).spareArrival,null)
close(delayed(25).energy,1.4875/6+.675*2/60)
close(delayed(50).energy,1.4875*12/60+.675*25/60)
assert.equal(Math.round(delayed(50).peak),1856)
for(const ok of [true,false]) for(const fan of [0,3,10]) for(const duct of [0,2,10]){
  const run=t=>timeline(both,t,ok,fan,duct)
  assert.equal(run(0).restored,45+fan+duct)
  for(const t of [20,20+fan,20+fan+duct,45,45+fan,45+fan+duct]){
    const middle=run(t)
    for(const side of [run(t-1e-8),run(t+1e-8)]){
      middle.zones.forEach((z,i)=>{
        for(const k of ['ppm','energy','waste'])
          assert.ok(Math.abs(z[k]-side.zones[i][k])<1e-6)
      })
    }
  }
}
assert.equal(timeline(['North'],25,true,3,2).restored,25)
assert.equal(timeline(['Forum'],47,true,3,2).restored,47)
assert.equal(timeline(['Intake'],49,true,3,2).people,72)
assert.equal(timeline([],45,true,3,2).restored,null)
assert.throws(()=>timeline(both,20,true,-1,0))
assert.throws(()=>timeline(both,20,true,0,11))
console.log('Delayed start, transit energy, restoration and continuity passed')

// Both primaries return at operating flow during a 5-minute standby start.
// A cancelled start must never reappear at 25 or deliver a second flow at 27.
for (const ready of [20,23,24.999,25]) {
  const at=t=>timeline(both,t,true,5,2,ready)
  const arrival=ready+2
  assert.equal(at(ready).spareArrival,null)
  assert.equal(at(ready).restored,arrival)
  if(ready>20) assert.equal(at(ready-1e-8).status,'Starting')
  assert.equal(at(arrival-1e-8).people,72)
  for(const t of [ready,arrival,25,27,45,90]){
    const r=at(t)
    assert.equal(r.backup,undefined)
    assert.equal(r.status,'Idle')
    assert.equal(r.people,t<arrival?72:0)
    const powered=10+t-ready
    close(r.energy,1.4875*powered/60)
    close(r.waste,.525*powered/60)
    // Forum receives exactly 3 ACH after arrival.
    const initial=1220-800*Math.exp(-.5)
    const peakAtArrival=initial+40*(arrival-10)
    close(r.zones[1].ppm,t<arrival?initial+40*(t-10):
      1220+(peakAtArrival-1220)*Math.exp(-(t-arrival)/20))
  }
}
assert.throws(()=>timeline(both,30,true,5,2,26))
console.log('Primary recovery during standby startup and ties passed')

// The drawings read one equipment record. It has to agree with the rooms the model supplies.
const {equipment}=require('./building')
const units=['Intake','North','South','Studio','Office']
const sets=Array.from({length:1<<units.length},(_,n)=>units.filter((_,i)=>n>>i&1))
const places=['Studio','Forum','Archive','Lab','Office','Gallery']
for(const faults of sets)for(const started of [true,false]){
  const moments=Array.from({length:181},(_,i)=>[timeline(faults,i/2,started,3,2),true])
  moments.push([simulate(faults,60,started),false])
  for(const [r,timed] of moments){
    const plant=equipment(r,faults,timed)
    plant.ducts.forEach((duct,k)=>{
      const zones=r.zones.slice(3*k,3*k+3)
      if(zones.some(z=>!z.stopped))assert.ok(duct.arrived&&duct.source!==2)
      if(duct.arrived)zones.forEach(z=>assert.equal(z.stopped,faults.includes(z.name)&&r.offline.has(z.name)))
      else assert.ok(zones.every(z=>z.stopped))
      if(duct.source===0)assert.ok(['on','moving'].includes(plant.fans[k]))
      if(duct.source===1){assert.equal(plant.target,k);assert.ok(['on','moving'].includes(plant.spare))}
      if(plant.fans[k]==='failed')assert.notEqual(duct.source,0)
    })
    if(plant.intake==='shut')assert.ok(plant.ducts.every(d=>d.source===2))
    assert.ok(plant.ducts.filter(d=>d.source===1).length<=1)
    if(!faults.length){assert.deepEqual(plant.fans,['on','on']);assert.equal(plant.spare,'idle')}
  }
}
const drawn=(t,started)=>equipment(timeline(both,t,started,3,2),both)
assert.deepEqual(drawn(12,true).fans,['failed','failed'])
assert.deepEqual([12,21,24,30].map(t=>drawn(t,true).spare),['idle','starting','moving','on'])
assert.deepEqual([12,21,30,46].map(t=>drawn(t,false).spare),['idle','failed','failed','failed'])
assert.deepEqual([44,46,49,50].map(t=>drawn(t,true).fans[1]),['failed','starting','moving','on'])
console.log('Equipment states agree with supplied rooms in',sets.length,'fault sets')
