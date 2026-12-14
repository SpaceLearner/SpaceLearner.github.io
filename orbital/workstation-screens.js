// Painted directly into the monitor textures. The suite's fillText wrapper
// translates the same source strings as the reading view on language change.
const ink='#0b1427', ivory='#fff5df', copper='#ffad68', ice='#a8d6ff';
const sans='Arial, "PingFang SC", "Microsoft YaHei", sans-serif';
const serif='Georgia, "Times New Roman", serif';
const tau=2*Math.PI;
const directions=['Agent Foundations','Digital Intelligence','Physical Intelligence'];
const works=[
  ['ZeroSearch','Agentic search'],
  ['RynnBrain','Embodied reasoning'],
  ['WorldVLA','World modeling'],
  ['RynnVLA','Robot control']
];
const projectAction=i=>'projects:'+works[i][0].toLowerCase();
const directionAction=i=>'research:'+i;
const topicTop=254,topicStep=71,topicEdge=544,papersTop=486;
const worksTop=111,workStep=117;

// Three.js reports UVs from the lower-left. Keep hit boundaries in the same
// design coordinates as the art, including the gaps between lines of type.
export function screenAction(projects,u,v){
  if(!(u>=0&&u<=1&&v>=0&&v<=1))return '';
  if(projects){
    const y=(1-v)*600;
    return y<worksTop?'projects':projectAction(Math.min(works.length-1,Math.floor((y-worksTop)/workStep)));
  }
  const x=u*1024,y=(1-v)*576;
  if(x<topicEdge){
    if(y>=papersTop)return 'papers';
    const row=Math.floor((y-topicTop)/topicStep);
    if(row>=0&&row<directions.length)return directionAction(row);
  }
  return 'about';
}

