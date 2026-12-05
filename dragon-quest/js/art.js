/* ============================================================
   art.js — procedural pixel-art: terrain, props, buildings
   All art is generated at load time into offscreen canvases.
   ============================================================ */
(function () {
  'use strict';
  const DQ = window.DQ, U = DQ.util;
  const Art = (DQ.Art = {});

  /* ---------- palettes ---------- */
  const PAL = (Art.PAL = {
    grass: { base: '#4f9448', dark: '#46853f', deep: '#3c7438', light: '#61a957', blade: '#79c268' },
    darkgrass: { base: '#3b6d39', dark: '#335f32', deep: '#2b512b', light: '#4b8344', blade: '#5f9a54' },
    path: { base: '#c1a06f', dark: '#ac8a58', deep: '#96764a', light: '#d3b586' },
    sand: { base: '#ddc78f', dark: '#cbb276', deep: '#b99e63', light: '#ecd9a9' },
    water: { deep: '#1d4f77', base: '#2a6b9e', mid: '#347cb2', light: '#4b95c9', foam: '#cfeaf4', glint: '#9edcf0' },
    stone: { base: '#8c909b', dark: '#6f747f', deep: '#585d68', light: '#a6abb5', mortar: '#4d525d' },
    wood: { base: '#9c6b3e', dark: '#805431', deep: '#664223', light: '#b58250' },
    carpet: { base: '#8c2333', dark: '#741c2a', light: '#a63142', gold: '#d9b35a' },
    cave: { base: '#4a4540', dark: '#3c3834', deep: '#302d2a', light: '#5c564e' },
    cavewall: { base: '#2c292c', dark: '#242124', deep: '#191719', light: '#3b383e', crystal: '#8a7ae0' },
  });

  function spr(w, h, ax, ay, draw) {
    const { c, ctx } = U.mc(w, h);
    draw(ctx, w, h);
    return { c, w, h, ax: ax == null ? w / 2 : ax, ay: ay == null ? h - 4 : ay };
  }

  Art.spr = spr;
  Art.rectO = rectO;
  Art.ellipseO = ellipseO;

  function rectO(ctx, x, y, w, h, fill, outline) {
    if (outline) {
      ctx.fillStyle = outline;
      ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    }
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  }

  function ellipseO(ctx, cx, cy, rx, ry, fill, outline) {
    if (outline) U.ellipse(ctx, cx, cy, rx + 1.2, ry + 1.2, outline);
    U.ellipse(ctx, cx, cy, rx, ry, fill);
  }

  /* ============================================================
     TILES
     ============================================================ */
  function makeGrass(seed, dark, flowers) {
    const p = dark ? PAL.darkgrass : PAL.grass;
    const { c, ctx } = U.mc(32, 32);
    const rng = new U.RNG(seed);
    ctx.fillStyle = p.base;
    ctx.fillRect(0, 0, 32, 32);

    // mottled patches
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = rng.chance(0.5) ? p.dark : p.light;
      U.ellipse(ctx, rng.int(3, 29), rng.int(3, 29), rng.int(2, 4), rng.int(1, 2), ctx.fillStyle);
    }
    // speckle
    for (let i = 0; i < 30; i++) {
      ctx.fillStyle = rng.chance(0.5) ? p.deep : p.light;
      ctx.fillRect(rng.int(0, 31), rng.int(0, 31), 1, 1);
    }
    // grass blades
    for (let i = 0; i < 8; i++) {
      const x = rng.int(2, 29), y = rng.int(4, 29);
      ctx.fillStyle = p.deep;
      ctx.fillRect(x, y + 1, 1, 4);
      ctx.fillStyle = p.blade;
      ctx.fillRect(x, y, 1, 3);
      if (rng.chance(0.6)) {
        ctx.fillStyle = p.blade;
        ctx.fillRect(x + 1, y + 2, 1, 2);
      }
    }
    if (flowers) {
      const colors = ['#f4dc62', '#f2839a', '#f2f0e2', '#c59cf0'];
      for (let i = 0; i < 3; i++) {
        const x = rng.int(4, 27), y = rng.int(5, 26);
        const col = rng.pick(colors);
        ctx.fillStyle = '#3d7038';
        ctx.fillRect(x, y + 1, 1, 4);
        ctx.fillStyle = col;
        ctx.fillRect(x - 1, y, 1, 2);
        ctx.fillRect(x + 1, y, 1, 2);
        ctx.fillRect(x, y - 1, 1, 1);
        ctx.fillRect(x, y + 1, 1, 1);
        ctx.fillStyle = '#ffe9a0';
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return { c, w: 32, h: 32 };
  }

  function makePath(seed, mask) {
    const p = PAL.path;
    const { c, ctx } = U.mc(32, 32);
    const rng = new U.RNG(seed);
    ctx.fillStyle = p.base; ctx.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = rng.chance(0.5) ? p.dark : p.light;
      U.ellipse(ctx, rng.int(1, 30), rng.int(1, 30), rng.int(2, 5), rng.int(1, 2), ctx.fillStyle);
    }
    for (let i = 0; i < 34; i++) {
      ctx.fillStyle = rng.chance(0.5) ? p.deep : p.light;
      ctx.fillRect(rng.int(0, 31), rng.int(0, 31), 1, 1);
    }
    // pebbles
    for (let i = 0; i < 3; i++) {
      const x = rng.int(3, 27), y = rng.int(3, 27);
      ctx.fillStyle = '#8f8b80'; ctx.fillRect(x, y, 3, 2);
      ctx.fillStyle = '#b9b3a4'; ctx.fillRect(x, y, 2, 1);
    }
    // sparse grass at edge
    if (rng.chance(0.55)) {
      const x = rng.int(2, 29), y = rng.int(2, 4);
      ctx.fillStyle = p.dark; ctx.fillRect(x, y, 1, 3);
      ctx.fillStyle = '#6a9a50'; ctx.fillRect(x, y, 1, 2);
    }
    // Erase a soft, irregular fringe on sides that do not continue into
    // another path tile, so dirt roads blend into the grass instead of
    // looking like a staircase of hard squares.
    if (mask != null && mask !== 15) {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000';
      const sides = [
        [0, !(mask & 1)], [1, !(mask & 2)], [2, !(mask & 4)], [3, !(mask & 8)],
      ];
      sides.forEach(([side, cut]) => {
        if (!cut) return;
        for (let i = 0; i < 12; i++) {
          const t = (i / 11) * 34 - 1 + rng.int(-2, 2);
          let x, y;
          if (side === 0) { x = t; y = -rng.int(1, 4); }
          else if (side === 2) { x = t; y = 32 + rng.int(1, 4); }
          else if (side === 1) { x = 32 + rng.int(1, 4); y = t; }
          else { x = -rng.int(1, 4); y = t; }
          U.circle(ctx, x, y, rng.int(3, 6), '#000');
        }
      });
      ctx.restore();
    }
    return { c, w: 32, h: 32 };
  }

  function makeSand(seed) {
    const p = PAL.sand;
    const { c, ctx } = U.mc(32, 32);
    const rng = new U.RNG(seed);
    ctx.fillStyle = p.base; ctx.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = rng.chance(0.5) ? p.dark : p.light;
      U.ellipse(ctx, rng.int(2, 30), rng.int(2, 30), rng.int(2, 5), rng.int(1, 2), ctx.fillStyle);
    }
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = rng.chance(0.6) ? p.dark : '#f2e6bd';
      ctx.fillRect(rng.int(0, 31), rng.int(0, 31), 1, 1);
    }
    // ripples
    for (let i = 0; i < 2; i++) {
      const y = rng.int(4, 27);
      ctx.fillStyle = p.dark;
      for (let x = 3; x < 29; x += 2) ctx.fillRect(x, y + (Math.sin(x * 0.6) > 0 ? 0 : 1), 1, 1);
      ctx.fillStyle = p.light;
      for (let x = 3; x < 29; x += 2) ctx.fillRect(x, y + 1 + (Math.sin(x * 0.6) > 0 ? 0 : 1), 1, 1);
    }
    if (rng.chance(0.3)) {
      // tiny shell
      ctx.fillStyle = '#f7efe0'; ctx.fillRect(rng.int(4, 26), rng.int(4, 26), 3, 2);
      ctx.fillStyle = '#c9ab80'; ctx.fillRect(rng.int(4, 26), rng.int(4, 26), 1, 1);
    }
    return { c, w: 32, h: 32 };
  }

  function makeWaterBase(deep) {
    const p = PAL.water;
    const { c, ctx } = U.mc(32, 32);
    const rng = new U.RNG(deep ? 991 : 313);
    ctx.fillStyle = deep ? p.deep : p.base;
    ctx.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = rng.chance(0.5) ? (deep ? '#184363' : p.mid) : (deep ? '#245a85' : p.deep);
      U.ellipse(ctx, rng.int(0, 31), rng.int(0, 31), rng.int(3, 8), rng.int(1, 2), ctx.fillStyle);
    }
    if (!deep) {
      ctx.fillStyle = p.mid;
      for (let i = 0; i < 3; i++) ctx.fillRect(rng.int(0, 31), rng.int(0, 31), rng.int(3, 7), 1);
    }
    return { c, w: 32, h: 32 };
  }

  function makeWaterOverlay(frame) {
    const { c, ctx } = U.mc(32, 32);
    const p = PAL.water;
    const off = frame * 6;
    ctx.fillStyle = p.glint;
    // long wave lines that scroll
    for (let k = 0; k < 2; k++) {
      const y = (7 + k * 13 + off) % 32;
      const start = (k * 9 + frame * 5) % 28;
      for (let x = 0; x < 12; x++) {
        ctx.globalAlpha = 0.55;
        ctx.fillRect((start + x) % 32, y + (x > 6 ? 1 : 0), 1, 1);
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = p.foam;
    for (let k = 0; k < 2; k++) {
      const x = (10 + k * 14 + off * 2) % 30;
      const y = (20 + k * 6 - off) % 32;
      ctx.fillRect(x, y, 3, 1);
      ctx.fillRect(x + 4, y + 1, 2, 1);
    }
    return { c, w: 32, h: 32 };
  }

  function makeStone(seed) {
    const p = PAL.stone;
    const { c, ctx } = U.mc(32, 32);
    const rng = new U.RNG(seed);
    ctx.fillStyle = p.mortar; ctx.fillRect(0, 0, 32, 32);
    const split = rng.chance(0.5) ? 16 : 14;
    const blocks = [
      [1, 1, split - 2, 14], [split + 1, 1, 31 - split, 14],
      [1, 17, 31, 14],
    ];
    blocks.forEach(([x, y, w, h], i) => {
      ctx.fillStyle = i % 2 ? p.base : p.light;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = p.base;
      ctx.fillRect(x, y + h - 2, w, 2);
      ctx.fillStyle = p.light;
      ctx.fillRect(x, y, w, 1);
      ctx.fillStyle = p.deep;
      ctx.fillRect(x + w - 1, y, 1, h);
    });
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = rng.chance(0.5) ? p.dark : p.light;
      ctx.fillRect(rng.int(0, 31), rng.int(0, 31), 1, 1);
    }
    return { c, w: 32, h: 32 };
  }

  function makeWood(seed) {
    const p = PAL.wood;
    const { c, ctx } = U.mc(32, 32);
    const rng = new U.RNG(seed);
    ctx.fillStyle = p.deep; ctx.fillRect(0, 0, 32, 32);
    for (let row = 0; row < 4; row++) {
      const y = row * 8;
      ctx.fillStyle = row % 2 ? p.base : p.dark;
      ctx.fillRect(0, y + 1, 32, 7);
      ctx.fillStyle = p.light;
      ctx.fillRect(0, y + 1, 32, 1);
      ctx.fillStyle = p.deep;
      ctx.fillRect(0, y + 7, 32, 1);
      // plank seams
      const seam = (row * 13 + 7) % 32;
      ctx.fillStyle = p.deep;
      ctx.fillRect(seam, y + 1, 1, 7);
      // grain
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = rng.chance(0.5) ? p.deep : p.light;
        ctx.fillRect(rng.int(0, 27), y + rng.int(2, 6), rng.int(2, 5), 1);
      }
    }
    return { c, w: 32, h: 32 };
  }

  function makeCarpet(seed) {
    const p = PAL.carpet;
    const { c, ctx } = U.mc(32, 32);
    const rng = new U.RNG(seed);
    ctx.fillStyle = p.base; ctx.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 20; i++) {
      ctx.fillStyle = rng.chance(0.5) ? p.dark : p.light;
      ctx.fillRect(rng.int(0, 31), rng.int(0, 31), 1, 1);
    }
    // faint diamond weave
    ctx.fillStyle = 'rgba(217,179,90,.18)';
    for (let d = -32; d < 32; d += 8) {
      for (let i = 0; i < 32; i++) {
        const x = i, y = (i + d + 64) % 32;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return { c, w: 32, h: 32 };
  }

  function makeCaveFloor(seed) {
    const p = PAL.cave;
    const { c, ctx } = U.mc(32, 32);
    const rng = new U.RNG(seed);
    ctx.fillStyle = p.base; ctx.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 11; i++) {
      ctx.fillStyle = rng.chance(0.5) ? p.dark : p.light;
      U.ellipse(ctx, rng.int(0, 31), rng.int(0, 31), rng.int(2, 6), rng.int(1, 3), ctx.fillStyle);
    }
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = rng.chance(0.5) ? p.deep : p.light;
      ctx.fillRect(rng.int(0, 31), rng.int(0, 31), 1, 1);
    }
    if (rng.chance(0.4)) {
      const x = rng.int(4, 26), y = rng.int(4, 26);
      ctx.fillStyle = p.deep;
      ctx.fillRect(x, y, 4, 1);
      ctx.fillRect(x + 1, y + 1, 2, 1);
      ctx.fillStyle = p.light;
      ctx.fillRect(x + 1, y - 1, 2, 1);
    }
    return { c, w: 32, h: 32 };
  }

  function makeCaveWall(seed) {
    const p = PAL.cavewall;
    const { c, ctx } = U.mc(32, 32);
    const rng = new U.RNG(seed);
    ctx.fillStyle = p.base; ctx.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = rng.chance(0.55) ? p.dark : p.light;
      U.ellipse(ctx, rng.int(0, 31), rng.int(0, 31), rng.int(3, 8), rng.int(2, 4), ctx.fillStyle);
    }
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = rng.chance(0.5) ? p.deep : '#454149';
      ctx.fillRect(rng.int(0, 31), rng.int(0, 31), 1, 1);
    }
    if (rng.chance(0.22)) {
      const x = rng.int(6, 26), y = rng.int(6, 26);
      ctx.fillStyle = '#5b4fa8';
      ctx.fillRect(x, y, 2, 5);
      ctx.fillRect(x + 1, y - 2, 1, 3);
      ctx.fillStyle = p.crystal;
      ctx.fillRect(x, y + 1, 1, 3);
      ctx.fillStyle = '#c9bfff';
      ctx.fillRect(x, y + 1, 1, 1);
    }
    return { c, w: 32, h: 32 };
  }

  function makeBridge() {
    const p = PAL.wood;
    const { c, ctx } = U.mc(32, 32);
    ctx.fillStyle = p.deep; ctx.fillRect(0, 0, 32, 32);
    for (let x = 0; x < 32; x += 8) {
      ctx.fillStyle = (x / 8) % 2 ? p.base : p.light;
      ctx.fillRect(x + 1, 0, 6, 32);
      ctx.fillStyle = p.deep;
      ctx.fillRect(x + 7, 0, 1, 32);
      for (let i = 0; i < 3; i++) ctx.fillRect(x + 2 + ((x * 3 + i * 7) % 4), i * 11 + 3, 2, 1);
    }
    ctx.fillStyle = '#3f3a33';
    ctx.fillRect(0, 0, 32, 2);
    ctx.fillRect(0, 30, 32, 2);
    return { c, w: 32, h: 32 };
  }

  function makeVoid() {
    const { c, ctx } = U.mc(32, 32);
    ctx.fillStyle = '#0a0a10'; ctx.fillRect(0, 0, 32, 32);
    return { c, w: 32, h: 32 };
  }

  /* ============================================================
     PROPS
     ============================================================ */
  function drawTree(seed, kind) {
    const W = 96, H = 118;
    const rng = new U.RNG(seed);
    const cx = W / 2, base = H - 4;
    const isPine = kind === 'pine';
    return spr(W, H, cx, base, (ctx) => {
      if (isPine) {
        // trunk
        ctx.fillStyle = '#3f2a1a';
        ctx.fillRect(cx - 5, base - 18, 10, 18);
        ctx.fillStyle = '#5d3d24';
        ctx.fillRect(cx - 4, base - 18, 3, 18);
        // layered triangle
        const layers = [
          { y: 82, w: 40 }, { y: 60, w: 33 }, { y: 40, w: 26 }, { y: 22, w: 18 }, { y: 8, w: 10 },
        ];
        layers.forEach((L, idx) => {
          const top = L.y - 24;
          for (let yy = top; yy <= L.y; yy++) {
            const t = (yy - top) / (L.y - top);
            const half = Math.max(2, Math.round(L.w * t));
            const jag = Math.round(Math.sin(yy * 1.7 + idx) * 1.5);
            ctx.fillStyle = idx % 2 ? '#2c5b34' : '#336a3b';
            ctx.fillRect(cx - half + jag, yy, half * 2, 1);
            ctx.fillStyle = '#24502c';
            ctx.fillRect(cx + half - 2 + jag, yy, 3, 1);
            if (t > 0.25 && t < 0.9 && (yy + idx) % 5 === 0) {
              ctx.fillStyle = '#4a7f45';
              ctx.fillRect(cx - half + 3 + jag, yy, Math.max(2, half - 5), 1);
            }
          }
        });
        // top tip
        ctx.fillStyle = '#3b723f';
        ctx.fillRect(cx, 0, 1, 8);
      } else {
        // trunk with roots
        ctx.fillStyle = '#3f2a18';
        ctx.fillRect(cx - 7, 62, 14, base - 62);
        ctx.fillStyle = '#5f3f24';
        ctx.fillRect(cx - 5, 62, 5, base - 62);
        ctx.fillStyle = '#7a5430';
        ctx.fillRect(cx - 3, 64, 2, base - 68);
        ctx.fillStyle = '#3f2a18';
        ctx.fillRect(cx - 13, base - 10, 8, 6);
        ctx.fillRect(cx + 5, base - 10, 9, 6);
        ctx.fillRect(cx - 17, base - 6, 9, 3);
        ctx.fillRect(cx + 8, base - 6, 10, 3);
        // canopy silhouette
        const blobs = [];
        const n = 9;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const rr = 26 + rng.int(0, 8);
          blobs.push({
            x: cx + Math.cos(a) * 20 + rng.int(-4, 4),
            y: 48 + Math.sin(a) * 15 + rng.int(-3, 3),
            r: rr,
          });
        }
        blobs.push({ x: cx, y: 38, r: 35 });
        blobs.push({ x: cx - 14, y: 52, r: 24 });
        blobs.push({ x: cx + 16, y: 54, r: 23 });
        blobs.forEach((b) => U.circle(ctx, b.x, b.y, b.r + 2, '#1d3f21'));
        blobs.forEach((b) => U.circle(ctx, b.x, b.y, b.r, '#2f5f33'));
        blobs.forEach((b) => {
          if (rng.chance(0.6)) U.circle(ctx, b.x - 3, b.y - 5, b.r * 0.65, '#3d7340');
        });
        // highlights
        for (let i = 0; i < 8; i++) {
          const b = rng.pick(blobs);
          U.circle(ctx, b.x - b.r * 0.3, b.y - b.r * 0.35, 5 + rng.int(0, 4), '#528a4b');
        }
        for (let i = 0; i < 45; i++) {
          const b = rng.pick(blobs);
          const a = rng.float(0, Math.PI * 2), rr = rng.float(0, b.r * 0.9);
          ctx.fillStyle = rng.chance(0.5) ? '#6c9f5e' : '#284f2b';
          ctx.fillRect(Math.round(b.x + Math.cos(a) * rr), Math.round(b.y + Math.sin(a) * rr), 2, 1);
        }
        // dangling vine
        if (rng.chance(0.6)) {
          const x = cx + rng.int(-30, 25);
          ctx.fillStyle = '#2a5530';
          ctx.fillRect(x, 66, 1, rng.int(6, 14));
          ctx.fillStyle = '#4d8248';
          ctx.fillRect(x + 1, 70, 2, 1);
        }
      }
    });
  }

  function drawBush(seed) {
    const rng = new U.RNG(seed);
    return spr(44, 36, 22, 33, (ctx) => {
      U.circle(ctx, 22, 22, 13, '#1f4222');
      U.circle(ctx, 14, 24, 8, '#1f4222');
      U.circle(ctx, 30, 23, 9, '#1f4222');
      U.circle(ctx, 22, 21, 12, '#2f6034');
      U.circle(ctx, 14, 23, 7, '#356b39');
      U.circle(ctx, 30, 22, 8, '#2c5b31');
      U.circle(ctx, 18, 17, 6, '#417c43');
      U.circle(ctx, 27, 19, 4, '#3d7440');
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = rng.chance(0.5) ? '#5a9450' : '#234a26';
        ctx.fillRect(rng.int(6, 38), rng.int(9, 32), 1, 1);
      }
      if (rng.chance(0.5)) {
        ctx.fillStyle = '#d9586a';
        ctx.fillRect(16, 20, 2, 2);
        ctx.fillRect(29, 25, 2, 2);
        ctx.fillStyle = '#f2d4a0';
        ctx.fillRect(16, 20, 1, 1);
      }
    });
  }

  function drawRock(seed, big) {
    const rng = new U.RNG(seed);
    const W = big ? 62 : 44, H = big ? 54 : 38;
    return spr(W, H, W / 2, H - 3, (ctx) => {
      const cx = W / 2, by = H - 5;
      U.ellipse(ctx, cx, by - 8, W * 0.32, 8, 'rgba(0,0,0,.18)');
      U.circle(ctx, cx - 7, by - 17, 13, '#4e5158');
      U.circle(ctx, cx + 8, by - 15, 11, '#4e5158');
      U.circle(ctx, cx, by - 22, 14, '#5e626a');
      U.ellipse(ctx, cx, by - 8, W * 0.3, 9, '#5e626a');
      U.circle(ctx, cx - 5, by - 24, 9, '#747a83');
      U.circle(ctx, cx + 5, by - 17, 7, '#6c727b');
      // facets
      ctx.fillStyle = '#8a919a';
      ctx.fillRect(cx - 10, by - 30, 8, 2);
      ctx.fillRect(cx - 2, by - 34, 5, 2);
      ctx.fillStyle = '#3c3f46';
      ctx.fillRect(cx + 4, by - 12, 8, 3);
      ctx.fillRect(cx - 12, by - 10, 5, 2);
      // moss
      if (rng.chance(0.7)) {
        ctx.fillStyle = '#3f6b37';
        ctx.fillRect(cx - 12, by - 8, 7, 2);
        ctx.fillRect(cx + 6, by - 6, 5, 2);
        ctx.fillStyle = '#558a45';
        ctx.fillRect(cx - 10, by - 9, 3, 1);
      }
    });
  }

  function drawFlowers(seed) {
    const rng = new U.RNG(seed);
    return spr(34, 26, 17, 24, (ctx) => {
      for (let i = 0; i < 3; i++) {
        const x = 5 + i * 10 + rng.int(-2, 2), y = 8 + rng.int(0, 6);
        ctx.fillStyle = '#2f6030';
        ctx.fillRect(x, y + 3, 1, 13);
        ctx.fillStyle = '#4c8442';
        ctx.fillRect(x - 2, y + 8, 2, 1);
        ctx.fillRect(x + 1, y + 6, 2, 1);
        const col = rng.pick(['#f4dc62', '#f2839a', '#f5f2e4', '#c59cf0']);
        ctx.fillStyle = col;
        ctx.fillRect(x - 2, y, 5, 2);
        ctx.fillRect(x - 1, y - 1, 3, 4);
        ctx.fillStyle = '#ffe9a0';
        ctx.fillRect(x, y, 1, 1);
      }
    });
  }

  function drawFence(vertical) {
    if (vertical) {
      return spr(20, 34, 10, 32, (ctx) => {
        ctx.fillStyle = '#3d2917'; ctx.fillRect(3, 2, 7, 30);
        ctx.fillStyle = '#7a5230'; ctx.fillRect(4, 3, 5, 27);
        ctx.fillStyle = '#9a6d42'; ctx.fillRect(4, 3, 2, 26);
        ctx.fillStyle = '#4a301a'; ctx.fillRect(2, 7, 9, 1);
        ctx.fillRect(2, 22, 9, 1);
      });
    }
    return spr(32, 26, 16, 24, (ctx) => {
      ctx.fillStyle = '#4a301a'; ctx.fillRect(0, 8, 32, 4); ctx.fillRect(0, 17, 32, 4);
      ctx.fillStyle = '#8a5f38'; ctx.fillRect(0, 9, 32, 2); ctx.fillRect(0, 18, 32, 2);
      [4, 22].forEach((x) => {
        ctx.fillStyle = '#3d2917'; ctx.fillRect(x - 1, 2, 10, 22);
        ctx.fillStyle = '#7a5230'; ctx.fillRect(x, 3, 8, 20);
        ctx.fillStyle = '#9a6d42'; ctx.fillRect(x, 3, 2, 19);
      });
    });
  }

  function drawSign() {
    return spr(38, 48, 19, 46, (ctx) => {
      ctx.fillStyle = '#432a16'; ctx.fillRect(17, 20, 4, 26);
      ctx.fillStyle = '#7a4f2a'; ctx.fillRect(18, 21, 2, 25);
      ctx.fillStyle = '#3a2413';
      ctx.fillRect(2, 4, 34, 22);
      ctx.fillStyle = '#a9743f'; ctx.fillRect(3, 5, 32, 20);
      ctx.fillStyle = '#c08a4f'; ctx.fillRect(3, 5, 32, 2);
      ctx.fillStyle = '#5a3a1e';
      for (let i = 0; i < 3; i++) ctx.fillRect(8, 10 + i * 4, 20 - i * 4, 1);
      ctx.fillStyle = '#3a2413'; ctx.fillRect(17, 2, 2, 4);
      ctx.fillRect(21, 2, 2, 4);
    });
  }

  function drawWell() {
    return spr(64, 76, 32, 73, (ctx) => {
      // roof
      ctx.fillStyle = '#3b2514';
      ctx.fillRect(8, 4, 48, 4);
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = i % 3 ? '#7c4a2a' : '#93603a';
        ctx.fillRect(6 + i * 1.5, 8 + i * 2, 52 - i * 3, 2);
      }
      ctx.fillStyle = '#4a2f1b'; ctx.fillRect(10, 6, 3, 20); ctx.fillRect(51, 6, 3, 20);
      // posts
      ctx.fillStyle = '#4a2f1b'; ctx.fillRect(14, 24, 5, 38); ctx.fillRect(45, 24, 5, 38);
      ctx.fillStyle = '#8a5f38'; ctx.fillRect(15, 24, 2, 36); ctx.fillRect(46, 24, 2, 36);
      // windlass
      ctx.fillStyle = '#6b4526'; ctx.fillRect(19, 28, 26, 4);
      ctx.fillStyle = '#c9a35a'; ctx.fillRect(20, 29, 24, 1);
      // rope + bucket
      ctx.fillStyle = '#d9c9a0'; ctx.fillRect(31, 32, 1, 14);
      ctx.fillStyle = '#6b4526'; ctx.fillRect(27, 45, 9, 8);
      ctx.fillStyle = '#95683a'; ctx.fillRect(28, 46, 7, 4);
      // stone ring
      U.ellipse(ctx, 32, 66, 24, 10, '#4e525b');
      U.ellipse(ctx, 32, 62, 22, 9, '#8b909a');
      U.ellipse(ctx, 32, 61, 17, 6, '#1e2c3a');
      U.ellipse(ctx, 32, 60, 15, 5, '#15212c');
      // stones
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        ctx.fillStyle = i % 2 ? '#9ea3ac' : '#787d86';
        ctx.fillRect(32 + Math.cos(a) * 20 - 3, 64 + Math.sin(a) * 8 - 2, 6, 3);
      }
      ctx.fillStyle = '#5f646d';
      ctx.fillRect(10, 70, 44, 3);
    });
  }

  function drawBarrel() {
    return spr(30, 40, 15, 37, (ctx) => {
      ctx.fillStyle = '#3a2514'; ctx.fillRect(4, 4, 22, 32);
      ctx.fillStyle = '#8a5b34'; ctx.fillRect(5, 5, 20, 30);
      ctx.fillStyle = '#a9743f'; ctx.fillRect(7, 6, 4, 28);
      ctx.fillStyle = '#6b451f'; ctx.fillRect(5, 12, 20, 2); ctx.fillRect(5, 25, 20, 2);
      ctx.fillStyle = '#b98a52'; ctx.fillRect(8, 7, 1, 25);
      ctx.fillStyle = '#2a1a0d'; ctx.fillRect(8, 2, 14, 3);
      ctx.fillStyle = '#4a301a'; ctx.fillRect(9, 3, 12, 2);
    });
  }

  function drawCrate() {
    return spr(34, 34, 17, 31, (ctx) => {
      ctx.fillStyle = '#3a2514'; ctx.fillRect(2, 3, 30, 28);
      ctx.fillStyle = '#a9743f'; ctx.fillRect(3, 4, 28, 26);
      ctx.fillStyle = '#c08a4f'; ctx.fillRect(3, 4, 28, 2);
      ctx.fillStyle = '#6b451f';
      ctx.fillRect(3, 8, 28, 2); ctx.fillRect(3, 24, 28, 2);
      ctx.fillRect(3, 8, 2, 18); ctx.fillRect(29, 8, 2, 18);
      ctx.fillRect(4, 10, 26, 2);
      ctx.fillStyle = '#8a5b34';
      ctx.fillRect(8, 13, 2, 9); ctx.fillRect(24, 13, 2, 9);
      ctx.fillStyle = '#4a301a'; ctx.fillRect(14, 15, 6, 5);
    });
  }

  function drawChest(open) {
    const W = 40, H = 36;
    return spr(W, H, W / 2, H - 3, (ctx) => {
      const by = H - 4;
      ctx.fillStyle = 'rgba(0,0,0,.2)';
      U.ellipse(ctx, 20, by - 2, 17, 4, 'rgba(0,0,0,.22)');
      // body
      ctx.fillStyle = '#4a2a12'; ctx.fillRect(4, by - 20, 32, 18);
      ctx.fillStyle = '#8a5526'; ctx.fillRect(5, by - 19, 30, 16);
      ctx.fillStyle = '#a86e33'; ctx.fillRect(7, by - 18, 3, 14);
      ctx.fillStyle = '#6b3d1a'; ctx.fillRect(5, by - 11, 30, 2);
      // gold bands
      ctx.fillStyle = '#e0b44c';
      ctx.fillRect(9, by - 19, 2, 16); ctx.fillRect(29, by - 19, 2, 16);
      // lock
      ctx.fillStyle = '#f0d070'; ctx.fillRect(18, by - 13, 4, 5);
      ctx.fillStyle = '#7a5518'; ctx.fillRect(19, by - 12, 2, 2);
      if (!open) {
        ctx.fillStyle = '#4a2a12'; ctx.fillRect(3, by - 28, 34, 10);
        ctx.fillStyle = '#9a612c'; ctx.fillRect(4, by - 27, 32, 8);
        ctx.fillStyle = '#c08a4f'; ctx.fillRect(5, by - 26, 30, 2);
        ctx.fillStyle = '#6b3d1a'; ctx.fillRect(4, by - 21, 32, 2);
        ctx.fillStyle = '#e0b44c';
        ctx.fillRect(9, by - 27, 2, 8); ctx.fillRect(29, by - 27, 2, 8);
        ctx.fillStyle = '#8a6a2a'; ctx.fillRect(17, by - 28, 6, 2);
      } else {
        // open lid tilted back
        ctx.fillStyle = '#4a2a12'; ctx.fillRect(5, by - 34, 30, 8);
        ctx.fillStyle = '#9a612c'; ctx.fillRect(6, by - 33, 28, 5);
        ctx.fillStyle = '#c08a4f'; ctx.fillRect(7, by - 33, 26, 1);
        ctx.fillStyle = '#e0b44c'; ctx.fillRect(10, by - 34, 2, 6); ctx.fillRect(28, by - 34, 2, 6);
        // glow
        ctx.fillStyle = 'rgba(255,225,140,.35)';
        ctx.fillRect(7, by - 23, 26, 5);
      }
    });
  }

  function drawTorch() {
    return spr(22, 54, 11, 50, (ctx) => {
      ctx.fillStyle = '#3a2514'; ctx.fillRect(8, 18, 6, 32);
      ctx.fillStyle = '#7a4f2a'; ctx.fillRect(9, 19, 3, 30);
      ctx.fillStyle = '#4a2f1b'; ctx.fillRect(5, 12, 12, 7);
      ctx.fillStyle = '#8a5f38'; ctx.fillRect(6, 13, 10, 2);
      // flame
      U.ellipse(ctx, 11, 8, 6, 8, '#b8401e');
      U.ellipse(ctx, 11, 8, 4, 6, '#f08a2a');
      U.ellipse(ctx, 11, 7, 2.5, 4, '#ffe08a');
      ctx.fillStyle = '#fff6c8'; ctx.fillRect(10, 4, 2, 3);
    });
  }

  function drawBrazier() {
    return spr(40, 52, 20, 49, (ctx) => {
      ctx.fillStyle = '#3a3028'; ctx.fillRect(16, 24, 8, 22);
      ctx.fillRect(8, 44, 24, 3);
      ctx.fillStyle = '#6b6156'; ctx.fillRect(17, 25, 3, 19);
      U.ellipse(ctx, 20, 22, 16, 6, '#4a4038');
      U.ellipse(ctx, 20, 20, 14, 5, '#7a6e60');
      U.ellipse(ctx, 20, 19, 11, 3, '#2a2018');
      U.ellipse(ctx, 20, 12, 7, 9, '#b8401e');
      U.ellipse(ctx, 20, 11, 5, 7, '#f08a2a');
      U.ellipse(ctx, 20, 10, 2.5, 4, '#ffe08a');
    });
  }

  function drawStalagmite(seed) {
    const rng = new U.RNG(seed);
    const W = 44 + rng.int(0, 16), H = 50 + rng.int(0, 30);
    return spr(W, H, W / 2, H - 3, (ctx) => {
      const cx = W / 2, by = H - 4;
      const h = H - 10;
      for (let y = 0; y < h; y++) {
        const t = y / h;
        const half = Math.round(2 + t * (W * 0.32));
        ctx.fillStyle = t < 0.4 ? '#5a5350' : '#454040';
        ctx.fillRect(cx - half, by - h + y, half * 2, 1);
        ctx.fillStyle = '#2e2a2b';
        ctx.fillRect(cx + half - 2, by - h + y, 2, 1);
        if (y % 9 === 3) {
          ctx.fillStyle = '#6b625d';
          ctx.fillRect(cx - half + 2, by - h + y, Math.max(1, half - 3), 1);
        }
      }
      ctx.fillStyle = '#6e655f';
      ctx.fillRect(cx - 2, by - h + 6, 2, 5);
    });
  }

  function drawCrystals(seed) {
    const rng = new U.RNG(seed);
    return spr(52, 56, 26, 53, (ctx) => {
      const cols = ['#5b4fa8', '#7c6ad0', '#a99cf0'];
      for (let i = 0; i < 4; i++) {
        const x = 8 + i * 10 + rng.int(-2, 2);
        const h = 18 + rng.int(0, 24);
        for (let y = 0; y < h; y++) {
          const w = Math.max(1, Math.round((y / h) * 5));
          ctx.fillStyle = cols[1];
          ctx.fillRect(x - w, 50 - y, w * 2, 1);
        }
        ctx.fillStyle = cols[2];
        ctx.fillRect(x - 1, 50 - h + 4, 1, Math.max(2, h - 8));
        ctx.fillStyle = cols[0];
        ctx.fillRect(x + 2, 50 - h + 8, 1, Math.max(2, h - 12));
      }
      U.ellipse(ctx, 26, 51, 22, 4, 'rgba(90,70,180,.18)');
    });
  }

  function drawBones(seed) {
    const rng = new U.RNG(seed);
    return spr(44, 26, 22, 23, (ctx) => {
      ctx.fillStyle = '#b9b19a';
      ctx.fillRect(6, 14, 18, 3);
      ctx.fillRect(12, 11, 3, 9);
      ctx.fillRect(24, 16, 10, 2);
      ctx.fillStyle = '#e0d9c2'; ctx.fillRect(6, 14, 18, 1);
      U.circle(ctx, 36, 17, 5, '#d8d0b8');
      ctx.fillStyle = '#3a352c'; ctx.fillRect(34, 15, 2, 2); ctx.fillRect(38, 15, 2, 2);
      ctx.fillStyle = '#c9c1a8'; ctx.fillRect(34, 20, 5, 1);
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(5, 24, 30, 1);
    });
  }

  function drawCaveEntrance() {
    return spr(190, 156, 95, 150, (ctx) => {
      // rock mound
      U.ellipse(ctx, 95, 128, 92, 26, 'rgba(0,0,0,.25)');
      U.circle(ctx, 60, 100, 46, '#4a4744');
      U.circle(ctx, 130, 98, 48, '#454240');
      U.circle(ctx, 95, 82, 54, '#514d49');
      U.circle(ctx, 95, 112, 60, '#3e3b39');
      // rocky facets
      for (let i = 0; i < 14; i++) {
        const x = 24 + (i * 37) % 140;
        const y = 52 + (i * 23) % 82;
        ctx.fillStyle = i % 2 ? '#5d5853' : '#373432';
        ctx.fillRect(x, y, 12 + (i % 4) * 3, 4);
      }
      // opening
      U.ellipse(ctx, 95, 114, 44, 40, '#1a1818');
      U.ellipse(ctx, 95, 118, 38, 34, '#0a0909');
      ctx.fillStyle = '#0a0909';
      ctx.fillRect(57, 100, 76, 40);
      // arch stones
      for (let i = 0; i < 9; i++) {
        const a = Math.PI + (i / 8) * Math.PI;
        const x = 95 + Math.cos(a) * 45;
        const y = 110 + Math.sin(a) * 39;
        ctx.fillStyle = i % 2 ? '#5e5954' : '#6b6560';
        ctx.fillRect(x - 5, y - 4, 10, 6);
      }
      // crystals
      ctx.fillStyle = '#6d5fc0'; ctx.fillRect(40, 110, 2, 8); ctx.fillRect(150, 106, 2, 10);
      ctx.fillStyle = '#a99cf0'; ctx.fillRect(40, 110, 1, 3); ctx.fillRect(150, 106, 1, 3);
      // small sign / skull
      ctx.fillStyle = '#cfc6ad'; U.circle(ctx, 140, 128, 4, '#cfc6ad');
      ctx.fillStyle = '#2a2724'; ctx.fillRect(138, 127, 1, 1); ctx.fillRect(141, 127, 1, 1);
    });
  }

  /* ---------------- buildings ---------------- */
  function drawHouse(opts) {
    const W = 212, H = 216;
    const roof = opts.roof || { base: '#a6403a', light: '#c25a4e', dark: '#7e2c2c', ridge: '#d98a72' };
    const wall = opts.wall || '#e0cfa8';
    const rng = new U.RNG(opts.seed || 7);
    return spr(W, H, W / 2, H - 8, (ctx) => {
      const eaveY = 128, ridgeY = 22, wallTop = 124, wallBot = 200;
      // foundation
      ctx.fillStyle = '#3b332c';
      ctx.fillRect(14, wallBot - 4, W - 28, 12);
      ctx.fillStyle = '#8a8378';
      ctx.fillRect(14, wallBot - 4, W - 28, 8);
      for (let x = 14; x < W - 14; x += 22) {
        ctx.fillStyle = '#6f6a60';
        ctx.fillRect(x, wallBot - 4, 1, 8);
      }
      // wall
      ctx.fillStyle = '#5a4a36';
      ctx.fillRect(12, wallTop - 2, W - 24, wallBot - wallTop + 4);
      ctx.fillStyle = wall;
      ctx.fillRect(14, wallTop, W - 28, wallBot - wallTop);
      // plaster texture
      for (let i = 0; i < 60; i++) {
        ctx.fillStyle = rng.chance(0.5) ? '#cdbb95' : '#efe1bd';
        ctx.fillRect(rng.int(16, W - 18), rng.int(wallTop + 2, wallBot - 4), 1, 1);
      }
      // timber beams
      ctx.fillStyle = '#6b4529';
      ctx.fillRect(14, wallTop, W - 28, 5);
      ctx.fillRect(14, 168, W - 28, 4);
      [24, W / 2 - 4, W - 32].forEach((x) => ctx.fillRect(x, wallTop, 7, wallBot - wallTop));
      ctx.fillStyle = '#8a5f3a';
      [25, W / 2 - 3, W - 31].forEach((x) => ctx.fillRect(x, wallTop + 2, 2, wallBot - wallTop - 4));
      // windows
      [46, W - 92].forEach((x) => {
        ctx.fillStyle = '#4a301a'; ctx.fillRect(x - 3, 148, 46, 42);
        ctx.fillStyle = '#2b3f5c'; ctx.fillRect(x, 151, 40, 36);
        ctx.fillStyle = '#41618a'; ctx.fillRect(x + 3, 154, 34, 14);
        ctx.fillStyle = '#7fa8d8'; ctx.fillRect(x + 4, 155, 10, 2);
        ctx.fillStyle = '#1d2c42'; ctx.fillRect(x + 18, 151, 3, 36); ctx.fillRect(x, 166, 40, 3);
        ctx.fillStyle = '#c9a35a'; ctx.fillRect(x - 4, 190, 48, 4);
        // curtains
        ctx.fillStyle = '#8c3a3a'; ctx.fillRect(x + 1, 151, 6, 14); ctx.fillRect(x + 33, 151, 6, 14);
      });
      // door
      const dx = W / 2 - 26;
      ctx.fillStyle = '#4a2d17'; ctx.fillRect(dx - 4, 138, 60, 64);
      ctx.fillStyle = '#7a4b26'; ctx.fillRect(dx, 142, 52, 58);
      ctx.fillStyle = '#95602f'; ctx.fillRect(dx + 3, 145, 46, 52);
      for (let i = 1; i < 3; i++) { ctx.fillStyle = '#5d381c'; ctx.fillRect(dx + i * 17, 144, 2, 54); }
      ctx.fillStyle = '#4a2d17'; ctx.fillRect(dx + 4, 152, 44, 2);
      ctx.fillStyle = '#e8c14a'; ctx.fillRect(dx + 40, 174, 4, 4);
      ctx.fillStyle = '#7a5518'; ctx.fillRect(dx + 41, 175, 2, 2);
      // stone step
      ctx.fillStyle = '#7c766a'; ctx.fillRect(dx - 6, 198, 64, 7);
      ctx.fillStyle = '#a49c8d'; ctx.fillRect(dx - 6, 198, 64, 2);
      // roof
      for (let y = ridgeY; y <= eaveY; y++) {
        const t = (y - ridgeY) / (eaveY - ridgeY);
        const half = Math.round(46 + t * 60);
        ctx.fillStyle = roof.dark;
        ctx.fillRect(W / 2 - half, y, half * 2, 1);
        if (y % 30 < 2) {
          ctx.fillStyle = roof.ridge;
          ctx.fillRect(W / 2 - half + 2, y, half * 2 - 4, 1);
        }
      }
      // shingle bands
      for (let band = 0; band < 8; band++) {
        const y = ridgeY + band * 13 + 8;
        const t = (y - ridgeY) / (eaveY - ridgeY);
        const half = Math.round(46 + t * 60);
        const c = band % 2 ? roof.base : roof.light;
        for (let x = W / 2 - half; x < W / 2 + half; x += 16) {
          const off = (band % 2) * 8;
          ctx.fillStyle = c;
          ctx.fillRect(x + off, y, 14, 7);
          ctx.fillStyle = roof.dark;
          ctx.fillRect(x + off, y + 7, 14, 1);
        }
      }
      // eave shadow + edge
      ctx.fillStyle = '#2a1c16';
      ctx.fillRect(8, eaveY, W - 16, 7);
      ctx.fillStyle = roof.ridge;
      ctx.fillRect(8, eaveY, W - 16, 2);
      ctx.fillStyle = roof.dark;
      ctx.fillRect(8, eaveY + 7, W - 16, 3);
      // ridge cap
      ctx.fillStyle = roof.ridge;
      ctx.fillRect(W / 2 - 44, ridgeY - 5, 88, 6);
      ctx.fillStyle = '#f0d9a0';
      ctx.fillRect(W / 2 - 40, ridgeY - 5, 80, 2);
      // chimney
      const chx = W - 62;
      ctx.fillStyle = '#4a3a30'; ctx.fillRect(chx, 36, 24, 40);
      ctx.fillStyle = '#8d5a44'; ctx.fillRect(chx + 2, 38, 20, 36);
      for (let y = 40; y < 74; y += 7) {
        ctx.fillStyle = '#6f4636'; ctx.fillRect(chx + 2, y, 20, 1);
        ctx.fillStyle = '#a06b51'; ctx.fillRect(chx + 2, y + 1, 9, 1);
      }
      ctx.fillStyle = '#5a463a'; ctx.fillRect(chx - 2, 32, 28, 6);
      // chimney smoke
      ctx.fillStyle = 'rgba(220,225,235,.35)';
      U.circle(ctx, chx + 12, 24, 5, 'rgba(220,225,235,.35)');
      U.circle(ctx, chx + 18, 15, 7, 'rgba(220,225,235,.25)');
      U.circle(ctx, chx + 8, 12, 4, 'rgba(220,225,235,.2)');
      // hanging sign
      if (opts.icon) {
        const sx = dx + 54;
        ctx.fillStyle = '#4a2d17'; ctx.fillRect(sx + 18, 144, 3, 12);
        ctx.fillRect(sx + 18, 156, 16, 2);
        ctx.fillStyle = '#3a2413'; ctx.fillRect(sx + 30, 158, 34, 30);
        ctx.fillStyle = '#b98246'; ctx.fillRect(sx + 31, 159, 32, 28);
        ctx.fillStyle = '#8a5a2a'; ctx.fillRect(sx + 31, 185, 32, 2);
        drawSignIcon(ctx, sx + 47, 173, opts.icon);
      }
      // flower box
      if (opts.flowers) {
        ctx.fillStyle = '#6b4529'; ctx.fillRect(40, 186, 46, 7);
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = i % 2 ? '#e8d05a' : '#e87a8a';
          ctx.fillRect(43 + i * 7, 183, 3, 4);
          ctx.fillStyle = '#4c8442'; ctx.fillRect(44 + i * 7, 186, 1, 3);
        }
      }
    });
  }

  function drawSignIcon(ctx, cx, cy, icon) {
    if (icon === 'moon') {
      U.circle(ctx, cx, cy, 8, '#f0d98a');
      U.circle(ctx, cx + 4, cy - 2, 7, '#b98246');
      ctx.fillStyle = '#f0d98a'; ctx.fillRect(cx + 9, cy + 2, 2, 2);
    } else if (icon === 'coin') {
      U.circle(ctx, cx, cy, 8, '#f0d070');
      U.circle(ctx, cx, cy, 5, '#c9992e');
      ctx.fillStyle = '#ffe9a0'; ctx.fillRect(cx - 2, cy - 4, 2, 8);
    } else if (icon === 'sword') {
      ctx.fillStyle = '#dfe4ea'; ctx.fillRect(cx - 1, cy - 9, 3, 13);
      ctx.fillStyle = '#f8fbff'; ctx.fillRect(cx - 1, cy - 9, 1, 12);
      ctx.fillStyle = '#d9a94a'; ctx.fillRect(cx - 6, cy + 4, 13, 2);
      ctx.fillStyle = '#7a4f2a'; ctx.fillRect(cx - 1, cy + 6, 3, 5);
    } else if (icon === 'shield') {
      ctx.fillStyle = '#c9a35a'; ctx.fillRect(cx - 7, cy - 8, 14, 9);
      ctx.fillStyle = '#8a5f38'; ctx.fillRect(cx - 5, cy + 1, 10, 4);
      ctx.fillStyle = '#5d7fb8'; ctx.fillRect(cx - 4, cy - 6, 8, 6);
      ctx.fillStyle = '#9fc0e8'; ctx.fillRect(cx - 3, cy - 5, 2, 4);
    }
  }

  function drawCastle() {
    const W = 430, H = 372;
    const stone = '#9aa0a9', stoneD = '#6f747f', stoneL = '#bcc1c9', mortar = '#5d626d';
    const rng = new U.RNG(77);
    return spr(W, H, W / 2, H - 10, (ctx) => {
      const baseY = H - 14;
      // shadow
      U.ellipse(ctx, W / 2, baseY + 5, 200, 16, 'rgba(0,0,0,.28)');

      function stones(x, y, w, h) {
        ctx.fillStyle = mortar; ctx.fillRect(x, y, w, h);
        const bh = 12, bw = 26;
        for (let row = 0; row * bh < h; row++) {
          const off = row % 2 ? bw / 2 : 0;
          for (let col = -1; col * bw < w + bw; col++) {
            const bx = x + col * bw + off, by = y + row * bh;
            const cw = Math.min(bw - 2, x + w - bx - 1);
            if (cw <= 0) continue;
            if (by + bh - 2 > y + h) continue;
            ctx.fillStyle = rng.chance(0.5) ? stone : stoneL;
            ctx.fillRect(bx, by, cw, bh - 2);
            ctx.fillStyle = stoneD;
            ctx.fillRect(bx, by + bh - 3, cw, 1);
          }
        }
      }

      // central keep
      const kx = 118, kw = 194, ktop = 92, kbot = baseY;
      stones(kx, ktop, kw, kbot - ktop);
      // keep battlements
      for (let x = kx; x < kx + kw; x += 26) {
        ctx.fillStyle = stone; ctx.fillRect(x, ktop - 16, 18, 18);
        ctx.fillStyle = stoneL; ctx.fillRect(x, ktop - 16, 18, 3);
        ctx.fillStyle = mortar; ctx.fillRect(x + 16, ktop - 16, 2, 18);
      }
      ctx.fillStyle = stoneD; ctx.fillRect(kx - 3, ktop - 2, kw + 6, 5);
      // side towers
      [[52, 66, 74, 78], [W - 152, 66, 74, 78]].forEach(([tx, ty, tw, th]) => {
        stones(tx, ty + 30, tw, baseY - ty - 30);
        // conical roof
        for (let y = 0; y < 56; y++) {
          const t = y / 56;
          const half = Math.round(8 + t * 38);
          ctx.fillStyle = y % 12 < 6 ? '#3d5fa8' : '#34518f';
          ctx.fillRect(tx + tw / 2 - half, ty - 4 + y, half * 2, 1);
          if (y % 12 === 0) {
            ctx.fillStyle = '#5b7fc8';
            ctx.fillRect(tx + tw / 2 - half + 2, ty - 4 + y, half * 2 - 4, 1);
          }
        }
        ctx.fillStyle = '#7893c8';
        ctx.fillRect(tx + tw / 2 - 2, ty - 26, 4, 10);
        ctx.fillStyle = '#d9b35a';
        ctx.fillRect(tx + tw / 2 - 3, ty - 30, 6, 5);
        // tower windows
        [ty + 54, ty + 92].forEach((wy) => {
          ctx.fillStyle = '#2b3240'; ctx.fillRect(tx + tw / 2 - 5, wy, 10, 16);
          ctx.fillStyle = '#f0c56a'; ctx.fillRect(tx + tw / 2 - 3, wy + 2, 6, 11);
          ctx.fillStyle = '#8a5f38'; ctx.fillRect(tx + tw / 2 - 1, wy, 2, 16);
        });
        // banners
        ctx.fillStyle = '#8f2f2f'; ctx.fillRect(tx + 8, ty + 70, 12, 34);
        ctx.fillStyle = '#c94b4b'; ctx.fillRect(tx + 9, ty + 71, 10, 30);
        ctx.fillStyle = '#e8c56a'; ctx.fillRect(tx + 12, ty + 78, 4, 4);
        ctx.fillStyle = '#8f2f2f'; ctx.fillRect(tx + 11, ty + 104, 6, 4);
      });

      // gate
      const gx = W / 2 - 42, gy = baseY - 104;
      ctx.fillStyle = '#3a3028';
      ctx.fillRect(gx - 10, gy - 8, 104, 108);
      ctx.fillStyle = '#1b1714';
      ctx.fillRect(gx, gy, 84, 100);
      // arch
      U.ellipse(ctx, W / 2, gy, 42, 34, '#1b1714');
      U.ellipse(ctx, W / 2, gy + 4, 34, 28, '#0d0b0a');
      ctx.fillStyle = '#0d0b0a'; ctx.fillRect(gx + 8, gy, 68, 100);
      // portcullis
      ctx.fillStyle = '#4f545c';
      for (let i = 0; i < 5; i++) ctx.fillRect(gx + 14 + i * 14, gy - 12, 3, 72);
      for (let i = 0; i < 4; i++) ctx.fillRect(gx + 8, gy + 6 + i * 16, 72, 2);
      // drawbridge ramp
      ctx.fillStyle = '#5a4632'; ctx.fillRect(gx + 4, baseY - 6, 76, 12);
      ctx.fillStyle = '#7a5f42'; ctx.fillRect(gx + 4, baseY - 6, 76, 4);
      // keep windows
      [[150, 130], [240, 130], [150, 186], [240, 186]].forEach(([x, y]) => {
        ctx.fillStyle = '#2b3240'; ctx.fillRect(x, y, 16, 28);
        ctx.fillStyle = '#f0c56a'; ctx.fillRect(x + 2, y + 3, 12, 20);
        ctx.fillStyle = '#8a5f38'; ctx.fillRect(x + 7, y, 2, 28); ctx.fillRect(x, y + 13, 16, 2);
        ctx.fillStyle = '#4a301a'; ctx.fillRect(x - 2, y - 2, 20, 3);
      });
      // central banner
      ctx.fillStyle = '#8a2a2a'; ctx.fillRect(W / 2 - 26, 120, 52, 76);
      ctx.fillStyle = '#b83a3a'; ctx.fillRect(W / 2 - 23, 123, 46, 70);
      ctx.fillStyle = '#e8c56a';
      ctx.fillRect(W / 2 - 16, 136, 32, 3);
      ctx.fillRect(W / 2 - 12, 148, 24, 3);
      U.circle(ctx, W / 2, 168, 12, '#e8c56a');
      ctx.fillStyle = '#b83a3a'; U.circle(ctx, W / 2, 168, 9, '#b83a3a');
      ctx.fillStyle = '#f8e6b0'; ctx.fillRect(W / 2 - 2, 158, 4, 20); ctx.fillRect(W / 2 - 8, 164, 16, 4);
      // flags on keep
      [kx + 22, kx + kw - 22].forEach((fx) => {
        ctx.fillStyle = '#4a3a28'; ctx.fillRect(fx, ktop - 62, 3, 48);
        ctx.fillStyle = '#c94b4b'; ctx.fillRect(fx + 3, ktop - 62, 26, 14);
        ctx.fillStyle = '#e8c56a'; ctx.fillRect(fx + 9, ktop - 58, 5, 5);
      });
      // steps
      ctx.fillStyle = '#7c766a'; ctx.fillRect(W / 2 - 64, baseY + 2, 128, 8);
      ctx.fillStyle = '#a49c8d'; ctx.fillRect(W / 2 - 64, baseY + 2, 128, 2);
    });
  }

  function drawDoor() {
    return spr(52, 68, 26, 66, (ctx) => {
      ctx.fillStyle = '#3a2413'; ctx.fillRect(2, 2, 48, 64);
      ctx.fillStyle = '#7a4b26'; ctx.fillRect(4, 4, 44, 62);
      ctx.fillStyle = '#95602f'; ctx.fillRect(6, 6, 40, 58);
      for (let i = 1; i < 3; i++) {
        ctx.fillStyle = '#5d381c'; ctx.fillRect(6 + i * 13, 6, 2, 58);
      }
      ctx.fillStyle = '#e8c14a'; ctx.fillRect(38, 34, 4, 4);
      ctx.fillStyle = '#4a2d17'; ctx.fillRect(4, 18, 44, 2);
      ctx.fillStyle = '#2a1a0d';
      ctx.fillRect(0, 0, 52, 3); ctx.fillRect(0, 65, 52, 3);
    });
  }

  function drawBedH(flip) {
    return spr(92, 60, 46, 56, (ctx) => {
      if (flip) { ctx.translate(92, 0); ctx.scale(-1, 1); }
      ctx.fillStyle = 'rgba(0,0,0,.16)';
      U.ellipse(ctx, 46, 56, 42, 3, ctx.fillStyle);
      // corner posts and legs
      ctx.fillStyle = '#3a2413'; ctx.fillRect(2, 2, 5, 56); ctx.fillRect(85, 2, 5, 56);
      ctx.fillRect(10, 50, 6, 7); ctx.fillRect(76, 50, 6, 7);
      // headboard (left) and footboard (right)
      ctx.fillStyle = '#4a2f1b'; ctx.fillRect(1, 4, 8, 50);
      ctx.fillStyle = '#6b4529'; ctx.fillRect(2, 6, 5, 46);
      ctx.fillStyle = '#9a7048'; ctx.fillRect(2, 6, 2, 46);
      ctx.fillStyle = '#4a2f1b'; ctx.fillRect(83, 6, 8, 48);
      ctx.fillStyle = '#6b4529'; ctx.fillRect(84, 8, 5, 44);
      // mattress
      ctx.fillStyle = '#4a2f1b'; ctx.fillRect(7, 10, 78, 42);
      ctx.fillStyle = '#e8dfc8'; ctx.fillRect(9, 12, 74, 38);
      // pillow (left) with a soft crease
      ctx.fillStyle = '#fff6e2'; ctx.fillRect(12, 15, 22, 32);
      ctx.fillStyle = '#e8dcc0'; ctx.fillRect(12, 45, 22, 2);
      ctx.fillStyle = '#f0e4c8'; ctx.fillRect(22, 18, 2, 26);
      // red quilt with turned-down cream fold
      ctx.fillStyle = '#8f3f4a'; ctx.fillRect(36, 13, 46, 36);
      ctx.fillStyle = '#f0e2c2'; ctx.fillRect(36, 13, 5, 36);
      ctx.fillStyle = '#b05a64'; ctx.fillRect(41, 13, 41, 3);
      ctx.fillStyle = '#6e2f38';
      for (let i = 0; i < 4; i++) ctx.fillRect(46 + i * 9, 18, 2, 26);
      ctx.fillStyle = '#a34e58'; ctx.fillRect(36, 44, 46, 5);
    });
  }

  function drawBed() {
    return spr(56, 88, 28, 84, (ctx) => {
      // shadow + legs
      ctx.fillStyle = 'rgba(0,0,0,.16)';
      U.ellipse(ctx, 28, 84, 26, 3, ctx.fillStyle);
      ctx.fillStyle = '#3a2413'; ctx.fillRect(4, 78, 6, 7); ctx.fillRect(46, 78, 6, 7);
      // corner posts and headboard
      ctx.fillStyle = '#4a2f1b'; ctx.fillRect(0, 4, 6, 82); ctx.fillRect(50, 4, 6, 82);
      ctx.fillStyle = '#6b4529'; ctx.fillRect(4, 7, 48, 11);
      ctx.fillStyle = '#9a7048'; ctx.fillRect(4, 7, 48, 3);
      // mattress
      ctx.fillStyle = '#4a2f1b'; ctx.fillRect(5, 16, 46, 60);
      ctx.fillStyle = '#e8dfc8'; ctx.fillRect(7, 18, 42, 56);
      ctx.fillStyle = '#f7f1e0'; ctx.fillRect(9, 19, 38, 4);
      // pillow with a crease
      ctx.fillStyle = '#fff6e2'; ctx.fillRect(11, 22, 34, 13);
      ctx.fillStyle = '#e8dcc0'; ctx.fillRect(11, 33, 34, 2);
      ctx.fillStyle = '#f0e4c8'; ctx.fillRect(27, 24, 2, 8);
      // deep-red quilt, turned-down fold, side drape
      ctx.fillStyle = '#8f3f4a'; ctx.fillRect(7, 36, 42, 30);
      ctx.fillStyle = '#b05a64'; ctx.fillRect(7, 36, 42, 4);
      ctx.fillStyle = '#f0e2c2'; ctx.fillRect(9, 35, 38, 4);
      ctx.fillStyle = '#6e2f38';
      for (let i = 0; i < 4; i++) ctx.fillRect(12 + i * 10, 42, 2, 22);
      ctx.fillStyle = '#a34e58'; ctx.fillRect(7, 36, 3, 30); ctx.fillRect(46, 36, 3, 30);
      // exposed sheet and footboard
      ctx.fillStyle = '#efe7d2'; ctx.fillRect(7, 66, 42, 5);
      ctx.fillStyle = '#6b4529'; ctx.fillRect(4, 70, 48, 9);
      ctx.fillStyle = '#9a7048'; ctx.fillRect(4, 70, 48, 3);
      ctx.fillStyle = '#3a2413'; ctx.fillRect(4, 79, 48, 2);
    });
  }

  function drawTable() {
    return spr(64, 46, 32, 42, (ctx) => {
      ctx.fillStyle = '#4a2f1b'; ctx.fillRect(4, 6, 56, 8);
      ctx.fillStyle = '#a9743f'; ctx.fillRect(4, 2, 56, 10);
      ctx.fillStyle = '#c08a4f'; ctx.fillRect(6, 3, 52, 3);
      ctx.fillStyle = '#6b4529'; ctx.fillRect(10, 12, 6, 28); ctx.fillRect(48, 12, 6, 28);
      ctx.fillStyle = '#3a2413'; ctx.fillRect(10, 36, 6, 3); ctx.fillRect(48, 36, 6, 3);
      // mug
      ctx.fillStyle = '#d9c9a0'; ctx.fillRect(20, -4, 8, 8);
      ctx.fillStyle = '#8a5f38'; ctx.fillRect(20, -4, 8, 2);
      ctx.fillStyle = '#f0e8d0'; ctx.fillRect(30, -2, 10, 6);
      ctx.fillStyle = '#c94b4b'; ctx.fillRect(32, -1, 6, 4);
    });
  }

  function drawShelf() {
    return spr(72, 96, 36, 92, (ctx) => {
      ctx.fillStyle = '#3a2413'; ctx.fillRect(2, 2, 68, 88);
      ctx.fillStyle = '#7a4f2a'; ctx.fillRect(4, 4, 64, 84);
      ctx.fillStyle = '#4a2f1b';
      for (let i = 0; i < 3; i++) ctx.fillRect(4, 30 + i * 26, 64, 4);
      const cols = ['#c94b4b', '#4a7fbf', '#d9b35a', '#6a9a50', '#a56fc0'];
      for (let r = 0; r < 3; r++) {
        for (let i = 0; i < 6; i++) {
          const x = 8 + i * 10, h = 12 + (i * 7 + r * 5) % 10;
          ctx.fillStyle = cols[(i + r) % cols.length];
          ctx.fillRect(x, 28 + r * 26 - h, 7, h);
          ctx.fillStyle = 'rgba(255,255,255,.25)';
          ctx.fillRect(x + 1, 28 + r * 26 - h + 2, 1, h - 4);
        }
      }
      ctx.fillStyle = '#3a2413'; ctx.fillRect(0, 88, 72, 4);
    });
  }

  function drawCounter() {
    return spr(96, 52, 48, 48, (ctx) => {
      ctx.fillStyle = '#3a2413'; ctx.fillRect(2, 6, 92, 40);
      ctx.fillStyle = '#a9743f'; ctx.fillRect(4, 2, 88, 12);
      ctx.fillStyle = '#c08a4f'; ctx.fillRect(6, 3, 84, 3);
      ctx.fillStyle = '#8a5b34'; ctx.fillRect(4, 14, 88, 30);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = '#6b4529';
        ctx.fillRect(8 + i * 22, 16, 2, 26);
      }
      ctx.fillStyle = '#4a2f1b'; ctx.fillRect(4, 40, 88, 4);
      // items on top
      ctx.fillStyle = '#e8d05a'; ctx.fillRect(18, -3, 5, 5);
      ctx.fillStyle = '#7a5518'; ctx.fillRect(20, -1, 1, 1);
    });
  }

  function drawThrone() {
    return spr(80, 112, 40, 108, (ctx) => {
      ctx.fillStyle = '#3a2413'; ctx.fillRect(6, 6, 68, 96);
      ctx.fillStyle = '#8a2a2a'; ctx.fillRect(10, 10, 60, 88);
      ctx.fillStyle = '#b83a3a'; ctx.fillRect(14, 14, 52, 78);
      ctx.fillStyle = '#d9b35a';
      ctx.fillRect(10, 10, 60, 4);
      ctx.fillRect(10, 10, 4, 88);
      ctx.fillRect(66, 10, 4, 88);
      // back peak
      ctx.fillStyle = '#d9b35a';
      ctx.fillRect(28, 0, 24, 8);
      U.circle(ctx, 40, 4, 5, '#e8c56a');
      // cushion
      ctx.fillStyle = '#c94b4b'; ctx.fillRect(16, 66, 48, 16);
      ctx.fillStyle = '#e06a6a'; ctx.fillRect(18, 68, 44, 5);
      ctx.fillStyle = '#8a2a2a'; ctx.fillRect(16, 80, 48, 6);
      // arms
      ctx.fillStyle = '#e8c56a'; ctx.fillRect(4, 52, 12, 8); ctx.fillRect(64, 52, 12, 8);
      ctx.fillStyle = '#8a6a2a'; ctx.fillRect(4, 58, 12, 3); ctx.fillRect(64, 58, 12, 3);
      // legs
      ctx.fillStyle = '#6b4529'; ctx.fillRect(12, 94, 8, 12); ctx.fillRect(60, 94, 8, 12);
    });
  }

  function drawStatue() {
    return spr(50, 96, 25, 92, (ctx) => {
      ctx.fillStyle = '#3a3f47'; ctx.fillRect(6, 78, 38, 12);
      ctx.fillStyle = '#8c909b'; ctx.fillRect(8, 76, 34, 8);
      ctx.fillStyle = '#a6abb5'; ctx.fillRect(8, 76, 34, 2);
      // body
      ctx.fillStyle = '#6f747f'; ctx.fillRect(16, 30, 18, 48);
      ctx.fillStyle = '#8c909b'; ctx.fillRect(18, 32, 14, 44);
      ctx.fillStyle = '#bcc1c9'; ctx.fillRect(18, 32, 4, 42);
      ctx.fillStyle = '#6f747f'; ctx.fillRect(10, 36, 7, 26); ctx.fillRect(33, 36, 7, 26);
      // head
      U.circle(ctx, 25, 20, 10, '#6f747f');
      U.circle(ctx, 25, 19, 8, '#a6abb5');
      ctx.fillStyle = '#5d626d'; ctx.fillRect(20, 18, 2, 3); ctx.fillRect(28, 18, 2, 3);
      // wings
      ctx.fillStyle = '#7b818c'; ctx.fillRect(4, 30, 10, 16); ctx.fillRect(36, 30, 10, 16);
      ctx.fillStyle = '#5d626d'; ctx.fillRect(4, 44, 10, 4); ctx.fillRect(36, 44, 10, 4);
      // sword
      ctx.fillStyle = '#c9ced6'; ctx.fillRect(41, 14, 3, 44);
      ctx.fillStyle = '#e8ecf2'; ctx.fillRect(42, 14, 1, 40);
      ctx.fillStyle = '#8a6a2a'; ctx.fillRect(36, 56, 13, 3);
      ctx.fillStyle = '#b98a3a'; ctx.fillRect(36, 59, 10, 3);
    });
  }

  /* ============================================================
     BUILD ART OBJECTS
     ============================================================ */
  Art.init = function () {
    const tiles = (Art.tiles = {});
    tiles.grass = [];
    for (let i = 0; i < 6; i++) tiles.grass.push(makeGrass(100 + i * 17, false, false).c);
    tiles.grassFlower = [];
    for (let i = 0; i < 3; i++) tiles.grassFlower.push(makeGrass(900 + i * 31, false, true).c);
    tiles.darkgrass = [];
    for (let i = 0; i < 5; i++) tiles.darkgrass.push(makeGrass(300 + i * 23, true, false).c);
    tiles.pathTiles = [];
    for (let mask = 0; mask < 16; mask++) {
      const arr = [];
      for (let i = 0; i < 4; i++) arr.push(makePath(500 + mask * 97 + i * 13, mask).c);
      tiles.pathTiles.push(arr);
    }
    tiles.path = tiles.pathTiles[15];
    tiles.sand = [];
    for (let i = 0; i < 3; i++) tiles.sand.push(makeSand(700 + i * 29).c);
    tiles.water = makeWaterBase(false).c;
    tiles.deep = makeWaterBase(true).c;
    tiles.waterFrames = [];
    for (let i = 0; i < 4; i++) tiles.waterFrames.push(makeWaterOverlay(i).c);
    tiles.stone = [];
    for (let i = 0; i < 4; i++) tiles.stone.push(makeStone(1100 + i * 19).c);
    tiles.wood = [];
    for (let i = 0; i < 3; i++) tiles.wood.push(makeWood(1300 + i * 11).c);
    tiles.carpet = [];
    for (let i = 0; i < 3; i++) tiles.carpet.push(makeCarpet(1500 + i * 7).c);
    tiles.cavefloor = [];
    for (let i = 0; i < 5; i++) tiles.cavefloor.push(makeCaveFloor(1700 + i * 23).c);
    tiles.cavewall = [];
    for (let i = 0; i < 4; i++) tiles.cavewall.push(makeCaveWall(1900 + i * 31).c);
    tiles.bridge = makeBridge().c;
    tiles.void = makeVoid().c;

    Art.trees = {
      oak1: drawTree(11, 'oak'),
      oak2: drawTree(29, 'oak'),
      oak3: drawTree(47, 'oak'),
      pine1: drawTree(63, 'pine'),
      pine2: drawTree(81, 'pine'),
    };
    Art.bushes = [drawBush(5), drawBush(19), drawBush(37)];
    Art.rocks = [drawRock(3, false), drawRock(17, false), drawRock(23, true), drawRock(41, true)];
    Art.flowers = [drawFlowers(7), drawFlowers(21)];
    Art.fenceH = drawFence(false);
    Art.fenceV = drawFence(true);
    Art.sign = drawSign();
    Art.well = drawWell();
    Art.barrel = drawBarrel();
    Art.crate = drawCrate();
    Art.chestClosed = drawChest(false);
    Art.chestOpen = drawChest(true);
    Art.torch = drawTorch();
    Art.brazier = drawBrazier();
    Art.stalagmites = [drawStalagmite(13), drawStalagmite(31), drawStalagmite(57)];
    Art.crystals = [drawCrystals(9), drawCrystals(27)];
    Art.bones = [drawBones(15), drawBones(33)];
    Art.caveEntrance = drawCaveEntrance();
    Art.door = drawDoor();
    Art.bed = drawBed();
    Art.bedH = drawBedH(false);
    Art.bedH2 = drawBedH(true);
    Art.table = drawTable();
    Art.shelf = drawShelf();
    Art.counter = drawCounter();
    Art.throne = drawThrone();
    Art.statue = drawStatue();

    Art.houses = {
      red: drawHouse({ roof: { base: '#a6403a', light: '#c25a4e', dark: '#7e2c2c', ridge: '#d98a72' }, seed: 1, flowers: true }),
      blue: drawHouse({ roof: { base: '#3f5f9e', light: '#5279bd', dark: '#2c4576', ridge: '#7fa0d8' }, seed: 2 }),
      green: drawHouse({ roof: { base: '#3f7048', light: '#548a5c', dark: '#2c5234', ridge: '#82b586' }, seed: 3, flowers: true }),
      inn: drawHouse({ roof: { base: '#a6403a', light: '#c25a4e', dark: '#7e2c2c', ridge: '#d98a72' }, seed: 4, icon: 'moon' }),
      shop: drawHouse({ roof: { base: '#3f5f9e', light: '#5279bd', dark: '#2c4576', ridge: '#7fa0d8' }, seed: 5, icon: 'coin' }),
      yellow: drawHouse({ roof: { base: '#b08532', light: '#cfa446', dark: '#83601f', ridge: '#e5c47a' }, seed: 6, flowers: true }),
    };
    Art.castle = drawCastle();

    Art.ready = true;
  };
})();
