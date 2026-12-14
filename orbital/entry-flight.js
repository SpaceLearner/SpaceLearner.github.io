export const ENTRY_SESSION_KEY='orbital-desk-entry-seen-v1';
export const ENTRY_DURATION=5000;

const clamp=v=>Math.max(0,Math.min(1,v));
const ease=v=>{const t=clamp(v);return t*t*t*(t*(t*6-15)+10);};

// A continuous camera move. Separate the cross-track motion from the forward
// dolly so the camera can round the turn before reaching the open hatch.
export function createEntryFlight(THREE,seat,target) {
  const start=new THREE.Vector3(-13.8,7.3,16.7);
  const opening=new THREE.Vector3(-.6,1.8,1.2).sub(start);
  const distance=opening.length();
  opening.normalize();
  const throughWindow=new THREE.Vector3(.036,-.016,-1).normalize();
  const desk=target.clone().sub(seat).normalize();
  const direction=new THREE.Vector3(),look=new THREE.Vector3();
  const maxBank=THREE.MathUtils.degToRad(1.55);
  return {
    duration:ENTRY_DURATION,
    sample(progress,camera) {
      const p=clamp(progress);
      if(p===1){
        camera.position.copy(seat);camera.lookAt(target);camera.updateMatrixWorld();return;
      }
      // Hold back the axial approach until the doors have cleared. All tracks
      // have zero speed and acceleration at their start and end.
      const track=ease(p/.67),dolly=ease(p-.21*p*(1-p));
      const settle=ease((p-.61)/.39),drift=track*(1-settle);
      camera.position.lerpVectors(start,seat,track);
      camera.position.x+=.025*drift;
      camera.position.y+=.09*drift;
      camera.position.z=THREE.MathUtils.lerp(start.z,seat.z,dolly);

      // Pan by direction, never by a nearby point that can whip past the lens.
      // Glimpse the horizon through the hatch, then lower the gaze to the desk.
      const pan=ease((p-.155)/.575);
      direction.lerpVectors(opening,throughWindow,pan).lerp(desk,settle).normalize();
      // Back up along the view axis on portrait screens to frame both wings.
      // Every screen reaches the same trajectory as it crosses the threshold.
      const halfWidth=Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*camera.aspect;
      const extra=Math.max(0,.78/Math.max(.15,halfWidth)-1);
      camera.position.addScaledVector(direction,-distance*extra*(1-ease(p/.63)));
      camera.lookAt(look.copy(camera.position).add(direction));
      camera.rotateZ(maxBank*4*track*(1-track));
      camera.updateMatrixWorld();
    }
  };
}

// No DOM or rendering dependency: one state machine owns autoplay, skip and replay.
export function createEntryPlayback({storage,reduceMotion=false,onStart,onFrame,onFinish,duration=ENTRY_DURATION}) {
  let active=false,elapsed=0,last=null,available=true;
  const remember=()=>{try{storage?.setItem(ENTRY_SESSION_KEY,'1');}catch{/* Storage denial must not block navigation. */}};
  const seen=()=>{try{return !storage||storage.getItem(ENTRY_SESSION_KEY)==='1';}catch{return true;}};
  function finish(reason) {
    active=false;elapsed=duration;last=null;onFrame(1);onFinish(reason);
  }
  return {
    get active(){return active;},
    get willAutoplay(){return available&&!(typeof reduceMotion==='function'?reduceMotion():reduceMotion)&&!seen();},
    get progress(){return clamp(elapsed/duration);},
    start({replay=false}={}) {
      if(!available)return false;
      const lowMotion=typeof reduceMotion==='function'?reduceMotion():reduceMotion;
      const skip=lowMotion||(!replay&&seen());remember();
      if(skip){finish(lowMotion?'reduced-motion':'seen');return false;}
      active=true;elapsed=0;last=null;onStart();onFrame(0);return true;
    },
    tick(now) {
      if(!active)return;
      if(last===null){last=now;return;}
      // Long frame stalls never jump straight through the entrance.
      elapsed+=Math.min(Math.max(now-last,0),100);last=now;
      if(elapsed>=duration)finish('complete');else onFrame(elapsed/duration);
    },
    suspend(){last=null;},
    skip(){if(active)finish('skip');},
    disable(){available=false;if(active)finish('unavailable');}
  };
}
