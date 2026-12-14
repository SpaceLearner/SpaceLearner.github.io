// The Cycles atlas supplies occlusion and fixed indirect light. Modulate only
// its diffuse return near the aperture. Applying this after batching preserves
// the atlas UVs, the separable solar bake and all existing draw calls.
function bindWindowBounce(cabin, tint) {
  cabin.updateWorldMatrix(true, false);
  const toCabin = {value: cabin.matrixWorld.clone().invert()};
  const receivers = new Set();
  cabin.traverse(mesh => {
    if (!mesh.userData.bakedIrradiance || !mesh.material?.lightMap) return;
    const names = mesh.userData.sourceNames || [mesh.name];
    if (names.some(name => name === 'Panoramic forward bulkhead' ||
      name === 'Interior walnut deck' || name.startsWith('Removable interior lining panel '))) {
      receivers.add(mesh.material);
    }
  });
  for (const material of receivers) {
    const applyBake = material.onBeforeCompile;
    const bakeKey = material.customProgramCacheKey();
    material.customProgramCacheKey = () => bakeKey + ':window-bounce-v1';
    material.onBeforeCompile = function (shader, renderer) {
      applyBake.call(this, shader, renderer);
      shader.uniforms.worldToCabin = toCabin;
      shader.uniforms.windowTint = tint;
      shader.vertexShader = 'uniform mat4 worldToCabin; varying vec3 vCabinPoint;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', `
          #include <begin_vertex>
          vCabinPoint = (worldToCabin * (modelMatrix * vec4(transformed, 1.0))).xyz;
        `);
      shader.fragmentShader = 'uniform vec3 windowTint; varying vec3 vCabinPoint;\n' +
        shader.fragmentShader.replace('#include <aomap_fragment>', `
          // Rounded 12.65 x 4.65 aperture with 0.82 corner radius.
          vec2 delta = abs(vCabinPoint.xy - vec2(0.0, 3.48)) - vec2(5.505, 1.505);
          float rimDistance = max(0.0, length(max(delta, vec2(0.0))) - 0.82);
          float cabinDepth = max(0.0, vCabinPoint.z + 6.06);
          float spill = smoothstep(-6.29, -6.08, vCabinPoint.z)
                      * (1.0 - smoothstep(0.0, 5.6, cabinDepth));
          float wrap = 1.0 - smoothstep(0.0, 1.55, rimDistance);
          reflectedLight.indirectDiffuse *= mix(vec3(1.0), windowTint,
              spill * (0.24 + 0.76 * wrap));
          #include <aomap_fragment>
        `);
    };
    material.needsUpdate = true;
  }
}

// Separate cool, grazing Earth light from the warm desk lamp. The accretion
// disk brings the key around to amber, with less sunlight on the work surface.
// Light positions and shadow maps stay fixed, with no exposure animation.
export function createVistaLighting(THREE, key, fill, {sunlight, interiorLight, lampLight, desktopWalnut} = {}) {
  const earth = {
    key: new THREE.Color('#91c1ff'), fill: new THREE.Color('#a1d3ff'),
    bounce: new THREE.Color(.46, .84, 1.56), sun: new THREE.Color('#ffebd3'),
    keyPower: .58, fillPower: .55, sunPower: 1.92
  };
  const disk = {
    key: new THREE.Color('#ffc282'), fill: new THREE.Color('#ffb07c'),
    bounce: new THREE.Color(1.33, .74, .42), sun: new THREE.Color('#ffdfbe'),
    keyPower: .54, fillPower: .49, sunPower: 1.46
  };
  const tint = {value: earth.bounce.clone()};
  if (interiorLight) {
    interiorLight.color.set('#ffe1be');
    interiorLight.intensity = .61;
  }
  if (lampLight) {
    lampLight.color.set('#ffc48a');
    lampLight.intensity = 1.14;
  }
  if (desktopWalnut) {
    desktopWalnut.roughness = .54;
    desktopWalnut.clearcoat = .15;
    desktopWalnut.clearcoatRoughness = .38;
  }
  const index = vista => vista === 'gargantua' ? 1 : 0;
  const clamp = x => Math.max(0, Math.min(1, x));
  let value = 0, start = 0, target = 0, startProgress = 0, lastProgress = 1, active = false;
  function apply(next, charge = 0) {
    value = clamp(next);
    key.color.copy(earth.key).lerp(disk.key, value);
    fill.color.copy(earth.fill).lerp(disk.fill, value);
    tint.value.copy(earth.bounce).lerp(disk.bounce, value).multiplyScalar(1 + .08 * charge);
    key.intensity = earth.keyPower + (disk.keyPower - earth.keyPower) * value;
    fill.intensity = earth.fillPower + (disk.fillPower - earth.fillPower) * value + .11 * charge;
    if (sunlight) {
      sunlight.color.copy(earth.sun).lerp(disk.sun, value);
      sunlight.intensity = earth.sunPower + (disk.sunPower - earth.sunPower) * value;
    }
  }
  apply(0);
  return {
    bindCabin(cabin) { bindWindowBounce(cabin, tint); },
    update(state) {
      if (!state.active) {
        apply(index(state.current));
        active = false;
        lastProgress = 1;
        return;
      }
      const p = state.progress;
      // Early changes blend from the current color. Later requests wait for
      // the return leg, matching the transit controller's covered interval.
      if (!active || p < lastProgress || (p <= .56 && index(state.desired) !== target)) {
        start = value;
        target = index(state.desired);
        startProgress = p;
        active = true;
      }
      const t = clamp((p - startProgress) / Math.max(.001, 1 - startProgress));
      const charge = state.lowMotion ? 0 : Math.sin(Math.PI * p) ** 4;
      apply(start + (target - start) * t * t * (3 - 2 * t), charge);
      lastProgress = p;
    },
    get state() {
      return {mix: value, keyColor: key.color.toArray(), fillColor: fill.color.toArray(),
        keyIntensity: key.intensity, fillIntensity: fill.intensity};
    }
  };
}
