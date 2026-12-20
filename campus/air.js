// Volume (m³), occupants, particle release (µg/min), outdoor air changes/hour.
const presets = {
  Office: [300,18,1200,2],
  Factory: [900,12,27000,4],
  'School kitchen': [240,8,18000,5]
}
function step(value,background,source,loss){
  return value+(source-loss*(value-background))*(-Math.expm1(-loss))/loss
}
function simulateAir(place,hood=true,vent=true,counts=null,unknown=0,delay=0){
  if(!Number.isInteger(delay)||delay<0||delay>25)throw Error('Invalid hood delay')
  const [volume,people,release,ach]=presets[place]

  const rows=[{co2:420,pm:6}]
  for(let t=0;t<60;t++){
    const running=typeof vent==='function'?vent(t):vent
    const exchange=(running?ach:0.3)/60
    const prev=rows[t]
    const occupants=counts?(counts[Math.floor(t/15)]??unknown):people
    const particles=t>=10 && t<35 ? release*(hood && t>=10+delay ? 0.25 : 1)/volume : 0
    rows.push({
      co2:step(prev.co2,420,occupants*300/volume,exchange),
      pm:step(prev.pm,6,particles,exchange+0.01)
    })
  }
  return rows
}
// Fixed synthetic monitor scenario, generated independently of UI settings.
function records(place){
  const ref=simulateAir(place,false,true)
  const rows=Array.from({length:13},(_,i)=>{
    const at=i*5
    if(at===35) return {at,arrival:null}
    return {at,arrival:at===25?32:at+(at===15 || at===45?4:0),
      co2:Math.round(ref[at].co2+3*Math.sin(i)),
      pm:+(ref[at].pm*(1+0.02*Math.cos(i))).toFixed(1)}
  })
  // A retry shares minute 32 with an older observation. Input order is irrelevant.
  return [...rows,{...rows[6],arrival:32},{...rows[5],arrival:33}]
}
function replay(log,now){
  const groups=new Map()
  for(const row of log){
    if(row.at>now)continue
    if(!groups.has(row.at))groups.set(row.at,[])
    groups.get(row.at).push(row)
  }
  return [...groups].sort(([a],[b])=>a-b).map(([at,rows])=>{
    const deliveries=rows.filter(r=>r.arrival!=null).sort((a,b)=>a.arrival-b.arrival)
    const received=deliveries.filter(r=>r.arrival<=now)
    if(!received.length)return {at,state:deliveries.length?'Pending':'Missing'}
    const first=received[0]
    return {...first,state:first.arrival>at?'Late':'On time',
      retries:received.slice(1).map(r=>r.arrival)}
  })
}
if(typeof module!=='undefined') module.exports={presets,simulateAir,records,replay}

// Annotations live outside the monitor log. Only received samples can be compared.
function reviews(log,notes,scenario,now){
  const visible=replay(log,now)
  const samples=visible.filter(r=>r.arrival!=null)
  return visible.filter(r=>r.state!=='On time').map(event=>{
    const history=notes.filter(n=>n.scenario===scenario && n.event===event.at &&
      n.time>=event.at && n.time<=now).sort((a,b)=>a.time-b.time).map(note=>{
        const before=samples.filter(r=>r.arrival<=note.time).at(-1)
        // Keep the first qualifying receipt even when an older sample arrives later.
        const after=samples.filter(r=>r.at>note.time)
          .sort((a,b)=>a.arrival-b.arrival || a.at-b.at)[0]
        return {note,before,after}
      })
    return {event,history}
  })
}
if(typeof module!=='undefined') module.exports.reviews=reviews

