'use strict'
// Short, local interface cues. Sound is enabled only by a gesture on this page.
function replayCues(host,T){
 const Context=window.AudioContext||window.webkitAudioContext
 if(!Context)return ()=>{}
 const b=document.createElement('button')
 b.type='button'
 b.className='cueControl'
 b.translate=false
 const text=document.createElement('span')
 b.innerHTML='<svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 7h3l5-4v14l-5-4H2z"/><path class="quiet" d="m13 8 4 4m0-4-4 4"/><path class="loud" d="M13 7q3 3 0 6M16 4q5 6 0 12"/></svg>'
 b.append(text);host.append(b)
 let audio,noise,on=false,last=-1
 const sync=()=>{
  b.setAttribute('aria-pressed',String(on))
  text.textContent=on?T('효과음 켬','Sound on','効果音オン'):T('효과음 끔','Sound off','効果音オフ')
 }
 sync()
 function cue(event='tap'){
  if(!on||document.hidden||audio.state!=='running')return
  const now=audio.currentTime
  if(now-last<(event==='tap'?.09:.38))return
  last=now
  const src=audio.createBufferSource(),bp=audio.createBiquadFilter(),g=audio.createGain()
  const [from,to,attack,tail,level]=({
   tap:[1100,840,.003,.064,.1],air:[520,1600,.065,.32,.08],
   stop:[800,330,.015,.17,.11],door:[1480,830,.028,.2,.078],ready:[730,1800,.009,.17,.095]
  })[event]
  src.buffer=noise
  bp.type='bandpass'
  bp.Q.value=1.2
  bp.frequency.setValueAtTime(from,now)
  bp.frequency.exponentialRampToValueAtTime(to,now+tail)
  g.gain.setValueAtTime(0,now)
  g.gain.linearRampToValueAtTime(level,now+attack)
  g.gain.exponentialRampToValueAtTime(.0001,now+tail)
  src.connect(bp).connect(g).connect(audio.destination)
  src.onended=()=>{src.disconnect();bp.disconnect();g.disconnect()}
  src.start(now);src.stop(now+tail)
 }
 b.onclick=async()=>{
  try{
   if(on){
    on=false;sync()
    const ctx=audio
    audio=noise=null
    await ctx.close()
    return
   }
   audio=new Context()
   noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.34),audio.sampleRate)
   const samples=noise.getChannelData(0)
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
   last=-1;on=true;sync()
   await audio.resume()
   if(on)cue()
  }catch{
   on=false;sync()
   b.disabled=true
   text.textContent=T('소리 사용 불가','Audio unavailable','音声利用不可')
  }
 }
 const area=host.closest('#story,#replay,#vent')||host
 area.addEventListener('click',e=>{
  if(!b.contains(e.target)&&e.target.closest('button'))cue()
 },true)
 return cue
}
