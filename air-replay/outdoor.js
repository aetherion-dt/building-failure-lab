const endpoint='https://api-open.data.gov.sg/v2/real-time/api/pm25'
const hour=3600000
const local=t=>new Date(t+8*hour).toISOString().slice(0,16).replace('T',' ')
// Official updatedTimestamp offsets from each hourly timestamp, in seconds.
const offsets=[2734,2731,2728,2729,2734,2729,2734,2731,2730,2734,2729,2737,2764,2738,2730,2730,2733,2729,2741,2731,2734,2730,2730,2729]
const saved=[4,4,8,5,3,7,6,5,4,5,6,9,4,3,3,4,11,4,3,3,5,6,6,11]
  .map((pm,i)=>{
    const at=Date.parse('2026-12-20T00:00:00+08:00')+i*hour
    return {at,pm,updated:at+offsets[i]*1000}
  })
function parse(data){
  if(data.code!==0||!Array.isArray(data.data?.items))throw Error('Invalid API response')
  return data.data.items.map(r=>({at:Date.parse(r.timestamp),updated:Date.parse(r.updatedTimestamp),pm:r.readings?.pm25_one_hourly?.central}))
    .filter(r=>Number.isFinite(r.at)&&Number.isFinite(r.pm)&&r.pm>=0)
}
const revisionRank=r=>Number.isFinite(r.updated)&&r.updated>=r.at?r.updated:-Infinity
function evidence(sample,raw){
  const candidates=raw.filter(r=>r.at===sample.at&&Number.isFinite(r.pm))
  const state=quality(sample)
  return candidates.sort((a,b)=>revisionRank(b)-revisionRank(a)||a.pm-b.pm).map(r=>{
    const verdict=revisionRank(r)<revisionRank(sample)?'Superseded':
      state==='Conflict'?'Conflict':state==='Normal'?'Accepted':state
    return {source:r.origin||'Saved',pm:r.pm,updated:r.updated,verdict}
  })
}
function window24(rows,last){
  // The latest and date queries overlap. Only the newest revision can win.
  const map=new Map()
  const rank=revisionRank
  for(const row of rows){
    const prior=map.get(row.at)
    if(!prior||rank(row)>rank(prior)){
      map.set(row.at,row)
    }else if(rank(row)===rank(prior)&&row.pm!==prior.pm){
      map.set(row.at,{at:row.at,updated:rank(row)===-Infinity?null:row.updated,pm:null,conflict:true})
    }
  }
  return Array.from({length:24},(_,i)=>{
    const at=last-(23-i)*hour
    return map.get(at)??{at,pm:null}
  })
}
// Compare collection times, not array positions in rolling windows.
function changesSince(previous,current,required=2){
  const old=new Map(previous.map(r=>[r.at,r]))
  const changes=[]
  const shared=[]
  current.forEach((r,index)=>{
    const before=old.get(r.at)
    if(!before)return
    shared.push({index,before,after:r})
    if(before.pm!==r.pm||quality(before)!==quality(r))
      changes.push({index,before,after:r})
  })
  // Start both replays at the same hour so expired history cannot bias the comparison.
  const from=recovery(shared.map(h=>h.before),required).states
  const to=recovery(shared.map(h=>h.after),required).states
  // Hold resets the streak. A concentration-only edit cannot reset it.
  let trigger=null
  const impacts=[]
  shared.forEach((h,i)=>{
    if(from[i]==='Hold' && to[i]==='Hold')trigger=null
    else if(from[i]==='Hold' || to[i]==='Hold')trigger=h
    if(from[i]!==to[i])impacts.push({...h,from:from[i],to:to[i],trigger})
  })
  const gained=impacts.filter(h=>h.to==='Run').length
  const lost=impacts.filter(h=>h.from==='Run').length
  const runtime=shared.length?{gained,lost,net:gained-lost,paused:impacts.length-gained-lost}:null
  let longestLoss=null,span=null
  for(const {from,index,after} of impacts){
    if(from!=='Run')continue
    span=span && after.at-span.last===3600000
      ? {...span,last:after.at,hours:span.hours+1}
      : {index,last:after.at,hours:1}
    if(!longestLoss || span.hours>longestLoss.hours)longestLoss=span
  }
  return {overlap:shared.length,changes,impacts,runtime,longestLoss}
}
function quality(r){
  if(r.conflict)return 'Conflict'
  if(!Number.isFinite(r.pm)||r.pm<0)return 'Missing'
  if(!Number.isFinite(r.updated)||r.updated<r.at)return 'Unknown'
  return r.updated-r.at>hour?'Delayed':'Normal'
}
function example(){
  return window24(saved.filter((_,i)=>i!==8).map((r,i)=>
    r.at===saved[16].at?{...r,origin:'Simulated',updated:r.at+90*60000}:r),saved.at(-1).at)
}
function intermittent(){
  return example().map((r,i)=>i===10||i===12?{at:r.at,pm:null}:r)
}
// Compare hypothetical resume decisions, independent of the concentration solver.
function verification(rows,required){
  if(!rows.some(r=>quality(r)==='Normal'))return []
  const base=recovery(rows,required).states
  return rows.flatMap((r,index)=>{
    if(quality(r)==='Normal')return []
    const trial=recovery(rows,required,index).states
    const gained=trial.filter((v,i)=>v==='Run' && base[i]!=='Run').length
    return [{index,gained,before:base.at(-1),after:trial.at(-1)}]
  }).sort((a,b)=>b.gained-a.gained || a.index-b.index)
}
// Compare adjacent observations only. The initial state is not a transition.
function transitions(rows,immediate,selected){
  const events=[]
  for(let i=1;i<rows.length;i++){
    if(rows[i].at-rows[i-1].at!==hour)continue
    const modes= [immediate,selected].map(states=>
      states[i]===states[i-1]?states[i]:states[i-1]+' → '+states[i])
    if(immediate[i]!==immediate[i-1] || selected[i]!==selected[i-1])
      events.push({index:i,modes})
  }
  return events
}
// Require both observed boundaries of the brief restart.
function avoidedStarts(rows,states){
  const starts=[]
  let start=-1
  for(let i=1;i<states.length;i++){
    const adjacent=rows[i].at-rows[i-1].at===hour
    if(!adjacent)start=-1
    if(adjacent && states[i-1]==='Hold' && states[i]==='Wait')start=i
    if(states[i]==='Wait')continue
    if(start>=0 && states[i]==='Hold')starts.push({start,stop:i})
    start=-1
  }
  return starts
}
function burden(rows,run){
  const avoided=avoidedStarts(rows,run.states).length
  return {starts:run.resumed.length,wait:run.waiting,avoided,
    hoursPerAvoided:avoided?run.waiting/avoided:null}
}
// Track one incident across repeated holds until restart, then check the next hour.
function incidentLog(rows,states){
  const log=[]
  let open=null
  states.forEach((state,i)=>{
    if(i && rows[i].at-rows[i-1].at!==hour){
      if(open)open.status='History gap'
      open=null
    }
    if(open && open.restart!==null){
      open.status=state==='Run'?'Run confirmed':'Interrupted again'
      open=null
    }
    if(!open && state==='Hold'){
      open={start:i,restart:null,status:'On hold'}
      log.push(open)
    }
    if(!open)return
    if(state==='Run'){
      open.restart=i
      open.status='Follow-up pending'
    }else open.status=state==='Hold'?'On hold':'Confirming'
  })
  return log
}
function targetTime(rows,states,levels,start,target){
  if(start==null)return 'No restart'
  for(let i=start;i<rows.length;i++){
    if(!Number.isFinite(levels[i-1]) || !Number.isFinite(levels[i]) ||
       rows[i].at-rows[i-1].at!==hour)return 'Data gap'
    if(i===start && levels[i-1]<=target)return 'Already met · 0 h'
    if(states[i]!=='Run')return 'Interrupted'
    if(levels[i]<=target)return 'Met · '+(i-start+1)+' h'
  }
  return 'Not reached · '+(rows.length-start)+' h checked'
}
function particleDeviation(rows,states,pair=null){
  const advance=typeof module==='undefined'?step:require('./air').step
  let actual=6,reference=6,delta=null,current=0,total=0
  rows.forEach((r,i)=>{
    const valid=quality(r)==='Normal'
    if(!valid || (i && r.at-rows[i-1].at!==hour)){
      actual=reference=6
      current=0
      delta=null
      if(!valid)return
    }
    const evolve=(c,ach)=>advance(c,0,12+ach*r.pm,ach+.6)
    if(pair && i===pair.index && i>0 && quality(rows[i-1])==='Normal' && r.at-rows[i-1].at===hour){
      const after=evolve(actual,2)
      const paused=evolve(actual,.3)
      pair.result={before:actual,after,paused,effect:after-paused}
    }
    actual=evolve(actual,states[i]==='Run'?2:.3)
    if(pair)pair.levels[i]=actual
    reference=evolve(reference,2)
    delta=actual-reference
    current=delta>=3?current+1:0
    if(current)total++
  })
  return {delta,current,total}
}
function inspectionOrder(rooms){
  return rooms.filter(r=>r.current>0).sort((a,b)=>b.current-a.current || b.delta-a.delta)
}
function roomReplay(rows,required,scenario,target=10){
  return ['Office','Meeting','Studio'].map((name,room)=>{
    const blocks=rows.map(r=>{
      const offset=(r.at-rows[0].at)/hour
      const faults=[]
      if(scenario!=='off' && room<2 && offset>=4 && offset<6)faults.push('Fan')
      if(scenario==='both' && room===1 && offset>=5 && offset<9)faults.push('Branch')
      return faults.join(' + ')
    })
    const {states}=recovery(rows,required,-1,blocks)
    const history=incidentLog(rows,states)
    const last=history.at(-1)
    const start=history.findLast(h=>h.restart!==null)?.restart
    const flag=quality(rows.at(-1))
    const pair={index:last?.restart,result:null,levels:[]}
    const particles=particleDeviation(rows,states,pair)
    const attainment=targetTime(rows,states,pair.levels,start,target)
    return {name,...particles,attainment,start,comparison:pair.result,state:states.at(-1),cause:[blocks.at(-1),flag==='Normal'?'':flag].filter(Boolean).join(' + '),
      paused:states.filter(s=>s!=='Run').length,restart:last?.restart??null,status:last?.status??'No hold'}
  })
}
function recovery(rows,required,verified=-1,blocks=[]){
  let active=true,streak=0,switches=0,waiting=0,longest=0
  const resumed=[]
  const states=rows.map((r,i)=>{
    const previous=active
    // A missing timestamp breaks confirmation even without a placeholder row.
    if(i && r.at-rows[i-1].at!==hour){
      active=false
      streak=0
    }
    if(blocks[i] || (i!==verified && quality(r)!=='Normal')){
      active=false
      streak=0
    }else if(!active){
      active=++streak>=required
      if(active)resumed.push(r.at)
      else {waiting++;longest=Math.max(longest,streak)}
    }
    if(i>0 && active!==previous)switches++
    return active?'Run':streak?'Wait':'Hold'
  })
  return {states,switches,waiting,resumed,longest}
}
function indoors(rows,ach){
  const advance=typeof module==='undefined'?step:require('./air').step
  let c=6
  return rows.map((r,i)=>{
    if(i && r.at-rows[i-1].at!==hour)c=6
    if(quality(r)!=='Normal'){c=6;return null}
    return c=advance(c,0,ach*r.pm,ach+.6)
  })
}
function compare(rows){
  return [0.3,1,3].map(rate=>{
    const points=indoors(rows,rate).filter(Number.isFinite)
    const n=points.length
    return {rate,n,mean:n?points.reduce((a,b)=>a+b,0)/n:null,peak:n?Math.max(...points):null}
  })
}
if(typeof module!=='undefined')module.exports={targetTime,particleDeviation,inspectionOrder,roomReplay,incidentLog,burden,avoidedStarts,transitions,verification,changesSince,evidence,saved,parse,window24,quality,example,compare,indoors,intermittent,recovery}
if(typeof document!=='undefined')initOutdoor()
function initOutdoor(){
  const $=id=>document.getElementById(id)
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  let previousFetch=null,baseline=null
  function showChanges(next,when){
    baseline=previousFetch
    previousFetch={rows:next,when}
    $('refresh').hidden=false
    drawChanges()
  }
  function drawChanges(){
    if($('refresh').hidden||!previousFetch)return
    const next=previousFetch.rows
    $('impact').textContent=''
    $('changedHours').replaceChildren()
    if(!baseline){
      $('changeCount').textContent='Baseline saved in this tab. Fetch again to compare.'
    }else{
      const required=+$('confirm').value
      const {overlap,changes,impacts,runtime,longestLoss}=changesSince(baseline.rows,next,required)
      if(overlap)$('impact').textContent=impacts.length+' hrs with different modes · '+required+' normal hours to restart. Both runs start in Run before the first shared hour.'
      if(runtime){
        const {gained,lost,net,paused}=runtime
        const summary=document.createElement('p')
        summary.textContent='Simulated Run · '+gained+' h gained · '+lost+' h lost · net '+
          (net>0?'+':'')+net+' h. Hold ↔ Wait only · '+paused+' h.'
        $('impact').append(summary)
      }
      if(longestLoss){
        const {hours,index}=longestLoss
        const jump=document.createElement('button')
        jump.textContent='Inspect longest Run loss · '+hours+' h from '+local(next[index].at)
        jump.onclick=()=>inspect(index)
        $('impact').append(jump)
      }
      const modes=new Map(impacts.map(h=>[h.index,h]))
      const revised=new Set(changes.map(h=>h.index))
      $('changeCount').textContent=overlap?
        changes.length+' changed of '+overlap+' shared hours since '+baseline.when+
        ' · '+(next.length-overlap)+' new slots':
        'No shared hours with the previous snapshot.'
      function inspect(index){
        pause()
        $('seek').value=index
        render()
        $('audit').open=true
        $('auditTitle').focus({preventScroll:true})
        $('audit').scrollIntoView({block:'nearest'})
      }
      const label=r=>quality(r)+(Number.isFinite(r.pm)?' '+r.pm:'')
      for(const {index,before,after} of [...impacts,...changes.filter(h=>!modes.has(h.index))]){
        const mode=modes.get(index)
        const button=document.createElement('button')
        button.textContent=local(after.at)+' · '+
          (revised.has(index)?label(before)+' → '+label(after):'Follow-on')+
          (mode?' · '+mode.from+' → '+mode.to:' · Same mode')
        button.onclick=()=>inspect(index)
        $('changedHours').append(button)
        if(mode && mode.trigger.index!==index){
          const origin=mode.trigger
          const jump=document.createElement('button')
          jump.textContent='↳ Inspect reset at '+local(origin.after.at)+' · '+
            quality(origin.before)+' → '+quality(origin.after)
          jump.onclick=()=>inspect(origin.index)
          $('changedHours').append(jump)
        }
      }
    }
  }
  let raw=saved
  let rows=saved,source='Saved observations',access='2026-12-21',timer,request
  function pause(){
    clearInterval(timer)
    timer=null
    $('play').textContent=$('motion').checked?'Step':'Play'
  }
  function jump(index){
    pause()
    $('seek').value=index
    render()
    const current=$('jumps').querySelector('[aria-current=true]')
    ;(current||$('returnEnd')).focus({preventScroll:true})
    $('review').scrollIntoView({block:'nearest',behavior:'instant'})
  }
  $('returnEnd').onclick=()=>jump(rows.length-1)
  $('nextWait').onclick=()=>{
    const next=recovery(rows,+$('confirm').value).states.findIndex((s,i)=>i>+$('seek').value&&s==='Wait')
    if(next>=0)jump(next)
    else $('reason').textContent='No later wait in this snapshot. '+decision
  }
  let decision=''
  function explain(slice,run,required){
    const i=slice.length-1
    const time=j=>local(slice[j].at).slice(11)
    const waits=run.states.flatMap((state,j)=>state==='Wait'?[j]:[])
    const group=$('jumps')
    const signature=waits.join(',')+'|'+slice[0].at+'|'+i
    if(group.dataset.signature!==signature){
      group.dataset.signature=signature
      group.replaceChildren()
      if(!waits.length)group.textContent='No waiting hours so far.'
      for(const j of waits){
        const button=document.createElement('button')
        button.textContent=time(j)
        button.setAttribute('aria-label','Review '+local(slice[j].at)+' SGT')
        button.setAttribute('aria-current',String(j===i))
        button.onclick=()=>jump(j)
        group.append(button)
      }
    }
    $('nextWait').disabled=i===rows.length-1
    const state=run.states[i]
    const lastHold=run.states.lastIndexOf('Hold')
    const current=local(slice[i].at)+' SGT · '
    if(state==='Hold'){
      decision=current+quality(slice[i])+' update. Both rules hold. Confirmation reset to 0/'+required+'.'
    }else if(state==='Wait'){
      const count=i-lastHold
      decision=current+'Outdoor '+slice[i].pm+' µg/m³. '+quality(slice[lastHold])+' at '+time(lastHold)+
        ' reset the count. Immediate: run. Selected: wait ('+count+'/'+required+' normal). Need '+(required-count)+' more.'
    }else{
      decision=current+'Both rules run. '+(lastHold<0?'No interruption so far.':
        'Confirmed '+required+' consecutive normal hours at '+time(lastHold+required)+'.')
    }
    if($('reason').textContent!==decision)$('reason').textContent=decision
  }
  function drawRecovery(slice){
    const required=+$('confirm').value
    const trials=verification(slice,required)
    const select=$('verifyHour')
    const prior=select.value
    const choices=trials.map(t=>{
      const r=slice[t.index]
      return new Option(local(r.at).slice(11)+' '+quality(r)+' · +'+t.gained+' h',String(r.at))
    })
    select.replaceChildren(...choices)
    select.disabled=!choices.length
    if(choices.some(o=>o.value===prior))select.value=prior
    function showTrial(){
      const t=trials[select.selectedIndex]
      $('verifyResult').textContent=t?'Simulated Run +'+t.gained+' h through cursor · current state '+t.before+' → '+t.after:
        slice.some(r=>quality(r)==='Normal')?'No uncertain hours through the cursor.':
        'No valid observations through the cursor. Verification ranking unavailable.'
    }
    select.onchange=showTrial
    showTrial()
    const policies=[1,2,3].map(n=>recovery(slice,n))
    $('burden').replaceChildren(...policies.map((run,i)=>{
      const {starts,wait,avoided,hoursPerAvoided}=burden(slice,run)
      const row=document.createElement('tr')
      if(i+1===required)row.className='selected'
      for(const value of [i+1,starts,wait,avoided,hoursPerAvoided?.toFixed(1)??'—']){
        row.insertCell().textContent=value
      }
      return row
    }))
    const runs=[policies[0],policies[required-1]]
    const events=transitions(slice,runs[0].states,runs[1].states)
    $('eventCount').textContent='Mode changes through cursor · '+events.length+' hours'
    $('eventRule').textContent=required+' samples'
    $('eventRows').replaceChildren(...events.map(({index,modes})=>{
      const row=document.createElement('tr')
      for(const value of [local(slice[index].at).slice(11),...modes]){
        row.insertCell().textContent=value
      }
      return row
    }))
    $('eventTable').hidden=!events.length
    $('eventEmpty').hidden=!!events.length
    explain(slice,runs[1],required)
    const rooms=roomReplay(slice,required,$('roomScenario').value,+$('pmTarget').value)
    $('targetRows').replaceChildren(...rooms.map(r=>{
      const row=document.createElement('tr')
      row.insertCell().textContent=r.name
      row.insertCell().textContent=r.start==null?'—':local(slice[r.start].at).slice(11)
      row.insertCell().textContent=r.attainment
      return row
    }))
    $('roomCount').textContent=rooms.filter(r=>r.state!=='Run').length+' of 3 paused · '+local(slice.at(-1).at)+' SGT'
    $('roomRows').replaceChildren(...rooms.map(r=>{
      const row=document.createElement('tr')
      const restart=r.restart===null?'':local(slice[r.restart].at).slice(11)+' '
      for(const value of [r.name,r.cause||r.state,r.paused,restart+r.status])row.insertCell().textContent=value
      return row
    }))
    $('pairedRows').replaceChildren(...rooms.map(r=>{
      const row=document.createElement('tr')
      const c=r.comparison
      row.insertCell().textContent=r.name
      if(!c){
        const cell=row.insertCell()
        cell.colSpan=4
        cell.textContent=r.restart===null?'No restart in latest incident':'Missing adjacent data'
      }else{
        row.cells[0].append(document.createElement('br'),local(slice[r.restart].at).slice(11))
        for(const v of [c.before,c.after,c.paused,c.effect])row.insertCell().textContent=v.toFixed(2)
      }
      return row
    }))
    const queue=inspectionOrder(rooms)
    const rankOf=r=>queue.findIndex(q=>q.current===r.current && q.delta===r.delta)+1
    $('priority').textContent=rooms[0].delta===null?'Check outdoor data first · ranking unavailable':
      queue.length?'Inspect first · '+queue.filter(r=>rankOf(r)===1).map(r=>r.name).join(', '):'No active deviations'
    $('deviations').replaceChildren(...[...queue,...rooms.filter(r=>!r.current)].map(r=>{
      const row=document.createElement('tr')
      const rank=rankOf(r)
      for(const value of [rank||'—',r.name,r.delta===null?'—':r.delta.toFixed(2),r.delta===null?'—':r.current,r.total])
        row.insertCell().textContent=value
      return row
    }))
    const incidents=incidentLog(slice,runs[1].states)
    $('incidentTitle').textContent='Restart follow-up · '+(incidents.at(-1)?.status??'No hold observed')
    $('incidentTable').hidden=!incidents.length
    $('incidentRows').replaceChildren(...incidents.reverse().map(({start,restart,status})=>{
      const row=document.createElement('tr')
      const time=i=>local(slice[i].at).slice(11)
      row.insertCell().textContent=time(start)+' '+quality(slice[start])
      row.insertCell().textContent=restart===null?'—':time(restart)
      row.insertCell().textContent=status
      return row
    }))
    const avoided=avoidedStarts(slice,runs[1].states)
    const latest=avoided.at(-1)
    const inspect=$('avoidedStart')
    inspect.hidden=!latest
    if(latest){
      const {start,stop}=latest
      const time=i=>local(slice[i].at).slice(11)
      inspect.textContent='Inspect latest avoided restart · '+time(start)+'–'+time(stop)+' SGT · '+(stop-start)+' h'
      inspect.onclick=()=>jump(stop)
      if(stop===slice.length-1){
        decision+=' Immediate ran from '+time(start)+' to '+time(stop)+'. Selected stayed paused.'
        $('reason').textContent=decision
      }
    }else inspect.onclick=null
    $('policy').innerHTML=policies.map((r,i)=>{
      const n=i+1
      const state=r.states.at(-1)
      const resume=r.resumed.length?local(r.resumed.at(-1)).slice(11):'—'
      return '<tr class="'+(n===required?'selected':'')+'"><td>'+n+'</td><td>'+state+'</td><td>'+r.switches+'</td><td>'+r.waiting+'</td><td>'+r.longest+'</td><td>'+resume+'</td></tr>'
    }).join('')
    $('strips').innerHTML=runs.map((r,i)=>'<div class="strip" aria-label="'+(i?required:1)+' sample rule">'+
      r.states.map((v,j)=>'<span class="'+v+'" title="'+local(slice[j].at)+' '+v+'">'+({Run:'●',Hold:'×',Wait:'·'})[v]+'</span>').join('')+'</div>').join('')
    $('trade').textContent=(runs[0].switches-runs[1].switches)+' fewer transitions · '+runs[1].waiting+' extra normal hours held through '+local(slice.at(-1).at).slice(11)+' SGT'
  }
  function render(){
    const i=+$('seek').value
    const model=indoors(rows,+$('rate').value)
    const sample=rows[i],state=quality(sample)
    const entries=evidence(sample,raw)
    $('auditTitle').textContent='Reading history · '+entries.length+(entries.length===1?' candidate · ':' candidates · ')+state
    $('auditRows').replaceChildren()
    for(const item of entries){
      const row=$('auditRows').insertRow()
      const stamp=Number.isFinite(item.updated)?new Date(item.updated+8*hour).toISOString().slice(5,23).replace('T',' '):'Unknown'
      for(const value of [item.source,stamp,item.pm,item.verdict])row.insertCell().textContent=value
    }
    $('auditWhy').textContent=({
      Missing:'No usable value for this hour. No zero substituted.',
      Conflict:'Newest updates disagree. All values withheld until the conflict clears.',
      Unknown:'Update time is absent or earlier than collection. Excluded.',
      Delayed:'Update lag exceeds 60 minutes. Excluded.',
      Normal:'Newest valid update within 60 minutes. Identical repeats count once.'
    })[state]
    const known=state==='Normal'
    const fmt=v=>Number.isFinite(v)?v.toFixed(1):'—'
    $('out').textContent=fmt(sample.pm)
    $('inside').textContent=fmt(model[i])
    $('time').textContent=local(sample.at)+' SGT'
    const diff=model[i]-(model[i-1]??6)
    const lag=Number.isFinite(sample.updated)&&sample.updated>=sample.at?' · Update +'+((sample.updated-sample.at)/60000).toFixed(1)+' min':''
    $('delta').textContent=state+lag+(known?' · Indoor Δ '+(diff>0?'+':'')+diff.toFixed(2)+' µg/m³'+(model[i-1]==null?' · Starts at 6':''):' · Excluded from every scenario')
    const slice=rows.slice(0,i+1)
    drawRecovery(slice)
    const gaps=slice.filter(r=>quality(r)!=='Normal')
    $('coverage').textContent=(slice.length-gaps.length)+' of '+slice.length+' hours compared'+
      gaps.map(r=>' · '+local(r.at).slice(11)+' '+quality(r)).join('')
    $('results').innerHTML=compare(slice).map(r=>'<tr class="'+(r.rate===+$('rate').value?'selected':'')+'"><td>'+r.rate+'</td><td>'+fmt(r.mean)+'</td><td>'+fmt(r.peak)+'</td></tr>').join('')
    const width=Math.max(245,$('chart').clientWidth),top=Math.ceil(Math.max(6,...rows.map(r=>r.pm))/5)*5
    const x=j=>30+(width-54)*j/Math.max(1,rows.length-1),y=v=>176-154*v/top
    const markers=slice.map((r,j)=>{
      const q=quality(r)
      if(q==='Normal')return ''
      return '<g data-quality="'+q+'"><path d="M'+x(j)+' 21V176" stroke="#896139" stroke-dasharray="2 3"/><text x="'+x(j)+'" y="15" text-anchor="middle">'+({Missing:'×',Delayed:'D',Unknown:'?',Conflict:'!'})[q]+'</text></g>'
    }).join('')
    const line=(values,key,color,dash)=>values.slice(0,i+1).map((v,j)=>{
      if(!Number.isFinite(v))return ''
      const point='<circle cx="'+x(j)+'" cy="'+y(v)+'" r="'+(j===i?4:2)+'" fill="'+color+'"><title>'+key+' '+v.toFixed(1)+'</title></circle>'
      if(!j||!Number.isFinite(values[j-1])||model[j]===null||model[j-1]===null)return point
      return '<line x1="'+x(j-1)+'" y1="'+y(values[j-1])+'" x2="'+x(j)+'" y2="'+y(v)+'" stroke="'+color+'" stroke-width="2.5" stroke-dasharray="'+dash+'"/>'+point
    }).join('')
    $('chart').setAttribute('viewBox','0 0 '+width+' 210')
    $('chart').innerHTML='<g fill="#465f71" font-size="12">'+[0,top/2,top].map(v=>'<path d="M30 '+y(v)+'H'+(width-24)+'" stroke="#d7e1e7"/><text x="24" y="'+(y(v)+4)+'" text-anchor="end">'+v+'</text>').join('')+
      rows.map((r,j)=>j===rows.length-1||((rows.length-1-j)%Math.ceil(50*(rows.length-1)/(width-54))===0)?'<text x="'+x(j)+'" y="196" text-anchor="middle">'+local(r.at).slice(11)+'</text>':'').join('')+
      markers+'<path d="M'+x(i)+' 16V176" stroke="#7d929e"/>'+line(rows.map(r=>r.pm),'Outdoor','#115985','none')+line(model,'Indoor','#994505','6 4')+'</g>'
  }
  function display(next,label,when,candidates=next){
    raw=candidates
    $('refresh').hidden=true
    pause()
    rows=next
    source=label
    access=when
    $('status').className=''
    $('status').textContent=source
    $('access').textContent=access.slice(0,10)
    $('stamp').textContent=rows.length+' hourly slots · Last observation '+local(rows.at(-1).at)+' SGT · Retrieved '+access
    $('seek').max=rows.length-1
    $('seek').value=rows.length-1
    $('play').disabled=rows.length<2
    render()
  }
  async function read(url,signal){
    const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal})
    if(!res.ok)throw Error('HTTP '+res.status)
    return parse(await res.json()).map(r=>({...r,origin:url===endpoint?'Latest':'Daily'}))
  }
  $('latest').onclick=async()=>{
    pause()
    const controller=new AbortController()
    request=controller
    const timeout=setTimeout(()=>controller.abort(),12000)
    $('latest').disabled=true
    $('status').textContent='Fetching public readings… Showing '+source
    try{
      const recent=await read(endpoint,controller.signal)
      const latest=recent.sort((a,b)=>b.at-a.at)[0]
      if(!latest||latest.at>Date.now()+60000)throw Error('Invalid timestamp')
      const dates=[...new Set([latest.at,latest.at-23*hour].map(t=>local(t).slice(0,10)))]
      const parts=await Promise.all(dates.map(date=>read(endpoint+'?date='+date,controller.signal)))
      if(request!==controller)return
      const candidates=[...parts.flat(),...recent]
      const next=window24(candidates,latest.at)
      display(next,'API snapshot'+(Date.now()-latest.at>2*hour?' · stale (>2 h)':''),local(Date.now())+' SGT',candidates)
      showChanges(next,access)
    }catch{
      if(request===controller){
        $('status').className='error'
        $('status').textContent='Fetch failed · Still showing '+source
      }
    }finally{
      clearTimeout(timeout)
      if(request===controller){request=null;$('latest').disabled=false}
    }
  }
  for(const id of ['archive','example','bursts'])$(id).onclick=()=>{
    request?.abort();request=null;$('latest').disabled=false
    if(id==='bursts')display(intermittent(),'Saved observations · SIMULATED intermittent loss','2026-12-21')
    else if(id==='example')display(example(),'Saved observations · SIMULATED gap and delay','2026-12-21')
    else display(saved,'Saved observations','2026-12-21')
  }
  $('play').onclick=()=>{
    if(timer)return pause()
    const next=()=>{$('seek').value=(+$('seek').value+1)%rows.length;render();if(+$('seek').value===rows.length-1)pause()}
    next()
    if(!$('motion').checked&&+$('seek').value!==rows.length-1){$('play').textContent='Pause';timer=setInterval(next,850)}
  }
  $('seek').oninput=()=>{pause();render()}
  $('end').onclick=()=>{pause();$('seek').value=rows.length-1;render()}
  $('pmTarget').onchange=()=>{pause();render()}
  $('roomScenario').onchange=()=>{pause();render()}
  $('confirm').onchange=()=>{drawChanges();render()}
  $('rate').onchange=render
  $('motion').checked=motion.matches
  $('motion').onchange=pause
  motion.onchange=()=>{$('motion').checked=motion.matches;pause()}
  display(saved,source,access)
  new ResizeObserver(render).observe($('chart'))
}
