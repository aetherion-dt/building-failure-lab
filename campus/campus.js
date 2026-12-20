// Deterministic, independent synthetic snapshot at minute 30.
function campusData(){
  const units=[]
  for(const [building,floors] of Object.entries({A:20,B:32,C:48})){
    for(let first=1;first<=floors;first+=4)for(let line=0;line<3;line++){
      const id=building+'-AHU-'+String((first-1)/4*3+line+1).padStart(2,'0')
      const zones=[]
      for(let f=first;f<first+4;f++)for(let j=1;j<=6;j++){
        const number=line*6+j,seed=units.length*24+zones.length+1
        const age=id==='B-AHU-24'||seed%17===0?null:seed%11===0?9:seed%6
        zones.push(Object.freeze({id:building+'-F'+f+'-Z'+String(number).padStart(2,'0'),
          floor:f,meeting:j>4,people:seed*7%(j>4?9:11),age,
          co2:age===null?null:680+seed*37%720,pm:age===null?null:8+seed*13%39}))
      }
      units.push(Object.freeze({id,building,first,zones:Object.freeze(zones),
        fault:first===1&&line===0||first===floors-3&&line===2}))
    }
  }
  return Object.freeze(units)
}
function quality(z){
  if(z.age===null||![z.co2,z.pm].every(Number.isFinite))return 'Missing'
  return Number.isFinite(z.age)&&z.age>=0&&z.age<=5?'Current':'Stale'
}
function assess(zones){
  const valid=zones.filter(z=>quality(z)==='Current')
  const missing=zones.filter(z=>quality(z)==='Missing').length
  const average=fn=>valid.reduce((sum,z)=>sum+fn(z),0)/valid.length
  function projection(ach){
    const q=ach/60
    const advance=typeof module==='undefined'?step:require('./air').step
    // One 15-minute step. At 300 m³, each person contributes 1 ppm/min.
    return {co2:average(z=>advance(z.co2,420,z.people*15,q*15)),
      pm:average(z=>advance(z.pm,6,0,(q+.01)*15))}
  }
  return {count:valid.length,missing,stale:zones.length-valid.length-missing,
    before:valid.length?{co2:average(z=>z.co2),pm:average(z=>z.pm)}:null,
    reduced:valid.length?projection(.3):null,restored:valid.length?projection(3):null}
}
function campusState(){
  const units=campusData(),done=new Set()
  function pending(u){return u.fault&&!done.has(u)}
  function search(query,open){
    const q=query.trim().toUpperCase()
    return units.filter(u=>(!open||pending(u))&&
      (u.id.includes(q)||u.zones.some(z=>z.id.includes(q))))
  }
  function apply(u){
    if(!units.includes(u)||!pending(u)||!assess(u.zones).count)return false
    done.add(u)
    return true
  }
  return {units,pending,search,apply,undo:u=>done.delete(u),reviewed:u=>done.has(u)}
}
if(typeof module!=='undefined')module.exports={campusState,quality,assess}
