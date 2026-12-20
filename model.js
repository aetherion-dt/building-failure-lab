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
