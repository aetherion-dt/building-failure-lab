const assert=require('node:assert/strict')
const periods=require('./co2-periods.js')
assert.throws(()=>periods([800],NaN),RangeError)
global.window={}
require('./measurements.js')
const data=window.taltechWeek
for(const n of [0,400,600,800,1000,1962,1963,9999]){
  for(const d of periods.weekly(data,n)){
    const a=data[d.date][0]
    const valid=a.filter(Number.isFinite)
    assert.equal(d.valid,valid.length)
    assert.equal(d.missing,96-valid.length)
    assert.equal(d.minutes,15*valid.filter(v=>v>=n).length)
    if(d.intervals)assert.equal(d.target,a.findIndex(v=>Number.isFinite(v)&&v>=n))
  }
}
assert.deepEqual(periods.weekly(data,800).map(d=>d.minutes),[15,0,0,30,0,945,30])
const sparse=[800,801,null,800,799,801,800]
const result=periods(sparse,800)
assert.deepEqual(result.entries.map(e=>[e.start,e.stop,e.end,e.repeat]),[[0,2,'gap',false],[3,4,'below',false],[5,7,'end',true]])
const [partial,empty,zero]=periods.weekly({a:[sparse],b:[[null,null]],c:[[null,0]]},0)
assert.deepEqual([partial.minutes,partial.valid,partial.missing],[90,6,1])
assert.deepEqual([empty.valid,empty.intervals,zero.minutes,zero.target],[0,0,15,1])
console.log('56 daily checks and boundary fixtures passed')
