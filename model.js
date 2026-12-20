const rooms = [
  ['Studio', 16, 240], ['Forum', 24, 180], ['Archive', 0, 120],
  ['Lab', 12, 150], ['Office', 20, 200], ['Gallery', 0, 300]
]
const feeds = { Intake: [], North: ['Intake'], South: ['Intake'] }
rooms.forEach(([name], i) => feeds[name] = [i < 3 ? 'North' : 'South'])

function simulate(fault = '', minutes = 60, transfer = false) {
  const faults = new Set(Array.isArray(fault) ? fault : fault === '' ? [] : [fault])
  for (const id of faults)
    if (typeof id !== 'string' || !Object.hasOwn(feeds, id)) throw Error('Unknown equipment')
  if (!Number.isFinite(minutes) || minutes <= 0) throw Error('Invalid duration')
  const offline = new Set()
  function visit(id) {
    if (offline.has(id)) return
    offline.add(id)
    for (const child of Object.keys(feeds))
      if (feeds[child].includes(id)) visit(child)
  }
  // One spare can replace a branch fan, but shares its upstream intake.
  const requested = ['North', 'South'].find(id => faults.has(id))
  const backup = transfer && !faults.has('Intake') ? requested : undefined
  for (const id of faults) if (id !== backup) visit(id)
  const status = faults.has('Intake') ? 'Blocked by intake' :
    !requested ? 'Idle' : backup ? 'Serving ' + backup : 'Start failed'

  const zones = rooms.map(([name, people, volume]) => {
    const stopped = offline.has(name)
    const q = stopped ? 0 : volume * 3 / 3600
    const t = minutes * 60
    const source = people * 5 / volume
    const ppm = q ? 420 + source * volume / q * (1 - Math.exp(-q*t/volume))
                  : 420 + source * t
    const energy = q * 1.5 * minutes / 60
    return {name, people, stopped, ppm, energy, waste: people ? 0 : energy}
  })
  const lost = zones.filter(z => z.stopped)
  return {offline, zones, backup, status,
    energy: zones.reduce((s,z) => s + z.energy, 0),
    count: lost.length,
    people: lost.reduce((s,z) => s + z.people, 0),
    peak: Math.max(...zones.map(z => z.ppm)),
    waste: zones.reduce((s,z) => s + z.waste, 0)}
}
if (typeof module !== 'undefined') module.exports = simulate

// Event state is right-continuous. Integrals include only elapsed intervals.
function timeline(faults, minute, success, fan = 0, duct = 0, earlyPrimaryReady = null) {
  if (!Number.isFinite(minute) || minute < 0 || minute > 90) throw Error('Invalid time')
  if (![fan,duct].every(n=>Number.isInteger(n) && n>=0 && n<=10))
    throw Error('Delay must be 0–10 whole minutes')
  const normal = simulate('',60)
  const outage = simulate(faults,60,false)
  const spareReady = 20 + fan
  // An already running primary preempts pending standby starts, including ties.
  const preempt = earlyPrimaryReady !== null
  if (preempt && (!Number.isFinite(earlyPrimaryReady) ||
      earlyPrimaryReady < 20 || earlyPrimaryReady > spareReady))
    throw Error('Early primary must become ready within the standby start window')
  const transfer = preempt ? outage : simulate(faults,60,success)
  const spareArrival = transfer.backup ? spareReady + duct : null
  // Only fans without a running supply need a restart. A live spare bridges handback.
  const restart = ['North','South'].some(id=>transfer.offline.has(id))
  const primaryReady = earlyPrimaryReady ?? 45 + (restart ? fan : 0)
  const restored = transfer.count ? primaryReady + duct : outage.count ? spareArrival : null
  // Each phase tracks room ventilation separately from powered airflow in transit.
  const phases = [
    [0,normal,'Normal supply'],
    [10,outage,'Fault window'],
    [20,transfer.backup ? outage : transfer,'Transfer window']
  ]
  if (transfer.backup) {
    phases.push([spareReady,outage,'Standby air in transit',transfer],
      [spareArrival,transfer,'Standby supply'])
  }
  if (preempt) {
    phases.push([primaryReady,outage,'Supply in transit',normal],
      [primaryReady + duct,normal,'Primary restored'])
  } else if (transfer.count) {
    phases.push([45,transfer,'Primary restart'],
      [primaryReady,transfer,'Supply in transit',normal],
      [restored,normal,'Primary restored'])
  } else phases.push([45,normal,'Primary restored'])
  const zones = rooms.map(([name,people])=>({name,people,ppm:420,energy:0,waste:0}))
  let current, event
  for (const [i,[start,state,label,power=state]] of phases.entries()){
    if (minute < start) break
    current = state
    event = label
    const dt = Math.min(minute,phases[i+1]?.[0] ?? 90) - start
    zones.forEach((z,j)=>{
      const room = state.zones[j]
      z.stopped = room.stopped
      const rate = z.people * 300 / rooms[j][2] // ppm/minute
      const equilibrium = 420 + rate * 20
      z.ppm = z.stopped ? z.ppm + rate * dt :
        equilibrium + (z.ppm - equilibrium) * Math.exp(-dt/20)
      z.energy += power.zones[j].energy * dt / 60
      z.waste += power.zones[j].waste * dt / 60
    })
  }
  let status = current.status
  if (minute < 20 && status === 'Start failed') status = 'Waiting for start'
  if (spareArrival && minute >= 20 && minute < spareArrival)
    status = minute < spareReady ? 'Starting' : 'Running · air in transit'
  if (preempt && success && status === 'Start failed' && minute >= 20) status = 'Starting'
  if (minute >= (earlyPrimaryReady ?? 45) && !current.backup) status = 'Idle'
  return {...current, spareArrival, restored, event, status, zones, peak:Math.max(...zones.map(z=>z.ppm)),
    energy:zones.reduce((s,z)=>s+z.energy,0), waste:zones.reduce((s,z)=>s+z.waste,0)}
}
if (typeof module !== 'undefined') module.exports.timeline = timeline
