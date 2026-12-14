// Art-directed celestial field, not an astronomical catalogue or a sky photograph.
// Fixed directions, mixed magnitudes and a faint dusty band; no animated twinkle.
// Tone mapping runs once in both direct Earth rendering and the HDR transit path.
export function createStarField(THREE) {
  const sky=new THREE.Group();sky.name='Distant layered star field';
  const pole=new THREE.Vector3(.48,.86,.14).normalize();
  const axis=new THREE.Vector3().crossVectors(pole,new THREE.Vector3(0,0,1)).normalize();
  const other=new THREE.Vector3().crossVectors(pole,axis).normalize();
  const band=new THREE.Mesh(new THREE.SphereGeometry(480,64,32),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,depthTest:true,toneMapped:true,
    uniforms:{pole:{value:pole}},
    vertexShader:`varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec3 direction;uniform vec3 pole;
      float hash(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
      float cloud(vec3 p){return noise(p)*.57+noise(p*2.17+3.1)*.28+noise(p*4.83+1.7)*.15;}
      void main(){
        vec3 d=normalize(direction);float latitude=dot(d,pole);
        // Keep deep space dark. Only rays near the galactic plane need the
        // two noise octaves at different scales and the broken dust lane.
        vec3 color=vec3(.0018,.003,.006);
        if(abs(latitude)<.46){
          float structure=cloud(d*5.7);
          float detail=cloud(d*32.+structure*1.36);
          float mid=latitude+(structure-.5)*.106;
          float offset=mid+.029+(detail-.5)*.037;
          float lane=exp(-offset*offset*1120.);
          float broad=exp(-mid*mid*36.);
          float spine=exp(-mid*mid*127.);
          float density=(.18+.82*structure)*(.27+.95*detail)*(1.-lane*.79);
          vec3 disk=mix(vec3(.014,.031,.062),vec3(.05,.041,.036),smoothstep(.43,.86,structure));
          color+=broad*density*disk;
          color+=spine*density*smoothstep(.36,.86,detail)*vec3(.024,.029,.043);
        }
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  // Draw after solid cabin surfaces and the planet for early depth rejection.
  // Transparent stars and the window glass remain in the later blending pass.
  band.name='Faint galactic dust band';band.renderOrder=20;band.userData.skyBackground=true;sky.add(band);

  let seed=7937;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const positions=[],colors=[],sizes=[];
  const direction=new THREE.Vector3();
  function star(belt,minSize,maxSize,minLight,maxLight){
    if(belt){
      const longitude=random()*Math.PI*2;
      const normal=Math.sqrt(-2*Math.log(Math.max(random(),1e-6)))*Math.cos(random()*Math.PI*2);
      const latitude=normal*(.075+.045*Math.sin(longitude*3+1)**2);
      direction.copy(axis).multiplyScalar(Math.cos(longitude)*Math.cos(latitude));
      direction.addScaledVector(other,Math.sin(longitude)*Math.cos(latitude));direction.addScaledVector(pole,Math.sin(latitude));
    }else{
      const y=random()*2-1,longitude=random()*Math.PI*2,r=Math.sqrt(1-y*y);
      direction.set(Math.cos(longitude)*r,y,Math.sin(longitude)*r);
    }
    positions.push(direction.x*450,direction.y*450,direction.z*450);
    const light=minLight+(maxLight-minLight)*Math.pow(random(),1.7),temperature=random();
    // Blue-white through neutral to a few warmer stellar giants.
    const cool=Math.max(0,1-temperature*2),warm=Math.max(0,temperature*2-1);
    colors.push(light*(1-.41*cool),light*(1-.15*cool-.26*warm),light*(1-.55*warm));
    sizes.push(minSize+(maxSize-minSize)*random());
  }
  for(let i=0;i<3400;i++)star(false,.72,1.26,.075,.27);
  for(let i=0;i<770;i++)star(false,1.05,1.95,.22,.55);
  for(let i=0;i<105;i++)star(false,1.9,2.8,.65,1.18);
  for(let i=0;i<20;i++)star(false,3.1,3.9,1.1,1.5);
  for(let i=0;i<3800;i++)star(true,.63,1.18,.048,.18);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute('size',new THREE.Float32BufferAttribute(sizes,1));
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending,toneMapped:true,
    uniforms:{pixelRatio:{value:1}},
    vertexShader:`
      attribute vec3 color;attribute float size;uniform float pixelRatio;
      varying vec3 light;varying float energy;varying float halo;
      void main(){
        light=color;
        float diameter=size*pixelRatio;
        float footprint=max(diameter,1.24);
        energy=diameter*diameter/(footprint*footprint);
        halo=smoothstep(1.5,3.55,size);
        gl_PointSize=footprint*4.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 light;varying float energy;varying float halo;
      void main(){
        vec2 q=(gl_PointCoord-.5)*4.;
        float r2=dot(q,q);
        float core=exp(-r2*5.4);
        float wings=halo*(.113*exp(-r2*1.05)+.038*exp(-r2*.65));
        float weight=(core+wings)*(1.-smoothstep(2.25,4.,r2));
        gl_FragColor=vec4(light,min(1.,weight*energy));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
    }`
  });
  const points=new THREE.Points(geometry,material);points.name='Fixed stars with varied apparent magnitudes';sky.add(points);
  // Match the active render target, including downsampled HDR transit frames
  // and devices whose drawing buffer is capped below their display density.
  const viewport=new THREE.Vector2();
  points.onBeforeRender=renderer=>{
    const target=renderer.getRenderTarget();
    material.uniforms.pixelRatio.value=target
      ?target.height/Math.max(1,renderer.getSize(viewport).y)
      :renderer.getPixelRatio();
  };
  sky.userData.starCount=sizes.length;
  return {group:sky,update(camera){sky.position.copy(camera.position);}};
}
