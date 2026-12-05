/* ============================================================
   art-chars.js — characters, monsters, battle backdrops, title art
   ============================================================ */
(function () {
  'use strict';
  const DQ = window.DQ, U = DQ.util, Art = DQ.Art;

  function mirrorSprite(s) {
    const { c, ctx } = U.mc(s.w, s.h);
    ctx.translate(s.w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(s.c, 0, 0);
    return { c, w: s.w, h: s.h, ax: s.w - s.ax, ay: s.ay };
  }

  function poly(ctx, pts, color) {
    let minY = Infinity, maxY = -Infinity;
    pts.forEach((p) => { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); });
    ctx.fillStyle = color;
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
          xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
        }
      }
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const x0 = Math.round(xs[i]), x1 = Math.round(xs[i + 1]);
        if (x1 >= x0) ctx.fillRect(x0, y, x1 - x0 + 1, 1);
      }
    }
  }
  Art.poly = poly;

  /* ============================================================
     CHARACTERS
     ============================================================ */
  const O = '#241a2a';

  function personFrame(cfg, dir, frame) {
    const W = 44, H = 56, cx = 22, ground = 51;
    const step = frame === 1 ? 1 : frame === 3 ? 2 : 0;
    const bob = step ? -1 : 0;
    const side = dir === 'right' || dir === 'left';
    const up = dir === 'up';
    const down = dir === 'down';
    const d = side ? 1 : 0;
    const skin = cfg.skin || '#f2c79c';
    const skinD = cfg.skinD || '#d29a6f';
    const hair = cfg.hair || '#6b3f22';
    const hair2 = cfg.hair2 || U.lighten(hair, 0.25);
    const cloth = cfg.cloth || '#3a6bc4';
    const cloth2 = cfg.cloth2 || U.lighten(cloth, 0.18);
    const clothD = U.darken(cloth, 0.3);
    const pants = cfg.pants || '#4a3a2a';
    const boots = cfg.boots || '#4a2f1b';
    const ty = 24 + bob;

    return Art.spr(W, H, cx, ground, (ctx) => {
      /* ---- cape behind ---- */
      if (cfg.cape) {
        const cape = cfg.cape, capeD = cfg.capeD || U.darken(cape, 0.3);
        if (side) {
          ctx.fillStyle = O; ctx.fillRect(cx - 15, ty - 2, 9, 20);
          ctx.fillStyle = cape; ctx.fillRect(cx - 14, ty - 1, 8, 18);
          ctx.fillStyle = capeD; ctx.fillRect(cx - 8, ty + 2, 3, 15);
        } else {
          ctx.fillStyle = O; ctx.fillRect(cx - 10, ty - 2, 20, 21);
          ctx.fillStyle = cape; ctx.fillRect(cx - 9, ty - 1, 18, 19);
          ctx.fillStyle = capeD; ctx.fillRect(cx + 3, ty - 1, 6, 19);
          if (up) {
            for (let i = 0; i < 3; i++) {
              ctx.fillStyle = i % 2 ? cape : capeD;
              ctx.fillRect(cx - 8 + i * 6, ty + 17, 6, 2 + (i % 2));
            }
          }
        }
      }

      /* ---- legs / robe ---- */
      if (!cfg.robe) {
        const drawLeg = (x, lift) => {
          const ly = 36 + bob + (lift ? -1 : 0);
          ctx.fillStyle = O; ctx.fillRect(x - 1, ly - 1, 8, 15);
          ctx.fillStyle = pants; ctx.fillRect(x, ly, 6, 10);
          ctx.fillStyle = cfg.pants2 || U.darken(pants, 0.16);
          ctx.fillRect(x, ly, 2, 9);
          ctx.fillStyle = O; ctx.fillRect(x - 1, ly + 8, 8, 7);
          ctx.fillStyle = boots; ctx.fillRect(x, ly + 9, 6, 5);
          ctx.fillStyle = U.lighten(boots, 0.2); ctx.fillRect(x + 1, ly + 9, 2, 3);
          ctx.fillStyle = '#2a1a10'; ctx.fillRect(x, ly + 13, 6, 1);
        };
        drawLeg(cx - 8, step === 1);
        drawLeg(cx + 2, step === 2);
        if (side) {
          ctx.fillStyle = pants;
          ctx.fillRect(cx - 4, 35 + bob, 8, 3);
        }
      } else {
        const robe = cfg.robe;
        const robeD = U.darken(robe, 0.22);
        ctx.fillStyle = O; ctx.fillRect(cx - 10, ty - 1, 20, 26);
        ctx.fillStyle = robe; ctx.fillRect(cx - 9, ty, 18, 25);
        ctx.fillStyle = robeD; ctx.fillRect(cx + 3, ty + 2, 6, 23);
        ctx.fillStyle = U.lighten(robe, 0.16); ctx.fillRect(cx - 8, ty + 1, 4, 22);
        // hem
        ctx.fillStyle = cfg.trim || '#e8c14a'; ctx.fillRect(cx - 9, ty + 22, 18, 2);
        ctx.fillStyle = O; ctx.fillRect(cx - 7, ty + 25, 14, 2);
        ctx.fillStyle = boots; ctx.fillRect(cx - 6, ty + 26, 4, 2); ctx.fillRect(cx + 2, ty + 26, 4, 2);
      }

      /* ---- torso ---- */
      if (!cfg.robe) {
        ctx.fillStyle = O;
        ctx.fillRect(cx - 9, ty, 18, 12);
        ctx.fillStyle = cloth;
        ctx.fillRect(cx - 8, ty + 1, 16, 10);
        ctx.fillStyle = cloth2;
        ctx.fillRect(cx - 8, ty + 1, 6, 10);
        ctx.fillStyle = clothD;
        ctx.fillRect(cx + 5, ty + 1, 3, 10);
        // collar
        ctx.fillStyle = O; ctx.fillRect(cx - 3, ty - 2, 6, 4);
        ctx.fillStyle = skin; ctx.fillRect(cx - 2, ty - 2, 4, 2);
        ctx.fillStyle = cfg.trim || '#e8c14a';
        ctx.fillRect(cx - 4, ty + 1, 2, 2); ctx.fillRect(cx + 3, ty + 1, 2, 2);
        // belt
        ctx.fillStyle = O; ctx.fillRect(cx - 9, ty + 9, 18, 4);
        ctx.fillStyle = cfg.belt || '#5a3a22'; ctx.fillRect(cx - 8, ty + 10, 16, 2);
        ctx.fillStyle = cfg.buckle || '#e8c14a'; ctx.fillRect(cx - 1, ty + 10, 3, 2);
        if (cfg.apron) {
          ctx.fillStyle = '#e9e2cf';
          ctx.fillRect(cx - 6, ty + 2, 12, 9);
          ctx.fillStyle = '#f6f1e2'; ctx.fillRect(cx - 5, ty + 3, 4, 8);
          ctx.fillStyle = '#cfc6ad'; ctx.fillRect(cx - 6, ty + 10, 12, 1);
        }
      }

      /* ---- arms ---- */
      const swing = step === 1 ? 1 : step === 2 ? -1 : 0;
      const drawArm = (sideSign, s) => {
        const ax = cx + sideSign * 9;
        const ay = ty + 3 + (sideSign < 0 ? -s : s);
        ctx.fillStyle = O; ctx.fillRect(ax - 1, ay - 1, 5, 10);
        ctx.fillStyle = cloth; ctx.fillRect(ax, ay, 3, 7);
        ctx.fillStyle = sideSign < 0 ? cloth2 : clothD;
        ctx.fillRect(ax, ay, 3, 2);
        ctx.fillStyle = O; ctx.fillRect(ax - 1, ay + 7, 5, 4);
        ctx.fillStyle = skin; ctx.fillRect(ax, ay + 7, 3, 3);
      };
      drawArm(-1, swing);
      drawArm(1, -swing);

      /* ---- head ---- */
      const hy = 15 + bob;
      if (!up) {
        // ears
        ctx.fillStyle = skinD;
        ctx.fillRect(cx - 10, hy + 1, 2, 3);
        ctx.fillRect(cx + 8, hy + 1, 2, 3);
      }
      // neck
      ctx.fillStyle = skinD; ctx.fillRect(cx - 2, hy + 7, 4, 3);
      // face / head outline
      U.ellipse(ctx, cx, hy, 9.2, 8.7, O);
      U.ellipse(ctx, cx, hy + 0.5, 8.3, 7.8, skin);
      // jaw shading
      ctx.fillStyle = skinD;
      ctx.fillRect(cx - 6, hy + 6, 12, 1);

      /* ---- hair ---- */
      if (side) {
        U.ellipse(ctx, cx - 2, hy - 2, 8.8, 7.6, O);
        U.ellipse(ctx, cx - 2.5, hy - 2.5, 8, 6.8, hair);
        ctx.fillStyle = hair;
        ctx.fillRect(cx - 9, hy + 1, 3, 5 + (cfg.longHair ? 6 : 0));
        ctx.fillStyle = hair2;
        ctx.fillRect(cx - 7, hy - 7, 6, 2);
        ctx.fillRect(cx - 4, hy - 8, 3, 1);
        // bang at front
        ctx.fillStyle = hair;
        ctx.fillRect(cx + 4, hy - 5, 4, 2);
      } else if (up) {
        U.ellipse(ctx, cx, hy, 9.4, 8.5, O);
        U.ellipse(ctx, cx, hy - 0.3, 8.6, 7.8, hair);
        if (cfg.longHair) {
          ctx.fillStyle = hair;
          ctx.fillRect(cx - 8, hy + 4, 16, 7);
          ctx.fillStyle = O;
          ctx.fillRect(cx - 8, hy + 10, 16, 1);
        }
        ctx.fillStyle = hair2;
        ctx.fillRect(cx - 6, hy - 6, 7, 2);
        ctx.fillRect(cx - 3, hy - 7, 3, 1);
      } else {
        U.ellipse(ctx, cx, hy - 2, 9.6, 7.4, O);
        U.ellipse(ctx, cx, hy - 2.5, 8.8, 6.6, hair);
        ctx.fillStyle = hair;
        ctx.fillRect(cx - 9, hy - 1, 3, 6);
        ctx.fillRect(cx + 6, hy - 1, 3, 6);
        // fringe
        for (let i = 0; i < 5; i++) {
          const fx = cx - 8 + i * 3.4;
          const fh = 3 + (i % 2) + (i === 2 ? 1 : 0);
          ctx.fillRect(fx, hy - 1, 3, fh);
        }
        ctx.fillStyle = hair2;
        ctx.fillRect(cx - 6, hy - 7, 6, 1);
        ctx.fillRect(cx - 3, hy - 8, 3, 1);
      }

      /* ---- face ---- */
      if (down) {
        ctx.fillStyle = '#2a2230';
        ctx.fillRect(cx - 4, hy + 1, 2, 3);
        ctx.fillRect(cx + 2, hy + 1, 2, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 4, hy + 1, 1, 1);
        ctx.fillRect(cx + 2, hy + 1, 1, 1);
        ctx.fillStyle = '#c98a6a';
        ctx.fillRect(cx - 1, hy + 6, 3, 1);
        ctx.fillStyle = 'rgba(220,120,120,.25)';
        ctx.fillRect(cx - 7, hy + 3, 2, 1);
        ctx.fillRect(cx + 5, hy + 3, 2, 1);
      } else if (side) {
        ctx.fillStyle = '#2a2230';
        ctx.fillRect(cx + 3, hy + 1, 2, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx + 3, hy + 1, 1, 1);
        ctx.fillStyle = skin;
        ctx.fillRect(cx + 8, hy + 2, 2, 2);
        ctx.fillStyle = skinD;
        ctx.fillRect(cx + 8, hy + 4, 1, 1);
        ctx.fillStyle = '#c98a6a';
        ctx.fillRect(cx + 5, hy + 6, 2, 1);
      }

      /* ---- beard ---- */
      if (cfg.beard) {
        ctx.fillStyle = cfg.beard;
        U.ellipse(ctx, cx, hy + 7, 6, 3.6, cfg.beard);
        ctx.fillRect(cx - 4, hy + 5, 8, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 3, hy + 6, 5, 1);
        if (cfg.longBeard) {
          ctx.fillStyle = cfg.beard;
          ctx.fillRect(cx - 4, hy + 9, 8, 6);
          ctx.fillStyle = U.darken(cfg.beard, 0.2);
          ctx.fillRect(cx - 3, hy + 13, 6, 2);
        }
      }

      /* ---- hats ---- */
      if (cfg.hat === 'straw') {
        U.ellipse(ctx, cx, hy - 4, 13, 4.2, O);
        U.ellipse(ctx, cx, hy - 4.5, 12.2, 3.4, '#d9b35a');
        U.ellipse(ctx, cx, hy - 6.5, 6.8, 4.2, O);
        U.ellipse(ctx, cx, hy - 6.8, 6, 3.5, '#e8c56a');
        ctx.fillStyle = '#8a5a2a'; ctx.fillRect(cx - 7, hy - 5, 14, 2);
        ctx.fillStyle = '#f2dc9a'; ctx.fillRect(cx - 5, hy - 8, 6, 1);
      } else if (cfg.hat === 'helmet') {
        U.ellipse(ctx, cx, hy - 1, 9.8, 8.4, O);
        U.ellipse(ctx, cx, hy - 1.5, 9, 7.6, '#8c95a8');
        ctx.fillStyle = '#aeb7c8'; ctx.fillRect(cx - 7, hy - 6, 5, 3);
        ctx.fillStyle = '#6a7385'; ctx.fillRect(cx - 9, hy + 2, 18, 3);
        ctx.fillStyle = '#454d5e'; ctx.fillRect(cx - 9, hy + 5, 18, 1);
        if (down) {
          ctx.fillStyle = '#6a7385'; ctx.fillRect(cx - 1, hy + 4, 3, 6);
        }
        ctx.fillStyle = '#d9b35a'; ctx.fillRect(cx - 2, hy - 8, 4, 3);
      } else if (cfg.hat === 'crown') {
        ctx.fillStyle = '#e8c14a';
        ctx.fillRect(cx - 8, hy - 9, 16, 4);
        ctx.fillRect(cx - 8, hy - 12, 3, 4);
        ctx.fillRect(cx - 2, hy - 13, 3, 5);
        ctx.fillRect(cx + 4, hy - 12, 3, 4);
        ctx.fillStyle = '#fff0b0'; ctx.fillRect(cx - 7, hy - 9, 14, 1);
        ctx.fillStyle = '#c94b4b'; ctx.fillRect(cx - 1, hy - 11, 2, 2);
      } else if (cfg.hat === 'cap') {
        U.ellipse(ctx, cx, hy - 4, 9.6, 5.2, O);
        U.ellipse(ctx, cx, hy - 4.4, 8.8, 4.5, cfg.hatColor || '#8a2a2a');
        ctx.fillStyle = U.darken(cfg.hatColor || '#8a2a2a', 0.3);
        ctx.fillRect(cx - 8, hy - 2, 16, 2);
        ctx.fillStyle = '#e8c14a'; ctx.fillRect(cx + 5, hy - 5, 2, 2);
      } else if (cfg.hat === 'hood') {
        U.ellipse(ctx, cx, hy - 1, 10.8, 9.2, O);
        U.ellipse(ctx, cx, hy - 1, 10, 8.4, cfg.hoodColor || cloth);
        U.ellipse(ctx, cx, hy + 1, 7, 7, O);
        U.ellipse(ctx, cx, hy + 1, 6.2, 6.4, skin);
        ctx.fillStyle = cfg.hoodColor || cloth;
        ctx.fillRect(cx - 8, hy + 3, 2, 6);
        ctx.fillRect(cx + 6, hy + 3, 2, 6);
      }

      /* ---- accessories ---- */
      if (cfg.hero) {
        // sword hilt over shoulder
        ctx.fillStyle = '#dfe4ea'; ctx.fillRect(cx - 9, ty - 1, 2, 6);
        ctx.fillStyle = '#f7fbff'; ctx.fillRect(cx - 9, ty - 1, 1, 5);
        ctx.fillStyle = '#c9992e'; ctx.fillRect(cx - 11, ty + 4, 6, 2);
        ctx.fillStyle = '#6b4529'; ctx.fillRect(cx - 10, ty + 6, 4, 3);
        // shield on left arm
        if (!side) {
          ctx.fillStyle = O; ctx.fillRect(cx - 14, ty + 3, 5, 10);
          ctx.fillStyle = '#3f6fae'; ctx.fillRect(cx - 13, ty + 4, 3, 8);
          ctx.fillStyle = '#e8c14a'; ctx.fillRect(cx - 13, ty + 7, 3, 2);
        }
      }
      if (cfg.spear) {
        const sx = cx + 13;
        ctx.fillStyle = O; ctx.fillRect(sx - 1, 3, 3, 47);
        ctx.fillStyle = '#8a5f38'; ctx.fillRect(sx, 4, 1, 45);
        ctx.fillStyle = '#c9ced6'; ctx.fillRect(sx - 1, 0, 3, 9);
        ctx.fillStyle = '#f2f6fa'; ctx.fillRect(sx, 0, 1, 8);
        ctx.fillStyle = '#e8c14a'; ctx.fillRect(sx - 2, 9, 5, 2);
        ctx.fillStyle = skin; ctx.fillRect(sx - 1, ty + 7, 3, 3);
      }
      if (cfg.staff) {
        const sx = cx + 13;
        ctx.fillStyle = O; ctx.fillRect(sx - 1, 2, 3, 47);
        ctx.fillStyle = '#7a5230'; ctx.fillRect(sx, 3, 1, 44);
        U.circle(ctx, sx, 4, 4, O);
        U.circle(ctx, sx, 4, 3, '#5b4fa8');
        ctx.fillStyle = '#c9bfff'; ctx.fillRect(sx - 1, 2, 2, 2);
        ctx.fillStyle = skin; ctx.fillRect(sx - 1, ty + 7, 3, 3);
      }
    });
  }

  const CHAR_DEFS = {
    hero: {
      hero: true, cape: '#a83232', hair: '#7a4a24', hair2: '#a86a30',
      cloth: '#2f66c4', cloth2: '#3f7ae0', trim: '#e8c14a',
      pants: '#3a3f58', boots: '#4a2f1b', buckle: '#ffe08a',
    },
    villagerM: {
      hair: '#5a3a20', cloth: '#4f7f3f', cloth2: '#65a051',
      pants: '#4a3a2a', boots: '#4a2f1b', hat: 'straw',
    },
    villagerF: {
      hair: '#8a4a20', longHair: true, cloth: '#b85a5a', cloth2: '#d07272',
      apron: true, pants: '#8a5a4a', boots: '#6a3a1a',
    },
    villagerB: {
      hair: '#3a2a22', cloth: '#4a7a8a', cloth2: '#5e93a3',
      pants: '#3a3028', boots: '#4a2f1b', hat: 'straw',
    },
    elder: {
      hair: '#d8d2c0', beard: '#e8e2d2', longBeard: true, robe: '#5a4a8a',
      trim: '#c9b35a', boots: '#4a3a2a', staff: true, cape: '#3a2f5a',
    },
    guard: {
      hair: '#5a3a20', cloth: '#3a4a6a', cloth2: '#4a5e82',
      pants: '#3a3f4a', boots: '#2a2a2a', hat: 'helmet', spear: true,
      belt: '#5a3a22',
    },
    king: {
      hair: '#d8d2c0', beard: '#f0ead8', longBeard: true, robe: '#8a2a2a',
      trim: '#e8c14a', crown: true, hat: 'crown', boots: '#4a2f1b', cape: '#6a1f1f',
    },
    innkeeper: {
      hair: '#6a3a1a', cloth: '#8a5a3a', cloth2: '#a06e48', apron: true,
      pants: '#4a3a2a', boots: '#4a2f1b',
    },
    merchant: {
      hair: '#3a2a22', cloth: '#b07a32', cloth2: '#c99446', hat: 'cap',
      hatColor: '#8a2a2a', pants: '#4a3a2a', boots: '#4a2f1b',
    },
    priest: {
      hair: '#b8b0a0', robe: '#e8e4d8', trim: '#5f7fb8', boots: '#5a4a3a',
      hat: 'hood', hoodColor: '#d8d4c8', cape: '#c9c4b4',
    },
    maid: {
      hair: '#6a3a1a', cloth: '#4a6a8a', cloth2: '#5e82a8', apron: true,
      pants: '#3a3a4a', boots: '#4a2f1b',
    },
  };

  Art.buildCharacters = function () {
    Art.char = {};
    for (const [kind, cfg] of Object.entries(CHAR_DEFS)) {
      const out = { down: [], up: [], right: [], left: [] };
      for (let f = 0; f < 4; f++) {
        out.down.push(personFrame(cfg, 'down', f));
        out.up.push(personFrame(cfg, 'up', f));
        const r = personFrame(cfg, 'right', f);
        out.right.push(r);
        out.left.push(mirrorSprite(r));
      }
      Art.char[kind] = out;
    }
  };

  /* ============================================================
     SMALL CREATURES
     ============================================================ */
  Art.buildCreatures = function () {
    Art.cat = [];
    for (let f = 0; f < 2; f++) {
      Art.cat.push(Art.spr(30, 28, 15, 25, (ctx) => {
        const tail = f ? 1 : 0;
        ctx.fillStyle = '#c9782f';
        ctx.fillRect(8, 16, 14, 8);
        ctx.fillRect(7, 11, 10, 7);
        ctx.fillRect(7, 10, 3, 4);
        ctx.fillRect(14, 10, 3, 4);
        ctx.fillStyle = '#e09a4f';
        ctx.fillRect(9, 12, 6, 4);
        ctx.fillStyle = '#3a2a1a';
        ctx.fillRect(12, 20, 2, 5); ctx.fillRect(17, 20, 2, 5);
        ctx.fillRect(8, 13, 1, 2); ctx.fillRect(15, 13, 1, 2);
        ctx.fillStyle = '#e09a4f';
        ctx.fillRect(22, 15 + tail, 3, 2);
        ctx.fillRect(24, 12 + tail, 2, 4);
        ctx.fillRect(25, 9 + tail, 2, 4);
        ctx.fillStyle = '#f2c79c';
        ctx.fillRect(11, 17, 2, 1);
      }));
    }
    Art.chicken = [];
    for (let f = 0; f < 2; f++) {
      Art.chicken.push(Art.spr(26, 30, 13, 27, (ctx) => {
        ctx.fillStyle = '#f2ead6';
        U.ellipse(ctx, 13, 18, 8, 7, '#f2ead6');
        ctx.fillStyle = '#e0d6bc';
        ctx.fillRect(7, 19, 5, 4);
        ctx.fillStyle = '#f2ead6';
        U.circle(ctx, 17, 10, 4.5, '#f7f1e2');
        ctx.fillStyle = '#c94b4b';
        ctx.fillRect(16, 4, 4, 3);
        ctx.fillRect(20, 8, 3, 2);
        ctx.fillStyle = '#e8a23a';
        ctx.fillRect(21, 10, 3, 2);
        ctx.fillStyle = '#2a2230';
        ctx.fillRect(18, 9, 1, 1);
        ctx.fillStyle = '#e8a23a';
        ctx.fillRect(f ? 9 : 11, 24, 2, 3);
        ctx.fillRect(f ? 15 : 16, 24, 2, 3);
      }));
    }
  };

  /* ============================================================
     MONSTERS
     ============================================================ */
  function drawSlime(seed, colors, angry) {
    const W = 140, H = 120, cx = 70, by = 108;
    const c = colors;
    return Art.spr(W, H, cx, by, (ctx) => {
      U.ellipse(ctx, cx, by, 54, 11, 'rgba(20,30,40,.18)');
      // body silhouette
      U.ellipse(ctx, cx, 80, 55, 31, c.dark);
      U.ellipse(ctx, cx, 79, 52, 29, c.base);
      U.ellipse(ctx, cx, 75, 48, 26, c.mid);
      U.ellipse(ctx, cx, 69, 41, 20, c.light);
      // top highlight
      ctx.fillStyle = c.hi;
      U.ellipse(ctx, cx - 14, 58, 15, 7, c.hi);
      ctx.globalAlpha = 0.35;
      U.ellipse(ctx, cx + 16, 61, 8, 4, c.hi);
      ctx.globalAlpha = 1;
      // drips
      ctx.fillStyle = c.base;
      ctx.fillRect(cx - 44, 98, 9, 5);
      ctx.fillRect(cx + 34, 100, 7, 4);
      // eyes
      const ey = 72;
      U.ellipse(ctx, cx - 18, ey, 11, 12, '#f8fbff');
      U.ellipse(ctx, cx + 18, ey, 11, 12, '#f8fbff');
      U.ellipse(ctx, cx - 18, ey, 10, 11, '#e8f4ff');
      U.ellipse(ctx, cx + 18, ey, 10, 11, '#e8f4ff');
      U.ellipse(ctx, cx - 16, ey + 2, 5, 6, '#1b2430');
      U.ellipse(ctx, cx + 20, ey + 2, 5, 6, '#1b2430');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 18, ey - 3, 2, 2); ctx.fillRect(cx + 18, ey - 3, 2, 2);
      // mouth
      ctx.fillStyle = c.dark;
      ctx.fillRect(cx - 7, 92, 14, 2);
      ctx.fillRect(cx - 9, 90, 2, 2);
      ctx.fillRect(cx + 7, 90, 2, 2);
      if (angry) {
        // brows
        ctx.fillStyle = '#5a1620';
        ctx.fillRect(cx - 26, 58, 14, 3);
        ctx.fillRect(cx + 12, 58, 14, 3);
        ctx.fillRect(cx - 24, 61, 3, 2);
        ctx.fillRect(cx + 21, 61, 3, 2);
        // fangs
        ctx.fillStyle = '#fff8ea';
        ctx.fillRect(cx - 8, 92, 3, 4); ctx.fillRect(cx + 5, 92, 3, 4);
      } else {
        ctx.fillStyle = 'rgba(255,160,170,.3)';
        ctx.fillRect(cx - 32, 84, 7, 3); ctx.fillRect(cx + 25, 84, 7, 3);
      }
      // shine dots
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.fillRect(cx - 30, 57, 4, 2);
    });
  }

  function drawDracky(wingUp) {
    const W = 180, H = 138, cx = 90, by = 126;
    return Art.spr(W, H, cx, by, (ctx) => {
      const wy = wingUp ? -6 : 0;
      U.ellipse(ctx, cx, by, 62, 9, 'rgba(20,10,30,.2)');
      // wings
      const wing = (dir) => {
        const baseX = cx + dir * 28;
        const tipX = cx + dir * 86;
        poly(ctx, [
          [baseX, 52 + wy], [tipX, 26 + wy], [tipX - dir * 4, 58 + wy],
          [cx + dir * 70, 62 + wy], [cx + dir * 78, 86 + wy],
          [cx + dir * 54, 72 + wy], [cx + dir * 58, 96 + wy],
          [cx + dir * 32, 78 + wy],
        ], '#3d2b5a');
        poly(ctx, [
          [baseX, 54 + wy], [tipX - dir * 8, 32 + wy], [tipX - dir * 10, 56 + wy],
          [cx + dir * 66, 60 + wy], [cx + dir * 70, 78 + wy],
          [cx + dir * 50, 68 + wy], [cx + dir * 50, 86 + wy],
          [cx + dir * 33, 74 + wy],
        ], '#6a4f9a');
        // ribs
        ctx.fillStyle = '#4a356e';
        ctx.fillRect(cx + dir * 34, 62 + wy, Math.abs(tipX - baseX) - 20, 2);
        ctx.fillRect(cx + dir * 40, 72 + wy, Math.abs(tipX - baseX) - 30, 2);
      };
      wing(-1); wing(1);
      // body
      U.ellipse(ctx, cx, 78, 34, 32, '#2c2040');
      U.ellipse(ctx, cx, 77, 31, 29, '#6a4f9a');
      U.ellipse(ctx, cx, 80, 23, 22, '#7d60b0');
      // ears
      poly(ctx, [[cx - 30, 44], [cx - 22, 12], [cx - 8, 38]], '#2c2040');
      poly(ctx, [[cx + 30, 44], [cx + 22, 12], [cx + 8, 38]], '#2c2040');
      poly(ctx, [[cx - 27, 43], [cx - 21, 18], [cx - 12, 38]], '#6a4f9a');
      poly(ctx, [[cx + 27, 43], [cx + 21, 18], [cx + 12, 38]], '#6a4f9a');
      // eyes
      U.ellipse(ctx, cx - 12, 70, 9, 10, '#f8e08a');
      U.ellipse(ctx, cx + 12, 70, 9, 10, '#f8e08a');
      ctx.fillStyle = '#1b1420';
      ctx.fillRect(cx - 13, 66, 3, 9); ctx.fillRect(cx + 11, 66, 3, 9);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 11, 67, 1, 1); ctx.fillRect(cx + 13, 67, 1, 1);
      // mouth
      ctx.fillStyle = '#2a1620';
      ctx.fillRect(cx - 10, 88, 20, 5);
      ctx.fillStyle = '#fff4e0';
      ctx.fillRect(cx - 8, 88, 3, 4); ctx.fillRect(cx + 5, 88, 3, 4);
      // feet
      ctx.fillStyle = '#e8a23a';
      ctx.fillRect(cx - 20, 106, 6, 3); ctx.fillRect(cx + 14, 106, 6, 3);
    });
  }

  function drawSkeleton(alt) {
    const W = 144, H = 164, cx = 72, by = 152;
    const bone = '#e2dac2', boneD = '#b8ae94', boneL = '#f6f0dc';
    return Art.spr(W, H, cx, by, (ctx) => {
      U.ellipse(ctx, cx, by + 1, 38, 8, 'rgba(0,0,0,.28)');
      // tattered cape
      poly(ctx, [[cx - 26, 58], [cx + 26, 58], [cx + 34, 138], [cx + 18, 128], [cx + 8, 144], [cx - 4, 130], [cx - 20, 142], [cx - 34, 130]], '#2f2a3a');
      // legs
      const drawBone = (x1, y1, x2, y2, w) => {
        const steps = 24;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
          U.circle(ctx, x, y, w, boneD);
          U.circle(ctx, x, y - 1, w - 1, bone);
        }
      };
      drawBone(cx - 16, 104, cx - 22, 146, 4);
      drawBone(cx + 12, 104, cx + 20, 146, 4);
      // pelvis
      U.ellipse(ctx, cx, 104, 17, 10, boneD);
      U.ellipse(ctx, cx, 103, 15, 8, bone);
      ctx.fillStyle = boneD; ctx.fillRect(cx - 2, 102, 4, 10);
      // spine
      for (let i = 0; i < 6; i++) {
        U.circle(ctx, cx, 78 + i * 5, 3.4, boneD);
        U.circle(ctx, cx, 78 + i * 5, 2.6, bone);
      }
      // ribcage
      for (let i = 0; i < 4; i++) {
        const y = 72 + i * 8;
        ctx.fillStyle = boneD;
        U.ellipse(ctx, cx - 12, y, 12, 3.4, boneD);
        U.ellipse(ctx, cx + 12, y, 12, 3.4, boneD);
        ctx.fillStyle = bone;
        U.ellipse(ctx, cx - 12, y - 1, 11, 2.4, bone);
        U.ellipse(ctx, cx + 12, y - 1, 11, 2.4, bone);
      }
      // shoulders
      U.circle(ctx, cx - 22, 62, 6, boneD); U.circle(ctx, cx + 22, 62, 6, boneD);
      U.circle(ctx, cx - 22, 61, 5, bone); U.circle(ctx, cx + 22, 61, 5, bone);
      // arms
      drawBone(cx - 24, 64, cx - 34, 92, 3.4);
      drawBone(cx + 24, 64, cx + 33, 88, 3.4);
      // sword in right hand
      const sy = alt ? -6 : 0;
      ctx.save();
      ctx.translate(cx + 37, 92 + sy);
      ctx.rotate(-0.35);
      ctx.fillStyle = '#4a4038'; ctx.fillRect(-3, -36, 6, 66);
      ctx.fillStyle = '#8a8070'; ctx.fillRect(-2, -35, 3, 62);
      ctx.fillStyle = '#b8ae94'; ctx.fillRect(-1, -34, 1, 58);
      ctx.fillStyle = '#8a6a2a'; ctx.fillRect(-8, 26, 16, 4);
      ctx.fillStyle = '#5a4020'; ctx.fillRect(-2, 30, 4, 10);
      ctx.fillStyle = '#6a5a3a'; ctx.fillRect(-8, -1, 2, 3);
      ctx.restore();
      // skull
      U.ellipse(ctx, cx, 36, 25, 23, '#3a352c');
      U.ellipse(ctx, cx, 34, 23, 21, bone);
      U.ellipse(ctx, cx - 10, 36, 7, 8, '#1b1714');
      U.ellipse(ctx, cx + 10, 36, 7, 8, '#1b1714');
      ctx.fillStyle = '#c94b4b';
      ctx.fillRect(cx - 11, 37, 3, 3); ctx.fillRect(cx + 9, 37, 3, 3);
      ctx.fillStyle = '#ffd06a';
      ctx.fillRect(cx - 10, 37, 1, 1); ctx.fillRect(cx + 10, 37, 1, 1);
      // nose
      ctx.fillStyle = '#8a806a';
      ctx.fillRect(cx - 2, 44, 4, 4);
      // jaw / teeth
      ctx.fillStyle = boneD;
      ctx.fillRect(cx - 14, 52, 28, 5);
      ctx.fillStyle = bone;
      ctx.fillRect(cx - 13, 52, 26, 3);
      ctx.fillStyle = '#8a806a';
      for (let i = 0; i < 5; i++) ctx.fillRect(cx - 12 + i * 6, 55, 1, 3);
      // crack
      ctx.fillStyle = '#a89e84';
      ctx.fillRect(cx + 12, 20, 1, 5); ctx.fillRect(cx + 13, 25, 2, 3);
      // shoulder pauldron
      ctx.fillStyle = '#4a4050'; ctx.fillRect(cx - 32, 56, 14, 5);
      ctx.fillRect(cx + 18, 56, 14, 5);
      ctx.fillStyle = '#6a5a70'; ctx.fillRect(cx - 31, 56, 12, 2);
      ctx.fillRect(cx + 19, 56, 12, 2);
    });
  }

  function drawGolem(alt) {
    const W = 196, H = 176, cx = 98, by = 166;
    const rock = '#7a746c', rockD = '#59544e', rockL = '#948d83';
    return Art.spr(W, H, cx, by, (ctx) => {
      U.ellipse(ctx, cx, by, 72, 12, 'rgba(0,0,0,.3)');
      const eyeGlow = alt ? '#ffb347' : '#ff8a2a';
      // legs
      U.ellipse(ctx, cx - 34, 142, 22, 24, rockD);
      U.ellipse(ctx, cx - 34, 140, 19, 21, rock);
      U.ellipse(ctx, cx + 34, 142, 22, 24, rockD);
      U.ellipse(ctx, cx + 34, 140, 19, 21, rock);
      // body
      U.ellipse(ctx, cx, 100, 56, 48, rockD);
      U.ellipse(ctx, cx, 98, 53, 45, rock);
      U.ellipse(ctx, cx - 8, 90, 36, 32, rockL);
      U.ellipse(ctx, cx + 18, 106, 28, 28, rock);
      // cracks
      ctx.fillStyle = rockD;
      ctx.fillRect(cx - 30, 80, 2, 16); ctx.fillRect(cx - 28, 96, 6, 2);
      ctx.fillRect(cx + 18, 70, 2, 12); ctx.fillRect(cx + 20, 82, 7, 2);
      ctx.fillRect(cx + 2, 110, 12, 2); ctx.fillRect(cx + 10, 112, 2, 8);
      // moss
      ctx.fillStyle = '#4a7a3f';
      ctx.fillRect(cx - 40, 108, 16, 4);
      ctx.fillRect(cx + 24, 118, 12, 3);
      ctx.fillStyle = '#5f9550';
      ctx.fillRect(cx - 38, 105, 9, 3);
      // shoulders
      U.ellipse(ctx, cx - 50, 76, 22, 19, rockD);
      U.ellipse(ctx, cx + 50, 76, 22, 19, rockD);
      U.ellipse(ctx, cx - 50, 74, 19, 16, rock);
      U.ellipse(ctx, cx + 50, 74, 19, 16, rock);
      // arms / fists
      U.ellipse(ctx, cx - 62, 112, 17, 26, rockD);
      U.ellipse(ctx, cx - 62, 110, 15, 23, rock);
      U.ellipse(ctx, cx - 60, 138, 20, 16, rockD);
      U.ellipse(ctx, cx - 60, 136, 18, 14, rockL);
      U.ellipse(ctx, cx + 62, 112, 17, 26, rockD);
      U.ellipse(ctx, cx + 62, 110, 15, 23, rock);
      U.ellipse(ctx, cx + 60, 138, 20, 16, rockD);
      U.ellipse(ctx, cx + 60, 136, 18, 14, rockL);
      // head
      U.ellipse(ctx, cx, 48, 26, 24, rockD);
      U.ellipse(ctx, cx, 46, 23, 21, rock);
      U.ellipse(ctx, cx - 5, 41, 13, 11, rockL);
      // eyes
      ctx.fillStyle = '#1a1410';
      ctx.fillRect(cx - 13, 45, 8, 5); ctx.fillRect(cx + 5, 45, 8, 5);
      ctx.fillStyle = eyeGlow;
      ctx.fillRect(cx - 11, 46, 4, 3); ctx.fillRect(cx + 7, 46, 4, 3);
      ctx.fillStyle = '#fff0b0';
      ctx.fillRect(cx - 10, 46, 1, 1); ctx.fillRect(cx + 8, 46, 1, 1);
      // mouth
      ctx.fillStyle = '#2a201a';
      ctx.fillRect(cx - 10, 57, 20, 3);
      ctx.fillStyle = '#5a4a3a';
      for (let i = 0; i < 4; i++) ctx.fillRect(cx - 8 + i * 5, 57, 1, 3);
      // glowing rune
      ctx.fillStyle = 'rgba(255,120,40,.55)';
      ctx.fillRect(cx - 16, 88, 32, 2);
      ctx.fillRect(cx - 2, 76, 3, 26);
      ctx.fillStyle = '#ffcf6a';
      ctx.fillRect(cx - 2, 84, 3, 2);
      // rock chips
      ctx.fillStyle = rockL;
      ctx.fillRect(cx + 68, 150, 4, 3);
      ctx.fillRect(cx - 72, 152, 5, 2);
    });
  }

  function drawDragon(alt, boss) {
    const W = 380, H = 300, cx = 190, by = 286;
    const wy = alt ? -8 : 0;
    const body = boss ? '#4a2f5a' : '#3a5a3a';
    const bodyL = boss ? '#6a4a7a' : '#4f7a4a';
    const bodyD = boss ? '#2e1a3a' : '#264026';
    const membrane = boss ? '#8a2f4a' : '#4a6a3a';
    const belly = boss ? '#a88aa8' : '#b8b07a';
    return Art.spr(W, H, cx, by, (ctx) => {
      U.ellipse(ctx, cx, by, 120, 16, 'rgba(0,0,0,.35)');
      // tail
      poly(ctx, [[cx + 70, 230], [cx + 170, 210], [cx + 200, 240], [cx + 160, 250], [cx + 110, 258]], bodyD);
      poly(ctx, [[cx + 90, 236], [cx + 160, 224], [cx + 178, 240], [cx + 140, 244]], body);
      // wings
      const wing = (dir) => {
        const x0 = cx + dir * 46, x1 = cx + dir * 176;
        poly(ctx, [
          [x0, 120 + wy], [x1, 24 + wy], [x1 - dir * 6, 96 + wy],
          [x1 - dir * 26, 104 + wy], [x1 - dir * 12, 160 + wy],
          [x0 + dir * 36, 190 + wy], [x0 + dir * 8, 160 + wy],
        ], membrane);
        poly(ctx, [
          [x0, 118 + wy], [x1 - dir * 6, 34 + wy], [x1 - dir * 14, 94 + wy],
          [x1 - dir * 34, 98 + wy], [x1 - dir * 22, 148 + wy],
          [x0 + dir * 30, 178 + wy], [x0 + dir * 12, 146 + wy],
        ], boss ? '#6a2438' : '#3a5a32');
        // ribs
        ctx.fillStyle = bodyD;
        ctx.fillRect(x0 + dir * 10, 124 + wy, 88, 3);
        ctx.fillRect(x0 + dir * 34, 146 + wy, 78, 3);
        ctx.fillRect(x0 + dir * 12, 168 + wy, 58, 2);
        // wing claw
        ctx.fillStyle = '#d8c8a8';
        ctx.fillRect(x1 - dir * 8, 24 + wy, 3, 12);
      };
      wing(-1); wing(1);
      // body
      U.ellipse(ctx, cx, 214, 66, 62, bodyD);
      U.ellipse(ctx, cx, 210, 60, 58, body);
      U.ellipse(ctx, cx, 218, 44, 46, belly);
      // belly scales
      ctx.fillStyle = U.darken(belly, 0.25);
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(cx - 30 + (i % 2) * 4, 196 + i * 12, 60 - (i % 2) * 8, 2);
      }
      // legs
      U.ellipse(ctx, cx - 42, 258, 22, 24, bodyD);
      U.ellipse(ctx, cx + 42, 258, 22, 24, bodyD);
      ctx.fillStyle = '#d8c8a8';
      for (let i = 0; i < 3; i++) {
        ctx.fillRect(cx - 60 + i * 12, 276, 5, 8);
        ctx.fillRect(cx + 34 + i * 12, 276, 5, 8);
      }
      // arms
      U.ellipse(ctx, cx - 62, 196, 15, 30, bodyD);
      U.ellipse(ctx, cx + 62, 196, 15, 30, bodyD);
      ctx.fillStyle = '#d8c8a8';
      ctx.fillRect(cx - 72, 220, 20, 4);
      ctx.fillRect(cx + 52, 220, 20, 4);
      // neck
      poly(ctx, [[cx - 22, 172], [cx + 22, 172], [cx + 16, 108], [cx - 16, 108]], bodyD);
      poly(ctx, [[cx - 18, 172], [cx + 18, 172], [cx + 12, 112], [cx - 12, 112]], body);
      // scales
      ctx.fillStyle = bodyL;
      for (let i = 0; i < 5; i++) ctx.fillRect(cx - 8, 120 + i * 10, 16, 2);
      // head
      U.ellipse(ctx, cx, 82, 38, 32, bodyD);
      U.ellipse(ctx, cx, 80, 35, 29, body);
      // snout
      U.ellipse(ctx, cx, 98, 27, 18, bodyD);
      U.ellipse(ctx, cx, 96, 24, 15, bodyL);
      // nostrils
      ctx.fillStyle = bodyD;
      ctx.fillRect(cx - 14, 92, 5, 3); ctx.fillRect(cx + 9, 92, 5, 3);
      // eyes
      U.ellipse(ctx, cx - 17, 72, 10, 9, '#2a1010');
      U.ellipse(ctx, cx + 17, 72, 10, 9, '#2a1010');
      U.ellipse(ctx, cx - 17, 72, 7, 6, boss ? '#ff4a3a' : '#ffd04a');
      U.ellipse(ctx, cx + 17, 72, 7, 6, boss ? '#ff4a3a' : '#ffd04a');
      ctx.fillStyle = '#1a0808';
      ctx.fillRect(cx - 18, 68, 2, 9); ctx.fillRect(cx + 16, 68, 2, 9);
      ctx.fillStyle = '#fff6c8';
      ctx.fillRect(cx - 15, 70, 1, 1); ctx.fillRect(cx + 19, 70, 1, 1);
      // brows
      ctx.fillStyle = bodyD;
      ctx.fillRect(cx - 30, 62, 18, 4); ctx.fillRect(cx + 12, 62, 18, 4);
      // mouth / teeth
      ctx.fillStyle = '#2a1018';
      ctx.fillRect(cx - 22, 106, 44, 7);
      ctx.fillStyle = '#f0e6c8';
      for (let i = 0; i < 5; i++) { ctx.fillRect(cx - 19 + i * 9, 106, 3, 5); }
      ctx.fillRect(cx - 19, 111, 3, 3); ctx.fillRect(cx + 8, 111, 3, 3);
      // horns
      poly(ctx, [[cx - 30, 60], [cx - 52, 22], [cx - 42, 20], [cx - 22, 56]], '#e0d4b8');
      poly(ctx, [[cx + 30, 60], [cx + 52, 22], [cx + 42, 20], [cx + 22, 56]], '#e0d4b8');
      // crown for boss
      if (boss) {
        ctx.fillStyle = '#e8c14a';
        ctx.fillRect(cx - 26, 44, 52, 6);
        for (let i = 0; i < 3; i++) {
          ctx.fillRect(cx - 24 + i * 20, 32, 6, 14);
        }
        ctx.fillStyle = '#fff0b0';
        ctx.fillRect(cx - 24, 44, 48, 2);
        ctx.fillStyle = '#c94b4b';
        ctx.fillRect(cx - 3, 36, 6, 6);
      }
      // back spikes
      ctx.fillStyle = '#d8c8a8';
      for (let i = 0; i < 6; i++) {
        const sx = cx - 66 + i * 22;
        poly(ctx, [[sx, 160], [sx + 8, 138], [sx + 14, 162]], '#d8c8a8');
      }
      // embers
      ctx.fillStyle = 'rgba(255,150,60,.75)';
      ctx.fillRect(cx - 70, 250, 3, 3);
      ctx.fillRect(cx + 58, 240, 2, 2);
      ctx.fillRect(cx + 86, 220, 3, 3);
    });
  }

  Art.buildMonsters = function () {
    const blue = { dark: '#173f6b', base: '#2a63a8', mid: '#3f86cc', light: '#5aa5e6', hi: '#c8ecff' };
    const red = { dark: '#5a1424', base: '#a02a3a', mid: '#c9444a', light: '#e26a5e', hi: '#ffc8b0' };
    Art.monster = {
      slime: { frames: [drawSlime(1, blue, false), drawSlime(2, blue, true)], name: '史莱姆' },
      redslime: { frames: [drawSlime(3, red, true), drawSlime(4, red, true)], name: '红史莱姆' },
      dracky: { frames: [drawDracky(false), drawDracky(true)], name: '德拉克' },
      skeleton: { frames: [drawSkeleton(false), drawSkeleton(true)], name: '骷髅兵' },
      golem: { frames: [drawGolem(false), drawGolem(true)], name: '岩石巨人' },
      dragon: { frames: [drawDragon(false, true), drawDragon(true, true)], name: '暗龙帝' },
    };
  };

  /* ============================================================
     BATTLE BACKDROPS
     ============================================================ */
  function mix(hex1, hex2, t) {
    const a = parseInt(hex1.slice(1), 16), b = parseInt(hex2.slice(1), 16);
    const r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
    const g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
    const bl = Math.round((a & 255) * (1 - t) + (b & 255) * t);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  }

  function bandGradient(ctx, x, y, w, h, c1, c2, bands, dither) {
    const bh = h / bands;
    for (let i = 0; i < bands; i++) {
      const t = i / (bands - 1);
      ctx.fillStyle = mix(c1, c2, t);
      ctx.fillRect(x, Math.round(y + i * bh), w, Math.ceil(bh + 1));
      if (dither) {
        const next = mix(c1, c2, Math.min(1, t + 1 / bands));
        ctx.fillStyle = next;
        const rng = new U.RNG(i * 97 + 13);
        for (let k = 0; k < w / 5; k++) {
          ctx.fillRect(x + rng.int(0, w - 1), Math.round(y + i * bh + bh - 1), 1, 1);
        }
      }
    }
  }

  function cloud(ctx, x, y, s, color, shade) {
    // Compose the puffs on an offscreen canvas first: drawing overlapping
    // translucent circles directly would multiply their alpha into blotches.
    const puffs = [
      [0, 0, 18], [22, -6, 22], [48, 0, 16], [12, 8, 16], [36, 9, 18],
    ];
    const w = Math.ceil(112 * s), h = Math.ceil(92 * s);
    const off = U.mc(w, h);
    const ox = 35 * s, oy = 35 * s;
    puffs.forEach(([px, py, r]) => U.circle(off.ctx, ox + px * s, oy + (py + 3) * s, (r + 1) * s, shade || color));
    puffs.forEach(([px, py, r]) => U.circle(off.ctx, ox + px * s, oy + py * s, r * s, color));
    ctx.drawImage(off.c, x - ox, y - oy);
  }

  function battleField(zone) {
    const { c, ctx } = U.mc(1280, 720);
    if (zone === 'field' || zone === 'forest') {
      const forest = zone === 'forest';
      bandGradient(ctx, 0, 0, 1280, 470, forest ? '#1c3b46' : '#4f9bcd', forest ? '#5d8a7a' : '#cfe9ef', 26, true);
      // sun / glow
      if (!forest) {
        const g = ctx.createRadialGradient(1010, 120, 20, 1010, 120, 190);
        g.addColorStop(0, 'rgba(255,244,200,.85)');
        g.addColorStop(1, 'rgba(255,244,200,0)');
        ctx.fillStyle = g;
        ctx.fillRect(780, 0, 500, 340);
        U.circle(ctx, 1010, 118, 46, '#fff1b8');
        U.circle(ctx, 1010, 118, 40, '#fffae0');
      }
      // clouds
      cloud(ctx, 140, 110, 1.7, forest ? '#8fa9a2' : '#f8fbff', forest ? '#6b857e' : '#cfe0ef');
      cloud(ctx, 740, 160, 1.2, forest ? '#93aba4' : '#f8fbff', forest ? '#6b857e' : '#cfe0ef');
      cloud(ctx, 420, 70, 0.9, forest ? '#a2b8b1' : '#ffffff', forest ? '#7e978f' : '#d8e8f2');
      // distant ridges
      poly(ctx, [[0, 420], [120, 310], [220, 380], [330, 270], [430, 375], [560, 300], [690, 390], [810, 290], [940, 380], [1080, 320], [1280, 400], [1280, 470], [0, 470]], forest ? '#375a56' : '#7fa2ae');
      poly(ctx, [[0, 452], [160, 360], [290, 430], [420, 340], [560, 430], [700, 350], [860, 440], [1010, 370], [1150, 430], [1280, 380], [1280, 470], [0, 470]], forest ? '#2b4a48' : '#637f8c');
      // tree line
      const rng = new U.RNG(forest ? 31 : 17);
      for (let x = -10; x < 1290; x += 26) {
        const h = (forest ? 40 : 22) + rng.int(0, 26);
        const r = 18 + rng.int(0, 14);
        U.circle(ctx, x, 468 - h, r, forest ? '#1e3a34' : '#3d6a54');
        U.circle(ctx, x - 8, 468 - h - 12, r * 0.7, forest ? '#24443c' : '#46775d');
      }
      // grass ground
      bandGradient(ctx, 0, 468, 1280, 252, forest ? '#2c4a36' : '#4f8a46', forest ? '#16281f' : '#28522c', 12, true);
      const rng2 = new U.RNG(forest ? 77 : 47);
      for (let i = 0; i < 420; i++) {
        const x = rng2.int(0, 1279);
        const t = rng2.next();
        const y = 480 + Math.pow(t, 0.7) * 235;
        ctx.fillStyle = rng2.chance(0.5) ? (forest ? '#3b6146' : '#66a457') : (forest ? '#213b2b' : '#346a38');
        ctx.fillRect(x, y, 2 + rng2.int(0, 3), 1);
      }
      // arena
      U.ellipse(ctx, 640, 610, 400, 88, forest ? 'rgba(30,50,38,.55)' : 'rgba(70,120,60,.4)');
      U.ellipse(ctx, 640, 606, 372, 74, forest ? 'rgba(44,70,52,.5)' : 'rgba(107,153,84,.35)');
      for (let i = 0; i < 60; i++) {
        const x = 640 + rng2.int(-350, 350);
        const y = 590 + rng2.int(-50, 50);
        ctx.fillStyle = forest ? '#3a5c44' : '#7aa864';
        ctx.fillRect(x, y, 3, 1);
      }
      if (forest) {
        // mist
        ctx.fillStyle = 'rgba(160,200,190,.10)';
        for (let i = 0; i < 5; i++) ctx.fillRect(0, 360 + i * 22, 1280, 10);
        // trunks
        ctx.fillStyle = '#1b302a';
        for (let i = 0; i < 5; i++) {
          const x = 100 + i * 260;
          ctx.fillRect(x, 180, 16, 290);
          ctx.fillRect(x + 4, 180, 4, 286);
        }
      }
    } else {
      // cave / boss
      bandGradient(ctx, 0, 0, 1280, 720, zone === 'boss' ? '#1a0c14' : '#121218', zone === 'boss' ? '#4a1a20' : '#2a2630', 30, true);
      // cavern arch
      const glow = ctx.createRadialGradient(640, 330, 40, 640, 330, 540);
      glow.addColorStop(0, zone === 'boss' ? 'rgba(255,90,50,.28)' : 'rgba(120,110,220,.20)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 1280, 720);
      // stalactites
      const rng = new U.RNG(zone === 'boss' ? 91 : 55);
      for (let i = 0; i < 16; i++) {
        const x = i * 84 + rng.int(-14, 14);
        const w = 14 + rng.int(0, 22);
        const h = 60 + rng.int(0, 150);
        poly(ctx, [[x - w / 2, 0], [x + w / 2, 0], [x, h]], '#3a3440');
        poly(ctx, [[x - w / 4, 0], [x + w / 4, 0], [x, h * 0.75]], '#4a4250');
      }
      // craggy rock walls (irregular boulders, not bokeh circles)
      for (let i = 0; i < 18; i++) {
        const cx = rng.int(-40, 1260), cy = rng.int(40, 380), rr = rng.int(34, 88);
        const pts = [];
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * Math.PI * 2;
          const rad = rr * (0.68 + rng.next() * 0.42);
          pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.78]);
        }
        poly(ctx, pts, '#241016');
        ctx.globalAlpha = 0.55;
        poly(ctx, pts.map(([x, y]) => [cx + (x - cx) * 0.62 - 6, cy + (y - cy) * 0.55 - 7]), '#3a2028');
        ctx.globalAlpha = 1;
      }
      // ground
      bandGradient(ctx, 0, 470, 1280, 250, '#3a3338', '#171418', 12, true);
      U.ellipse(ctx, 640, 620, 430, 90, 'rgba(20,16,22,.6)');
      for (let i = 0; i < 80; i++) {
        const x = rng.int(40, 1240), y = rng.int(500, 700);
        ctx.fillStyle = rng.chance(0.5) ? '#4a424a' : '#2a242c';
        ctx.fillRect(x, y, rng.int(2, 8), 1);
      }
      if (zone === 'boss') {
        // lava cracks
        ctx.fillStyle = '#c94b1e';
        for (let i = 0; i < 6; i++) {
          let x = 120 + i * 190, y = 700;
          for (let j = 0; j < 12; j++) {
            ctx.fillRect(x, y, 4, 3);
            x += rng.int(-8, 12); y -= rng.int(3, 9);
          }
        }
        ctx.fillStyle = 'rgba(255,120,40,.22)';
        ctx.fillRect(0, 600, 1280, 120);
        // bones
        ctx.fillStyle = '#c9c0a8';
        for (let i = 0; i < 10; i++) {
          const x = rng.int(80, 1200), y = rng.int(600, 690);
          ctx.fillRect(x, y, rng.int(8, 18), 3);
          U.circle(ctx, x + 20, y + 1, 4, '#c9c0a8');
        }
        // torches
        [150, 1130].forEach((x) => {
          ctx.fillStyle = '#3a2a20'; ctx.fillRect(x, 380, 8, 200);
          const g = ctx.createRadialGradient(x + 4, 370, 5, x + 4, 370, 140);
          g.addColorStop(0, 'rgba(255,160,60,.5)');
          g.addColorStop(1, 'rgba(255,120,40,0)');
          ctx.fillStyle = g;
          ctx.fillRect(x - 140, 230, 280, 280);
        });
      } else {
        // crystals
        [[260, 520], [980, 505], [760, 490]].forEach(([x, y]) => {
          const g = ctx.createRadialGradient(x, y - 20, 5, x, y - 20, 110);
          g.addColorStop(0, 'rgba(130,110,255,.30)');
          g.addColorStop(1, 'rgba(130,110,255,0)');
          ctx.fillStyle = g; ctx.fillRect(x - 120, y - 140, 240, 240);
          poly(ctx, [[x - 8, y], [x, y - 64], [x + 8, y]], '#6a5ac0');
          poly(ctx, [[x - 2, y], [x + 1, y - 54], [x + 5, y]], '#a99cf0');
        });
      }
    }
    // vignette
    const vg = ctx.createRadialGradient(640, 380, 280, 640, 380, 800);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,.45)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, 1280, 720);
    return c;
  }

  Art.buildBackdrops = function () {
    Art.battleBG = {
      field: battleField('field'),
      forest: battleField('forest'),
      cave: battleField('cave'),
      boss: battleField('boss'),
    };
  };

  /* ============================================================
     TITLE BACKDROP
     ============================================================ */
  Art.buildTitle = function () {
    const { c, ctx } = U.mc(1280, 720);
    bandGradient(ctx, 0, 0, 1280, 720, '#050915', '#31456e', 34, true);
    // stars
    const rng = new U.RNG(4242);
    for (let i = 0; i < 260; i++) {
      const x = rng.int(0, 1279), y = rng.int(0, 520);
      const s = rng.chance(0.12) ? 2 : 1;
      ctx.fillStyle = rng.chance(0.2) ? '#ffe9a8' : '#dfeaff';
      ctx.globalAlpha = 0.35 + rng.next() * 0.65;
      ctx.fillRect(x, y, s, s);
    }
    ctx.globalAlpha = 1;
    // moon
    const glow = ctx.createRadialGradient(1020, 168, 30, 1020, 168, 170);
    glow.addColorStop(0, 'rgba(255,244,200,.35)');
    glow.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(820, 0, 400, 380);
    U.circle(ctx, 1020, 168, 62, '#f8f0d0');
    U.circle(ctx, 1002, 150, 13, '#ddcda0');
    U.circle(ctx, 1040, 186, 9, '#d8c793');
    U.circle(ctx, 1028, 140, 6, '#e2d3a6');
    // clouds
    ctx.globalAlpha = 0.22;
    cloud(ctx, 880, 210, 2.6, '#a8bede', '#8aa0c0');
    cloud(ctx, 180, 130, 1.8, '#8fa8cc', '#7188a8');
    ctx.globalAlpha = 1;
    // mountain layers
    poly(ctx, [[0, 540], [150, 400], [260, 490], [390, 380], [520, 500], [640, 420], [760, 500], [880, 400], [1000, 500], [1120, 430], [1280, 500], [1280, 720], [0, 720]], '#17233d');
    poly(ctx, [[0, 600], [120, 480], [250, 570], [370, 470], [500, 580], [640, 500], [780, 590], [900, 500], [1040, 590], [1170, 520], [1280, 590], [1280, 720], [0, 720]], '#0d1728');
    // castle silhouette on the right hill
    const castle = (bx, by, s) => {
      ctx.fillStyle = '#050a14';
      ctx.fillRect(bx - 60 * s, by - 70 * s, 120 * s, 70 * s);
      ctx.fillRect(bx - 90 * s, by - 100 * s, 34 * s, 100 * s);
      ctx.fillRect(bx + 56 * s, by - 100 * s, 34 * s, 100 * s);
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(bx - 60 * s + i * 32 * s, by - 82 * s, 18 * s, 14 * s);
      }
      poly(ctx, [[bx - 90 * s, by - 100 * s], [bx - 73 * s, by - 132 * s], [bx - 56 * s, by - 100 * s]], '#050a14');
      poly(ctx, [[bx + 56 * s, by - 100 * s], [bx + 73 * s, by - 132 * s], [bx + 90 * s, by - 100 * s]], '#050a14');
      // windows
      ctx.fillStyle = '#ffd98a';
      for (let i = 0; i < 3; i++) {
        ctx.fillRect(bx - 40 * s + i * 34 * s, by - 52 * s, 5 * s, 9 * s);
      }
      ctx.fillRect(bx - 79 * s, by - 76 * s, 4 * s, 7 * s);
      ctx.fillRect(bx + 76 * s, by - 76 * s, 4 * s, 7 * s);
      ctx.fillStyle = '#1a1206';
      ctx.fillRect(bx - 12 * s, by - 22 * s, 24 * s, 22 * s);
    };
    // hill
    poly(ctx, [[900, 720], [930, 620], [1010, 566], [1110, 560], [1220, 604], [1280, 630], [1280, 720]], '#0b1a20');
    castle(1105, 585, 1.15);
    // foreground hill
    poly(ctx, [[0, 720], [0, 640], [180, 608], [370, 634], [520, 680], [700, 690], [880, 700], [1000, 682], [1140, 700], [1280, 670], [1280, 720]], '#07120f');
    // grass silhouettes
    const rng2 = new U.RNG(88);
    for (let i = 0; i < 260; i++) {
      const x = rng2.int(0, 1279);
      const y = 660 + rng2.int(0, 55);
      ctx.fillStyle = rng2.chance(0.5) ? '#0f2418' : '#143020';
      ctx.fillRect(x, y, 1, rng2.int(3, 9));
    }
    // lone sword in stone (left foreground)
    const sx = 245, sy = 676;
    poly(ctx, [[sx - 26, sy + 24], [sx - 10, sy - 2], [sx + 14, sy - 2], [sx + 28, sy + 24]], '#1a2320');
    poly(ctx, [[sx - 20, sy + 22], [sx - 8, sy + 2], [sx + 10, sy + 2], [sx + 20, sy + 22]], '#28322c');
    ctx.fillStyle = '#a8b0b8'; ctx.fillRect(sx - 2, sy - 92, 5, 88);
    ctx.fillStyle = '#e8f0f8'; ctx.fillRect(sx, sy - 90, 1, 84);
    ctx.fillStyle = '#c9a35a'; ctx.fillRect(sx - 14, sy - 10, 29, 5);
    ctx.fillStyle = '#6b4a2a'; ctx.fillRect(sx - 2, sy - 6, 5, 16);
    ctx.fillStyle = '#c9a35a'; U.circle(ctx, sx + 0.5, sy + 12, 4, '#c9a35a');
    // fireflies
    for (let i = 0; i < 26; i++) {
      const x = rng2.int(60, 1220), y = rng2.int(500, 690);
      const a = 0.3 + rng2.next() * 0.7;
      ctx.fillStyle = `rgba(180,255,160,${a})`;
      ctx.fillRect(x, y, 2, 2);
    }
    // top / bottom vignette
    const vg = ctx.createLinearGradient(0, 0, 0, 720);
    vg.addColorStop(0, 'rgba(0,0,0,.35)');
    vg.addColorStop(0.35, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,.55)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, 1280, 720);
    Art.titleBG = c;
  };

  /* ============================================================
     INIT
     ============================================================ */
  Art.initChars = function () {
    Art.buildCharacters();
    Art.buildCreatures();
    Art.buildMonsters();
    Art.buildBackdrops();
    Art.buildTitle();
  };
})();
