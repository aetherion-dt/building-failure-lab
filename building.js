// Oblique projection of two separated floors. Depth recedes toward the right.
function drawBuilding(run, depth) {
  const point = (x,y,z) => [x+y*depth,365-z-y*.44]
  const green='#91efc3', red='#ff936d', blue='#86cfff'
  let art=''
  function face(vertices,fill,stroke='#557171'){
    art+='<polygon points="'+vertices.map(v=>point(...v).join(',')).join(' ')+'" fill="'+fill+'" stroke="'+stroke+'"/>'
  }
  function box(x,y,z,w,d,h,top,front,side){
    const a=x+w,b=y+d,c=z+h
    face([[x,y,z],[a,y,z],[a,y,c],[x,y,c]],front)
    face([[a,y,z],[a,b,z],[a,b,c],[a,y,c]],side)
    face([[x,y,c],[a,y,c],[a,b,c],[x,b,c]],top)
  }
  function pipe(vertices,color){
    art+='<polyline points="'+vertices.map(v=>point(...v).join(',')).join(' ')+'" stroke="'+color+'" stroke-width="4" stroke-linejoin="round" fill="none" '+(color===red?'stroke-dasharray="7 4"':'')+'/>'
  }
  function label(x,y,value,color,size=16){
    art+='<text x="'+x+'" y="'+y+'" text-anchor="middle" style="fill:'+color+';font-size:'+size+'px">'+value+'</text>'
  }
  const intake=run.offline.has('Intake')?red:green
  pipe([[51,0,314],[51,0,97]],intake)
  label(51,21,'Intake',intake,19)
  label(51,42,intake===red?'OFF':'ON',intake)
  for(const [level,branch] of ['South','North'].entries()){
    const z=level*151+14, y=365-z
    const color=run.offline.has(branch)?red:run.backup===branch?blue:green
    box(110,0,z,450,96,9,'#314849','#597372','#405859')
    pipe([[51,0,z+83],[110,0,z+83],[110,0,z+119],[485,0,z+119]],color)
    art+='<circle cx="51" cy="'+(y-83)+'" r="20" fill="#172527" stroke="'+color+'" stroke-width="3"/>'
    for(let i=0;i<4;i++) art+='<path transform="translate(51 '+(y-83)+') rotate('+90*i+')" d="M0 0 Q-11 -13 0 -15 Q9 -10 0 0" fill="'+color+'"/>'
    art+='<rect x="6" y="'+(y-59)+'" width="89" height="49" rx="8" fill="#152021"/>'
    label(51,y-39,branch,color,19)
    label(51,y-18,color===blue?'SPARE':color===red?'OFF':'ON',color)
    for(let j=0;j<3;j++){
      const room=run.zones[(1-level)*3+j], x=114+j*150
      const tint=room.stopped?red:color
      art+='<g data-room="'+room.name+'">'
      box(x,0,z+9,142,88,59,room.stopped?'#844939':color===blue?'#356284':'#30665b','#17282b','#25383d')
      pipe([[x+71,0,z+119],[x+71,0,z+84]],tint)
      label(x+71,y-43,room.name,tint,23)
      label(x+71,y-20,Math.round(room.ppm)+' ppm','#eef7f6',20)
      art+='</g>'
    }
  }
  document.querySelector('#building').innerHTML=art
}
