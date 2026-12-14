// A bent brass tube supports an aimable ceramic shade. Model fittings in
// metres, undoing the legacy room's non-uniform scale at the mounting point.
export function createTaskLamp(THREE, {deskTop, compact = false}) {
  const group = new THREE.Group();
  group.name = 'Articulated ceramic desk light';
  group.position.set(-5.265, deskTop, -1.777);
  group.scale.set(1 / .84, 1 / .62, 1 / .84);

  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const Y = V(0, 1, 0), origin = V(0, 0, 0), identity = new THREE.Quaternion();
  const axis = direction => new THREE.Quaternion().setFromUnitVectors(Y, direction);
  const n = compact ? 24 : 48, small = compact ? 12 : 20;
  const ivory = new THREE.Color('#ede4d3'), brass = new THREE.Color('#d7aa70');
  const edge = new THREE.Color('#f2ca90'), graphite = new THREE.Color('#292828');
  const warm = new THREE.Color('#ffd69b').multiplyScalar(2.4);
  const batches = [];
  function batch(name, material) {
    const b = {name, material, positions: [], normals: [], colors: [], indices: []};
    batches.push(b);
    return b;
  }
  const body = batch('Glazed stoneware', new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .34, metalness: .03
  }));
  const alloy = batch('Brushed bronze and socket', new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .32, metalness: .77
  }));
  const lens = batch('Opal diffuser', new THREE.MeshBasicMaterial({vertexColors: true}));
  const wash = batch('Soft lens return and base contact', new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, toneMapped: false
  }));

  // Keep indexed surfaces and the lathe's smooth normals. All small fittings
  // of one finish become a single buffer before entering the scene.
  function add(batch, geometry, color, pos = origin, rotation = identity) {
    const start = batch.positions.length / 3;
    const {position, normal} = geometry.attributes;
    const indices = geometry.index.array;
    for (let i = 0; i < indices.length; i++) batch.indices.push(start + indices[i]);
    for (let i = 0; i < position.count; i++) {
      const c = typeof color === 'function' ? color(i) : color;
      batch.colors.push(c.r, c.g, c.b);
      if (batch === wash) batch.colors.push(c.a);
    }
    geometry.applyQuaternion(rotation).translate(pos.x, pos.y, pos.z);
    for (const v of position.array) batch.positions.push(v);
    for (const v of normal.array) batch.normals.push(v);
    geometry.dispose();
  }
  function turn(batch, profile, color, pos, rotation, segments = n) {
    const path = profile.map(([r, h]) => new THREE.Vector2(r, h));
    const paint = Array.isArray(color) ? i => color[i % path.length] : color;
    add(batch, new THREE.LatheGeometry(path, segments), paint, pos, rotation);
  }
  function cylinder(batch, radius, length, color, pos, rotation, segments = small) {
    add(batch, new THREE.CylinderGeometry(radius, radius, length, segments), color, pos, rotation);
  }
  const rgba = (hex, a) => Object.assign(new THREE.Color(hex), {a});

  // Non-slip foot, fine metal trim, porcelain ballast and rotary brightness dial.
  turn(wash, [[.092,.0005],[.078,.0005],[.065,.0005],[0,.0005]],
    [0,.12,.53,.56].map(a => rgba('#160e0b', a)));
  cylinder(body, .065, .004, graphite, V(0, .002, 0), identity, n);
  cylinder(alloy, .073, .006, brass, V(0, .006, 0), identity, n);
  turn(body, [[0,.008],[.071,.008],[.073,.009],[.074,.012],[.073,.017],
    [.069,.024],[.063,.028],[.057,.029],[0,.029]], ivory);
  turn(alloy, [[.021,.028],[.021,.032],[.016,.035],[.015,.055],[.013,.058],[.008,.058]],
    brass, origin, identity, small);
  const dial = V(.027, .029, .032);
  cylinder(body, .016, .003, graphite, dial);
  turn(alloy, [[.013,.001],[.014,.002],[.014,.011],[.012,.013],[0,.013]], edge, dial, identity, small);
  add(body, new THREE.BoxGeometry(.0018, .0006, .007), graphite, dial.clone().add(V(0, .013, .006)));
  cylinder(lens, .00155, .001, warm, V(.027, .0292, .053));
  if (!compact) {
    // A short service loop disappears into a brass-rimmed desk grommet.
    const port = V(-.054, .0015, -.148);
    cylinder(alloy, .015, .003, brass, port);
    cylinder(body, .011, .0035, graphite, V(port.x, .002, port.z));
    const path = new THREE.CubicBezierCurve3(
      V(0,.013,-.068), V(0,.013,-.126), V(port.x,.036,port.z), port
    );
    add(body, new THREE.TubeGeometry(path, 18, .0026, 6, false), graphite);
    cylinder(body, .005, .018, graphite, V(0,.013,-.079), axis(V(0,0,-1)));
  }

  // The offset puts the upright to the left of the manipulator, with the
  // diffuser above its wrist and clear of the gripper's complete trajectory.
  const head = V(.255, .674, -.223), up = V(-.214, .925, -.314).normalize();
  const tilt = axis(up);
  const at = offset => head.clone().addScaledVector(up, offset);
  const pivot = at(.086), reach = V(pivot.x, 0, pivot.z).normalize();
  const bend = .094, elbow = V(0, pivot.y, 0);
  const join = elbow.clone().addScaledVector(Y, -bend);
  const tangent = elbow.clone().addScaledVector(reach, bend);
  const path = new THREE.CurvePath();
  path.add(new THREE.LineCurve3(V(0, .052, 0), join));
  path.add(new THREE.CubicBezierCurve3(join, join.clone().addScaledVector(Y, .552285 * bend),
    tangent.clone().addScaledVector(reach, -.552285 * bend), tangent));
  path.add(new THREE.LineCurve3(tangent, pivot));
  add(alloy, new THREE.TubeGeometry(path, compact ? 44 : 76, .0095, compact ? 9 : 14, false), brass);
  cylinder(alloy, .013, .015, edge, pivot.clone().addScaledVector(reach, -.027), axis(reach));
  add(alloy, new THREE.SphereGeometry(.019, small, 12), brass, pivot);
  turn(alloy, [[.027,.055],[.026,.064],[.016,.069],[.015,.078],[.013,.08]],
    edge, head, tilt, small);
  cylinder(body, .0275, .004, graphite, at(.055), tilt);

  // Rolled lower lip around a convex opal lens. The glass is warmest at its
  // rim and follows the shade in world space, including during camera flight.
  turn(body, [[.094,.002],[.107,.002],[.109,.005],[.108,.011],[.101,.023],
    [.088,.036],[.071,.046],[.052,.052],[.035,.055],[0,.055]], ivory, head, tilt);
  turn(alloy, [[.096,.003],[.096,-.0005],[.097,-.002],[.106,-.002],
    [.108,.0005],[.108,.004],[.105,.004]], edge, head, tilt);
  const glass = [1, .98, .89, .77, .62].map((s,i) =>
    warm.clone().lerp(new THREE.Color('#ffa450'), i * .105).multiplyScalar(s));
  turn(lens, [[0,-.009],[.044,-.0085],[.08,-.0065],[.092,-.004],[.097,0]], glass, head, tilt);
  const lensStart=wash.colors.length;
  turn(wash, [[.1095,.003],[.1097,.007],[.107,.015],[.102,.023]],
    [.29,.18,.07,0].map(a => rgba('#ffa749', a)), head, tilt);

  const solids = [];
  for (const b of batches) {
    const g = new THREE.BufferGeometry();
    g.setIndex(b.indices);
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.normals, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.colors, b === wash ? 4 : 3));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, b.material);
    mesh.name = b.name;
    mesh.castShadow = mesh.receiveShadow = b === body || b === alloy;
    group.add(mesh);
    if (b !== wash) solids.push(mesh);
  }
  // SpotLight is a sibling of the group in the room, so both points below
  // use room coordinates. The light begins just clear of the lens.
  const inRoom = p => p.multiply(group.scale).add(group.position);
  const source = inRoom(at(-.02));
  const target = inRoom(at(-head.y / up.y));
  // Fade the rim emission with the cone. The baked base contact stays put.
  const tint=group.children.find(m=>m.material===wash.material).geometry.attributes.color;
  const dim=level=>{
    lens.material.color.setRGB(.082+.918*level,.103+.897*level,.139+.861*level);
    for(let i=lensStart+3;i<wash.colors.length;i+=4)tint.array[i]=wash.colors[i]*level;
    tint.needsUpdate=true;
  };
  return {group, solids, source, target, dim};
}
