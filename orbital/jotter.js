import {RoundedBoxGeometry} from './vendor/DeskRoundedBoxGeometry.js';

// Dimensions are in room coordinates. The ruled page is a separate mesh so
// a projected editor and the ink on the desk share the same four corners.
export function createJotter(THREE,{compact=false,deskTop}){
  const group=new THREE.Group();
  group.name='Leather writing pad';group.position.set(-2.49,deskTop,-1.088);group.rotation.y=-.11;
  const batches=new Map();
  function solid(geometry,color,x,y,z,metal=false,rotation=0){
    geometry.rotateX(rotation);geometry.translate(x,y,z);
    const g=geometry.index?geometry.toNonIndexed():geometry;
    if(!batches.has(metal))batches.set(metal,[]);
    batches.get(metal).push({g,color:new THREE.Color(color)});
    if(g!==geometry)geometry.dispose();
  }
  const box=(w,h,d,r,color,x,y,z,metal=false)=>solid(new RoundedBoxGeometry(w,h,d,1,r),color,x,y,z,metal);
  const brass='#d9ab66',navy='#172c42';
  box(.390,.018,.490,.008,navy,0,.009,0);

  // Slightly staggered cream fore-edges, held under a leather head strip.
  const layers=compact?3:6;
  for(let i=0;i<layers;i++){
    const h=.018/layers;
    box(.296,h,.424,.0008,i===layers-1?'#f8f0dc':i%2?'#decba8':'#ede2c9',
      -.026+.0006*(i%2),.018+h*(i+.5),.005+.0007*(i%3));
  }
  box(.303,.012,.036,.004,navy,-.026,.035,-.204);
  for(const x of [-.155,.103])solid(new THREE.CylinderGeometry(.005,.0055,.002,16),brass,x,.041,-.204,true);

  // A slim retractable pen sits on the leather margin, clear of the page.
  const pen=(z,length,back,front,color,metal=true)=>{
    solid(new THREE.CylinderGeometry(front,back,length,compact?12:24),color,.153,.031,z,metal,Math.PI/2);
  };
  pen(-.169,.018,.007,.007,brass);
  pen(-.110,.106,.0128,.0128,navy,false);
  pen(-.160,.005,.013,.013,brass);
  pen(-.056,.005,.013,.013,brass);
  pen(.027,.162,.0115,.011,brass);
  pen(.123,.031,.0112,.010,navy,false);
  pen(.150,.025,.010,.0022,brass);
  pen(.164,.004,.0022,.001,'#414550');
  box(.005,.005,.019,.0016,brass,.153,.045,-.145,true);
  box(.005,.003,.087,.0014,brass,.153,.047,-.108,true);
  for(const [metal,parts] of batches){
    const total=parts.reduce((n,{g})=>n+g.attributes.position.count,0);
    const merged=new THREE.BufferGeometry();
    const points=new Float32Array(total*3),normals=new Float32Array(total*3),colors=new Float32Array(total*3);
    let offset=0;
    for(const {g,color} of parts){
      points.set(g.attributes.position.array,offset);normals.set(g.attributes.normal.array,offset);
      for(let i=0;i<g.attributes.position.count;i++,offset+=3)color.toArray(colors,offset);
      g.dispose();
    }
    for(const [name,values]of Object.entries({position:points,normal:normals,color:colors})){
      merged.setAttribute(name,new THREE.BufferAttribute(values,3));
    }
    const mesh=new THREE.Mesh(merged,new THREE.MeshStandardMaterial({
      vertexColors:true,metalness:metal ? .68 : .015,roughness:metal ? .30 : .72
    }));
    mesh.name=metal?'Brass pen and studs':'Leather case and paper edges';
    mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  }
  function canvas(w,h){
    const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d');
  }
  function plane(name,ctx,w,d,x,y,z,shadow=false){
    const map=new THREE.CanvasTexture(ctx.canvas);
    map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=compact?4:8;
    const material=shadow?new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}):
      new THREE.MeshStandardMaterial({map,roughness:.78});
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,d),material);
    mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y,z);mesh.name=name;
    mesh.receiveShadow=!shadow;group.add(mesh);return mesh;
  }
  function rounded(ctx,x,y,w,h,r){
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);
  }
  // Low-frequency contact is visible even on devices using small shadow maps.
  const shadow=canvas(160,192);
  shadow.fillStyle='rgba(32,16,7,.10)';
  for(let i=0;i<9;i++){rounded(shadow,11-i,10-i,138+2*i,172+2*i,5+i);shadow.fill();}
  plane('Jotter contact',shadow,.448,.556,0,.0009,0,true);

  const hide=canvas(compact?375:750,compact?475:950);
  if(!compact)hide.scale(2,2);
  hide.fillStyle=navy;hide.fillRect(0,0,375,475);
  let seed=139;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<5200;i++){
    hide.fillStyle=i%2?'rgba(0,0,0,.16)':'rgba(215,233,255,.07)';
    hide.fillRect(random()*375,random()*475,1.5,.8);
  }
  hide.strokeStyle='#0c1c2d';hide.lineWidth=3;
  rounded(hide,6,6,363,463,10);hide.stroke();
  hide.strokeStyle='#baaa8f';hide.lineWidth=1.1;hide.setLineDash([4,3]);
  hide.stroke();
  hide.fillStyle='rgba(0,0,0,.10)';
  for(let i=0;i<5;i++){
    rounded(hide,13-i,32-i,298+2*i,425+2*i,5);hide.fill();
    rounded(hide,333-i,73-i,19+i*2,322+2*i,9);hide.fill();
  }
  plane('Stitched navy leather',hide,.375,.475,0,.0185,0);

  const width=compact?400:800,height=width*1.4;
  const paper=canvas(width,height),ink=canvas(width,height);
  paper.fillStyle='#f8f0dc';paper.fillRect(0,0,width,height);
  const rows=12,step=height*.073,first=height*.097;
  paper.fillStyle='#b9c5c3';
  for(let i=0;i<rows;i++)paper.fillRect(width*.055,first+step*i,width*.89,height*.0017);
  const surface=plane('Writing surface',ink,.282,.395,-.026,.0366,.014);
  let current;
  function setText(text){
    const value=String(text??'').slice(0,4096).replace(/\r\n?/g,'\n');
    if(value===current)return;
    current=value;
    ink.drawImage(paper.canvas,0,0);ink.fillStyle='#173253';
    ink.font='italic '+height*.041+'px "Bradley Hand","Kaiti SC",KaiTi,cursive';
    const lines=[''];
    for(const char of value){
      const last=lines.length-1;
      if(char==='\n')lines.push('');
      else if(ink.measureText(lines[last]+char).width>width*.875)lines.push(char);
      else lines[last]+=char;
      if(lines.length>rows)break;
    }
    for(let i=0;i<rows&&i<lines.length;i++){
      if(lines[i])ink.fillText(lines[i],width*.063,first+i*step-height*.006);
    }
    surface.material.map.needsUpdate=true;
  }
  setText('');
  return {group,surface,setText};
}
