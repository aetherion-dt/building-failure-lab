const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const periods = require('./co2-periods.js')

test('Equality counts, and only adjacent subthreshold readings confirm recovery', () => {
  assert.deepEqual(periods([799, 800, 810, 799, 813, null, 890, 790], 800), {
    entries: [
      {start:1,stop:3,end:'below',repeat:false},
      {start:4,stop:5,end:'gap',repeat:true},
      {start:6,stop:7,end:'below',repeat:false}
    ], total:4, missing:1
  })
})
test('Missing values and midnight are not recovery observations', () => {
  assert.deepEqual(periods([null,NaN,undefined,Infinity], 800),{entries:[],total:0,missing:4})
  assert.deepEqual(periods([800,801], 800).entries,[{start:0,stop:2,end:'end',repeat:false}])
  assert.deepEqual(periods([], 800),{entries:[],total:0,missing:0})
})
test('All seven recording days reconcile to individual 15-minute readings', () => {
  const context = {window:{}}
  vm.runInNewContext(fs.readFileSync(require.resolve('./measurements.js'),'utf8'), context)
  const week = context.window.taltechWeek
  assert.equal(Object.keys(week).length, 7)
  for (const [readings] of Object.values(week)) {
    assert.equal(readings.length, 96)
    for (const cutoff of [0,400,600,800,900,1000,1500,9999]) {
      const {entries,total,missing} = periods(readings,cutoff)
      const expected = Array.from(readings, v => Number.isFinite(v) && v >= cutoff)
      assert.equal(total,expected.filter(Boolean).length)
      assert.equal(missing,96-readings.filter(Number.isFinite).length)
      const observed = expected.map(()=>false)
      for (const {start,stop,end} of entries) {
        assert.ok(stop>start && !expected[start-1] && !expected[stop])
        assert.equal(end,stop===96?'end':Number.isFinite(readings[stop])?'below':'gap')
        observed.fill(true,start,stop)
      }
      assert.deepEqual(observed,expected)
    }
  }
  const day=periods(week['2025-03-22'][0],800)
  assert.equal(day.total*15,945)
  assert.deepEqual(day.entries,[{start:33,stop:96,end:'end',repeat:false}])
})
