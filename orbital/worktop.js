// Keep the supplied walnut photograph as one length of veneer. The extrusion's
// default UVs repeat every scene unit and change direction at the front edge.
export function finishWorktop(THREE, desktopSurface, {compact = false, room}) {
  const {geometry, material} = desktopSurface;
  geometry.computeBoundingBox();
  const size = geometry.boundingBox.getSize(new THREE.Vector3());
  const center = geometry.boundingBox.getCenter(new THREE.Vector3());
  const {position, uv} = geometry.attributes;
  const spanX = size.x + 1.25 * size.y, spanZ = size.z + 2.1 * size.y;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) - center.x, z = position.getZ(i) - center.z;
    const drop = geometry.boundingBox.max.y - position.getY(i);
    // Unroll the bevel and vertical apron into the spare outer UV margins.
    const end = THREE.MathUtils.smoothstep(Math.abs(x) / size.x, .465, .5);
    const lip = THREE.MathUtils.smoothstep(Math.abs(z) / size.z, .43, .5);
    uv.setXY(i, .5 + (x + Math.sign(x) * drop * .55 * end) / spanX,
                .5 + (z + Math.sign(z) * drop * lip) / spanZ);
  }
  uv.needsUpdate = true;

  // One RG8 map, generated once in desktop coordinates. Red is diffuse and
  // specular occlusion, green the fine variation in the satin finish.
  const width = compact ? 768 : 1536, height = compact ? 352 : 704;
  const pixels = new Uint8Array(width * height * 2);
  let seed = 0x215a2b;
  for (let y = 0; y < height; y++) {
    let grain = 128;
    for (let x = 0; x < width; x++) {
      const i = 2 * (y * width + x);
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      const noise = seed >>> 24;
      // Correlate the polish along the grain, with a small fine-scale residue.
      grain += (noise - grain) * (compact ? .135 : .07);
      pixels[i] = 255;
      pixels[i + 1] = Math.min(255, 238 + .57 * (grain - 128) + .056 * (noise - 128));
    }
  }

  desktopSurface.updateWorldMatrix(true, false);
  const toDesk = desktopSurface.matrixWorld.clone().invert();
  const stepX = spanX / width, stepZ = spanZ / height;
  // Contact patches use the actual model transforms, including the reciprocal
  // scale on metric mounts. Only the patch's bounding rectangle is visited.
  function contact(model, w, d, r, strength, falloff, x = 0, z = 0, yaw = 0) {
    if (!model) return;
    model.updateWorldMatrix(true, false);
    const transform = new THREE.Matrix4().multiplyMatrices(toDesk, model.matrixWorld);
    const p = new THREE.Vector3(x, 0, z).applyMatrix4(transform).sub(center);
    const scale = new THREE.Vector3().setFromMatrixScale(transform);
    const angle = Math.atan2(transform.elements[8], transform.elements[10]) + yaw;
    const c = Math.cos(angle), s = Math.sin(angle);
    const a = w * scale.x * .5, b = d * scale.z * .5;
    const radius = Math.min(a, b, r * scale.x);
    const pad = falloff * 6;
    const ex = a * Math.abs(c) + b * Math.abs(s) + pad;
    const ez = a * Math.abs(s) + b * Math.abs(c) + pad;
    const left = Math.max(0, Math.floor((p.x - ex) / stepX + width / 2));
    const right = Math.min(width, Math.ceil((p.x + ex) / stepX + width / 2));
    const back = Math.max(0, Math.floor((p.z - ez) / stepZ + height / 2));
    const front = Math.min(height, Math.ceil((p.z + ez) / stepZ + height / 2));
    for (let j = back; j < front; j++) {
      const dz = (j + .5 - height / 2) * stepZ - p.z;
      for (let i = left; i < right; i++) {
        const dx = (i + .5 - width / 2) * stepX - p.x;
        const u = Math.max(0, Math.abs(dx * c - dz * s) - a + radius);
        const v = Math.max(0, Math.abs(dx * s + dz * c) - b + radius);
        const distance = Math.max(0, Math.sqrt(u * u + v * v) - radius);
        const t = distance / falloff;
        const k = 2 * (j * width + i);
        pixels[k] = Math.round(pixels[k] * (1 - strength / (1 + t * t) ** 2));
      }
    }
  }
  const find = name => room.getObjectByName(name);
  contact(find('Main research monitor'), .292, .185, .025, .78, .039, 0, -.026);
  contact(find('Secondary project monitor'), .162, .133, .017, .74, .03, 0, -.026);
  contact(find('Research notebook'), .70, .50, .006, .76, .018);
  const robot = find('Desktop articulated research manipulator');
  contact(robot, .248, .220, .003, .8, .026);
  // The fixed block tray is mounted after the room is assembled.
  const tray = new THREE.Vector3(.34, 0, .026).applyAxisAngle(new THREE.Vector3(0, 1, 0), -.48);
  contact(robot, .108, .108, .002, .61, .014, tray.x, tray.z, -.48);
  // The desk lamp already has a tight shadow at its foot.
  contact(find('Articulated ceramic desk light'), .13, .13, .065, .29, .043);
  contact(find('Observation bay fittings'), 4.248, .095, .009, .63, .033, -3.15, -2.318);

  const finish = new THREE.DataTexture(pixels, width, height, THREE.RGFormat);
  finish.name = 'Worktop contact and satin finish';
  finish.generateMipmaps = true;
  finish.minFilter = THREE.LinearMipmapLinearFilter;
  finish.magFilter = THREE.LinearFilter;
  finish.anisotropy = Math.min(material.map.anisotropy, 4);
  finish.needsUpdate = true;
  material.aoMap = material.roughnessMap = finish;
  // The same pixels that carry the visible grain supply its relief. The shelf
  // and flooring retain their own vertical-grain bump and tiling settings.
  material.bumpMap = material.map;
  material.bumpScale = .12;
  material.needsUpdate = true;
}
