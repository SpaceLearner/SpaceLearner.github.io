// A small articulated notebook: linen-bound boards with rounded corners, a
// paper block with visible page edges, an elastic strap and a ribbon marker.
// The caller supplies cover typography and the printed pages used for reading.
import {RoundedBoxGeometry} from './vendor/DeskRoundedBoxGeometry.js';

function canvasTexture(THREE,w,h,draw,color=true){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);if(color)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
// Deterministic noise so the cloth and paper look the same on every load.
function rng(seed){return()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};}

export function createResearchNotebook(THREE,{texture,publicationCount,publicationYears}){
  const group=new THREE.Group();group.name='Research notebook';
  // Book-cloth weave: fine warp/weft threads over a deep ink-blue ground.
  const weave=canvasTexture(THREE,512,512,(g,w,h)=>{
    g.fillStyle='#808080';g.fillRect(0,0,w,h);const r=rng(7);
    for(let y=0;y<h;y+=2){g.fillStyle=`rgba(255,255,255,${.05+r()*.09})`;g.fillRect(0,y,w,1);}
    for(let x=0;x<w;x+=2){g.fillStyle=`rgba(0,0,0,${.05+r()*.1})`;g.fillRect(x,0,1,h);}
    for(let i=0;i<900;i++){g.fillStyle=`rgba(${r()<.5?0:255},${r()<.5?0:255},${r()<.5?0:255},.05)`;g.fillRect(r()*w,r()*h,1+r()*3,1);}
  },false);weave.wrapS=weave.wrapT=THREE.RepeatWrapping;weave.repeat.set(3,2.2);
  const cloth=new THREE.MeshPhysicalMaterial({color:'#213453',roughness:.8,bumpMap:weave,bumpScale:.0011,roughnessMap:weave,sheen:.35,sheenRoughness:.8,sheenColor:new THREE.Color('#6c7a8c')});
  // Page block: stacked sheets read as faint horizontal striations on the edge.
  const edges=canvasTexture(THREE,64,256,(g,w,h)=>{
    g.fillStyle='#e9e2d0';g.fillRect(0,0,w,h);const r=rng(11);
    for(let y=0;y<h;y++){const v=200+r()*30|0;g.fillStyle=`rgba(${v-40},${v-48},${v-70},${.18+r()*.22})`;g.fillRect(0,y,w,1);}
  });
  const paper=new THREE.MeshStandardMaterial({color:'#efe7d4',roughness:.95,map:edges});
  const endpaper=new THREE.MeshStandardMaterial({color:'#e8dfca',roughness:.97});
  const elastic=new THREE.MeshStandardMaterial({color:'#1b1e24',roughness:.72});
  const ribbon=new THREE.MeshStandardMaterial({color:'#a24d2a',roughness:.6,metalness:0});
  function part(geometry,material,x,y,z,parent=group){const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;}
  const board=(w,h,d)=>new RoundedBoxGeometry(w,h,d,3,Math.min(.006,h*.45));

  part(board(.70,.012,.50),cloth,0,-.022,0);
  // Paper block sits slightly inside the boards, as a real binding does.
  part(new RoundedBoxGeometry(.666,.033,.462,2,.004),paper,.004,0,0);
  part(board(.022,.047,.5),cloth,-.343,0,0);
  const cover=new THREE.Group();cover.name='Hinged notebook cover';cover.position.set(-.35,.025,0);group.add(cover);
  part(board(.70,.012,.50),cloth,.35,0,0,cover);
  part(new THREE.BoxGeometry(.663,.001,.46),endpaper,.35,-.0066,0,cover);
  // A single cloth wrap with stamped foil, binding grooves and a sewn border.
  // Keep the foil on the cloth so surface relief and lighting line up at grazing angles.
  const coverMap=texture((c,w,h)=>{
    c.fillStyle='#243a58';c.fillRect(0,0,w,h);
    const roll=c.createLinearGradient(0,0,100,0);
    for(const [t,v] of [[0,'#0b1526'],[.28,'#3b5165'],[.52,'#192942'],[.67,'#10203a'],[.74,'#455878'],[1,'#243a58']])roll.addColorStop(t,v);
    c.fillStyle=roll;c.fillRect(0,0,100,h);
    const random=rng(77);
    for(let i=0;i<w;i++){c.fillStyle='rgba(230,230,255,'+random()*.045+')';c.fillRect(i,0,.9,h);}
    for(let i=0;i<h;i++){c.fillStyle='rgba(8,12,24,'+random()*.15+')';c.fillRect(0,i,w,.9);}
    c.save();c.strokeStyle='#bfad81';c.lineWidth=2;c.setLineDash([7,5]);c.strokeRect(93,21,w-115,h-42);c.restore();
    const foil=c.createLinearGradient(0,0,w,h);
    ['#ad7f47','#ffe3a4','#cfaa6e','#ffdaa2','#ae8347'].forEach((color,i)=>foil.addColorStop(i/4,color));
    c.fillStyle=c.strokeStyle=foil;c.lineWidth=3;
    const mid=w*.465;
    c.save();c.translate(mid,h*.285);c.rotate(-.48);
    for(const [x,y] of [[102,102],[193,44],[49,102]]){
      c.beginPath();c.ellipse(0,0,x,y,0,0,Math.PI*2);c.stroke();
    }
    c.beginPath();c.arc(163,-24,11,0,Math.PI*2);c.fill();c.restore();
    c.textAlign='center';
    c.font='500 91px Georgia, "Songti SC", serif';c.fillText('Research Notes',mid,h*.645,w*.69);
    c.font='500 31px Menlo, monospace';c.fillText(publicationYears,mid,h*.77);
    c.font='500 24px Arial, sans-serif';c.fillText(publicationCount+' PUBLICATIONS',mid,h*.86);
    c.strokeStyle=foil;c.lineWidth=2;c.beginPath();
    for(let i=0;i<4;i++){const y=h*(.21+i*.175);c.moveTo(w*.84,y);c.lineTo(w*.955,y);}
    c.stroke();
  },1120,800);
  coverMap.anisotropy=8;
  const wrap=cloth.clone();wrap.color.set('#ffffff');wrap.map=coverMap;wrap.sheen=.2;
  const label=part(new THREE.PlaneGeometry(.693,.493),wrap,.35,.0061,0,cover);
  label.rotation.x=-Math.PI/2;label.castShadow=false;
  const strap=part(board(.018,.0024,.5),elastic,.62,.0075,0,cover);strap.castShadow=false;
  const brass=new THREE.MeshStandardMaterial({color:'#c49760',metalness:.72,roughness:.32});
  part(board(.026,.004,.038),brass,.62,.0088,.153,cover);
  part(board(.011,.001,.019),elastic,.62,.011,.153,cover).castShadow=false;
  // A stitched binding, staggered index slips, and a ribbon resting on the wood.
  part(board(.007,.004,.46),cloth,-.338,.017,0);
  for(let i=0;i<3;i++){
    const tab=new THREE.MeshStandardMaterial({color:['#bd673c','#5b85a7','#d6af77'][i],roughness:.75});
    part(board(.044,.0018,.059),tab,.347,.011-i*.008,-.125+i*.075);
  }
  const tail=part(new THREE.BoxGeometry(.016,.001,.074),ribbon,.21,-.021,.258);
  tail.rotation.x=.16;
  const ruling=canvasTexture(THREE,768,528,(g,w,h)=>{
    const wash=g.createLinearGradient(0,0,w,0);
    for(const [u,v] of [[0,'#c8b796'],[.08,'#eee1c2'],[.36,'#faf3de'],[1,'#f2e5c7']])wash.addColorStop(u,v);
    g.fillStyle=wash;g.fillRect(0,0,w,h);
    g.fillStyle='#b7bfc1';for(let y=62;y<h-20;y+=29)g.fillRect(18,y,w-36,1);
    g.fillStyle='#c28a78';g.fillRect(61,10,1,h-20);
  });
  // The grain changes surface normals only. Keep the caller's colour artwork,
  // fine rules and text at their original resolution.
  const fibre=canvasTexture(THREE,512,384,(g,w,h)=>{
    const random=rng(124);
    g.fillStyle='#808080';g.fillRect(0,0,w,h);
    for(let i=0;i<15000;i++){
      g.fillStyle=i%2?'rgba(255,255,255,.054)':'rgba(0,0,0,.053)';
      g.fillRect(random()*w,random()*h,1+random()*4,.6+random()*.65);
    }
  },false);
  fibre.wrapS=fibre.wrapT=THREE.RepeatWrapping;fibre.repeat.set(2.3,2.1);
  // Thread passing through the narrow gutter between the board and the page.
  const stitching=canvasTexture(THREE,24,1024,(g,w,h)=>{
    const seam=g.createLinearGradient(0,0,w,0);
    seam.addColorStop(0,'#503d2b');seam.addColorStop(.55,'#9b805e');seam.addColorStop(1,'#d3bf96');
    g.fillStyle=seam;g.fillRect(0,0,w,h);
    for(let y=17;y<h-20;y+=43){
      g.fillStyle='#594730';g.fillRect(7,y-2,9,32);
      g.fillStyle='#e1c89d';g.fillRect(8,y,6,27);
      g.fillStyle='#ffeacc';g.fillRect(9,y,2,25);
    }
  });
  const binding=part(new THREE.PlaneGeometry(.006,.453),new THREE.MeshStandardMaterial({
    map:stitching,roughness:.93,emissive:'#ffedd3',emissiveMap:stitching,emissiveIntensity:.25
  }),-.3293,.01755,0);
  binding.rotation.x=-Math.PI/2;binding.castShadow=binding.receiveShadow=false;

  const width=.661,depth=.46,base=.01685,left=.004-width/2;
  const cols=56,rows=24,stride=cols+1;
  const geometry=new THREE.PlaneGeometry(width,depth,cols,rows);
  const points=geometry.attributes.position;
  const tint=new THREE.BufferAttribute(new Float32Array(points.count*3),3);
  // Rise out of the gutter, then a shallow bow and two uneven, softly curled
  // corners. The page block ends at .0165. All four registration points stay
  // on the original plane to allow a flat fallback at any viewport size.
  const crest=x=>x*Math.exp(1-x);
  function relief(u,v){
    if((u===0||u===1)&&(v===0||v===1))return 0;
    const gutter=.0022*crest(u/.052)*(.85+.6*v*(1-v));
    const bow=.0012*4*u*(1-u)*(.68+.96*v*(1-v)+.08*Math.sin(5.6*u-3.2*v));
    const tip=(1-u)/.067;
    return gutter+bow+.0022*crest(tip+v/.104)+.00135*crest(tip+(1-v)/.084);
  }
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const k=j*stride+i,u=i/cols,v=1-j/rows;
    points.setZ(k,relief(u,v));
    const shade=.32*Math.exp(-u/.028)+.11*Math.exp(-Math.min(1-u,v,1-v)/.018);
    tint.setXYZ(k,1-.63*shade,1-.92*shade,1-1.28*shade);
  }
  geometry.setAttribute('color',tint);geometry.computeVertexNormals();
  // Low, ink-modulated diffuse fill keeps the page readable under the lid and
  // in the night vista. Near-coplanar paper never enters the shadow map.
  const laid=new THREE.MeshStandardMaterial({
    map:ruling,vertexColors:true,roughness:.93,bumpMap:fibre,bumpScale:.00024,
    emissive:'#fff6ea',emissiveMap:ruling,emissiveIntensity:.45
  });
  const liner=part(geometry,laid,.004,base,0);
  liner.name='Research notebook page';liner.rotation.x=-Math.PI/2;liner.scale.z=.30;
  liner.castShadow=liner.receiveShadow=false;

  // Interpolate the actual two triangles of each cell, including the slight
  // flattening under a closed cover. The input is a Three.js UV, not pixels.
  function pagePoint(u,v,out=new THREE.Vector3()){
    const x=THREE.MathUtils.clamp(u,0,1)*cols,y=THREE.MathUtils.clamp(1-v,0,1)*rows;
    const i=Math.min(cols-1,Math.floor(x)),j=Math.min(rows-1,Math.floor(y));
    const a=x-i,b=y-j,k=j*stride+i;
    const z=a+b<=1
      ? (1-a-b)*points.getZ(k)+a*points.getZ(k+1)+b*points.getZ(k+stride)
      : (a+b-1)*points.getZ(k+stride+1)+(1-a)*points.getZ(k+stride)+(1-b)*points.getZ(k+1);
    return liner.localToWorld(out.set((x/cols-.5)*width,(.5-y/rows)*depth,z));
  }

  // Reuse a single low-resolution verso. Viewing the same UVs from behind
  // physically mirrors the faint ink; the printed face is never resampled.
  const ghost=canvasTexture(THREE,768,528,()=>{});
  const reverse=ghost.image.getContext('2d');
  function printThrough(texture){
    const {width:w,height:h}=ghost.image;
    const wash=reverse.createLinearGradient(0,0,w,h);
    wash.addColorStop(0,'#dfcaa4');wash.addColorStop(.4,'#f7ebcf');wash.addColorStop(1,'#efdfc0');
    reverse.fillStyle=wash;reverse.fillRect(0,0,w,h);
    if(texture?.isCanvasTexture&&texture.image){
      reverse.save();reverse.globalAlpha=.115;reverse.globalCompositeOperation='multiply';
      reverse.drawImage(texture.image,0,0,w,h);reverse.restore();
    }
    ghost.needsUpdate=true;
  }
  const face=laid.clone(),back=laid.clone();
  back.side=THREE.BackSide;back.map=back.emissiveMap=ghost;back.emissiveIntensity=.36;
  // A leaf that has passed the spine stays on the inside cover. Keep a
  // separate low-resolution impression so reusing the writing buffers cannot
  // change the ink on the left while the next sheet is still in motion.
  const lastVerso=canvasTexture(THREE,768,528,(c,w,h)=>c.drawImage(ruling.image,0,0,w,h));
  const settledMaterial=back.clone();
  settledMaterial.map=settledMaterial.emissiveMap=lastVerso;
  const stack=part(new THREE.PlaneGeometry(width,depth),settledMaterial,.3085,-.0086,0,cover);
  stack.name='Turned sheets inside the cover';
  stack.rotation.x=-Math.PI/2;
  stack.visible=stack.castShadow=stack.receiveShadow=false;
  // This sheet is flat against the cover. It does not use the moving
  // front's per-vertex shading or its high resolution grid.
  settledMaterial.vertexColors=false;
  function layDown(){
    lastVerso.image.getContext('2d').drawImage(ghost.image,0,0);
    lastVerso.needsUpdate=true;
  }
  const leaf=part(geometry.clone(),face,0,0,0);
  leaf.name='Turning laid-paper leaf';
  const verso=part(leaf.geometry,back,0,0,0,leaf);
  verso.name='Translucent paper reverse';
  for(const mesh of [leaf,verso]){
    mesh.visible=mesh.frustumCulled=mesh.castShadow=mesh.receiveShadow=false;
  }
  const position=leaf.geometry.attributes.position;
  position.setUsage(THREE.DynamicDrawUsage);
  const paperTint=tint.array.slice();
  // Roll the free edge around a moving cylinder. Starting at the anchored
  // spine, rotate each segment (including its relief) by the tangent at its
  // midpoint. This preserves length as the page bends over the gutter.
  const angle=153*Math.PI/180,step=width/cols;
  function curl(t){
    const mid=Math.sin(Math.PI*t),r=.065+.012*mid,arc=r*angle;
    const lift=base+.0007+.006*THREE.MathUtils.smoothstep(t,.48,.77);
    const looseness=1-THREE.MathUtils.smoothstep(t,.55,.95);
    for(let j=0;j<=rows;j++){
      const v=j/rows,edge=width-(width+arc)*t+.064*mid*(v-.5);
      let x=left,y=lift;
      for(let i=0;i<=cols;i++){
        const k=j*stride+i,s=i*step-edge;
        if(i){
          const a=THREE.MathUtils.clamp((s-step*.5)/r,0,angle);
          const dz=(points.getZ(k)-points.getZ(k-1))*looseness;
          const c=Math.cos(a),sn=Math.sin(a);
          x+=step*c-dz*sn;y+=step*sn+dz*c;
        }
        position.setXYZ(k,x,y,(v-.5)*depth);
        // Soft contact directly beneath the rolling edge. This stays attached
        // to the moving paper even when the room shadow maps are frozen.
        const d=(s-r)/.057,shade=1-.36*mid/(1+d*d);
        tint.setXYZ(k,paperTint[3*k]*shade,paperTint[3*k+1]*shade,paperTint[3*k+2]*shade);
      }
    }
    tint.needsUpdate=position.needsUpdate=true;leaf.geometry.computeVertexNormals();
  }
  let turn=null,open=0;
  function setPage(texture){
    if(turn||!texture)return false;
    laid.map=laid.emissiveMap=texture;
    stack.visible=open>.9&&!!texture.userData?.hasPreviousLeaf;
    return true;
  }
  function stop(){
    if(!turn)return;
    const {done,nextTexture,backward}=turn;turn=null;
    if(!backward)layDown();
    leaf.visible=verso.visible=false;
    face.map=face.emissiveMap=ruling;
    tint.array.set(paperTint);tint.needsUpdate=true;
    if(nextTexture)setPage(nextTexture);
    done?.();
  }
  return {group,cover,liner,pagePoint,setPage,stop,get turning(){return !!turn;},
    turn(backward,done,nextTexture){
      stop();
      const moving=backward&&nextTexture?nextTexture:laid.map;
      face.map=face.emissiveMap=moving;printThrough(moving);
      if(nextTexture){
        const hadStack=stack.visible;
        if(!backward)setPage(nextTexture);
        stack.visible=backward?!!nextTexture.userData?.hasPreviousLeaf:hadStack;
      }
      turn={backward,done,nextTexture,last:null,time:0};
      leaf.visible=verso.visible=true;curl(backward?1:0);
    },
    tick(ms){
      if(!turn)return;
      const m=turn;
      if(m.last!==null)m.time+=Math.min(80,Math.max(0,ms-m.last));
      m.last=ms;const t=Math.min(1,m.time/520);
      if(t>=1){stop();return;}
      const eased=t*t*(3-2*t);curl(m.backward?1-eased:eased);
    },
    setOpen(value){
      if(value===open)return;
      open=value;cover.rotation.z=value*angle;
      stack.visible=open>.9&&!!laid.map.userData?.hasPreviousLeaf;
      liner.scale.z=.30+.70*THREE.MathUtils.smoothstep(value,0,.09);
    },
    center(){return group.localToWorld(new THREE.Vector3(-.20,.02,0));}};
}
