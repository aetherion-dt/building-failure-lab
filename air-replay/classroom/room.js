"use strict";

// A cutaway based on the six sections in Marín et al., Fig. 2.
// Only the sensor section, not an exact coordinate, is reported in the data.
function makeRoom({host,canvas,tags,anchors,choose,lost}){
 const hx=4.725,hy=3.75;
 const wall=0xf7faf7,slate=0x426482,rail=0xa7c1cc,edge=0x597789,trim=0xffffff;
 let view = null,style=null;
 const select=p=>{
   if(!p)return;
   const [x,y]=p, zone=classroom.hit(x,y);
   if(zone!==null)choose(zone);
 };
 function fixed(){
   const dark=style.dark;
   // Base and floating shadow.
   const shadows=dark?[0x1a2c40,0x192939,0x152436]:[0xdce6ec,0xd4dfe6,0xc7d5df];
   for(let k=0;k<3;k++)box(-hx-.4+k*.08,-hy-.4+k*.07,-.39+k*.02,2*hx+.86-k*.16,2*hy+.84-.14*k,.022,shadows[k]);
   box(-hx-.14,-hy-.14,-.29,2*hx+.28,2*hy+.28,.29,edge);
   box(-hx-.1,-hy-.1,-.12,2*hx+.20,2*hy+.20,.1,trim);
   for(let z=1;z<=6;z++){
     const x=classroom.center(z)[0]-1.575,y=classroom.center(z)[1]-1.875;
     box(x+.008,y+.008,0,3.134,3.734,.025,dark?0x718ca0:0xc7d5da);
     for(let j=0;j<6;j++){
       const c=dark?[0x8faaba,0x8aa6b9]:[0xe6eeee,0xe1ebed];
       box(x+.03,y+.03+.616*j,.025,3.09,.612,.007,c[j%2]);
     }
   }
 }
 function partitions(){
   const dark=style.dark;
   const showWindows=view.forward[1]>-.08, showBoard=view.forward[0]<.15;
   // Cut any wall between the viewer and the instrumented sections.
   if (showWindows) {
   // Sill, lintel and mullions on the window side.
   box(-hx-.09,hy-.08,.034,2*hx+.18,.16,.77,wall);
   box(-hx-.09,hy-.18,.72,2*hx+.18,.25,.095,trim);
   for(let k=0;k<3;k++){
     const x=(k-1)*3.15;
     for(const d of [-1,1]){
       box(x+1.28*d-.292,hy-.08,.78,.584,.16,1.52,wall);
       box(x+1.01*d-.04,hy-.10,.82,.08,.22,1.36,rail);
       box(x+d*.48-.459,hy,.84,.918,.03,1.31,dark?0x8bc4d7:0xbce7f0);
       for(let n=0;n<12;n++){
         const t=n/12, z=.84+t*1.3;
         const tint=dark?(0x638ea2 + (n*0x020201)):(0xcbecf5-n*0x020100);
         box(x+d*.48-.459,hy-.016,z,.919,.04,.111,tint);
       }
     }
     box(x-.045,hy-.07,.79,.09,.16,1.44,trim);
     box(x-1.015,hy-.09,1.82,2.03,.2,.052,trim);
     box(x-1.575,hy-.085,2.19,3.15,.18,.11,trim);
     box(x-1.10,hy-.105,.76,2.20,.051,.057,slate);
   }
   }else{
     box(-hx-.09,hy-.08,.034,2*hx+.18,.16,.3,wall);
     for(let i=-1;i<=1;i++)box(i*3.15-.98,hy-.09,.34,1.96,.2,.028,0x85b4c7);
   }
   // Low cuts keep the desk plane visible from either side.
   for(const d of [-1,1]){
     box(d*hx-.06,-hy-.06,.033,.12,2*hy,.28,wall);
     box(d*hx-.067,-hy-.06,.315,.134,2*hy,.025,trim);
     if(showWindows)box(d*hx-.055,hy-1.44,.036,.11,1.54,2.27,wall);
   }
   box(-hx-.07,-hy-.07,.033,1.14,.14,.22,wall);
   box(-2.54,-hy-.07,.033,hx+2.6,.14,.22,wall);
   box(-3.65,-hy-.09,.037,1.11,.16,.023,0xbd996c);
   box(-3.7,-hy-.06,.045,.09,.14,.83,0xb7916f);
   box(-2.59,-hy-.06,.045,.09,.14,.83,0xb7916f);
   for(let j=0;j<14;j++){
     const t=(j+.5)*Math.PI/28;
     disc(-3.62+Math.cos(t),-hy+Math.sin(t),.04,.021,.014,0x7e917e,6);
   }
   // Board and cabinet. Positions and furnishings are illustrative.
   if(showBoard){
   box(-hx+.04,.44,.055,.12,2.85,1.83,rail);
   box(-hx+.18,.47,.67,.06,2.79,1.17,0x246261);
   box(-hx+.16,.39,.602,.17,2.98,.068,trim);
   for(let i=0;i<4;i++)box(-hx+.245,.8,1.56-.151*i,.012,.6+.56*Math.sin(i+1),.025,0xaed9d0);
   }
   for(let k=0;k<3;k++){
     box(hx-.54,k*.75+.55,.063,.46,.746,.78,0xb09b80);
     box(hx-.56,k*.75+.56,.12,.035,.73,.675,0xf2d4a3);
     box(hx-.6,k*.75+.8,.63,.048,.24,.038,slate);
   }
   // Tables and chairs with a few layers of contact shadow. No seat is
   // associated with the occupancy total or a person's location.
   for(const x of [-3.18,-1.93,-.63,.63,1.93,3.18]){
     for(const y of [-2.19,-.63,1.08,2.51]){
       const leg=0x7394a2;
       box(x-.55,y-.56,.036,1.10,.965,.004,dark?0x7f9bac:0xd1dde0);
       box(x-.49,y-.5,.041,.994,.83,.005,dark?0x758f9f:0xbfced4);
       for(const i of [-1,1]){
         box(x+.391*i-.02,y-.245,.062,.043,.5,.04,leg);
         box(x+.391*i-.02,y+.045,.068,.044,.05,.65,leg);
       }
       box(x-.49,y-.29,.667,.98,.57,.045,0xbd9064);
       box(x-.494,y-.29,.71,.988,.571,.052,0xffdeab);
       box(x-.185,y-.661,.091,.034,.37,.32,leg);
       box(x+.165,y-.661,.09,.034,.37,.32,leg);
       box(x-.205,y-.705,.409,.41,.365,.069,slate);
       box(x-.205,y-.726,.463,.41,.05,.319,0x5e869e);
       if(Math.round(x*5+y*3)%3===1){
         box(x+.065,y-.176,.77,.312,.242,.023,0x618398);
         box(x+.065,y-.17,.79,.291,.229,.01,trim);
       }
     }
   }
   for(const x of [-4.2,4.04]){
     const y=3;
     disc(x,y,.034,.23,.44,0xdde7e1,18,.29);
     disc(x,y,.48,.24,.015,0x695446);
     for(let j=0;j<7;j++)disc(x+.165*Math.cos(2*j),y+.165*Math.sin(2*j),.47,.139,.34+((j*23)%7)*.079,[0x498e7d,0x207563,0x80b590][j%3],8,.025);
   }
 }
 function dynamic(){
   if(!style||!view)return;
   partitions();
   const {zones,colors,selected,vent}=style;
   const c=vent===3?0x08968c:0xc4a581;
   // Door state is only known for closed and cross ventilation.
   if(vent===1)box(-3.62,-hy-.031,.08,1.08,.07,.712,c);
   if(vent===3)box(-3.655,-hy,.08,.07,1.04,.712,c);
   for(let j=0;j<3;j++){
     const [x,y]=classroom.center(zones[j]),color=colors[j];
     const active=selected===j;
     if(active){
       for(const d of [-1,1]){
         box(x+d*1.52-.028,y-1.838,.049,.056,3.676,.016,color);
         box(x-1.542,y+d*1.82-.026,.049,3.084,.052,.016,color);
       }
     }
     disc(x,y,.05,.183,.035,slate,16);
     disc(x,y,.085,.035,.74,slate,12);
     disc(x,y,.812,.225,.066,0xffffff,24);
     disc(x,y,.875,.186,.119,0x1e3949,24);
     disc(x,y,.992,.195,.052,color,24);
     disc(x,y,1.043,.126,.016,trim,24);
     disc(x,y,1.06,.08,.01,color,16);
   }
 }
 // Do not make the wall facing the viewer opaque in a rear view.
 function changed(v) {
   view=v;
   if(!style)return;
   const pts=style.zones.map((zone,k)=>{
     const [x,y]=classroom.center(zone);
     const point=v.project([x,y,1.075]);
     const ideal=v.project([x,y,1.48]);
     return {k,point,ideal};
   });
   anchors(pts,v.w,v.h);
 }
 const glStage=createStage({
    canvas,host,tags,build:fixed,moving:dynamic,
    active:()=>false,labels:()=>[],posed:changed,lost,
    tap:select,home:{target:[0,.04,.69],span:[12.9,9.16],distance:19,pitch:49,yaw:-12,minPitch:29,panLimit:5,perspective:true}
 });
 if(!glStage)return null;
 const {box,face,disc}=glStage;
 return {
   paint(data,visible){
     style=data;
     if(!visible){glStage.show(false);host.dataset.awake="no";return}
     if(host.dataset.awake!=="yes"){glStage.show(true);host.dataset.awake="yes"}
     glStage.moved();
     glStage.update(style.dark?"night":"day");
   },
   orbit:glStage.orbit
 };
}
