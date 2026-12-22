// Branch motor: primary (0), standby (1) or stopped (2).
// A running motor may still be filling a duct upstream of a stopped room.
function fanMode(run,k){
 const id=k?'South':'North'
 if(!run.offline.has(id))return run.backup===id?1:0
 if(run.event==='Supply in transit')return 0
 if(run.status==='Running · air in transit'&&(k===0||!run.offline.has('North')))return 1
 return 2
}

'use strict'

// Two stacked branches, north above south. Only the camera changes the projection.
function cutaway(svg, names, labels, onPick) {
 const branches=['North','South']
 const $=id=>svg.querySelector('#'+id)
 const colors=['var(--supply)','var(--backup)','var(--off)']
 const path=(d,id)=>`<g class="pipe" id="${id}"><path d="${d}" class="jacket"/><path d="${d}" class="core"/><path d="${d}" class="flow"/></g>`
 const rotor=Array.from({length:5},(_,i)=>`<path transform="rotate(${72*i})" d="M-2 0 C-13 -12 -11 -18 -1 -18 Q4 -18 1 -11 L2 0 Z" fill="currentColor"/>`).join('')
 let previousDepth
 function build(depth){
  const xShift=v=>v*depth
  const block=(x,y,z,w,d,h,top,front,side)=>{
   const at=(u,v,k)=>[x+u+xShift(v),y-.49*v-z-k].join(',')
   const a=at(0,0,h),b=at(w,0,h),c=at(w,d,h),e=at(0,d,h)
   return `<polygon points="${a} ${b} ${c} ${e}" fill="${top}"/>
    <polygon points="${a} ${b} ${at(w,0,0)} ${at(0,0,0)}" fill="${front}"/>
    <polygon points="${b} ${c} ${at(w,d,0)} ${at(w,0,0)}" fill="${side}"/>`
  }
  let out=`<defs>
    <pattern id="floorGrid" width="34" height="17" patternUnits="userSpaceOnUse" patternTransform="skewX(-36)"><path d="M0 0 H34 M0 0 V17" stroke="var(--grid)" fill="none" stroke-width="1"/></pattern>
    <linearGradient id="glass" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".07"/><stop offset="1" stop-color="currentColor" stop-opacity=".27"/></linearGradient>
    <linearGradient id="jet" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".34"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient>
   </defs>
   <path fill="url(#floorGrid)" d="M30 333 L634 333 L717 295 L717 331 L645 372 L0 372Z"/>
   ${path('M15 23 V269','inlet')}
   <g id="intake"><path d="M15 23 H30" stroke="currentColor" stroke-width="6"/><rect x="28" y="8" height="30" width="76" rx="8" fill="var(--paper)" stroke="currentColor" stroke-width="2"/><text x="66" y="29" class="duct-label">${names.Intake}</text></g>`
  branches.forEach((branch,k)=>{
   const y=173+k*173,dy=y-77
   out+=`<g class="deck">
     ${block(111,y,0,525,94,9,'var(--tile)','var(--edge)','var(--wall)')}
     ${block(111+xShift(89),y-.49*89,9,525,5,69,'var(--edge)','var(--wall)','var(--edge)')}
     ${path('M15 '+dy+'H107 V'+(y-151)+'H'+(549+xShift(37)),'feed'+k)}
     <g id="fan${k}" transform="translate(57 ${dy})">
       <circle r="29" fill="var(--paper)" stroke="var(--edge)" stroke-width="3"/>
       <circle r="23" fill="none" stroke="currentColor" stroke-width="2"/>
       <g class="rotor">${rotor}</g><circle r="5" fill="currentColor"/>
       <text y="52" class="branch">${names[branch]}</text><text y="74" class="duct-label state"></text>
     </g>`
   for(let j=0;j<3;j++){
    const i=k*3+j,[name,people]=rooms[i],x=113+j*175,mid=x+86,ax=mid+xShift(37)
    out+=`<g id="zone${i}" data-room="${name}" role="button" tabindex="0">
      ${block(x,y,9,170,88,1,'var(--tile)','var(--edge)','var(--edge)')}
      ${block(x+166,y,10,4,90,64,'var(--paper)','var(--edge)','var(--glass-side)')}
      ${block(x+xShift(86)+5,y-42,28,151,2,37,'var(--paper)','url(#glass)','var(--edge)')}
      <path d="M${x+xShift(86)+8} ${y-104}h142" stroke="var(--paper)" stroke-width="3"/>`
    // Furniture is illustrative. Occupant counts are taken from the model.
    if(people){
     for(const n of [0,1,2]){
      const cx=x+9+n*47+xShift(54),cy=y-47
      out+=block(cx,cy,10,32,23,19,'var(--desktop)','var(--furniture)','var(--edge)')
      out+=block(cx+6,cy,29,19,3,12,'var(--paper)','var(--screen)','var(--furniture)')
      out+=`<path d="M${cx+19} ${cy-18}v-5q7 -11 14 0v5" fill="var(--chair)"/><circle cx="${cx+26}" cy="${cy-33}" r="5.6" fill="var(--chair)"/>`
     }
    }else{
     for(const n of [0,1,2,3])out+=block(x+13+n*36+xShift(45),y-37,10,25,27,42,'var(--paper)','var(--furniture)','var(--edge)')
    }
    out+=`${path('M'+ax+' '+(y-151)+'v40','drop'+i)}
     <path class="cone" d="M${ax-19} ${y-109} h38 l26 62 h-90Z" fill="url(#jet)"/>
     <rect x="${ax-22}" y="${y-115}" width="44" height="8" rx="4" fill="currentColor"/>
     <rect class="zoneTag" x="${x+1}" y="${y-62}" width="165" height="63" rx="7"/>
     <rect x="${x+1}" y="${y-62}" width="6" height="63" rx="3" fill="currentColor"/>
     <text x="${mid}" y="${y-37}" class="roomName">${names[name]}</text>
     <text x="${mid}" y="${y-10}" class="roomValue"></text>
     </g>`
   }
   out+='</g>'
  })
  svg.innerHTML=out
  svg.querySelectorAll('[data-room]').forEach((g,i)=>{
   g.onclick=()=>onPick(i)
   g.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();onPick(i)}
   }
  })
 }
 function tint(g,state){
  g.style.color=colors[state]
  g.classList.toggle('blocked',state===2)
 }
 return (run,depth,selected)=>{
  if(previousDepth!==depth){build(depth);previousDepth=depth}
  const inlet=run.offline.has('Intake')&&run.event!=='Supply in transit'?2:0
  tint($('intake'),inlet);tint($('inlet'),inlet)
  $('inlet').classList.toggle('idle',branches.every((_,k)=>fanMode(run,k)===2))
  branches.forEach((b,k)=>{
   const state=run.offline.has(b)?2:run.backup===b?1:0
   const motor=fanMode(run,k)
   tint($('feed'+k),motor)
   const fan=$('fan'+k)
   tint(fan,motor)
   fan.dataset.motor=motor
   fan.querySelector('.state').textContent=labels[state]
   const inTransit=state===2&&motor!==2
   fan.classList.toggle('inTransit',inTransit)
   if(inTransit)fan.querySelector('.state').textContent=labels[3]
   run.zones.slice(3*k,3*k+3).forEach((z,j)=>{
    const i=k*3+j,g=$('zone'+i),s=z.stopped?2:state
    tint(g,s);tint($('drop'+i),s)
    const ppm=Math.round(z.ppm)+' ppm'
    g.setAttribute('aria-pressed',i===selected)
    g.setAttribute('aria-label',names[z.name]+' · '+labels[s]+' · '+ppm)
    g.querySelector('.roomValue').textContent=ppm
   })
  })
 }
}
