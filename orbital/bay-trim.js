// Flush removable liners for the forward observation bay. Coordinates match
// the original cabin shell, before suite.js applies the room scale.
export function createBayTrim(THREE, { compact = false } = {}) {
  const group = new THREE.Group();
  group.name = 'Forward bay liner and recessed lighting';
  const batches = [];
  function finish(name, material) {
    const batch = { name, material, vertices: [], colors: [], indices: [] };
    batches.push(batch);
    return batch;
  }
  const coating = finish('Satin porcelain liner', new THREE.MeshStandardMaterial({
    vertexColors: true, metalness: .09, roughness: .62
  }));
  const metal = finish('Brushed channels and flush-release fittings', new THREE.MeshStandardMaterial({
    vertexColors: true, metalness: .74, roughness: .35
  }));
  const light = finish('Recessed opal diffuser and indirect return', new THREE.MeshBasicMaterial({
    vertexColors: true
  }));
  const rgb = hex => new THREE.Color(hex).toArray();
  const mix = (a, b, t) => a.map((v,i) => v + (b[i] - v)*t);
  const gasket = rgb('#141d26'), graphite = rgb('#354455'), titanium = rgb('#9daab3');
  const ivory = rgb('#c6c5b9'), shaded = rgb('#858d93'), brass = rgb('#bb8956');
  const warm = rgb('#ffce8e'), recess = rgb('#272627');

  // Invert the quadratic corners of the lining in cabin-architecture.js.
  // u increases towards the window on the port wall, and towards starboard
  // across the bulkhead. d always measures inward from the existing shell.
  const bulkhead = (u,y,d) => [u,y,-6.06+d];
  function lining(side) {
    return (u,y,d) => {
      const arc = Math.max(0, Math.abs(y-3.02) - .675);
      const inset = (Math.sqrt(2.42) - Math.sqrt(2.42-arc)) ** 2;
      return [side*(6.77-inset-d), y, side*u];
    };
  }

  // Each surface shares its vertices for a smooth roll around the pressure
  // shell. Duplicate the boundary only at actual hard edges or material changes.
  function surface(batch, rows, columns, sample) {
    for (let j=0; j<rows; j++) for (let i=0; i<columns; i++) {
      const [position, color] = sample(i,j);
      const n = batch.vertices.length/3;
      batch.vertices.push(...position);
      batch.colors.push(...color);
      if (i && j) batch.indices.push(n-columns-1,n-columns,n,n-columns-1,n,n-1);
    }
  }

  // A pressed panel section with chamfered corners, a narrow bevel and a
  // dark return into its mounting surface. The two short end caps seal it.
  function panel(batch, wall, u, width, bottom, top, base, front, cut, bevel, paint) {
    const tint = typeof paint === 'function' ? paint : () => paint;
    const samples = [bottom,bottom+bevel,top-bevel,top];
    if (cut > bevel) samples.push(bottom+cut,top-cut);
    if (wall !== bulkhead) {
      const count = Math.ceil((top-bottom)/(compact ? .15 : .085));
      for (let j=1; j<count; j++) {
        const y=bottom+j*(top-bottom)/count;
        if (y>bottom+bevel && y<top-bevel && samples.every(v=>Math.abs(v-y)>.002)) samples.push(y);
      }
    }
    samples.sort((a,b) => a-b);
    const section = y => {
      const edge = Math.min(y-bottom,top-y);
      const half = width/2-Math.max(0,cut-edge);
      const outer = front-bevel, inner = outer+Math.min(bevel,edge);
      return [[u-half,base],[u-half,outer],[u-half+bevel,inner],
              [u+half-bevel,inner],[u+half,outer],[u+half,base]];
    };
    const sections = samples.map(section);
    for (let k=0; k<5; k++) {
      surface(batch, samples.length, 2, (i,j) => {
        const [x,d]=sections[j][i+k], y=samples[j];
        const weight = k===0 || k===4 ? .40 : k===2 ? 1 : .82;
        return [wall(x,y,d),tint(x,y).map(c=>c*weight)];
      });
    }
    for (const j of [0,samples.length-1]) {
      const y=samples[j], end=sections[j];
      surface(batch,2,2,(i,row) => {
        const face = j ? 1-row : row;
        const [x,d] = end[i ? 5-face : face];
        return [wall(x,y,d),tint(x,y)];
      });
    }
    return samples;
  }

  // A continuous shadow gap under the existing demisters. The translucent
  // ceramic insert has a narrow hot centre and a much wider reflected return.
  panel(coating,bulkhead,0,10.99,.575,.783,-.012,.10,.058,.009,gasket);
  panel(metal,bulkhead,0,10.94,.637,.754,.088,.158,.042,.007,graphite);
  const profile = [
    [.644,recess],[.670,rgb('#735139')],[.681,rgb('#b78254')],
    [.686,warm],[.696,warm],[.701,rgb('#8b5d3c')],[.722,recess],[.743,gasket]
  ];
  const lengths = [-5.39,-5.24,-4.98,4.98,5.24,5.39];
  surface(light,profile.length,lengths.length,(i,j) => {
    const [y,color]=profile[j];
    return [bulkhead(lengths[i],y,.16),mix(recess,color,[0,.42,1,1,.42,0][i])];
  });

  // Align the service covers with the four existing grille sections. There
  // is one inset pull per cover, with a shallow brass lip below the opening.
  panel(coating,bulkhead,0,10.94,.025,.623,-.012,.118,.133,.013,gasket);
  for (const u of [-4.14,-1.38,1.38,4.14]) {
    panel(coating,bulkhead,u,2.708,.066,.635,.104,.208,.099,.026,(_,y) => {
      const bounce = Math.exp(-(.635-y)*10);
      return mix(mix(shaded,ivory,Math.min(1,(y-.05)*2.4)),warm,.52*bounce);
    });
    panel(metal,bulkhead,u,.404,.348,.476,.202,.226,.05,.009,graphite);
    panel(coating,bulkhead,u,.364,.371,.459,.218,.233,.036,.004,gasket);
    panel(metal,bulkhead,u,.271,.371,.394,.226,.248,.009,.005,brass);
  }

  // Radial turned faces with a recessed centre. The original wall texture
  // stays visible between the lower cover and upper liner at shelf height.
  function release(wall, u, y) {
    const n = compact ? 16 : 32;
    const rings = [
      [.117,.054,.113,.067,graphite], [.113,.067,.089,.076,titanium],
      [.089,.076,.08,.066,graphite], [.080,.066,.046,.066,gasket],
      [.046,.066,.042,.075,brass], [.042,.075,.001,.075,brass]
    ];
    for (const [ro,do_,ri,di,color] of rings) {
      surface(metal,2,n+1,(i,j) => {
        const a = i/n*Math.PI*2, r = j ? ri : ro;
        return [wall(u+r*Math.cos(a), y+r*Math.sin(a)*.84/.62, j ? di : do_), color];
      });
    }
    panel(coating,wall,u,.051,y-.007,y+.007,.073,.078,.005,.001,gasket);
  }

  for (const side of [-1,1]) {
    const wall = lining(side), center = -side*4.88;
    // Curved frame and a low-luminance grazing strip. End the frame before
    // the floor and ceiling fillets turn into the clear glazing aperture.
    const rows = panel(coating,wall,-side*5.961,.19,.85,5.59,-.012,.052,.071,.012,gasket)
      .filter(y => y >= .92 && y <= 5.52);
    panel(metal,wall,-side*5.987,.09,.92,5.51,.043,.095,.025,.011,titanium);
    // Share the mounting profile so the strip stays flush at both resolutions.
    surface(light,rows.length,5,(i,j) => {
      const y=rows[j];
      const fade=Math.max(0,Math.min(1,(y-1)*3,(5.45-y)*3));
      const c=[recess,rgb('#7b593c'),rgb('#ffc781'),rgb('#e9b375'),recess][i];
      return [wall(-side*5.906+(i-2)*.014,y,.054),mix(recess,c,fade)];
    });
    // Leave clearance around the original shelf mount, which spans y=3.166
    // to 3.626 at the port side. The lower lining follows the curved wall.
    for (const [b,t] of [[.94,3.08],[3.82,5.41]]) {
      panel(coating,wall,center,1.888,b,t,-.012,.023,.154,.008,graphite);
      panel(coating,wall,center,1.838,b+.03,t-.03,.016,.061,.145,.021,(u,y) => {
        const edge = Math.min(1,(.93-Math.abs(u-center))*3.4);
        const shade = Math.min(1, (y-b)*3.2, (t-y)*3.2);
        return mix(shaded,ivory,.55+.45*edge*shade);
      });
    }
    release(wall,-side*5.455,2.665);
  }

  for (const {name,material,vertices,colors,indices} of batches) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    g.setIndex(indices);
    g.computeVertexNormals();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g,material);
    mesh.name = name;
    mesh.receiveShadow = material.isMeshStandardMaterial === true;
    mesh.raycast = () => {};
    group.add(mesh);
  }
  return group;
}
