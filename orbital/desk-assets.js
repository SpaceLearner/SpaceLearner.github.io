import {createKeyboard} from './desk-inputs.js?v=249e94c8bd3c7a17';
import {createCoffeeMug} from './coffee-mug.js?v=9664f71aa660cad0';
import {createResearchArm} from './research-arm.js?v=92c97df6c97729ef';
import { RoundedBoxGeometry } from './vendor/DeskRoundedBoxGeometry.js';

/** Original desktop models. Metres, +Y up, +Z toward the seated viewer.
 * Each group has its origin at tabletop contact. Do not squash individual axes.
 * Optional maps: {monitor: THREE.Texture, terminal: THREE.Texture}.
 * Screen records include local position, dimensions, and the actual mesh.
 */
export function createDeskAssets(THREE, maps = {}) {
  const standard = (color, roughness, metalness = 0, more = {}) =>
    new THREE.MeshPhysicalMaterial({color, roughness, metalness, ...more});
  const materials = {
    aluminum: standard('#b2a690', .30, .88),
    edge: standard('#cfc2a6', .22, .92),
    graphite: standard('#2b2824', .57, 0),
    abs: standard('#1c1a17', .62, 0),
    rubber: standard('#111516', .91),
    gasket: standard('#080c0e', .77),
    whiteKey: standard('#d6cdb9', .55, 0),
    greyKey: standard('#5a534a', .60, 0),
    ceramic: standard('#c9c5b7', .29, 0, {clearcoat:.42, clearcoatRoughness:.18, ior:1.48}),
    unglazed: standard('#a7a08c', .88),
    coffee: standard('#22140c', .20, 0, {clearcoat:.46, clearcoatRoughness:.15}),
    robotPaint: standard('#c9c1b0', .42, .06, {clearcoat:.18, clearcoatRoughness:.36}),
    robotAccent: standard('#a3845a', .36, .86),
    hardware: standard('#a3845a', .28, .92),
    recess: standard('#090c0e', .82)
  };
  // Fine roughness only: fabrication texture should never read as large scratches.
  function surfaceTexture(brushed=false) {
    // 256px with value noise and no short integer period, so the grain no longer
    // tiles into a visible grid; brushing adds long, slightly wavering strokes.
    const n=256,data=new Uint8Array(n*n*4);
    const hash=(x,y)=>{let h=Math.imul(x*374761393+y*668265263,1274126177);h^=h>>>13;return ((h>>>0)%1024)/1023;};
    const smooth=(x,y,cell)=>{const gx=x/cell,gy=y/cell,ix=Math.floor(gx),iy=Math.floor(gy),fx=gx-ix,fy=gy-iy,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),w=n/cell;
      const v=(a,b)=>hash(((a%w)+w)%w,((b%w)+w)%w);return (v(ix,iy)*(1-sx)+v(ix+1,iy)*sx)*(1-sy)+(v(ix,iy+1)*(1-sx)+v(ix+1,iy+1)*sx)*sy;};
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=(y*n+x)*4,grain=hash(x,y)*.45+smooth(x,y,8)*.35+smooth(x,y,32)*.2;
      const stroke=brushed?(hash(0,y)*.7+smooth(x,y*8,64)*.3-.5)*22:0;
      const v=Math.max(0,Math.min(255,Math.round(214+grain*34+stroke)));
      data.set([v,v,v,255],i);
    }
    const t=new THREE.DataTexture(data,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.repeat.set(brushed?1.5:3,3);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;
  }
  const fineGrain=surfaceTexture(),brushing=surfaceTexture(true);
  for(const name of ['abs','graphite','whiteKey','greyKey','robotPaint'])materials[name].roughnessMap=fineGrain;
  for(const name of ['aluminum','edge','hardware'])materials[name].roughnessMap=brushing;
  const cache = new Map();
  const V = p => new THREE.Vector3(...p);
  function geo(key, make) { if(!cache.has(key)) cache.set(key, make()); return cache.get(key); }
  function part(parent, geometry, material, position=[0,0,0], name='') {
    const m = new THREE.Mesh(geometry, material); m.position.set(...position);
    m.castShadow=true; m.receiveShadow=true; m.name=name; parent.add(m); return m;
  }
  function rb(p,w,h,d,r,mat,pos,name='',segments=2) {
    r=Math.min(r,w*.49,h*.49,d*.49);
    return part(p,geo(`r:${w}:${h}:${d}:${r}:${segments}`,()=>new RoundedBoxGeometry(w,h,d,segments,r)),mat,pos,name);
  }
  function cyl(p,rt,rb,h,mat,pos,name='',n=32) {
    return part(p,geo(`c:${rt}:${rb}:${h}:${n}`,()=>new THREE.CylinderGeometry(rt,rb,h,n)),mat,pos,name);
  }
  function torus(p,r,t,mat,pos,axis='y',name='') {
    const m=part(p,geo(`t:${r}:${t}`,()=>new THREE.TorusGeometry(r,t,6,40)),mat,pos,name);
    if(axis==='y')m.rotation.x=Math.PI/2; if(axis==='x')m.rotation.y=Math.PI/2; return m;
  }
  function tube(p,points,r,mat,name='',steps=24,radialSegments=8) {
    return part(p,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(V)),steps,r,radialSegments,false),mat,[0,0,0],name);
  }
  function beam(p,a,b,w,d,r,mat,name) {
    const start=V(a),end=V(b);const m=rb(p,w,start.distanceTo(end),d,r,mat,[0,0,0],name);
    m.position.copy(start).add(end).multiplyScalar(.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),end.sub(start).normalize());return m;
  }
  function screw(p,x,y,z,r=.0022,axis='z',face=1) {
    const s=cyl(p,r,r,.0011,materials.hardware,[x,y,z],'Socket-head fastener',12);
    if(axis==='z')s.rotation.x=Math.PI/2;if(axis==='x')s.rotation.z=Math.PI/2;
    const inset=cyl(p,r*.42,r*.42,.0012,materials.recess,[x+(axis==='x'?face*.0006:0),y+(axis==='y'?face*.0006:0),z+(axis==='z'?face*.0006:0)],'Hex socket',6);
    if(axis==='z')inset.rotation.x=Math.PI/2;if(axis==='x')inset.rotation.z=Math.PI/2;
  }
  function group(name){ const g=new THREE.Group();g.name=name;g.userData.units='metres';g.userData.contactOrigin=true;return g; }

  // A thin enclosure can have generous plan-view corners without a swollen edge.
  function enclosure(p,w,h,d,r,mat,pos,name) {
    const bevel=Math.min(.002,d*.27),x=w/2-bevel,y=h/2-bevel,rr=r-bevel;
    const s=new THREE.Shape();s.moveTo(-x+rr,-y);s.lineTo(x-rr,-y);
    s.quadraticCurveTo(x,-y,x,-y+rr);s.lineTo(x,y-rr);s.quadraticCurveTo(x,y,x-rr,y);
    s.lineTo(-x+rr,y);s.quadraticCurveTo(-x,y,-x,y-rr);s.lineTo(-x,-y+rr);s.quadraticCurveTo(-x,-y,-x+rr,-y);
    const g=new THREE.ExtrudeGeometry(s,{depth:d-2*bevel,steps:1,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:6});
    g.translate(0,0,-d/2+bevel);return part(p,g,mat,pos,name);
  }

  const satin=standard('#c7c3b8',.35,.63,{roughnessMap:brushing});
  const polished=standard('#e4d5b9',.21,.73,{roughnessMap:brushing});
  const slate=standard('#41474b',.41,.46,{roughnessMap:brushing});
  const indicator=standard('#91cabb',.32,.1,{emissive:'#95f6dc',emissiveIntensity:.8});

  // Keep the glass on the LCD itself so a ray always finds the original UVs.
  function panelGlass(map) {
    if(!map)return standard('#0d1619',.32,0);
    const glass=standard('#a7a7a7',.32,0,{map,emissive:'#ffffff',emissiveMap:map,
      emissiveIntensity:.65,clearcoat:.12,clearcoatRoughness:.27,specularIntensity:.28});
    glass.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        #ifdef USE_MAP
          float facing = 1.0 - saturate(dot(normal, geometryViewDir));
          float skylight = smoothstep(.48, .95, vMapUv.y - .23*vMapUv.x + .05*geometryViewDir.x);
          outgoingLight += vec3(.72, .88, 1.) * (.006*skylight + .015*facing);
        #endif
        #include <opaque_fragment>
      `);
    };
    return glass;
  }

  // The stacked plates share a clipped footprint, with a reveal below the cap.
  function plate(g,w,d,y,h,cut,b,material,name) {
    const x=w/2-b,z=d/2-b;
    const contour=new THREE.Shape();
    contour.moveTo(-x+cut,-z);contour.lineTo(x-cut,-z);contour.lineTo(x,-z+cut);
    contour.lineTo(x,z-cut);contour.lineTo(x-cut,z);contour.lineTo(-x+cut,z);
    contour.lineTo(-x,z-cut);contour.lineTo(-x,-z+cut);contour.closePath();
    const geometry=new THREE.ExtrudeGeometry(contour,{depth:h-2*b,bevelThickness:b,bevelSize:b,bevelSegments:1});
    geometry.rotateX(-Math.PI/2);
    part(g,geometry,material,[0,y+b,-.026],name);
  }

  function stand(g,w,d,mountY) {
    const cut=d*.13,seatZ=-.026-d*.15;
    for(const sign of [-1,1])for(const z of [-d*.3,d*.3])
      rb(g,.025,.0035,.017,.0014,materials.rubber,[sign*w*.36,.00175,z-.026],'Non-slip foot',1);
    plate(g,w-.007,d-.007,.0035,.0035,cut,.0008,slate,'Foot undercut');
    plate(g,w,d,.007,.009,cut,.0025,satin,'Machined counterweight');
    plate(g,w-.004,d-.004,.016,.0022,cut,.0008,polished,'Diamond-cut rim');
    plate(g,w-.013,d-.013,.0182,.0018,cut,.0006,slate,'Inset top plate');
    const pivotZ=-.052,shaft=w*.29+.02;
    rb(g,shaft-.008,.058,.024,.005,satin,[0,mountY+.012,-.036],'Rear tilt bracket');
    cyl(g,.013,.013,shaft,slate,[0,mountY,pivotZ],'Tilt pivot').rotation.z=Math.PI/2;
    for(const sign of [-1,1]){
      const x=sign*w*.18,post=w*.072+.004;
      rb(g,post+.013,.006,.037,.002,materials.gasket,[x,.022,seatZ],'Post seat',1);
      rb(g,post+.009,.008,.033,.003,satin,[x,.028,seatZ],'Milled collar',1);
      beam(g,[x,.029,seatZ],[sign*w*.095,mountY,pivotZ],post,.021,.003,satin,'Splayed support');
      cyl(g,.010,.010,.002,polished,[sign*(shaft/2+.001),mountY,pivotZ],'Pivot cap').rotation.z=Math.PI/2;
      screw(g,sign*(shaft/2+.002),mountY,pivotZ,.003,'x',sign);
    }
    tube(g,[[0,mountY-.014,-.043],[0,mountY*.57,-.06],[.009,.036,-.071],
      [.02,.025,-.026-d*.51],[.035,.006,-.033-d*.5]],.0028,materials.rubber,'Display power cable');
  }

  // All fixed hardware is local to one display. Keep only one draw per finish.
  function batchHardware(g,screen) {
    const batches=new Map();
    for(const mesh of g.children){
      if(mesh===screen)continue;
      if(!batches.has(mesh.material))batches.set(mesh.material,[]);
      batches.get(mesh.material).push(mesh);
    }
    for(const [material,pieces] of batches){
      if(pieces.length<2)continue;
      const geometries=pieces.map(mesh=>{
        mesh.updateMatrix();
        const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
        return geo.applyMatrix4(mesh.matrix);
      });
      const merged=new THREE.BufferGeometry();
      for(const key of ['position','normal','uv']){
        const attrs=geometries.map(geo=>geo.getAttribute(key));
        const data=new Float32Array(attrs.reduce((n,a)=>n+a.array.length,0));
        let offset=0;
        for(const a of attrs){data.set(a.array,offset);offset+=a.array.length;}
        merged.setAttribute(key,new THREE.BufferAttribute(data,attrs[0].itemSize));
      }
      g.remove(...pieces);
      part(g,merged,material,[0,0,0],pieces[0].name).userData.sourceNames=pieces.map(m=>m.name);
      for(const geo of geometries)geo.dispose();
    }
  }

  function display(name,width,screenWidth,screenHeight,height,centerY,baseW,baseD,map) {
    const g=group(name),bodyH=screenHeight+.026,faceZ=.0165;
    enclosure(g,width,bodyH,.025,.011,satin,[0,centerY,-.003],'Anodized rear housing');
    enclosure(g,width-.0006,bodyH-.0006,.0035,.0107,polished,[0,centerY,.01115],'Polished perimeter');
    enclosure(g,width-.005,bodyH-.005,.003,.0085,slate,[0,centerY,.0142],'Graphite front bezel');
    // Back cover bulges only around electronics; outer edge stays thin.
    rb(g,width*.73,bodyH*.62,.012,.005,materials.graphite,[0,centerY-.012,-.019],'Rear electronics cover');
    const screenY=centerY+.0045;
    enclosure(g,screenWidth+.006,screenHeight+.006,.0014,.003,materials.gasket,[0,screenY,.0156],'Display perimeter gasket');
    // Split at the midline so the triangle seam does not cross the central targets.
    const screen=part(g,new THREE.PlaneGeometry(screenWidth,screenHeight,2,1),panelGlass(map),[0,screenY,faceZ],'LCD image surface');
    screen.castShadow=false;screen.receiveShadow=false;
    stand(g,baseW,baseD,centerY-.052);
    // Recessed lower rear vents and two actual port wells.
    const ventCount=width>.5?19:11;
    const slot=geo('vent',()=>new THREE.BoxGeometry(.002,.014,.0012));
    for(let i=0;i<ventCount;i++)part(g,slot,materials.recess,[(i-(ventCount-1)/2)*.008,centerY-bodyH*.26-.012,-.0253],'Rear vent slot');
    for(const x of [-.025,.018])rb(g,.024,.007,.002,.0008,materials.recess,[x,centerY-bodyH*.39,-.0159],'Recessed display input',1);
    for(const x of [-width*.34,width*.34])screw(g,x,centerY-bodyH*.39,-.0158,.0018,'z',-1);
    const chin=centerY-bodyH*.5+.0085,ledX=width/2-.035;
    rb(g,.025,.005,.0015,.0007,materials.gasket,[ledX,chin,.0159],'Status aperture',1);
    rb(g,.012,.0028,.001,.00045,indicator,[ledX+.004,chin,.0166],'Power indicator',1);
    for(let i=0;i<3;i++)rb(g,.013,.0026,.001,.00045,materials.gasket,[-ledX+i*.017,chin,.0159],'Speaker grille',1);
    batchHardware(g,screen);
    g.userData.screen={width:screenWidth,height:screenHeight,position:[0,screenY,faceZ],rotation:[0,0,0]};
    return {group:g,screen:{...g.userData.screen,mesh:screen},height};
  }
  const main=display('Main research monitor',.80,.776,.4365,.52,.28875,.292,.185,maps.monitor);
  const secondary=display('Secondary project monitor',.38,.357,.223125,.30,.17544,.162,.133,maps.terminal);
  const monitor=main.group,terminal=secondary.group;

  const keyboard=createKeyboard(THREE,materials);

  const mug=createCoffeeMug(THREE);

  const robot=createResearchArm(THREE,materials);

  const result={monitor,terminal,keyboard,mug,robot,monitorScreen:main.screen,terminalScreen:secondary.screen,materials};
  // Convenient contact/size metadata, also useful for automated geometry checks.
  for(const obj of [monitor,terminal,keyboard,mug,robot]){
    obj.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(obj),size=bb.getSize(new THREE.Vector3());
    obj.userData.bounds={min:bb.min.toArray(),max:bb.max.toArray(),size:size.toArray()};
  }
  return result;
}
