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
   }
  }
 }
}
