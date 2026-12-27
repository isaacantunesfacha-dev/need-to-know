/* Gina in pixels. Needs gina-art.js first.
   <figure class="scene" data-gina="listening" data-meadow="wide"><img src="assets/gina.svg" alt="…"></figure>
   data-meadow: full, wide, open (wide with butterflies), plain or none. data-set adds the backdrop for the current state, from gina-sets.js.
   The image is the fallback. When canvas works, the scene covers it and follows data-gina. */
(() => {
  'use strict';
  const STATES = {
    listening: 'Listening', review: 'Review', waiting: 'Waiting',
    approved: 'Approved', blocked: 'Blocked', closed: 'Closed',
  };
  const {sin, cos, PI, min, max, round, abs, floor} = Math;
  const art = window.GINA_ART;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const scenes = new Set();
  let paused = reduce.matches, chosen = false;
  try { const saved = sessionStorage.getItem('gina-motion'); if (saved) { paused = saved === 'off'; chosen = true; } } catch {}

  const random = n => { const r = sin(n * 47.842 + 10.31) * 23569; return r - floor(r); };
  const bound = n => min(1, max(-1, n));
  const make = (w, h) => Object.assign(document.createElement('canvas'), {width: w, height: h});
  const W = 124, H = 155;
  // Every drawing color comes from the :root tokens in gina.css, so hue.petalTint is --petal-tint.
  // A missing token falls back to white, since an empty fill would keep the last color.
  const tokens = getComputedStyle(document.documentElement);
  const hue = new Proxy({}, {get: (known, name) =>
    known[name] ??= tokens.getPropertyValue('--' + name.replace(/[A-Z]/g, c => '-' + c.toLowerCase())).trim() || 'white'});
  const {
    paper, deep: ink, moss, leaf, artPine, artStem, artLime, artShoot, sprout, artGleam, artBlush,
    artStarCore, artWingLow, artWing, artBlade, artShrub, artPollen, petal, artStar, artSpark, artGrain,
  } = hue;
  const palette = [ink, artPine, artStem, artLime, artShoot, sprout, artGleam, paper];
  const alphabet = 'x#+*010;:.', unit = 10;
  let atlas, sample, shapes;

  function prepare() {
    sample = make(W, H).getContext('2d', {willReadFrequently: true});
    atlas = make(unit * alphabet.length, unit * palette.length);
    const type = atlas.getContext('2d');
    type.font = 'bold 11px monospace';
    type.textAlign = 'center';
    palette.forEach((color, j) => {
      type.fillStyle = color;
      [...alphabet].forEach((letter, i) => type.fillText(letter, unit * i + 5, unit * j + 9));
    });
    const brush = part => {
      const path = new Path2D(part.d || '');
      if (part.e) path.ellipse(...part.e, 0, 0, 2 * PI);
      return {eye: part.eye, paint() {
        sample.save();
        if (part.m) sample.translate(...part.m);
        if (part.f) { sample.fillStyle = part.f; sample.fill(path); }
        if (part.s) { sample.lineWidth = part.w; sample.strokeStyle = part.s; sample.stroke(path); }
        sample.restore();
      }};
    };
    const all = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.map(brush)]));
    shapes = {body: all(art.body), faces: all(art.faces), skin: art.skin.map(brush), blink: new Path2D('M411 462Q442 481 467 466M503 473Q522 490 539 478')};
  }
  const put = list => list.forEach(s => s.paint());

  function pose(state, t, x, y, gazeX, gazeY) {
    sample.setTransform(1, 0, 0, 1, 0, 0);
    sample.clearRect(0, 0, W, H);
    sample.scale(W / 400, H / 500);
    sample.translate(-270, -220);
    sample.lineJoin = sample.lineCap = 'round';
    const {body, faces, skin, blink} = shapes, face = faces[state];
    const breath = 1.46 * t + .14 * sin(.77 * t);
    const lift = 2.8 * sin(breath) + .45 * sin(2 * breath);
    const tilt = .012 * sin(.83 * t) + .006 * sin(1.39 * t) + .032 * x;
    const head = draw => {
      sample.save();
      sample.translate(460 + x * 6, 528 + lift + y * 4);
      sample.rotate(tilt);
      sample.translate(-460, -528);
      draw();
      sample.restore();
    };
    head(() => put(body.Cabelo));
    put(body.Agasalho); put(body.Tenis);
    head(() => {
      put(skin);
      const open = face.some(s => s.eye);
      const beat = (t + .58 * sin(.91 * t)) % 4.1;
      const shut = open && beat > 3.78 && beat < 3.91;
      if (shut) { sample.strokeStyle = ink; sample.lineWidth = 6; sample.stroke(shapes.blink); }
      face.forEach((s, i) => {
        if (shut && (s.eye || i === 0)) return;
        if (!s.eye) return s.paint();
        sample.save();
        sample.translate(state === 'listening' ? -6 + 6 * gazeX + 1.4 * sin(t * .84) : 3 * gazeX, gazeY * 5);
        s.paint();
        sample.restore();
      });
    });
    put(body['Mao-e-gola']);
    head(() => {
      const hair = body.Franja;
      sample.save();
      sample.translate(490, 360); sample.rotate(-.021 * sin(breath - .52) - .014 * x); sample.translate(-490, -360);
      put(hair.slice(0, 2));
      sample.restore();
      put(hair.slice(2, -1));
      sample.translate(1.6 * sin(breath - .64), -2 + 2 * cos(breath - .55));
      put(hair.slice(-1));
    });
    return sample.getImageData(0, 0, W, H).data;
  }

  class Scene {
    constructor(box) {
      this.box = box;
      this.canvas = Object.assign(document.createElement('canvas'), {className: 'world'});
      this.canvas.setAttribute('aria-hidden', 'true');
      this.ctx = this.canvas.getContext('2d');
      if (!this.ctx) return;
      this.meadow = box.dataset.meadow || 'none';
      this.x = this.y = this.gazeX = this.gazeY = this.aimX = this.aimY = 0;
      this.time = 0; this.phase = 0; this.frame = 0; this.previous = 0; this.seen = true; this.trail = [];
      this.tick = this.tick.bind(this);
      box.append(this.canvas);
      scenes.add(this);
      new ResizeObserver(() => this.size()).observe(box);
      new MutationObserver(() => this.draw()).observe(box, {attributes: true, attributeFilter: ['data-gina']});
      if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { this.seen = entry.isIntersecting; this.sync(); }).observe(box);
      this.size(); this.sync();
    }
    size() {
      this.width = this.canvas.clientWidth; this.height = this.canvas.clientHeight;
      if (!this.width || !this.height) return;
      this.pixel = min(2, devicePixelRatio || 1);
      this.canvas.width = round(this.width * this.pixel); this.canvas.height = round(this.height * this.pixel);
      this.draw();
    }
    get state() { return STATES[this.box.dataset.gina] ? this.box.dataset.gina : 'listening'; }
    portrait() {
      const {ctx, width, height, x, y} = this;
      const data = pose(this.state, this.time, x, y, this.gazeX, this.gazeY);
      const step = min(height * .94 / H, width / W);
      const left = width / 2 - W * step / 2 - x * height * .023;
      const top = height * .953 - H * step - y * height * .012;
      for (let i = 0; i < W * H; i++) {
        const a = data[i * 4 + 3];
        if (a < 55) continue;
        const u = left + (i % W) * step, v = top + floor(i / W) * step;
        const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
        const blush = r > 220 && g < 190;
        const shade = g < 62 ? 0 : g < 108 ? 1 : g < 158 ? 2 : g < 207 ? 3 : g < 226 ? 4 : g < 244 ? 5 : 6;
        const pale = b > 174 && r > 190;
        const grain = random(i * 3), letter = floor(8 * random(i)), tone = pale ? 7 : shade;
        ctx.fillStyle = blush ? artBlush : palette[tone];
        ctx.globalAlpha = (a / 255) * (pale || blush ? 1 : shade === 0 ? .94 : .70 + grain * .25);
        ctx.fillRect(u, v, step + .27, step + .27);
        if (blush || (pale && grain > .15)) continue;
        ctx.globalAlpha = pale ? .3 : .9;
        const color = pale ? 3 : shade === 0 ? (grain > .72 ? 2 : 0) : grain > .52 ? min(6, tone + 1) : max(0, tone - 1);
        ctx.drawImage(atlas, letter * unit, color * unit, unit, unit, u, v, step * 1.22, step * 1.22);
      }
      ctx.globalAlpha = 1;
    }
    dot(u, v, s, color) { this.ctx.fillStyle = color; this.ctx.fillRect(round(u), round(v), s, s); }
    star(u, v, s, color) {
      for (let j = -2; j <= 2; j++) { this.dot(u + j * s, v, s, color); this.dot(u, v + j * s, s, color); }
      this.dot(u, v, s, artStarCore);
    }
    butterfly(a, b, s, t) {
      const {ctx} = this;
      const wing = ['###    ', '#++#   ', '#+++#  ', ' #+++##', '  ###++', '  #+++#', '   ### '];
      ctx.save(); ctx.translate(a, b); ctx.rotate(-.28 + .19 * sin(t * 2.1));
      const span = .28 + .72 * abs(cos(4.4 * t));
      for (const side of [-1, 1]) {
        ctx.save(); ctx.scale(span * side, 1);
        wing.forEach((row, j) => [...row].forEach((ch, k) => {
          if (ch === ' ') return;
          ctx.fillStyle = ch === '#' ? ink : j > 4 ? artWingLow : artWing;
          ctx.fillRect((k - 7) * s, (j - 4) * s, s + .2, s + .2);
        }));
        ctx.restore();
      }
      ctx.fillStyle = ink; ctx.fillRect(-.5 * s, -2 * s, s, 5 * s);
      ctx.restore();
    }
    // World coordinates are projected from three distances, with a common vanishing point.
    garden(front) {
      const {ctx, width, height, x, y, time: t} = this, wide = this.meadow === 'wide' || this.meadow === 'open';
      const spread = wide ? width * .5 : min(width * .46, height * 1.13), cx = width / 2, cy = height * .85;
      const size = max(1, height / 165);
      const project = (u, v, z) => [cx + (u * spread - x * height * .023) / z, cy + (v * height - y * height * .012) / z];
      if (!front) {
        for (let i = 0; i < (wide ? 5200 : 2600); i++) {
          const theta = random(i) * 2 * PI, rad = Math.sqrt(random(i + 7832));
          const u = cos(theta) * rad, v = sin(theta) * rad;
          const [a, b] = project(u, v * .079, 1.05 - v * .26);
          ctx.globalAlpha = (1 - rad * .93) * .76;
          this.dot(a, b, size, random(i * 4) > .4 ? artBlade : artShrub);
        }
        ctx.globalAlpha = 1;
        ctx.save(); ctx.translate(cx - x * height * .023, cy - y * height * .012);
        ctx.scale(height * .285, height * .032);
        const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        shadow.addColorStop(0, 'rgba(10,57,35,.31)'); shadow.addColorStop(1, 'rgba(10,57,35,0)');
        ctx.fillStyle = shadow; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
      }
      const edge = min(.82, height * .31 / spread);
      for (let i = 0; i < (wide ? 190 : 95); i++) {
        const z = .76 + random(i + 7) * .62;
        if ((z < 1) !== front) continue;
        const u = (i % 2 ? -1 : 1) * (edge + random(i + 40) * (1 - edge) * .96);
        const [a, b] = project(u * z, (1 - z) * .17 + random(i + 160) * .032, z);
        const scale = size / z * .89, tall = round((1.24 - abs(u)) * 17 * random(i + 107) + 2);
        const wind = sin(t * 1.8 + i / 16);
        ctx.globalAlpha = .82 * (1.65 - z);
        for (let j = 0; j < tall; j++) this.dot(a + round((cos(i) * .42 + wind * .13) * j) * scale, b - j * scale, scale + .25, i % 3 ? moss : leaf);
      }
      ctx.globalAlpha = 1;
      if (this.meadow === 'plain') return;
      for (const [u, v, z, len] of [[-.71, -.01, 1.1, 15], [.61, .01, .88, 20], [.81, 0, 1.11, 10], [-.54, .036, .81, 9]]) {
        if ((z < 1) !== front) continue;
        const [a, b] = project(u * z, v, z), s = size / z, wind = .15 * sin(1.6 * t + u) + .06;
        for (let j = 0; j < len; j++) this.dot(a + round(j * wind) * s, b - j * s, s + .3, moss);
        const root = a + round(len * wind) * s, tip = b - len * s;
        for (let j = 0; j < 5; j++) this.dot(root + cos(j * 1.257) * s * 1.78 - s * .5, tip + sin(j * 1.257) * s * 1.78 - s * .5, s * 2, j % 2 ? artPollen : petal);
        this.dot(root, tip, s * 1.4, paper);
      }
      if (this.meadow === 'wide') return;
      for (const [i, [u, v, z]] of [[-.67, -.48, 1.45], [.75, -.37, .62], [-.8, -.22, .79], [.57, -.64, 1.3]].entries()) {
        if ((z < 1) !== front) continue;
        const [a, b] = project((u + .055 * sin(.8 * t + i * 4)) * z, (v + .045 * cos(1.25 * t + i * 2)) * z, z);
        if (i > 1) this.star(a, b, size * 1.04 / z, i === 3 ? moss : artStar);
        else this.butterfly(a, b, size * (i ? .92 : .70), t + i * .8);
      }
    }
    draw() {
      const {ctx, width, height, time} = this;
      if (!width || !height) return;
      ctx.setTransform(this.pixel, 0, 0, this.pixel, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const grass = this.meadow !== 'none', set = this.box.dataset.set !== undefined && window.GINA_SETS?.[this.state];
      if (set) set.back(ctx, width, height, time, hue);
      if (grass) this.garden(false);
      this.portrait();
      if (grass) this.garden(true);
      if (set) set.front?.(ctx, width, height, time, hue);
      while (this.trail.length && time - this.trail[0].start > .55) this.trail.shift();
      for (const spot of this.trail) {
        const age = (time - spot.start) / .55;
        ctx.globalAlpha = (1 - age) * .9;
        this.star(spot.a + 5 * sin(age * PI), spot.b - 18 * age, 1.65 - age, spot.color);
      }
      ctx.globalAlpha = 1;
      this.box.classList.add('drawn');
    }
    tick(now) {
      if (paused || !this.seen || document.hidden) return;
      this.frame = requestAnimationFrame(this.tick);
      if (this.previous && now - this.previous < 31) return;
      const dt = this.previous ? min((now - this.previous) / 1000, .14) : 0;
      this.previous = now; this.time += dt; this.phase++;
      const focus = 1 - Math.exp(-dt * 11), ease = 1 - Math.exp(-dt * 4.6);
      this.gazeX += (this.aimX - this.gazeX) * focus; this.gazeY += (this.aimY - this.gazeY) * focus;
      this.x += (this.aimX - this.x) * ease; this.y += (this.aimY - this.y) * ease;
      this.draw();
    }
    sync() {
      cancelAnimationFrame(this.frame); this.previous = 0;
      if (paused && this.trail.length) { this.trail.length = 0; this.draw(); }
      if (!paused && this.seen && !document.hidden) this.frame = requestAnimationFrame(this.tick);
    }
    rest() { this.x = this.y = this.gazeX = this.gazeY = this.aimX = this.aimY = 0; this.draw(); }
    look(e) {
      const r = this.canvas.getBoundingClientRect();
      this.aimX = bound((e.clientX - r.x - r.width / 2) / (innerWidth / 2));
      this.aimY = bound((e.clientY - r.y - r.height / 2) / (innerHeight / 2));
      const a = e.clientX - r.x, b = e.clientY - r.y;
      if (!['full', 'open'].includes(this.meadow) || a < 0 || b < 0 || a > this.width || b > this.height || abs(a - this.width / 2) < this.height * .28) return;
      const last = this.trail.at(-1);
      if (last && (this.time === last.start || Math.hypot(a - last.a, b - last.b) < 28)) return;
      this.trail.push({a, b, start: this.time, color: this.phase % 2 ? moss : artSpark});
    }
  }

  const motion = document.querySelector('[data-motion]');
  function syncAll() {
    if (motion) {
      motion.textContent = paused ? 'play animation' : 'pause animation';
      motion.toggleAttribute('data-stopped', paused);
    }
    document.documentElement.toggleAttribute('data-still', paused);
    scenes.forEach(s => s.sync());
  }

  /* A withheld value turns into pixels. The text leaves the page before the effect starts. */
  function withhold(el, note = 'withheld') {
    if (el.dataset.withheld !== undefined) return;
    const {width, height} = el.getBoundingClientRect(), style = getComputedStyle(el), text = el.textContent;
    el.textContent = ''; el.dataset.withheld = '';
    const label = Object.assign(document.createElement('span'), {className: 'withheld-label', textContent: note});
    const canvas = Object.assign(make(1, 1), {className: 'grain'});
    canvas.setAttribute('aria-hidden', 'true');
    el.append(canvas, label);
    const cell = 3, w = Math.ceil(max(84, min(width, 126)) / cell), h = Math.ceil(24 / cell);
    canvas.width = w * cell; canvas.height = h * cell;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const probe = make(w * cell, h * cell).getContext('2d', {willReadFrequently: true});
    probe.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
    probe.fillText(text, 0, 17, w * cell);
    const seen = probe.getImageData(0, 0, w * cell, h * cell).data, dots = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, lit = seen[((y * cell + 1) * w * cell + x * cell + 1) * 4 + 3] > 40;
      const stays = random(i + 11) < .44;
      if (lit || stays) dots.push({x, y, lit, stays, r: random(i + 3), color: random(i * 5) > .5 ? moss : artGrain});
    }
    const paint = p => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const d of dots) {
        const k = bound((p * 1.6 - d.r * .6)), q = max(0, k);
        ctx.globalAlpha = d.stays ? (d.lit ? 1 : q) : 1 - q;
        ctx.fillStyle = d.lit && q < .5 ? ink : d.color;
        ctx.fillRect(d.x * cell, (d.y + (d.stays ? 0 : round(q * 3))) * cell, cell, cell);
      }
    };
    if (paused || reduce.matches || !width) return paint(1);
    const start = performance.now();
    const run = now => { const p = min(1, (now - start) / 520); paint(p); if (p < 1 && canvas.isConnected) requestAnimationFrame(run); };
    requestAnimationFrame(run);
  }
  function reveal(el, text) { delete el.dataset.withheld; el.textContent = text; }

  window.Gina = {STATES, withhold, reveal, show(box, state) { box.dataset.gina = state; }};

  if (motion) { motion.hidden = false; motion.onclick = () => {
    paused = !paused; chosen = true;
    try { sessionStorage.setItem('gina-motion', paused ? 'off' : 'on'); } catch {}
    syncAll();
  }; }
  if (art && window.Path2D && window.ResizeObserver) {
    prepare();
    document.querySelectorAll('[data-gina]').forEach(box => new Scene(box));
  } else if (motion) motion.hidden = true;
  addEventListener('pointermove', e => { if (!paused && e.pointerType === 'mouse') scenes.forEach(s => s.seen && s.look(e)); }, {passive: true});
  document.documentElement.addEventListener('pointerleave', () => scenes.forEach(s => { s.aimX = s.aimY = 0; }));
  document.addEventListener('visibilitychange', syncAll);
  reduce.addEventListener('change', () => { if (!reduce.matches && chosen) return; paused = reduce.matches; if (paused) scenes.forEach(s => s.rest()); syncAll(); });
  syncAll();
})();
