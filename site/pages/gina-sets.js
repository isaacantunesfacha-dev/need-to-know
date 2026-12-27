/* Pixel backdrops, one for each of Gina's six states. Load before gina.js, then add data-set to a scene.
   gina.js passes in hue, which holds the colors from gina.css. */
(() => {
  'use strict';
  const {sin, hypot, floor, ceil, max, min} = Math;
  const random = n => { const r = sin(n * 91.17 + 4.7) * 15731; return r - floor(r); };
  // A 4 x 4 ordered dither turns soft shading into clean pixels.
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(n => (n + .5) / 16);
  const cached = new Map();
  const cellOf = height => max(2, floor(height / 118));

  // Paints a still picture once for each size. shade(x, y, columns, rows) returns [color under, color over, amount].
  function still(name, ctx, width, height, shade) {
    const cell = cellOf(height), cols = ceil(width / cell), rows = ceil(height / cell), key = name + cols + 'x' + rows;
    let canvas = cached.get(key);
    if (!canvas) {
      if (cached.size > 12) cached.clear();
      canvas = Object.assign(document.createElement('canvas'), {width: cols, height: rows});
      const c = canvas.getContext('2d');
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const [under, over, amount] = shade(x, y, cols, rows);
        const color = amount > bayer[(y % 4) * 4 + x % 4] ? over : under;
        if (color) { c.fillStyle = color; c.fillRect(x, y, 1, 1); }
      }
      cached.set(key, canvas);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(canvas, 0, 0, cols * cell, rows * cell);
    return {cell, cols, rows};
  }
  const hill = (x, cols, base, tall, turn) => base - tall * sin((x / cols) * 3.1 + turn) - .012 * sin(x * .21 + turn * 5);

  window.GINA_SETS = {
    // A full moon: she listens.
    listening: {
      back(ctx, width, height, time, hue) {
        const {cell, cols, rows} = still('listening', ctx, width, height, (x, y, c, r) => {
          const ground = hill(x, c, .9, .05, .1), v = y / r;
          if (v > ground) return [hue.artHill, hue.artHillLit, min(1, (v - ground) * 7)];
          const d = hypot(x - c * .5, y - r * .5) / (min(c, r * .8) * .43);
          if (d < 1) {
            const w = min(c, r * .8);
            const crater = [[.34, .3, .07], [.7, .27, .05], [.77, .55, .08], [.22, .55, .05]].some(([a, b, q]) => hypot(x - c * .5 - (a - .5) * w, y - r * b) < w * q);
            return crater ? [hue.artMoon, hue.artCrater, .5] : [hue.paper, hue.artMoon, max(0, d * 1.5 - .75)];
          }
          return [hue.deep, hue.artHill, max(0, .75 - (d - 1) * 1.5)];
        });
        for (let i = 0; i < 34; i++) {
          const x = floor(random(i) * cols), y = floor(random(i + 60) * rows * .8);
          if (hypot(x - cols * .5, y - rows * .5) < min(cols, rows * .8) * .47) continue;
          ctx.fillStyle = i % 4 ? hue.sprout : hue.petal;
          ctx.globalAlpha = .55 + .45 * sin(time * 1.4 + i * 2.1);
          const big = i % 7 === 0;
          ctx.fillRect(x * cell, y * cell, cell, cell);
          if (big) { ctx.fillRect((x - 1) * cell, y * cell, cell * 3, cell); ctx.fillRect(x * cell, (y - 1) * cell, cell, cell * 3); }
        }
        ctx.globalAlpha = 1;
      },
    },
    // A locked garden gate: the field stays in.
    blocked: {
      back(ctx, width, height, time, hue) {
        still('blocked', ctx, width, height, (x, y, c, r) => {
          const v = y / r, far = hill(x, c, .56, .06, 1.2), near = hill(x, c, .78, .04, 2.9);
          if (v > near) return [hue.leaf, hue.moss, min(1, (v - near) * 3.4)];
          if (v > far) return [hue.artField, hue.leaf, min(1, (v - far) * 3)];
          return [hue.artHaze, hue.sprout, max(0, v * 1.5 - .25)];
        });
      },
      front(ctx, width, height, time, hue) {
        const cell = cellOf(height), cols = ceil(width / cell), rows = ceil(height / cell);
        const box = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(floor(x) * cell, floor(y) * cell, w * cell, h * cell); };
        const top = floor(rows * .74), gap = 13, middle = floor(cols / 2);
        for (const y of [top + 6, top + 19]) { box(0, y - 1, cols, 5, hue.deep); box(0, y, cols, 3, hue.artRail); }
        for (let x = middle % gap - gap; x < cols; x += gap) {
          const lift = Math.abs(x + 3 - middle) < gap * 2 ? 5 : 0, y = top - lift;
          box(x + 2, y - 3, 4, 1, hue.deep); box(x + 1, y - 2, 6, 1, hue.deep); box(x, y - 1, 8, rows, hue.deep);
          box(x + 3, y - 2, 2, 1, hue.hair); box(x + 2, y - 1, 4, 1, hue.hair); box(x + 1, y, 6, rows, hue.hair);
        }
        const lock = middle - 7, y = top + 6;
        box(lock + 2, y - 6, 11, 8, hue.deep); box(lock + 5, y - 3, 5, 5, hue.paper);
        box(lock, y, 15, 13, hue.deep); box(lock + 1, y + 1, 13, 11, hue.clay); box(lock + 1, y + 1, 13, 2, hue.artLockLit);
        box(lock + 6, y + 5, 3, 3, hue.deep); box(lock + 7, y + 8, 1, 2, hue.deep);
      },
    },
    // Drafts on a clothesline: ready to be read.
    review: {
      back(ctx, width, height, time, hue) {
        const {cell, cols, rows} = still('review', ctx, width, height, (x, y, c, r) => {
          const v = y / r, near = hill(x, c, .84, .05, 2.4), far = hill(x, c, .68, .07, .5);
          if (v > near) return [hue.leaf, hue.moss, min(1, (v - near) * 5)];
          if (v > far) return [hue.sprout, hue.leaf, min(1, (v - far) * 3.4)];
          return [hue.petalTint, hue.artHaze, min(1, v * 1.9)];
        });
        const box = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(floor(x) * cell, floor(y) * cell, w * cell, h * cell); };
        const line = x => rows * .1 + rows * .09 * sin((x / cols) * Math.PI);
        for (let x = 0; x < cols; x++) box(x, line(x), 1, 1, hue.deep);
        const count = max(2, floor(cols / 26)), gap = cols / count;
        for (let i = 0; i < count; i++) {
          const x = floor(gap * (i + .5) - 8), y = floor(line(x + 8)) + 1, sway = sin(time * 1.3 + i * 1.7) > .35 ? 1 : 0;
          for (let j = 0; j < 22; j++) {
            const shift = j > 12 ? sway : 0;
            box(x + shift, y + j, 17, 1, hue.deep);
            if (j && j < 21) box(x + 1 + shift, y + j, 15, 1, hue.card);
            if (j > 5 && j < 18 && j % 3 === 0) box(x + 3 + shift, y + j, j === 15 ? 6 : 11, 1, i % 3 === 1 && j === 9 ? hue.petal : hue.artWriting);
          }
          box(x + 3, y - 2, 2, 5, hue.moss); box(x + 12, y - 2, 2, 5, hue.moss);
        }
      },
    },
    // Rain: nothing to do but wait.
    waiting: {
      back(ctx, width, height, time, hue) {
        const {cell, cols, rows} = still('waiting', ctx, width, height, (x, y, c, r) => {
          const v = y / r, near = hill(x, c, .85, .04, .9), far = hill(x, c, .7, .06, 2.7);
          if (v > near) return [hue.moss, hue.artPine, min(1, (v - near) * 5)];
          if (v > far) return [hue.artWetHill, hue.moss, min(1, (v - far) * 3)];
          const cloud = [[.08, .1, .2], [.27, .05, .19], [.5, .07, .2], [.72, .04, .2], [.93, .1, .21]].some(([a, b, q]) => hypot(x - c * a, (y - r * b) * 1.7) < max(c, r * .8) * q * .9);
          return cloud ? [hue.artCloud, hue.artCloudLit, min(1, v * 4.2)] : [hue.artRainSky, hue.artRainDusk, min(1, v * 1.2)];
        });
        for (let i = 0; i < cols * .8; i++) {
          const fall = (random(i + 9) + time * (.55 + random(i) * .25)) % 1, y = rows * (.2 + fall * .72);
          ctx.fillStyle = i % 3 ? hue.artRain : hue.artRainDark;
          ctx.fillRect(floor(random(i * 3) * cols - fall * 4) * cell, floor(y) * cell, cell, cell * 3);
        }
        ctx.fillStyle = hue.artRipple;
        for (let i = 0; i < 7; i++) {
          const age = (random(i + 31) + time * .8) % 1, w = 1 + floor(age * 5), x = floor(random(i + 77) * cols), y = floor(rows * (.92 + random(i + 5) * .06));
          ctx.fillRect((x - w) * cell, y * cell, cell, cell); ctx.fillRect((x + w) * cell, y * cell, cell, cell);
        }
      },
    },
    // Dusk: the day is done.
    closed: {
      back(ctx, width, height, time, hue) {
        const {cell, cols, rows} = still('closed', ctx, width, height, (x, y, c, r) => {
          const v = y / r, near = hill(x, c, .87, .04, 1.9), far = hill(x, c, .7, .07, .3);
          if (v > near) return [hue.deep, hue.action, max(0, .5 - (v - near) * 5)];
          if (v > far) return [hue.artHill, hue.deep, min(1, (v - far) * 4)];
          const d = hypot(x - c * .5, y - r * .64) / (min(c, r * .8) * .46);
          if (d < 1) return [hue.artRay, hue.artAmber, min(1, v * 1.3 - .2)];
          return v < .34 ? [hue.action, hue.moss, v * 2.6] : [hue.moss, hue.petal, min(.95, (v - .34) * 2.2)];
        });
        for (let i = 0; i < 18; i++) {
          ctx.fillStyle = hue.petalTint; ctx.globalAlpha = .5 + .5 * sin(time + i * 2.4);
          ctx.fillRect(floor(random(i + 3) * cols) * cell, floor(random(i + 50) * rows * .3) * cell, cell, cell);
        }
        ctx.globalAlpha = 1;
        const box = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect((hx + x) * cell, (hy + y) * cell, w * cell, h * cell); };
        const hx = floor(cols * .06), hy = floor(rows * hill(cols * .06 + 7, cols, .7, .07, .3)) - 11;
        for (let j = 0; j < 6; j++) box(6 - j, j - 5, 3 + 2 * j, 1, hue.artCabin);
        box(1, 1, 13, 13, hue.artCabin); box(4, 4, 3, 4, hue.artLamp); box(9, 4, 3, 4, hue.artLamp);
      },
    },
    // Sunrise: someone said yes.
    approved: {
      back(ctx, width, height, time, hue) {
        const {cell, cols, rows} = still('approved', ctx, width, height, (x, y, c, r) => {
          const v = y / r, near = hill(x, c, .87, .05, .2), far = hill(x, c, .72, .07, 2.2);
          if (v > near) return [hue.moss, hue.action, min(1, (v - near) * 6)];
          if (v > far) return [hue.leaf, hue.moss, min(1, (v - far) * 4)];
          const dx = x - c * .5, dy = y - r * .56, d = hypot(dx, dy) / (min(c, r * .8) * .4);
          if (d < 1) return [hue.artLamp, hue.petal, max(0, d * 1.4 - .55)];
          const ray = sin(Math.atan2(dy, dx) * 18) > .25;
          return [hue.petalTint, hue.artRay, ray ? max(0, .95 - (d - 1) * .8) : max(0, .25 - (d - 1) * .4)];
        });
        ctx.fillStyle = hue.deep;
        for (let i = 0; i < 3; i++) {
          const x = floor(cols * (.1 + .3 * i) + ((time * 2.2) % 12)), y = floor(rows * (.1 + .05 * (i % 2))), up = sin(time * 5 + i) > 0 ? -1 : 1;
          for (const [a, b] of [[-3, up], [-2, 0], [-1, 0], [0, 1], [1, 0], [2, 0], [3, up]]) ctx.fillRect((x + a) * cell, (y + b) * cell, cell, cell);
        }
      },
    },
  };
})();
