// One camera owner for object reading. The scene's existing RAF advances it.
// The original pose is retained across switches, including an interrupted return.
export function createObjectFocus(THREE,{camera,target,book,changed,phase,reduced}) {
  let saved=null,kind='',motion=null,clock=null,openness=0,available=true;
  const pose={position:new THREE.Vector3(),quaternion:new THREE.Quaternion()};
  const copy=()=>({position:camera.position.clone(),quaternion:camera.quaternion.clone(),fov:camera.fov,open:openness});
  function apply(p){camera.position.copy(p.position);camera.quaternion.copy(p.quaternion);camera.fov=p.fov;camera.updateProjectionMatrix();camera.updateMatrixWorld();openness=p.open;book.setOpen(openness);changed();}
  function finish(){
    if(!motion)return;
    const m=motion;motion=null;apply(m.to);
    if(m.returning){saved=null;kind='';phase('idle','');}else phase('reading',kind);
    m.done?.();
  }
  function move(to,done,returning){
    const from=copy(),distance=from.position.distanceTo(to.position);
    // Allow more time to roll into the portrait notebook. A short return or
    // interrupted move should not repeat the full arc above the keyboard.
    const turn=from.quaternion.angleTo(to.quaternion);
    const duration=Math.min(1250,280+400*Math.sqrt(distance)+195*turn);
    const lift=Math.min(.055,.08*distance);
    motion={from,to,done,returning,duration,lift,elapsed:0};clock=null;
    return distance<1e-5&&turn<1e-5&&from.open===to.open;
  }
  function animate(to,done,instant,returning=false){
    const atTarget=move(to,done,returning);
    phase(returning?'returning':'approaching',kind);
    if(instant||reduced()||atTarget)finish();
  }
  return {
    enter(next,{instant=false,done}={}){
      if(!available)return false;
      if(!saved)saved=copy();
      if(kind===next&&!motion){done?.();return true;}
      kind=next;const to=target(kind);to.open=kind==='notebook'?1:0;
      animate(to,done,instant);return true;
    },
    leave({instant=false,done}={}){if(!saved){done?.();return;}animate({...saved,open:0},done,instant,true);},
    finish,
    resize(){
      if(!saved)return;
      saved.fov=camera.fov;
      if(motion?.returning){motion.from.fov=motion.to.fov=camera.fov;return;}
      const to=target(kind);to.open=kind==='notebook'?1:0;
      if(motion)move(to,motion.done,false);else apply(to);
    },
    tick(ms){
      if(!motion){clock=ms;return;}
      if(clock!==null)motion.elapsed+=Math.min(50,Math.max(0,ms-clock));clock=ms;
      const m=motion,t=m.elapsed/m.duration;
      if(t>=1){finish();return;}
      const s=t*t*t*(t*(t*6-15)+10);
      pose.position.lerpVectors(m.from.position,m.to.position,s);
      pose.position.y+=Math.sin(Math.PI*s)*m.lift;
      pose.quaternion.slerpQuaternions(m.from.quaternion,m.to.quaternion,s);
      pose.fov=THREE.MathUtils.lerp(m.from.fov,m.to.fov,s);
      pose.open=THREE.MathUtils.lerp(m.from.open,m.to.open,s);
      apply(pose);
    },
    suspend(){clock=null;},
    disable(){if(saved)apply({...saved,open:0});motion=null;saved=null;kind='';available=false;phase('idle','');},
    get active(){return !!saved;},get moving(){return !!motion;},get kind(){return kind;},
    get state(){return {kind,active:!!saved,moving:!!motion,returning:!!motion?.returning,openness,progress:motion?motion.elapsed/motion.duration:1};}
  };
}
