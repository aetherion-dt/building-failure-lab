'use strict'
const assert=require('node:assert/strict')
const {sourceBalance}=require('./air-flow')
const {simulateAir,presets,step}=require('./air')
for(const [place,[volume,,release,ach]] of Object.entries(presets)){
 for(const hood of [false,true])for(const vent of [false,true]){
  for(let delay=0;delay<=25;delay++){
   const data=simulateAir(place,hood,vent,null,0,delay)
   for(let t=0;t<60;t++){
    const b=sourceBalance(release,ach,t>=10&&t<35,hood&&t>=10+delay,vent)
    assert.equal(b.room+b.captured,b.emitted)
    assert.equal(b.captured,b.emitted*(hood&&t>=10+delay?.75:0))
    assert.equal(b.exchange,vent?ach:.3)
    assert.equal(step(data[t].pm,6,b.room/volume,b.exchange/60+.01),data[t+1].pm)
    // The balance shown at minute t gives the change up to minute t+1.
    const now=sourceBalance(release,ach,t>=10&&t<35,hood&&t>=10+delay,vent,data[t].pm-6,volume),loss=b.exchange/60+.01
    assert.ok(Math.abs(now.net-(now.room-now.carried-now.settled))<1e-6)
    assert.ok(Math.abs(data[t].pm+now.net/volume*(1-Math.exp(-loss))/loss-data[t+1].pm)<1e-6)
   }
  }
 }
}
assert.ok(simulateAir('School kitchen',false,false).every(r=>r.pm/5<=320),'the drawing holds every dot')
console.log('Particle balance matches the simulation')
const {routeMass}=require('./air-flow')
for(const hood of [false,true])for(let lag=0;lag<=25;lag++){
 let captured=0,room=0
 for(let t=0;t<=60;t++){
  assert.deepEqual(routeMass(18000,t,lag,hood),{captured,room})
  if(t>=10&&t<35){
   const amount=hood&&t>=10+lag?13500:0
   captured+=amount
   room+=18000-amount
  }
 }
}
console.log('3172 cumulative path checks passed')

// Integrate excess-air removal over each minute independently of the UI.
for(const vent of [true,false])for(const lag of [0,5,25])for(const hood of [true,false]){
 const [volume,,release,ach]=presets['School kitchen']
 const data=simulateAir('School kitchen',hood,vent,null,0,lag)
 const loss=(vent?ach:.3)/60+.01
 let removed=0
 for(let t=0;t<=60;t++){
  const excess=(data[t].pm-6)*volume
  const emitted=release*Math.max(0,Math.min(35,t)-10)
  const caught=routeMass(release,t,lag,hood).captured
  assert(Math.abs(excess+removed+caught-emitted)<1e-6)
  const input=t>=10&&t<35?release*(hood&&t>=10+lag?.25:1):0
  removed+=input+(excess-input/loss)*(1-Math.exp(-loss))
 }
}
console.log('732 kitchen mass checks passed')

const {cookingLedger}=require('./air-flow')
for(const lag of [0,5,25])for(const hood of [true,false])for(const vent of [true,false]){
 const series=simulateAir('School kitchen',hood,vent,null,0,lag)
 for(let t=0;t<=60;t++){
  const m=cookingLedger(18000,5,t,lag,hood,vent)
  assert(Math.abs(m.emitted-m.captured-m.airborne-m.exhaust-m.settled)<1e-6)
  assert(Math.abs(m.airborne-(series[t].pm-6)*240)<1e-6)
  assert(Math.abs(m.exhaust*.01-m.settled*(vent?5:.3)/60)<1e-6)
 }
}
for(const [index,bad] of [[0,null],[1,NaN],[2,61],[3,1.5],[4,0],[5,undefined]]){
 const args=[18000,5,15,5,true,true]
 args[index]=bad
 assert.throws(()=>cookingLedger(...args),RangeError)
}
console.log('732 emission partitions and 6 invalid inputs passed')

const {entryGap}=require('./air-flow')
for(let lag=1;lag<=25;lag++){
 const {minute,gap}=entryGap(18000,lag)
 assert.equal(minute,10+lag)
 assert.equal(gap,13500*lag)
 for(let t=0;t<=60;t++){
  const delta=routeMass(18000,t,lag,true).room-routeMass(18000,t,0,true).room
  assert(t<minute?delta<gap:delta===gap)
 }
}
for(const lag of [0,null,undefined,1.5,-1,26])assert.equal(entryGap(18000,lag),null)
console.log('25 first maxima and 6 unavailable comparisons passed')
