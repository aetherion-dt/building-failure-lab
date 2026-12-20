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
