"use strict";
(()=>{
 const $=id=>document.getElementById(id);
 const {state,time,read,events,link,channels,clamp}=classroom;
 const href=new URL(location.href);
 let {i,room,k,plan}=state(classroomData,location.href);
 const allowed=["ko","en","ja"];
 let lang=[href.searchParams.get("lang"),...(navigator.languages||[navigator.language])].map(v=>v?.split("-")[0]).find(v=>allowed.includes(v)) ||"en";
 const theme=href.searchParams.get("theme");
 let dark=theme==="dark"||(!theme&&matchMedia("(prefers-color-scheme: dark)").matches);
 let text,chapter,cues,room3D,draw,handle=0,run=false,finish=null;
 const put=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value};
 const label=(el,value)=>{el.title=value;el.setAttribute("aria-label",value)};
 const toggle=(el,val)=>el.setAttribute("aria-pressed",String(val));
 const signed=n=>(n>0?"+":n<0?"−":"")+Math.abs(n);
 const rooms=[...$("roomChoice").children], buttons=[...$("events").children];
 const controls=channels.map((name,index)=>{
   const tag=document.createElement("button"),row=document.createElement("button");
   tag.innerHTML="<em></em><b></b>";
   row.className="sensor";row.innerHTML="<b></b><span></span><strong></strong><span></span>";
   row.onclick=tag.onclick=()=>select(index);
   $("tags").append(tag);$("measurements").append(row);
   return {row,tag};
 });
 function save(){
   const url=link(location.href,classroomData,room,i,k,plan,lang,dark);
   if(url!==location.href)try{history.replaceState(null,"",url)}catch{}
 }
 function palette(){
   return dark?["#ffb26b","#a9adff","#5ae2ce"]:["#b35410","#5555b2","#007463"];
 }
 function select(index){
   if(index<0||index>2)return;
   pause(); k=index;paint();
 }
 function title(){
   $("back").href="../?lang="+lang;
   document.documentElement.lang=lang;
   document.documentElement.classList.toggle("dark",dark);
   $("lang").value=lang;
   text=roomWords(lang);
   document.title=text.title+" · Building Failure Lab";
   for(const el of document.querySelectorAll("[data-text]"))el.textContent=text[el.dataset.text];
   label($("theme"),dark?text.light:text.dark);
   $("theme").querySelector("path").setAttribute("d",dark?"M8 12a4 4 0 1 0 8 0 4 4 0 0 0-8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M19 19l-1.5-1.5M19 5l-1.5 1.5M5 19l1.5-1.5":"M21 13A9 9 0 0 1 11 3 9 9 0 0 0 21 13Z");
   toggle($("theme"),dark);
   for(const key of ["left","right","in","out","reset","close","seek","speed"])label($(key),text[key]);
   for(const [id,key] of [["source","method"],["roomChoice","rooms"],["model","controls"],["viewModes","view"]])label($(id),text[key]);
   rooms.forEach(b=>b.textContent=text.room(b.dataset.room));
   [...$("speed").options].forEach((opt,j)=>opt.textContent=text.rates[j]);
 }
 function review(r){
   const {t,zone,position}=text;
   const {values,delta}=r;
   const baseline=time(chapter.start+chapter.event);
   const duration=Math.abs(r.offset),early=r.offset<0;
   const minutes=t(duration+"분",duration+" min",duration+"分");
   const stamp=time(r.time);
   const when=duration===0?text.event:minutes+t(early?" 전":" 뒤",early?" before":" later",early?"前":"後");
   const hi=values.indexOf(Math.max(...values)),lo=values.indexOf(Math.min(...values));
   put("from",text.event+" "+baseline+" · "+text.vent[chapter.samples[chapter.event][1]]);
   put("base",baseline);put("now",stamp);
   put("headline",t(when+" · 최대 "+r.range+" ppm 차이",when+" · "+r.range+" ppm apart",when+" · 最大"+r.range+" ppmの差"));
   const nz=chapter.zones;
   const max=zone(nz[hi]),min=zone(nz[lo]);
   const peak=values[hi],low=values[lo];
   const sentence=t(max+"은 "+peak+" ppm, "+min+"은 "+low+" ppm입니다.",
   max+" reads "+peak+" ppm and "+min+" reads "+low+" ppm.",
   max+"は"+peak+" ppm、"+min+"は"+low+" ppmです。");
   const vol=delta.map(Math.abs),great=vol.indexOf(Math.max(...vol)),least=vol.indexOf(Math.min(...vol));
   const ch1=zone(nz[great]),ch2=zone(nz[least]);
   const n1=signed(delta[great]),n2=signed(delta[least]);
   const change=t(baseline+"과 비교하면 "+ch1+"은 "+n1+" ppm, "+ch2+"은 "+n2+" ppm입니다.",
   "Since "+baseline+", "+ch1+" changed by "+n1+" ppm and "+ch2+" by "+n2+" ppm.",
   baseline+"からの変化は"+ch1+"が"+n1+" ppm、"+ch2+"が"+n2+" ppmです。");
   put("desc",r.offset<=0?sentence:change);
   put("selected",zone(nz[k])+" · "+position(nz[k])+" · "+t("센서 ","Sensor ","センサー ")+channels[k]);
   const v=delta[k];
   const diff=early?t("기준 시각보다 "+minutes+" 앞선 기록입니다.",minutes+" before the reference.", "基準時刻の"+minutes+"前です。"):t(
     minutes+" 동안 "+(v===0?"농도가 같았습니다.":Math.abs(v)+" ppm "+(v>0?"높아졌습니다.":"낮아졌습니다.")),
     (v===0?"Unchanged":(v>0?"Up ":"Down ")+Math.abs(v)+" ppm")+" over "+minutes+".",
     minutes+"で"+(v===0?"変化なし。":Math.abs(v)+" ppm"+(v>0?"上昇。":"低下。")));
   put("explain",!duration?text.zero:diff+" "+(early?stamp+" "+values[k]+" → "+baseline+" "+r.base[k]:baseline+" "+r.base[k]+" → "+stamp+" "+values[k])+" ppm");
 }
 function drawScene(){
   if(!draw||!chapter)return;
   const visible=!!room3D&&!plan;
   $("model").hidden=$("turn").hidden=!visible;
   $("floor").hidden=visible;
   // Let a drag beginning over a sensor orbit the scene. In plan view the
   // sensor buttons remain separate from the floor's coordinate picker.
   const overlay=visible?$("model"):$("picture");
   if($("tags").parentNode!==overlay)overlay.append($("lines"),$("tags"));
   $("three").disabled=!room3D;
   toggle($("two"),!visible);toggle($("three"),visible);
   const r=read(chapter,i);
   const diff=r.delta[k];
   const detail=text.zone(chapter.zones[k])+" · "+text.position(chapter.zones[k])+" · "+signed(diff)+" ppm";
   put("howTo",room3D?(r.offset?detail:text.guide):text.blocked);
   const colors=palette();
   room3D?.paint({dark,zones:chapter.zones,colors:colors.map(v=>parseInt(v.slice(1),16)),selected:k,vent:chapter.samples[i][1]},visible);
   if(!visible)draw.plan(chapter,k,text);
 }
 function paint(){
   chapter=classroomData[room];
   cues=events(chapter);
   const r=read(chapter,i);
   const stamp=time(r.time),colors=palette();
   put("clock",stamp);put("capacity",text.people(r.people));put("state",text.vent[r.vent]);
   $("state").dataset.vent=String(r.vent);
   $("seek").max=chapter.samples.length-1;
   $("seek").value=i;
   $("seek").setAttribute("aria-valuetext",stamp+" · "+text.vent[r.vent]);
   $("prev").disabled=i===0;$("next").disabled=i===chapter.samples.length-1;
   rooms.forEach(b=>toggle(b,b.dataset.room===room));
   buttons.forEach((b,j)=>{
     toggle(b,i===cues[j]);
     b.textContent=[text.ventEvent[chapter.samples[chapter.event][1]],text.later,text.gap][j];
     label(b,b.textContent+" · "+time(chapter.start+cues[j]));
   });
   controls.forEach(({row,tag},j)=>{
     const z=chapter.zones[j],reading=r.values[j],zone=text.zone(z);
     const description=zone+" · "+channels[j]+" · "+reading+" ppm";
     for(const el of [row,tag]){
       el.style.setProperty("--hue",colors[j]);toggle(el,k===j);
     }
     label(tag,description);
     row.title=description;
     tag.firstElementChild.textContent=zone;
     if(run&&tag.lastElementChild.textContent!==String(reading)&&!matchMedia("(prefers-reduced-motion: reduce)").matches) {
       tag.lastElementChild.animate?.([{opacity:.65,transform:"translateY(2px)"},{opacity:1,transform:"none"}],{duration:170});
     }
     tag.lastElementChild.textContent=reading;
     [zone,r.base[j],reading,signed(r.delta[j])].forEach((v,n)=>row.children[n].textContent=v);
     row.style.setProperty("--amount",Math.min(100,reading/20)+"%");
   });
   review(r);drawScene();draw.plot(chapter,r,k,colors);playLabel();
   if(!run)save();
 }
 function playLabel(){
   const guide=text.t("10분간의 변화","Play 10 min","10分間を再生");
   put("play",run?"Ⅱ "+text.pause:i===cues[1]?"▶ "+guide:i===chapter.samples.length-1?"↻ "+text.replay:"▶ "+text.play);
 }
 function pause(){
   if(!run)return;
   run=false;clearTimeout(handle);playLabel();save();
 }
 function tick(){
   if(!run)return;
   if(i<chapter.samples.length-1){i++;paint()}
   if(i===chapter.samples.length-1||i===finish){pause();return}
   handle=setTimeout(tick,Number($("speed").value));
 }
 function go(index){pause();i=clamp(index,0,chapter.samples.length-1);paint()}
 function init(){
   title();
   draw=classDraw();
   $("model").hidden=false;
   const pick=z=>{
     if(!z)return;
     const j=chapter.zones.indexOf(z);
     if(j>=0){select(j);return}
     pause();
     put("howTo",text.zone(z)+" · "+text.t("표시할 센서 기록 없음","No reading displayed","表示できる記録なし"));
   };
   function fallback(){room3D=null;plan=true;if(chapter)paint()}
   try{room3D=makeRoom({host:$("model"),canvas:$("scene"),tags:$("tags"),choose:pick,anchors:draw.anchors,lost:fallback})}catch{fallback()}
   if(!room3D)plan=true;
   $("floor").onclick=e=>{
     const r=$("floor").getBoundingClientRect();pick(draw.pick(e.clientX-r.left,e.clientY-r.top));
   };
   $("two").onclick=()=>{plan=true;paint()};
   $("three").onclick=()=>{plan=false;paint()};
   $("left").onclick=()=>room3D?.orbit.turn(-20,0);
   $("right").onclick=()=>room3D?.orbit.turn(20,0);
   $("out").onclick=()=>room3D?.orbit.zoom(1.18);
   $("in").onclick=()=>room3D?.orbit.zoom(1/1.18);
   $("reset").onclick=()=>room3D?.orbit.reset();
   $("seek").oninput=e=>go(Number(e.target.value));
   $("prev").onclick=()=>go(i-1);$("next").onclick=()=>go(i+1);
   $("play").onclick=()=>{
     if(run){pause();return}
     if(i===cues[1]){finish=cues[1];i=cues[0]}
     else {finish=null;if(i===chapter.samples.length-1)i=0}
     run=true;paint();handle=setTimeout(tick,Number($("speed").value));
   };
   rooms.forEach(b=>b.onclick=()=>{
     pause();room=b.dataset.room;i=classroomData[room].event+10;k=2;room3D?.orbit.reset();paint();
   });
   buttons.forEach((b,j)=>b.onclick=()=>go(cues[j]));
   $("lang").onchange=e=>{lang=e.target.value;title();paint()};
   $("theme").onclick=()=>{dark=!dark;title();paint()};
   $("source").onclick=()=>{pause();$("info").showModal()};
   $("close").onclick=()=>$("info").close();
   document.addEventListener("visibilitychange",()=>{if(document.hidden)pause()});
   window.addEventListener("pagehide",pause);
   new ResizeObserver(()=>{drawScene();draw.plot(chapter,read(chapter,i),k,palette())}).observe($("workspace"));
   paint();
 }
 init();
})();
