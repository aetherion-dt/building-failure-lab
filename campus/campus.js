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
// Air changes per hour with the fault and after a repair.
const reducedAir=.3,normalAir=3
// One zone after 15 minutes. At 300 m³, each person contributes 1 ppm/min.
function later(z,ach){
  const q=ach/60
  const advance=typeof module==='undefined'?step:require('./air').step
  return {co2:advance(z.co2,420,z.people*15,q*15),pm:advance(z.pm,6,0,(q+.01)*15)}
}
function assess(zones){
  const valid=zones.filter(z=>quality(z)==='Current')
  const missing=zones.filter(z=>quality(z)==='Missing').length
  const average=fn=>valid.reduce((sum,z)=>sum+fn(z),0)/valid.length
  const projection=ach=>({co2:average(z=>later(z,ach).co2),pm:average(z=>later(z,ach).pm)})
  return {count:valid.length,missing,stale:zones.length-valid.length-missing,
    before:valid.length?{co2:average(z=>z.co2),pm:average(z=>z.pm)}:null,
    reduced:valid.length?projection(reducedAir):null,restored:valid.length?projection(normalAir):null}
}
// Occupied zones that pass the comparison line in 15 minutes. Zones without a current reading stay unknown.
const co2Line=1000
const passes=(z,ach)=>quality(z)==='Current'&&z.people>0&&Math.round(later(z,ach).co2)>co2Line
function exposure(u,ach){
  const over=u.zones.filter(z=>passes(z,ach)),known=u.zones.filter(z=>quality(z)==='Current'&&z.people>0)
  return {zones:over.length,people:over.reduce((sum,z)=>sum+z.people,0),
    highest:known.length?Math.max(...known.map(z=>later(z,ach).co2)):null}
}
// Most people in those zones first. A unit without readings cannot be ranked and comes last.
function ranked(units){
  const order=u=>{const e=exposure(u,reducedAir);return e.highest===null?-1:e.people}
  return [...units].sort((a,b)=>order(b)-order(a))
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
if(typeof module!=='undefined')module.exports={campusState,quality,assess,later,exposure,ranked,passes,reducedAir,normalAir,co2Line}