function parseWindow(text){
  const w=JSON.parse(text)
  // Reject duplicate keys before relying on the six parsed fields.
  if(!w || (text.match(/"\s*:/g)||[]).length!==6 || Object.keys(w).sort().join(',')!=='counts,schema,source,start,stepMinutes,zone' ||
    w.schema!=='occupancy-window-v1'||w.source!=='synthetic'||w.stepMinutes!==15||
    typeof w.zone!=='string'||!/^F[1-5]$/.test(w.zone)||
    typeof w.start!=='string'||!/^([01][0-9]|2[0-3]):(00|15|30|45)$/.test(w.start)||
    !Array.isArray(w.counts)||w.counts.length!==4||
    !w.counts.every(c=>c===null || (Number.isInteger(c)&&c>=0&&c<=40)))
    throw Error('Invalid synthetic occupancy window')
  const {schema,source,zone,start,stepMinutes,counts}=w
  return Object.freeze({schema,source,zone,start,stepMinutes,counts:Object.freeze(counts)})
}
function bounds(place,hood,vent,w){
  const low=simulateAir(place,hood,vent,w?.counts,0)
  const high=w?.counts.includes(null)?simulateAir(place,hood,vent,w.counts,40):low
  return low.map((r,i)=>({...r,upper:high[i].co2}))
}
function exposure(values){
  const peak=Math.max(...values)
  const area=values.slice(1).reduce((sum,v,i)=>sum+(v+values[i])/2,0)
  return {peak,area}
}
function kitchenTrial(vent,w,delay){
  const run=d=>exposure(simulateAir('School kitchen',true,vent,w?.counts,0,d).map(r=>r.pm))
  return {immediate:run(0),delayed:run(delay)}
}
function compare(place,w){
  const rows=[]
  for(const vent of [true,false])for(const hood of [true,false]){
    const series=bounds(place,hood,vent,w)
    const k=(vent?presets[place][3]:0.3)/60
    for(const key of ['co2','upper','pm']){
      const pm=key==='pm'
      if(key==='upper'&&!w?.counts.includes(null))continue
      const values=series.map(r=>r[key])
      const {peak,area}=exposure(values)
      // After minute 60 all sources stop. Target is 10% of peak excess.
      const base=pm?6:420
      const recovery=peak===base?0:Math.max(0,Math.log(10*(values[60]-base)/(peak-base))/(k+(pm ? 0.01 : 0)))
      rows.push({vent,hood,metric:pm?'PM2.5':key==='upper'?'CO2 high':w?.counts.includes(null)?'CO2 low':'CO2',
        peak,area,recovery})
    }
  }
  return rows
}
function csv(place,w,rows){
  return ['space,zone,start,counts_15min,vent,hood,metric,unit,peak,integral_unit_min,recovery_min',
    ...rows.map(r=>[place,w?.zone||'preset',w?.start||'elapsed',w?w.counts.map(n=>n??'unknown').join('|'):presets[place][1],
      r.vent,r.hood,r.metric,r.metric==='PM2.5'?'ug/m3':'ppm',r.peak.toFixed(1),r.area.toFixed(1),r.recovery.toFixed(1)].join(','))].join('\r\n')
}
if(typeof module!=='undefined')Object.assign(module.exports,{parseWindow,bounds,compare,csv,kitchenTrial})

// Hood capture changes particles only. Rank blocks once per ventilation setting.
function peakGuidance(place,w,vent){
  if(!w?.counts.includes(null))return null
  function spread(counts){
    const series=bounds(place,false,vent,{counts})
    return Math.max(...series.map(r=>r.upper))-Math.max(...series.map(r=>r.co2))
  }
  const gap=spread(w.counts)
  let gain=0,blocks=[]
  w.counts.forEach((value,i)=>{
    if(value!==null)return
    const counts=w.counts.slice()
    let remaining=0
    for(let n=0;n<=40;n++){
      counts[i]=n
      remaining+=spread(counts)
    }
    const reduction=gap-remaining/41
    if(reduction>gain+1e-8){ gain=reduction; blocks=[i] }
    else if(gain>0 && Math.abs(reduction-gain)<1e-8)blocks.push(i)
  })
  return {gap,gain,blocks}
}
if(typeof module!=='undefined')module.exports.peakGuidance=peakGuidance

// One independent synthetic incident per preset. Future paths start at minute 30.
function incident(place){
  const start={'Office':18,'Factory':12,'School kitchen':10}[place]
  const run=restore=>simulateAir(place,true,t=>t<start || (restore && t>=30))
  return {start,base:run(false),restored:run(true)}
}
if(typeof module!=='undefined')module.exports.incident=incident
if(typeof module!=='undefined')module.exports.step=step
