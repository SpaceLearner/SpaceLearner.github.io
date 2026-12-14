// Keep the animated parts decorative. Both project links have fixed hit targets.
(() => {
  const map = document.querySelector('.sky-map');
  const toggle = document.querySelector('.orbit-toggle');
  if (!map || !toggle) return;

  const mark = document.querySelector('.wordmark .orbiter');
  const dial = map.querySelector('.dial');
  const grid = map.querySelector('.meridians');
  const echoes = map.querySelectorAll('.echo');
  const far = map.querySelector('.far-side');
  const near = map.querySelector('.near-side');
  const tau = 2 * Math.PI;
  const round = n => Math.round(n * 100) / 100;
  const { sin, cos, atan2, hypot } = Math;
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let paused = Boolean(motion?.matches);
  let onScreen = true;
  let frame, last = null, seconds = 0;

  // A projected meridian is a half-ellipse, with its major axis on the limb.
  // Clip at the horizon analytically so each line takes just one SVG arc.
  function longitudes(yaw) {
    const pitch = .3, tilt = Math.sqrt(1 - pitch * pitch);
    let d = '';
    for (let i = 0; i < 56; i++) {
      const angle = i * tau / 56 + yaw;
      const x = sin(angle), z = cos(angle);
      const length = hypot(pitch, z * tilt);
      const dx = 118 * pitch * x / length, dy = 118 * z / length;
      const minor = 118 * Math.abs(x) * tilt;
      d += 'M' + round(dx) + ' ' + round(dy);
      d += minor < .01 ? 'L' : 'A118 ' + round(minor) + ' ' +
        round(360 * atan2(dy, dx) / tau) + ' 0 ' + (x > 0 ? 0 : 1) + ' ';
      d += round(-dx) + ' ' + round(-dy);
    }
    grid.setAttribute('d', d);
  }

  function element(parent, name, attrs) {
    const node = document.createElementNS(map.namespaceURI, name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    parent.append(node);
    return node;
  }

  function satellite(rx, ry, angle, color, radius, speed) {
    const group = element(far, 'g', {transform: 'rotate(' + angle + ')'});
    const glow = element(group, 'g', {stroke: color, 'stroke-linecap': 'round'});
    const tail = Array.from({length: 8}, (_, i) => element(glow, 'path', {
      'stroke-width': round(3.6 - .35 * i), opacity: round(.94 - .115 * i)
    }));
    const head = element(group, 'g', {fill: color});
    element(head, 'circle', {r: radius * 2.5, opacity: .18});
    element(head, 'circle', {r: radius, stroke: '#fff', 'stroke-width': 1.7});
    element(head, 'circle', {r: radius * .33, fill: '#fff'});
    const point = a => round(rx * cos(a)) + ' ' + round(ry * sin(a));
    return phase => {
      const depth = sin(phase);
      // Change layers at the ends of the ellipse, outside the globe.
      const layer = depth > 0 ? near : far;
      if (group.parentNode !== layer) layer.append(group);
      head.setAttribute('transform', 'translate(' + point(phase) + ') scale(' + round(1 + .22 * depth) + ')');
      let a = phase;
      for (const segment of tail) {
        const b = a - speed * .048;
        segment.setAttribute('d', 'M' + point(a) + 'L' + point((a + b) / 2) + ' ' + point(b));
        a = b;
      }
    };
  }

  const amber = satellite(236, 62, -29, '#e87930', 5.7, 1);
  const blue = satellite(216, 81, 29, '#428deb', 4.9, -1);
  function paint(t) {
    const phase = t * tau / 8 + 1.17;
    amber(phase);
    blue(-2.82 - t * tau / 16);
    longitudes(t * tau / 64 + .03);
    dial.setAttribute('transform', 'rotate(' + round(t * 360 / 192) + ')');
    if (mark) {
      mark.setAttribute('cx', round(25 + 25 * cos(phase)));
      mark.setAttribute('cy', round(20 + 6.9 * sin(phase)));
    }
    echoes.forEach((ring, i) => {
      const progress = Math.min(1, ((phase + .65 + i * Math.PI) % tau) / 1.45);
      ring.setAttribute('r', round(11 + progress * 15));
      ring.setAttribute('opacity', round(.85 * (1 - progress) ** 2));
    });
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (last === null) last = now;
    const delta = now - last;
    if (delta < 32) return;
    seconds = (seconds + Math.min(delta, 100) / 1000) % 192;
    last = now;
    paint(seconds);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = null;
    if (!paused && onScreen && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function setPaused(value) {
    paused = value;
    toggle.dataset.paused = String(paused);
    toggle.setAttribute('aria-label', paused ? 'Play orbit animation' : 'Pause orbit animation');
    sync();
  }
  toggle.hidden = false;
  toggle.addEventListener('click', () => setPaused(!paused));
  motion?.addEventListener?.('change', event => setPaused(event.matches));
  document.addEventListener('visibilitychange', sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    }).observe(map);
  }
  paint(0);
  setPaused(paused);
})();