function line(c,color,width,...points){
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function disc(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
}
function ring(c,rx,ry,color,width,tilt=0){
  c.beginPath();c.ellipse(0,0,rx,ry,tilt,0,tau);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function label(c,text,x,y,font,color,width){
  c.font=font;c.fillStyle=color;c.fillText(text,x,y,width);
}

function focus(c,top,width,height){
  const selection=c.createLinearGradient(16,0,width,0);
  selection.addColorStop(0,'#284f85');selection.addColorStop(1,'#1f3960');
  c.fillStyle=selection;c.fillRect(16,top,width-32,height);
  line(c,copper,6,20,top+4,20,top+height-4);
}

// A common masthead identifies the two displays from the seated viewpoint.
function masthead(c,projects,w,hover){
  const active=hover===(projects?'projects':'about');
  if(active)focus(c,9,w,90);
  c.save();c.translate(72,55);c.rotate(-.5);
  ring(c,19,19,ivory,3);ring(c,33,9,ice,3);
  disc(c,23,-6,6,copper);c.restore();
  label(c,'JG',121,71,'bold 45px '+serif,ivory,74);
  line(c,'#6881a1',2,210,72,225,36);
  if(projects){
    label(c,'Selected projects',253,74,'bold 54px '+sans,ivory,565);
  }else{
    label(c,'General-purpose agents',251,67,'bold 35px '+sans,ice,511);
    label(c,'About',814,66,'bold 34px '+sans,ivory,110);
  }
  const arrow=active?ivory:copper;
  line(c,arrow,6,w-78,71,w-46,39);
  line(c,arrow,6,w-76,39,w-46,39,w-46,69);
  line(c,'#4a6386',2,43,107,w-43,107);
  line(c,copper,4,43,107,104,107);
}

function globe(c){
  // The meridians and latitude rings share the globe's tilted axis. Orthographic
  // projection lets us describe each visible half-meridian with one ellipse.
  const r=143;
  const face=c.createRadialGradient(-88,-91,6,-50,-60,224);
  face.addColorStop(0,'#70bbff');face.addColorStop(.35,'#305ec9');
  face.addColorStop(.72,'#192f73');face.addColorStop(1,'#0a152e');
  disc(c,0,0,r,face);
  c.save();c.rotate(.31);
  c.beginPath();c.arc(0,0,r,0,tau);c.clip();
  c.beginPath();
  for(let i=-5;i<=5;i++){
    const x=Math.sin(i*tau/24);
    c.moveTo(0,-r);
    if(i===0)c.lineTo(0,r);
    else c.ellipse(0,0,r*Math.abs(x),r,0,-tau/4,tau/4,i<0);
    const y=r*x,half=r*Math.cos(i*tau/24);
    c.moveTo(-half,y);c.lineTo(half,y);
  }
  c.lineWidth=2;c.strokeStyle='rgba(175,222,255,.52)';c.stroke();
  c.restore();
  ring(c,r,r,'#8bc7ff',2.8);
}

function track(c,rx,ry,tilt,angle,color,front){
  c.save();c.rotate(tilt);
  const a=front?0:Math.PI;
  c.beginPath();c.ellipse(0,0,rx,ry,0,a,a+Math.PI);
  c.strokeStyle=front?color:'#6588be';c.lineWidth=front?3.5:2;c.stroke();
  if((Math.sin(angle)>=0)===front){
    // A tapered arc suggests direction even when motion is paused. Draw the
    // far half first so the globe naturally occults the satellite and trail.
    const x=rx*Math.cos(angle),y=ry*Math.sin(angle);
    for(let i=0;i<5;i++){
      c.globalAlpha=1-i*.19;
      c.beginPath();c.ellipse(0,0,rx,ry,0,angle-(i+1)*.095,angle-i*.095);
      c.strokeStyle=color;c.lineWidth=8-i;c.stroke();
    }
    c.globalAlpha=.23;disc(c,x,y,24,color);
    c.globalAlpha=1;disc(c,x,y,12,ink);disc(c,x,y,10,color);disc(c,x,y,4,ivory);
  }
  c.restore();
}

function orrery(c,tick){
  c.save();c.translate(752,340);
  ring(c,182,182,'#385b93',2);
  c.beginPath();
  for(let i=0;i<48;i++){
    const a=tau*i/48,r=i%4?189:197;
    c.moveTo(182*Math.cos(a),182*Math.sin(a));c.lineTo(r*Math.cos(a),r*Math.sin(a));
  }
  c.strokeStyle='#7397c9';c.lineWidth=2;c.stroke();
  // At 800 ms per tick the points advance about 2–3 seated-view pixels.
  // Their phases are opposed so at least one marker is always in view.
  const phase=.49+(tick%192)*tau/192;
  for(const front of [false,true]){
    if(front)globe(c);
    track(c,238,94,.506,phase-Math.PI,ice,front);
    track(c,255,71,-.506,phase,copper,front);
  }
  c.restore();
}

function profile(c,tick,count,hover){
  orrery(c,tick);
  label(c,'Jiayan Guo',43,211,'91px '+serif,ivory,460);
  disc(c,57+Math.min(c.measureText('Jiayan Guo').width,460),202,9,copper);
  for(let i=0;i<directions.length;i++){
    const top=topicTop+i*topicStep,y=top+52;
    if(hover===directionAction(i))focus(c,top+3,topicEdge,topicStep-6);
    label(c,'0'+(i+1),48,y-2,'bold 30px '+sans,copper,45);
    label(c,directions[i],114,y,'bold 40px '+sans,ivory,410);
  }
  line(c,'#405b81',2,45,papersTop,506,papersTop);
  if(Number.isInteger(count)&&count>0){
    if(hover==='papers')focus(c,papersTop+6,topicEdge,68);
    for(let i=0;i<3;i++)line(c,ice,4,50+i*8,515,50+i*8,537);
    line(c,ice,4,74,515,82,537);
    label(c,count+(count===1?' paper':' papers'),105,537,'bold 31px '+sans,ice,395);
  }
}

// Large individual marks distinguish the four projects at the smaller panel's
// native 16:10 aspect. Search, spatial grounding, future frames, gripper.
function projectMark(c,index){
  if(index===0){
    c.translate(-5,-5);ring(c,23,23,copper,6);disc(c,0,0,7,ivory);
    line(c,copper,7,17,17,35,35);
  }else if(index===1){
    line(c,ice,5,0,-33,30,-16,30,16,0,33,-30,16,-30,-16,0,-33);
    line(c,ice,5,-30,-16,0,1,30,-16);line(c,ice,5,0,1,0,33);disc(c,0,1,7,copper);
  }else if(index===2){
    for(let i=0;i<3;i++){
      c.strokeStyle=['#5678bd','#78a8ed',ice][i];c.lineWidth=5;
      c.fillStyle=ink;c.fillRect(-36+i*11,-29+i*9,50,41);c.strokeRect(-36+i*11,-29+i*9,50,41);
    }
    disc(c,11,10,7,copper);
  }else{
    line(c,ice,7,0,-34,0,-15);
    line(c,ice,7,-18,26,-30,9,-17,-15,17,-15,30,9,18,26);
    disc(c,0,16,9,copper);
  }
}

function catalogue(c,hover){
  works.forEach(([name,field],i)=>{
    const top=worksTop+i*workStep,y=top+59;
    const active=hover===projectAction(i);
    if(active)focus(c,top+6,960,workStep-12);
    c.save();c.translate(83,y);projectMark(c,i);c.restore();
    label(c,name,154,y+21,'bold 62px '+sans,ivory,390);
    c.textAlign='right';
    label(c,field,917,y+13,'36px '+sans,active?ivory:ice,340);
    c.textAlign='left';
    if(i<works.length-1)line(c,'#405b81',2,43,y+58,917,y+58);
  });
}

export function drawWorkstationScreen(c,w,h,{projects=false,liveTick=0,paperCount,hover=''}={}){
  const width=projects?960:1024,height=projects?600:576;
  c.save();c.scale(w/width,h/height);
  c.lineJoin='round';c.lineCap='round';c.textAlign='left';c.textBaseline='alphabetic';
  const background=c.createRadialGradient(738,302,20,738,302,735);
  background.addColorStop(0,projects?'#182b4c':'#1d3764');
  background.addColorStop(.5,'#101f3c');background.addColorStop(1,ink);
  c.fillStyle=background;c.fillRect(0,0,width,height);
  masthead(c,projects,width,hover);
  if(projects)catalogue(c,hover);else profile(c,liveTick,paperCount,hover);
  c.restore();
}
