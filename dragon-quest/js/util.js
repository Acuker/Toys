/* ============================================================
   util.js — math, RNG, pixel helpers, input, DOM shortcuts
   ============================================================ */
window.DQ = window.DQ || {};

(function () {
  'use strict';
  const DQ = window.DQ;

  DQ.W = 1280;
  DQ.H = 720;
  DQ.TILE = 32;

  const U = (DQ.util = {});

  U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.approach = (a, b, step) => (a < b ? Math.min(a + step, b) : Math.max(a - step, b));
  U.easeOut = (t) => 1 - Math.pow(1 - t, 3);
  U.easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  U.dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
  U.rectOverlap = (a, b) =>
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  U.pointInRect = (px, py, r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  U.pad = (n, len) => String(n).padStart(len, '0');
  U.fmtTime = (sec) => {
    sec = Math.floor(sec);
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return `${U.pad(h, 2)}:${U.pad(m, 2)}:${U.pad(s, 2)}`;
  };

  /* ---------- deterministic RNG (mulberry32) ---------- */
  U.RNG = class RNG {
    constructor(seed) { this.s = (seed >>> 0) || 1; }
    next() {
      let t = (this.s += 0x6D2B79F5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    int(a, b) { return a + Math.floor(this.next() * (b - a + 1)); }
    float(a, b) { return a + this.next() * (b - a); }
    pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
    chance(p) { return this.next() < p; }
    sign() { return this.next() < 0.5 ? -1 : 1; }
  };

  U.hash2 = (x, y, seed = 0) => {
    let h = x * 374761393 + y * 668265263 + seed * 2147483647;
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };

  /* ---------- canvas / pixel helpers ---------- */
  U.mc = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { c, ctx };
  };

  U.px = (ctx, x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  };

  U.circle = (ctx, cx, cy, r, color) => {
    ctx.fillStyle = color;
    cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
    for (let dy = -r; dy <= r; dy++) {
      const w = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)));
      ctx.fillRect(cx - w, cy + dy, w * 2 + 1, 1);
    }
  };

  U.ellipse = (ctx, cx, cy, rx, ry, color) => {
    ctx.fillStyle = color;
    cx = Math.round(cx); cy = Math.round(cy);
    for (let dy = -Math.round(ry); dy <= Math.round(ry); dy++) {
      const t = 1 - (dy * dy) / (ry * ry);
      if (t < 0) continue;
      const w = Math.round(rx * Math.sqrt(t));
      ctx.fillRect(cx - w, cy + dy, w * 2 + 1, 1);
    }
  };

  U.ring = (ctx, cx, cy, rOuter, rInner, color) => {
    ctx.fillStyle = color;
    cx = Math.round(cx); cy = Math.round(cy);
    for (let dy = -rOuter; dy <= rOuter; dy++) {
      const wo = Math.floor(Math.sqrt(Math.max(0, rOuter * rOuter - dy * dy)));
      const innerY = Math.abs(dy);
      const wi = innerY <= rInner ? Math.floor(Math.sqrt(Math.max(0, rInner * rInner - dy * dy))) : -1;
      if (wi >= 0) {
        ctx.fillRect(cx - wo, cy + dy, wo - wi, 1);
        ctx.fillRect(cx + wi + 1, cy + dy, wo - wi, 1);
      } else {
        ctx.fillRect(cx - wo, cy + dy, wo * 2 + 1, 1);
      }
    }
  };

  // dotted / noisy texture inside a rect
  U.speckle = (ctx, x, y, w, h, colors, count, rng) => {
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = rng.pick(colors);
      ctx.fillRect(x + Math.floor(rng.next() * w), y + Math.floor(rng.next() * h), 1, 1);
    }
  };

  U.darken = (hex, amt) => {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    r = Math.max(0, Math.round(r * (1 - amt)));
    g = Math.max(0, Math.round(g * (1 - amt)));
    b = Math.max(0, Math.round(b * (1 - amt)));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  };

  U.lighten = (hex, amt) => {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    r = Math.min(255, Math.round(r + (255 - r) * amt));
    g = Math.min(255, Math.round(g + (255 - g) * amt));
    b = Math.min(255, Math.round(b + (255 - b) * amt));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  };

  U.rgba = (hex, a) => {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  };

  U.shadeCanvas = (ctx, w, h, color, alpha) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  };

  /* ---------- storage ---------- */
  U.store = {
    get(key) {
      try { return window.localStorage.getItem(key); } catch (e) { return null; }
    },
    set(key, val) {
      try { window.localStorage.setItem(key, val); return true; } catch (e) { return false; }
    },
    del(key) {
      try { window.localStorage.removeItem(key); } catch (e) { /* noop */ }
    },
  };

  /* ---------- input ---------- */
  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Enter: 'ok', NumpadEnter: 'ok', Space: 'ok', KeyZ: 'ok',
    Escape: 'cancel', KeyX: 'cancel', Backspace: 'cancel',
    ShiftLeft: 'run', ShiftRight: 'run',
    KeyM: 'mute',
  };

  const Input = (DQ.Input = {
    down: new Set(),
    pressed: new Set(),
    released: new Set(),
    lastTime: 0,
    enabled: true,

    init() {
      window.addEventListener('keydown', (e) => {
        if (e.repeat) return;
        const act = KEYMAP[e.code];
        if (act) {
          e.preventDefault();
          if (!this.down.has(act)) this.pressed.add(act);
          this.down.add(act);
          this.lastTime = performance.now();
        }
      }, { passive: false });

      window.addEventListener('keyup', (e) => {
        const act = KEYMAP[e.code];
        if (act) {
          e.preventDefault();
          this.down.delete(act);
          this.released.add(act);
        }
      }, { passive: false });

      window.addEventListener('blur', () => {
        this.down.clear();
      });
    },

    isDown(a) { return this.down.has(a); },
    just(a) { return this.pressed.has(a); },
    clearFrame() {
      this.pressed.clear();
      this.released.clear();
    },
  });

  /* ---------- tiny DOM helper ---------- */
  U.el = (id) => document.getElementById(id);
  U.show = (el, on = true) => {
    if (!el) return;
    el.classList.toggle('hidden', !on);
  };

  U.wait = (ms) => new Promise((res) => setTimeout(res, ms));

  /* ---------- misc ---------- */
  U.randDir = () => U.pick(['down', 'left', 'right', 'up']);
  U.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  U.chance = (p) => Math.random() < p;
  U.rnd = (a, b) => a + Math.random() * (b - a);
  U.rndInt = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  U.signed = (n) => (n > 0 ? '+' + n : String(n));

  DQ.U = U;
})();
