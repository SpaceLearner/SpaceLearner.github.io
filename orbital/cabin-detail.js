// Fixed fittings in the room's original coordinate system. Keep these separate
// from the indexed lightmap meshes, the hit targets and the arm's sweep.
export function createCabinDetail(THREE, { deskTop, compact = false }) {
  const detail = new THREE.Group();
  detail.name = 'Observation bay fittings';

  // A single vertex-coloured buffer per finish. No texture loads, new light
  // sources, per-frame work, or shadow-map draws for the small parts.
  const batches = [];
  function batch(name, material) {
    const target = { name, material, positions: [], colors: [] };
    batches.push(target);
    return target;
  }
  const enamel = batch('Powder-coated access panels', new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .57, metalness: .14
  }));
  const alloy = batch('Machined lips, latches and sockets', new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .31, metalness: .78
  }));
  const diffuser = batch('Recessed light guides', new THREE.MeshBasicMaterial({ vertexColors: true }));
  const spill = batch('Local occlusion and reflected strip light', new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, toneMapped: false
  }));
  const colors = new Map();
  function rgb(hex) {
    if (!colors.has(hex)) colors.set(hex, new THREE.Color(hex).toArray());
    return colors.get(hex);
  }
  const slate = rgb('#485563'), rubber = rgb('#12191e'), ceramic = rgb('#b7b8b4');
  const nickel = rgb('#b8c3c9'), bronze = rgb('#ba8350'), shadow = rgb('#110e10');
  const warm = rgb('#ffd196').map(c => c * 1.8), ice = rgb('#c9e7ff').map(c => c * 1.4);

  function face(batch, color, a, b, c) {
    batch.positions.push(...a, ...b, ...c);
    batch.colors.push(...color, ...color, ...color);
  }
  // Convex section wound towards +Z. A short bevel catches the room reflections.
  function housing(batch, color, points, front, depth, bevel = 0) {
    const back = points.map(([x,y]) => [x, y, front - depth]);
    const rim = points.map(([x,y]) => [x, y, front - bevel]);
    const cap = bevel ? points.map(([x,y], i) => {
      const prev = points[(i + points.length - 1) % points.length], next = points[(i + 1) % points.length];
      const a = Math.atan2(y - prev[1], x - prev[0]), b = Math.atan2(next[1] - y, next[0] - x);
      const inset = bevel / (1 + Math.cos(a - b));
      return [x - inset * (Math.sin(a) + Math.sin(b)), y + inset * (Math.cos(a) + Math.cos(b)), front];
    }) : rim;
    function band(start, end) {
      for (let i = 0; i < points.length; i++) {
        const j = (i + 1) % points.length;
        face(batch, color, start[i], start[j], end[j]);
        face(batch, color, start[i], end[j], end[i]);
      }
    }
    band(back, rim);
    if (bevel) band(rim, cap);
    for (let i = 2; i < points.length; i++) {
      face(batch, color, cap[0], cap[i - 1], cap[i]);
      face(batch, color, back[0], back[i], back[i - 1]);
    }
  }
  function plate(batch, color, x, y, z, width, height, depth, cut = 0, bevel = 0) {
    const l = x - width/2, r = x + width/2, t = y + height/2, b = y - height/2;
    const points = cut ? [[l+cut,b],[r-cut,b],[r,b+cut],[r,t-cut],[r-cut,t],[l+cut,t],[l,t-cut],[l,b+cut]]
      : [[l,b],[r,b],[r,t],[l,t]];
    housing(batch, color, points, z, depth, bevel);
  }
  function fastener(x, y, z, r) {
    if (compact) return;
    // The room compresses the vertical axis. Compensate on circular fittings.
    for (const [radius, color, offset] of [[r, nickel, .004], [r*.48, rubber, .005]]) {
      const points = Array.from({length: 6}, (_,i) =>
        [x + Math.cos(i*Math.PI/3)*radius, y + Math.sin(i*Math.PI/3)*radius*.84/.62]);
      housing(color === nickel ? alloy : enamel, color, points, z + offset, .004);
    }
  }
  // Premodel the short falloff next to each strip with vertex alpha. A tapered
  // end on either side avoids hard rectangular halos or extra point lights.
  function wash(color, x, y, z, width, height, strength) {
    const u = [0, .09, .91, 1], v = [0, .26, .5, .74, 1], values = [0, .24, 1, .24, 0];
    function vertex(i,j) {
      spill.positions.push(x + (u[i]-.5)*width, y + (v[j]-.5)*height, z);
      spill.colors.push(...color, i === 0 || i === 3 ? 0 : values[j]*strength);
    }
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
      vertex(i,j); vertex(i+1,j); vertex(i+1,j+1);
      vertex(i,j); vertex(i+1,j+1); vertex(i,j+1);
    }
  }

  // Lower window rail. The horizontal glazing bead starts at y=1.255.
  // Four independently removable, bevel-edged demister grilles sit below it.
  wash(shadow, 0, .77, -6.05, 11.78, .52, .52);
  plate(enamel, rubber, 0, .976, -5.935, 11.24, .395, .14, .11);
  plate(alloy, nickel, 0, 1.122, -5.756, 11.12, .075, .223, .028, .011);
  plate(enamel, rubber, 0, 1.073, -5.785, 11, .056, .165, .018);
  for (const x of [-4.14, -1.38, 1.38, 4.14]) {
    plate(enamel, ceramic, x, .93, -5.822, 2.738, .28, .147, .052, .016);
    plate(alloy, slate, x, .95, -5.808, 2.216, .138, .025, .044, .009);
    plate(enamel, rubber, x, .95, -5.800, 2.169, .103, .014, .03);
    for (const dy of [-.022,.022]) {
      plate(alloy, slate, x, .95+dy, -5.779, 2.15, .015, .024, 0, .004);
    }
    for (const sign of [-1,1]) {
      const l = x + sign*1.232;
      plate(alloy, slate, l, .936, -5.812, .124, .16, .017, .029, .006);
      plate(alloy, bronze, l, .946, -5.791, .082, .092, .029, .014, .006);
      fastener(l, .946, -5.791, .021);
      plate(enamel, slate, x+sign*.62, .95, -5.77, .026, .102, .044, 0, .006);
    }
    // One short light pipe per section, tucked under the overhang.
    plate(diffuser, warm, x, 1.069, -5.779, .66, .021, .009);
    wash(rgb('#ffba70'), x, 1.069, -5.766, .84, .17, .25);
  }
  // Narrow paired retainers leave the continuous glass and horizon clear.
  for (const side of [-1,1]) {
    const x = side*6.401;
    plate(enamel, rubber, x, 3.48, -5.966, .18, 2.91, .112, .066);
    plate(alloy, slate, x, 3.48, -5.884, .15, 2.849, .10, .049, .013);
    for (const y of [2.26,4.70]) {
      plate(alloy, nickel, x, y, -5.843, .18, .26, .056, .036, .012);
      fastener(x, y, -5.843, .031);
    }
    for (const y of [2.68,4.28]) {
      plate(enamel, rubber, x, y, -5.877, .064, .41, .012, .023);
      plate(diffuser, ice, x, y, -5.871, .022, .31, .008);
      wash(rgb('#9cccfa'), x, y, -5.863, .20, .48, .18);
    }
    const cx = side*2.74;
    plate(alloy, slate, cx, 5.865, -5.839, 5.445, .107, .243, .049, .012);
    plate(enamel, rubber, cx, 5.853, -5.831, 4.96, .046, .012, .016);
    for (const dx of [-1.35,1.35]) {
      plate(diffuser, warm, cx+dx, 5.853, -5.826, 1.66, .016, .008);
      wash(rgb('#ffbd7c'), cx+dx, 5.851, -5.819, 1.93, .186, .21);
    }
  }

  // Cantilever bracket attached to the liner at x=-6.77. Two thin gussets
  // support the walnut shelf from below without masking the books or view.
  plate(enamel, slate, -6.704, 3.396, -4.079, .145, .46, .44, .037, .01);
  plate(alloy, nickel, -5.866, 3.542, -4.111, 1.637, .033, .38, .011, .005);
  for (const z of [-4.143,-4.451]) {
    housing(alloy, slate, [[-6.678,3.173],[-6.564,3.173],[-5.92,3.49],[-5.92,3.535],[-6.678,3.535]], z, .038, .008);
    housing(enamel, rubber, [[-6.543,3.277],[-6.485,3.277],[-6.124,3.456],[-6.543,3.456]], z+.003, .006);
    fastener(-6.588, 3.247, z, .02);
    fastener(-6.043, 3.484, z, .016);
  }
  plate(enamel, slate, -5.784, 3.519, -4.104, 1.412, .047, .064, .016, .006);
  plate(diffuser, warm, -5.784, 3.507, -4.100, 1.268, .015, .008);
  wash(rgb('#ffba6f'), -5.784, 3.507, -4.094, 1.52, .136, .18);

  // Low raceway at the back of the worktop. The terminal lead ends at -2.4,
  // -2.2, so the strain relief spans that point and seats into the raceway.
  plate(enamel, rubber, -3.15, deskTop+.023, -2.318, 4.248, .046, .095, .018);
  plate(alloy, slate, -3.15, deskTop+.053, -2.321, 4.23, .076, .093, .024, .008);
  plate(alloy, nickel, -3.15, deskTop+.084, -2.317, 4.174, .012, .049, 0, .003);
  for (const x of [-4.5,-2.4]) {
    plate(enamel, rubber, x, deskTop+.026, -2.184, .133, .052, .148, .018, .005);
    plate(alloy, bronze, x, deskTop+.04, -2.224, .143, .03, .077, .009, .005);
  }
  if (!compact) {
    for (const x of [-5.16,-3.12,-2.57,-1.14]) {
      plate(alloy, nickel, x, deskTop+.05, -2.308, .076, .067, .029, .014, .004);
      fastener(x, deskTop+.05, -2.308, .011);
    }
    // Inlaid edge strip follows the vertical part of the rounded desk front.
    plate(alloy, bronze, -3.15, 1.349, -.748, 4.47, .008, .005, 0, .0015);
  }

  for (const { name, positions, colors, material } of batches) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, material.transparent ? 4 : 3));
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.receiveShadow = material.isMeshStandardMaterial === true;
    mesh.raycast = () => {}; // Details are outside all interactive surfaces.
    detail.add(mesh);
  }
  return detail;
}
