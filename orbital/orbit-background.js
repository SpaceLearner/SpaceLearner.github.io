// Earth imagery: NASA/GSFC, Reto Stockli, NASA Earth Observatory.
// Exact URLs and processing are recorded in ./textures/orbit-sources.json.
// Orbit composition is independent of the cabin and of the camera's flight path.
// The Earth is a depth-tested world-space sphere, never a camera-facing backdrop.
import {createStarField} from './star-field.js?v=b9bd3244c419b016';
import {createDistantStation} from './distant-station.js?v=7b2dc2527788d5f2';
import {createGargantua} from './gargantua.js?v=0872165e20334530';
import {sampleOrbitalMotion,createOrbitalMotionClock} from './orbital-motion.js?v=743ef3180e115eb3';
// A clock-synced visual day, not an astronomical ephemeris. UTC milliseconds
// avoid timezone/DST changes; the existing orientation is the midnight datum.
export function earthRotationAt(timestamp=Date.now()) {
  const day=86400000;
  return ((timestamp%day)+day)%day/day*Math.PI*2;
}
export function createOrbitalBackground(THREE, surface, clouds, lights) {
  const group=new THREE.Group();group.name='Orbital sky and Earth';
  // Both destinations share one world-space focal point. Their silhouettes,
  // sizes and motion stay independent, while arrival preserves the sightline.
  // Keep a strip of sky between the upper limb and the window frame in the
  // seated view. The outpost still has a clear track left of the planet.
  const radius=21.6,center=new THREE.Vector3(21,17,-125);
  const sunDirection=new THREE.Vector3(-.95,.18,-.25).normalize();
  surface.repeat.set(1,1);surface.wrapS=THREE.RepeatWrapping;surface.wrapT=THREE.ClampToEdgeWrapping;
  surface.colorSpace=THREE.SRGBColorSpace;
  clouds.repeat.set(1,1);clouds.wrapS=THREE.RepeatWrapping;clouds.wrapT=THREE.ClampToEdgeWrapping;
  clouds.colorSpace=THREE.NoColorSpace;
  if(lights){lights.repeat.set(1,1);lights.wrapS=THREE.RepeatWrapping;lights.wrapT=THREE.ClampToEdgeWrapping;lights.colorSpace=THREE.NoColorSpace;}
  const material=new THREE.ShaderMaterial({
    uniforms:{surface:{value:surface},clouds:{value:clouds},lights:{value:lights||null},hasLights:{value:lights?1:0},cloudDrift:{value:0},sunDirection:{value:sunDirection}},
    vertexShader:`
      varying vec2 vUv;varying vec3 vNormalW;varying vec3 vWorldP;varying vec3 vEastW;varying vec3 vNorthW;
      void main(){
        vUv=uv;vNormalW=normalize(mat3(modelMatrix)*normal);
        vec3 east=normalize(vec3(position.z,0.,-position.x)+vec3(.00001,0.,0.));
        vEastW=normalize(mat3(modelMatrix)*east);vNorthW=normalize(mat3(modelMatrix)*cross(normal,east));
        vec4 p=modelMatrix*vec4(position,1.);vWorldP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D surface;uniform sampler2D clouds;uniform sampler2D lights;uniform float hasLights;uniform float cloudDrift;uniform vec3 sunDirection;
      varying vec2 vUv;varying vec3 vNormalW;varying vec3 vWorldP;varying vec3 vEastW;varying vec3 vNorthW;
      void main(){
        vec3 n=normalize(vNormalW),viewDir=normalize(cameraPosition-vWorldP);
        vec3 east=normalize(vEastW),north=normalize(vNorthW);
        float mu=dot(n,sunDirection),viewMu=clamp(dot(n,viewDir),0.,1.);
        float day=smoothstep(-.055,.15,mu),direct=pow(max(mu,0.),.84);
        float dusk=1.-smoothstep(-.015,.32,mu);
        vec3 solarTint=mix(vec3(1.04,1.,.96),vec3(1.28,.71,.42),dusk);
        vec3 albedo=texture2D(surface,vUv).rgb;
        // Estimate deep water on linear RGB before grading the Blue Marble
        // map. Bright ice, desert and shallow coastal shelves keep their color.
        float water=smoothstep(.008,.046,albedo.b-max(albedo.r,albedo.g))
                   *(1.-smoothstep(.18,.35,albedo.b));
        albedo=mix(vec3(dot(albedo,vec3(.2126,.7152,.0722))),albedo,.94);
        albedo+=water*vec3(.001,.022,.041);
        // A thin cloud layer: tangent-plane projection follows the actual sun
        // direction and tilted Earth, rather than a constant texture offset.
        // This is a bounded visual approximation, not atmospheric simulation.
        float latitudeScale=max(sin(vUv.y*3.141593),.18);
        vec2 metric=vec2(6.283185*latitudeScale,3.141593);
        vec2 sunTangent=vec2(dot(sunDirection,east),dot(sunDirection,north));
        vec2 shadowStep=clamp(sunTangent/metric*(.0015/max(mu,.12)),vec2(-.012),vec2(.012));
        vec2 cloudUv=vUv+vec2(cloudDrift,0.);
        vec2 viewStep=vec2(dot(viewDir,east),dot(viewDir,north))/metric*(.0015/max(viewMu,.09));
        float shadow=texture2D(clouds,cloudUv+shadowStep).r;
        float shade=1.-smoothstep(.12,.81,shadow)*.45*day;
        vec3 ground=albedo*(vec3(.002,.005,.014)+day*shade*(vec3(.024,.041,.075)+solarTint*direct));
        vec2 raisedUv=cloudUv+viewStep;
        float cloud=texture2D(clouds,raisedUv).r;
        float dx=texture2D(clouds,raisedUv+vec2(.0007,0.)).r-cloud;
        float dy=texture2D(clouds,raisedUv+vec2(0.,.0014)).r-cloud;
        vec3 cloudNormal=normalize(n-east*dx*1.1-north*dy*1.1);
        float cloudMu=max(dot(cloudNormal,sunDirection),0.);
        // The raised cloud tops still catch the setting sun over dark ground.
        float cloudDay=smoothstep(-.095,.115,mu);
        float sunset=1.-smoothstep(.0,.126,abs(mu+.006));
        vec3 cloudLight=vec3(.0026,.0062,.015)
                       +cloudDay*(vec3(.05,.083,.13)+solarTint*pow(cloudMu,.78))
                       +vec3(.122,.04,.008)*sunset;
        float coverage=smoothstep(.064,.87,cloud)*.97;
        vec3 light=mix(ground,cloudLight,coverage);
        // A tight ocean highlight with a longer, low-energy roughness lobe.
        vec3 halfV=normalize(sunDirection+viewDir);
        float h=clamp(dot(n,halfV),0.,1.);
        float spec=pow(h,185.)*1.65+pow(h,32.)*.15;
        float fresnel=.02+.98*pow(1.-clamp(dot(halfV,viewDir),0.,1.),5.);
        light+=vec3(1.,.87,.71)*spec*fresnel*water*day*(1.-coverage)*shade*10.;
        // City lights on the night side, faded through the terminator and dimmed under cloud.
        float night=1.-smoothstep(-.18,.04,mu);
        float city=hasLights>.5?texture2D(lights,vUv).r:0.;
        // The low end of the lights map includes sensor background. Remove
        // that pedestal before bringing out individual amber city clusters.
        float emission=pow(max(city-.14,0.),1.55);
        light+=vec3(1.,.55,.19)*emission*night*(1.-coverage*.71)*.68;
        // Approximate the extra path through air toward the horizon. Bound
        // optical depth near grazing angles instead of dividing by zero.
        float column=max(inversesqrt(viewMu*viewMu+.014)-.993,0.);
        float haze=1.-exp(-.19*column);
        float rim=pow(1.-viewMu,6.);
        float sunlit=smoothstep(-.095,.27,mu);
        light*=1.-.39*haze;
        light+=sunlit*(vec3(.011,.077,.224)*haze+vec3(.078,.308,.637)*rim);
        light+=vec3(.46,.187,.042)*rim*sunset;
        light+=night*vec3(.0014,.0037,.009)*(.65+.35*haze);
        gl_FragColor=vec4(light,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const planet=new THREE.Mesh(new THREE.SphereGeometry(radius,192,128),material);
  planet.name='Earth at orbital scale';planet.position.copy(center);planet.rotation.set(-.72,5.2,-.14);
  const earthOrientation=planet.quaternion.clone(),earthAxis=new THREE.Vector3(0,1,0),earthSpin=new THREE.Quaternion();
  function setEarthTime(timestamp=Date.now()) {
    // Spin the ground about its fixed, tilted axis. Cloud advection has its own
    // UV offset; sunlight and the atmospheric limb stay in world space.
    planet.quaternion.copy(earthOrientation).multiply(earthSpin.setFromAxisAngle(earthAxis,earthRotationAt(timestamp)));
  }
  setEarthTime();
  planet.userData.safetySphere={radius};group.add(planet);
  // The outer shell bounds the optical falloff, not the thickness of a
  // uniformly glowing sphere. Its inner edge meets the surface term above.
  const airScale=1.043;
  const atmosphere=new THREE.ShaderMaterial({
    transparent:true,side:THREE.BackSide,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:true,
    uniforms:{sunDirection:{value:sunDirection},airScale:{value:airScale}},
    vertexShader:`varying vec3 vRay;varying vec3 vNormalW;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        vNormalW=mat3(modelMatrix)*normal;
        vRay=p.xyz-cameraPosition;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`uniform vec3 sunDirection;uniform float airScale;
      varying vec3 vRay;varying vec3 vNormalW;
      void main(){
        // Project the ray onto the tangent plane. This gives the minimum
        // altitude, and a solar angle at the limb rather than the back face.
        vec3 ray=normalize(vRay),n=normalize(vNormalW);
        vec3 tangent=n-ray*dot(ray,n);
        float impact=max(length(tangent),.0001);
        float height=max(impact*airScale-1.,0.);
        float mu=dot(tangent/impact,sunDirection);
        float day=smoothstep(-.095,.27,mu);
        float twilight=1.-smoothstep(.0,.13,abs(mu+.006));
        float depth=.71*exp(-233.*height)+.29*exp(-62.*height);
        depth*=1.-smoothstep(.024,airScale-1.,height);
        vec3 color=vec3(.084,.362,.857)*day+vec3(.5,.17,.04)*twilight;
        gl_FragColor=vec4(color,depth*.9);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const airRadius=radius*airScale;
  const air=new THREE.Mesh(new THREE.SphereGeometry(airRadius,192,128),atmosphere);
  air.name='Thin sunlit atmospheric limb';air.position.copy(center);air.userData.safetySphere={radius:airRadius};group.add(air);
  const stars=createStarField(THREE);group.add(stars.group);
  const station=createDistantStation(THREE);group.add(station);
  const gargantua=createGargantua(THREE,center);group.add(gargantua.volume);
  const clock=createOrbitalMotionClock(),stationPosition=station.position.clone(),stationOrientation=station.quaternion.clone();
  const driftRotation=new THREE.Euler(),driftQuaternion=new THREE.Quaternion();
  function setMotion(seconds){
    const motion=sampleOrbitalMotion(seconds);
    station.position.set(stationPosition.x+motion.stationOffset[0],stationPosition.y+motion.stationOffset[1],stationPosition.z+motion.stationOffset[2]);
    driftRotation.set(...motion.stationRotation);
    station.quaternion.copy(stationOrientation).multiply(driftQuaternion.setFromEuler(driftRotation));
    stars.group.rotation.set(...motion.starRotation);
    material.uniforms.cloudDrift.value=motion.cloudDrift;
    station.userData.setBlink?.(seconds);
    gargantua.setMotion(motion.diskPhase);
  }
  setMotion(0);
  let vista='earth';
  function setVista(value){
    vista=value==='gargantua'?'gargantua':'earth';
    planet.visible=air.visible=vista==='earth';gargantua.volume.visible=vista==='gargantua';
    // Switching back always samples the current UTC clock, even after a long
    // hidden interval. It does not reset Earth to a fixed texture orientation.
    setEarthTime();return vista;
  }
  return {group,planet,air,station,gargantua,sunDirection,center,radius,setEarthTime,setVista,
    setTime(timestamp=Date.now(),frameTimestamp=timestamp){setEarthTime(timestamp);setMotion(clock.advance(frameTimestamp));},
    suspendMotion(){clock.suspend();},get motionSeconds(){return clock.seconds;},
    get vista(){return vista;},update(camera){stars.update(camera);}};
}
