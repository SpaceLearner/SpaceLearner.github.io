// Marginal drawings in a 250 × 210 sketchbook frame. Ink texture comes from
// short bowed strokes and occasional retracing. Never clear the page below.
export function sketch(ctx, index, x, y, width) {
  const ink='#193d68', red='#b34b32', paper='#f9f1df', tau=Math.PI*2;
  let seed=713+index*401;
  const noise=()=>((seed=seed*16807%2147483647)/2147483647-.5);
  const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const path=(...v)=>Array.from({length:v.length/2},(_,i)=>[v[i*2],v[i*2+1]]);
  const sample=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
  function arc(cx,cy,rx,ry,angle=0,start=0,end=tau) {
    const ca=Math.cos(angle),sa=Math.sin(angle);
    return sample(Math.max(8,Math.ceil(Math.max(rx,ry)*Math.abs(end-start)/3)),t=>{
      const a=start+(end-start)*t,u=rx*Math.cos(a),v=ry*Math.sin(a);
      return [cx+ca*u-sa*v,cy+sa*u+ca*v];
    });
  }
  function curve(...coords) {
    const [a,b,c,d]=path(...coords);
    return sample(32,t=>mix(mix(mix(a,b,t),mix(b,c,t),t),mix(mix(b,c,t),mix(c,d,t),t),t));
  }
  function fill(p,col=paper,alpha=1) {
    ctx.globalAlpha=alpha;ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(...p[0]);
    for(let i=1;i<p.length;i++)ctx.lineTo(...p[i]);
    ctx.fill();
  }
  function draw(p,weight=1,opacity=.87,col=ink) {
    for(let pass=0;pass<(weight>1.36 ? 2 : 1);pass++) {
      const s=pass?1.65:.68,dx=pass?noise()*3.5:0,dy=pass?noise()*3.5:0;
      ctx.strokeStyle=col;ctx.globalAlpha=pass?opacity*.40:opacity;
      ctx.lineWidth=(pass?.68:weight*.91)*(1+noise()*.23);
      ctx.beginPath();ctx.moveTo(p[0][0]+noise()*s+dx,p[0][1]+noise()*s+dy);
      for(let i=1;i<p.length;i++) {
        const [u,v]=p[i-1],a=p[i][0]-u,b=p[i][1]-v;
        const len=Math.hypot(a,b),n=Math.ceil(len/6),bend=noise()*Math.min(.038,2.2/len);
        for(let j=1;j<=n;j++){
          const t=j/n,k=4*t*(1-t)*bend;
          ctx.lineTo(u+a*t-b*k+noise()*s+dx,v+b*t+a*k+noise()*s+dy);
        }
      }
      ctx.stroke();
    }
  }
  const line=(a,b,...style)=>draw([a,b],...style);
  function outline(p,weight=1.5,tint=0,col=ink) {
    fill(p);if(tint)fill(p,col,tint);
    draw([...p,p[0]],weight,.91,col);
  }
  function hatch(a,b,c,d,n,alpha=.48,col=ink) {
    for(let i=0;i<n;i++) {
      const t=(i+.5+noise()*.28)/n;
      line(mix(a,b,t),mix(c,d,t+noise()*.035),.68+noise()*.41,alpha+noise()*.19,col);
    }
  }
  function dash(p,col=red,alpha=.8) {
    ctx.setLineDash([5.1,4.8]);draw(p,1.05,alpha,col);ctx.setLineDash([]);
  }
  function stars(list) {
    for(const [u,v,r] of list) {
      if(r<1.4){fill(arc(u,v,r,r),ink,.72);continue;}
      line([u-r,v+.8],[u+r,v-.8],1.02,.8);
      line([u-.8,v-r*1.36],[u+.8,v+r*1.36],1.23,.83);
      if(r>4)line([u-2.4,v-2.5],[u+2,v+2],.77,.68);
    }
  }
  // Longitude contours and short hatching strokes stop at the planet's limb.
  function world(u,v,r) {
    const p=(a,b)=>[u+a*r,v+b*r];
    outline(arc(u,v,r,r),1.52,.025);
    draw(arc(u-.5,v-.6,r+2,r+1.5,0,2.62,5.1),.76,.58);
    draw(arc(u+.6,v+.2,r+1.4,r+1.6,0,.06,1.8),.9,.64);
    draw(arc(u,v,r,.25*r,-.36,0,Math.PI),.76,.37);
    draw(arc(u,v,r,.52*r,-.36,Math.PI,tau),.69,.36);
    function shore(coords) {
      const coast=path(...coords).map(([a,b])=>p(a,b)),points=[coast[0]];
      for(let i=1;i<coast.length;i++) {
        const mid=mix(coast[i-1],coast[i],.43);
        points.push([mid[0]+noise()*r*.064,mid[1]+noise()*r*.064],coast[i]);
      }
      draw(points,1.12,.79);
    }
    shore([-.96,-.22,-.76,-.21,-.67,-.39,-.57,-.32,-.46,-.48,-.29,-.49,-.24,-.67,-.48,-.66,-.39,-.79,-.62,-.77]);
    shore([-.92,-.14,-.71,-.03,-.59,.15,-.37,.12,-.27,.21,-.13,.16,.07,.26,-.09,.52,-.23,.53,-.3,.74,-.25,.9,-.43,.75,-.51,.49,-.65,.41,-.6,.21]);
    shore([-.05,-.94,.08,-.77,.28,-.8,.29,-.62,.16,-.45,.41,-.38,.17,-.2,.15,.02,.37,.05,.51,.29,.63,.09,.68,-.22,.85,-.38]);
    for(let i=0;i<r*.57;i++){
      const a=-1.5+i/(r*.57)*3;
      const h=Math.cos(a),k=Math.sin(a);
      const q=f=>p(.8*h*f-.6*k,.6*h*f+.8*k);
      line(q(1),q(.49+noise()*.19),.78,.6+noise()*.25);
    }
    draw(arc(u,v,r*.50,r,.64,-1.37,1.45),.87,.59);
  }
  // Perspective grid in the local coordinates of a solar panel.
  function solarWing([a,b,c,d],cols,rows) {
    const point=(s,t)=>mix(mix(a,b,s),mix(d,c,s),t);
    outline([a,b,c,d],1.58,.06);
    const edge=[point(.04,.09),point(.96,.09),point(.96,.91),point(.04,.91)];
    fill(edge,ink,.09);draw([...edge,edge[0]],.95);
    for(let i=1;i<cols;i++) {
      const s=.04+i/cols*.92;
      line(point(s,.06),point(s,.94),i*2===cols?1.66:.93,.82);
    }
    for(let j=1;j<rows;j++){
      const t=.09+j/rows*.82;
      line(point(.03,t),point(.97,t),.98,.8);
    }
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++) {
      if(noise()>.30)continue;
      const s=.04+i/cols*.92,t=.09+j/rows*.82;
      for(const k of [.31,.64])line(point(s+.92*k/cols,t+.05/rows),
        point(s+.92*(k-.22)/cols,t+.74/rows),.72,.43);
    }
    draw([point(0,1.065),point(1,1.065),point(1.014,.09)],1.09,.7);
  }

  function satellite() {
    stars([[30,50,5],[53,75,1.3],[70,23,2.6],[43,31,.9],[182,23,3],
      [210,112,4],[233,127,1.2],[126,177,3.4],[104,196,.9],[39,172,2],[89,42,.86]]);
    world(194,161,30);
    dash(curve(61,190,70,118,150,77,236,88));
    draw(curve(62,192,69,145,93,114,144,97),.74,.46);
    draw(curve(131,198,165,197,215,178,234,150),.91,.64);
    draw(curve(158,195,178,191,199,182,208,176),.71,.4);
    // Couplers and the two articulated photovoltaic wings.
    outline(path(69,106,161,62,172,71,82,119),1.28,.14);
    line([74,110],[167,66],1.7);
    solarWing(path(9,118,68,90,91,114,31,145),7,4);
    solarWing(path(155,55,215,26,240,47,178,78),7,4);
    for(const [u,v] of [[92,104],[157,70]]) {
      outline(arc(u,v,4.4,6.8,-.59),1.31,.15);
      draw(arc(u+1,v,2.5,4.8,-.59),1,.82,red);
    }
    // Thruster bell and the flight computer's stepped case.
    outline(path(111,117,130,114,145,139,121,149),1.49,.14);
    hatch([113,120],[126,119],[123,147],[139,141],7);
    outline(arc(133,144,13,4.8,-.4),1.42,.22);
    fill(arc(133,144,9.6,2.7,-.4),ink,.68);
    draw(arc(131,139,13,4.8,-.4,0,Math.PI),1.54,.92,red);
    draw(path(161,88,175,93,183,88),1.25);
    line([148,74],[144,35],1.52);
    fill(arc(144,35,2,2),red);
    const l=[92,78],f=[121,99],r=[162,79],b=[133,60];
    outline([l,b,r,f],1.43,.025);
    draw(path(99,78,133,64,156,79,121,95,99,78),1,.62);
    outline([l,f,[124,135],[94,113]],1.69,.13);
    outline([f,r,[165,114],[124,135]],1.69,.035);
    hatch([94,82],[119,101],[96,111],[121,131],12,.54);
    hatch([98,84],[117,99],[95,91],[119,111],10,.35);
    draw(path(94,105,123,126,164,106),1.34);
    draw(path(95,109,123,130,164,110),.82);
    draw(path(126,101,127,119,159,102,158,85,126,101),1.05);
    for(let i=0;i<4;i++)line([130,103+i*3],[138,99+i*3],1,.79);
    outline(arc(150,99,5.1,6.8,.36),1.25,.1);
    fill(arc(150,99,3.1,4.4,.36),red,.85);
    for(const [u,v] of [[128,124],[141,117],[158,109],[104,78],[144,79]])fill(arc(u,v,1,1.1),ink);
    // Articulated dish with feed struts. The rib strokes follow its curvature.
    outline(path(114,58,124,57,129,77,118,80),1.45,.16);
    draw(arc(123,76,10,4.8,-.19,0,Math.PI),1.34);
    const bowl=curve(91,52,101,75,138,68,137,34);
    outline(bowl,1.48,.06);
    for(let i=2;i<=16;i++)line(mix([92,53],[136,36],i/20),bowl[Math.round(i*1.6)],.8,.55);
    outline(arc(114,43,24.8,9.3,-.37),1.72,.035);
    draw(arc(114,43,22,7.2,-.37,.2,4.2),.87,.7);
    draw(path(94,51,106,22,136,35),1.03);
    line([106,22],[117,50],1.33);
    outline(arc(106,22,3.7,2.6,-.3),1.18,.36,red);
    draw(path(119,84,125,88,137,82),1.55,.9,red);
    draw(path(153,162,168,169,181,170),.71,.54);
    draw(curve(33,148,80,122,151,93,174,71),.66,.29);
    line([86,77],[135,55],.78,.32);
    line([118,86],[125,144],.68,.26);
    draw(arc(114,42,27,12,-.39,2.54,5.38),.78,.45);
    hatch([126,127],[152,115],[127,133],[153,121],13,.36);
    for(let j=0;j<3;j++)line([130+j*4,154-j],[133+j*4,162-j*2],.94,.56);
    line([15,121],[70,95],.73,.30);
    line([168,71],[236,33],.76,.44);
  }

  function evidence() {
    const lens=(r,a=0,b=tau)=>arc(98,83,r,r*.96,-.4,a,b);
    const nodes=path(19,87,30,137,73,173,132,162,188,78,220,111,211,45,161,25);
    for(const [i,j] of [[0,1],[1,2],[1,3],[2,3],[3,4],[4,5],[4,6],[6,7],[7,0]])
      line(nodes[i],nodes[j],.9,.44);
    for(const [u,v] of nodes)outline(arc(u,v,2.8,2.8),1.05,.17);
    dash(curve(31,183,70,144,151,129,234,74),red,.47);
    // Ferrules laid across the taper of a turned handle.
    const grip=(s,t)=>[142+s*.76-t*.65,119+s*.65+t*.76];
    const collar=(s0,s1,r,tint,tone=ink)=>{
      outline([grip(s0,-r),grip(s1,-r),grip(s1,r),grip(s0,r)],1.55,tint,tone);
    };
    collar(0,27,7,.07);
    collar(19,94,11,.12);
    outline(arc(...grip(94,0),5.4,11,.70),1.63,.25);
    hatch(grip(26,1),grip(88,1),grip(29,10),grip(92,10),24,.64);
    for(const t of [-8,-4,5,6.8])line(grip(26,t),grip(89,t+.9),.81,.64);
    collar(18,25,12,.19,red);
    collar(86,90,11,.18);
    line(grip(12,-8),grip(12,8),1.06);
    outline(arc(101,87,64,61.44,-.4),1.57,.11);
    for(let i=0;i<23;i++) {
      const a=.36+i*.09;
      line(lens(63,a,a+.01)[0],arc(101,87,64,61.44,-.4,a-.085,a)[0],.89,.72);
    }
    outline(lens(64),1.92,.06);
    outline(lens(57.5),1.64);
    draw(lens(60,3.17,5.95),.91,.54);
    draw(lens(54.7,.63,2.9),.93,.48);
    draw(lens(68.5,3.08,4.92),.83,.53);
    draw(lens(48,3.97,4.73),2,.40);
    draw(lens(44.6,4,4.49),.86,.44);
    const graph=path(61,77,85,58,99,88,126,55,141,84,119,115,83,120,66,101,110,39);
    for(const [i,j] of [[0,1],[1,2],[1,3],[2,3],[2,4],[2,5],[2,6],[2,7],[5,6],[3,4],[4,5],[1,8],[3,8],[0,7],[6,7]])
      line(graph[i],graph[j],1.32,.68);
    draw(path(...graph[0],...graph[2],...graph[3],...graph[5]),1.9,.95,red);
    for(let i=0;i<graph.length;i++) {
      const [u,v]=graph[i],r=i===2?7:i===3?5.7:3.8;
      const color=[0,2,3,5].includes(i)?red:ink;
      outline(arc(u,v,r,r),1.5,.11,color);
      fill(arc(u-.2,v+.6,r*.56,r*.5),color,.75);
    }
    draw(arc(99,88,12,11,.24,.43,5.9),.9,.68,red);
    draw(lens(66.5,1.35,3.21),.79,.59);
    draw(lens(69,5.13,6.24),.72,.39);
    line(grip(13,-14),grip(86,-13),.67,.43);
    for(let i=0;i<4;i++)line([54+2*i,63+4*i],[69+i*3,47+2*i],.89,.32);
  }

  function embodiment() {
    // Quick graphite-like contact strokes under the mount and suspended load.
    hatch([21,182],[105,175],[39,191],[120,185],24,.36);
    hatch([146,183],[189,177],[163,189],[207,181],13,.24);
    draw(path(15,185,85,181,132,182),.85,.42);
    dash(curve(191,52,233,65,235,122,207,158),red,.73);
    outline([...arc(71,170,40,12,0,0,Math.PI),...arc(71,161,36,10,0,Math.PI,tau)],1.56,.085);
    hatch([33,164],[96,165],[34,173],[98,179],27,.5);
    outline(arc(71,161,36,10),1.42,.13);
    outline(path(46,159,54,131,88,128,96,160),1.58,.05);
    draw(arc(71,157,25,7,0,0,Math.PI),1.22);
    draw(arc(71,153,24,6,0,0,Math.PI),1.61,.93,red);
    // Exposed cable loom on the back of the two links.
    draw(curve(53,145,45,111,7,73,43,49),2.8,.86);
    draw(curve(50,146,38,105,2,68,41,47),1.04,.84);
    draw(curve(45,55,70,21,111,8,136,37),1.85);
    draw(curve(46,49,72,19,110,4,135,31),.78);
    function link(a,b,r,s) {
      const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const at=(t,m)=>{
        const p=mix(a,b,t),d=m*(r*(1-t)+s*t)/len;
        return [p[0]-(b[1]-a[1])*d,p[1]+(b[0]-a[0])*d];
      };
      outline([at(0,-1),at(1,-1),at(1.1,0),at(1,1),at(0,1)],1.72,.035);
      hatch(at(.11,.45),at(.82,.45),at(.21,.95),at(.93,.95),20,.62);
      line(at(.14,.39),at(.89,.39),1.3);
      line(at(.2,-.67),at(.81,-.67),.84,.6);
      for(const t of [.68,.75,.82])line(at(t,-.52),at(t,-.08),1.42,.68);
    }
    function joint(u,v,r){
      outline(arc(u-4,v-2,r,r),1.62,.2);
      outline(arc(u,v,r,r),1.61,.025);
      outline(arc(u+1,v,r*.68,r*.70),1.4,.19);
      for(let i=-4;i<=4;i++) {
        const q=i*r*.135,k=Math.sqrt((r*.61)**2-q*q);
        line([u+1+q,v-k],[u+1+q,v+k],.94,.66);
      }
      outline(arc(u+1,v,r*.33,r*.33),1.3,.1);
      draw(arc(u,v,r*.86,r*.86,0,.46,1.92),1.69,.97,red);
      draw(arc(u-.5,v,r+2.1,r+1.7,0,1.33,4.49),.81,.53);
    }
    link([68,131],[48,65],17,14);
    link([47,67],[128,37],16,12);
    link([130,38],[175,73],11,8);
    joint(69,131,18);joint(48,64,17);joint(128,37,14);joint(175,74,11);
    outline(path(166,82,183,82,185,97,164,97),1.52,.16);
    for(const k of [86,90,94])line([166,k],[184,k],1.21);
    outline(path(145,96,204,95,208,101,206,109,146,110,142,104),1.65,.05);
    line([145,104],[206,103],1.2);
    // A translucent rust-coloured cube between the two contact pads.
    outline(path(157,132,177,123,195,133,175,143),1.51,.04,red);
    outline(path(157,132,175,143,175,165,157,154),1.47,.10,red);
    outline(path(175,143,195,133,195,155,175,165),1.51,.17,red);
    hatch([177,144],[193,136],[177,163],[193,153],8,.55,red);
    for(const side of [-1,1]){
      const f=(r,h)=>[176+side*r,h];
      outline([f(17,109),f(29,109),f(33,127),f(26,149),f(20,149),
        f(20,135),f(24,126)],1.67,.10);
      line(f(24,110),f(29,127),.94);
      line(f(29,127),f(24,142),1.19);
      line(f(20,136),f(20,148),2.55);
      fill(arc(...f(25,114),1.5,1.5),ink);
    }
  }

  function horizon() {
    stars([[24,56,4],[43,33,1.25],[87,22,2.6],[109,15,.88],[210,137,4.6],
      [232,165,1.2],[159,171,3],[179,159,.9],[166,117,1.2],[111,59,2.6]]);
    dash(arc(82,134,82,23,-.54,2.73,6.27),ink,.54);
    world(81,135,53);
    draw(arc(82,134,82,23,-.54,-.19,3.41),1.16,.86,red);
    draw(arc(82,134,85,25,-.54,.69,2.57),.75,.64,red);
    draw(arc(81,135,57,56,0,3.05,4.78),.83,.55);
    dash(curve(23,112,65,49,151,47,196,66),red,.74);
    // A distant station. Four pairs of folded wings flank its pressure hull.
    const p=(a,b)=>[172+a*.97-b*.24,65+a*.24+b*.97];
    const box=(a,b,w,h)=>[p(a,b),p(a+w,b),p(a+w,b+h),p(a,b+h)];
    outline(box(-58,-3,116,6),1.26,.12);
    for(let i=-56;i<55;i+=6)line(p(i,-3),p(i+5,3),.88);
    for(const side of [-1,1])for(const j of [29,46]){
      const a=side*j;
      line(p(a,-33),p(a,36),1.63);
      solarWing(box(a-5,-36,11,30),2,5);
      solarWing(box(a-5,6,11,31),2,5);
    }
    outline(box(-8,-19,16,47),1.43,.05);
    outline(box(-18,-8,36,17),1.52,.04);
    for(const a of [-15,-10,9,14])line(p(a,-8),p(a,9),1.38);
    for(const b of [-14,13,17,25])line(p(-8,b),p(8,b),1.31);
    hatch(p(-17,3),p(16,3),p(-14,8),p(18,8),14);
    outline(arc(...p(0,2),6.4,6.1),1.29,.1);
    fill(arc(...p(0,2),3.3,3.1),ink,.79);
    line(p(-7,-17),p(-7,-37),1.3);
    line(p(4,29),p(4,40),1.12);
    draw(arc(...p(2,-22),9,6,.49,-.12,3.22),1.63);
    line(p(-6,-26),p(11,-22),1.14);
    draw(arc(76,132,68,66,.05,.86,1.69),.77,.49);
    draw(arc(81,135,59,58,0,2.6,3.7),.75,.47);
    line(p(-65,0),p(67,0),.7,.4);
    line(p(-3,-30),p(2,48),.7,.4);
  }

  ctx.save();
  try {
    ctx.translate(x,y);ctx.scale(width/250,width/250);
    ctx.lineCap=ctx.lineJoin='round';ctx.setLineDash([]);
    [satellite,evidence,embodiment,horizon][index]?.();
  } finally {
    ctx.restore();
  }
}
