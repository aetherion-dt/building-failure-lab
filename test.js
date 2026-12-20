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
