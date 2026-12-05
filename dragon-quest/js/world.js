/* ============================================================
   world.js — maps, collision, NPCs, warps, encounters
   ============================================================ */
(function () {
  'use strict';
  const DQ = window.DQ, U = DQ.util, Art = DQ.Art;
  const T = 32, MW = 40, MH = 23;

  const TILES = {
    grass: { walk: true, art: 'grass' },
    grassFlower: { walk: true, art: 'grassFlower' },
    darkgrass: { walk: true, art: 'darkgrass' },
    path: { walk: true, art: 'path' },
    sand: { walk: true, art: 'sand' },
    stone: { walk: true, art: 'stone' },
    wood: { walk: true, art: 'wood' },
    carpet: { walk: true, art: 'carpet' },
    cavefloor: { walk: true, art: 'cavefloor' },
    cavewall: { walk: false, art: 'cavewall' },
    water: { walk: false, art: 'water', water: true },
    deep: { walk: false, art: 'deep', water: true },
    bridge: { walk: true, art: 'bridge', over: true },
    void: { walk: false, art: 'void' },
  };

  function hash(x, y, s) {
    let h = (x * 374761393 + y * 668265263 + (s || 0) * 144269) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }

  /* ============================================================
     MAP CLASS
     ============================================================ */
  class MapData {
    constructor(id, name, opts) {
      opts = opts || {};
      this.id = id;
      this.name = name;
      this.w = opts.w || MW;
      this.h = opts.h || MH;
      this.base = opts.base || 'grass';
      this.tiles = [];
      for (let y = 0; y < this.h; y++) {
        const row = [];
        for (let x = 0; x < this.w; x++) row.push(this.base);
        this.tiles.push(row);
      }
      this.objects = [];
      this.npcs = [];
      this.warps = {};
      this.acts = {};
      this.triggers = [];
      this.chests = {};
      this.lights = [];
      this.solid = [];
      this.dark = !!opts.dark;
      this.music = opts.music || 'field';
      this.zone = opts.zone || 'field';
      this.encRate = opts.encRate || 0;
      this.encTable = opts.encTable || [];
      this.ambient = opts.ambient || null;
      this.camera = opts.camera || 'follow';
      this.occupied = new Set();
    }
    set(x, y, k) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
      this.tiles[y][x] = k;
      return this;
    }
    get(x, y) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 'void';
      return this.tiles[y][x];
    }
    rect(x, y, w, h, k) {
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, k);
      return this;
    }
    hline(x, y, w, k) { return this.rect(x, y, w, 1, k); }
    vline(x, y, h, k) { return this.rect(x, y, 1, h, k); }
    areaWalk(x, y, w, h) {
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
        const t = this.get(i, j);
        if (!TILES[t] || !TILES[t].walk) return false;
      }
      return true;
    }
    addObj(kind, spr, tx, ty, opts) {
      opts = opts || {};
      const px = opts.px != null ? opts.px : tx * T + 16;
      const py = opts.py != null ? opts.py : (ty + 1) * T;
      const o = {
        kind, spr, tx, ty, px, py,
        block: opts.block === null ? null : (opts.block || [tx, ty, 1, 1]),
        act: opts.act || null,
        id: opts.id || null,
        solid: opts.solid !== false,
        depth: opts.depth || 0,
        hidden: false,
      };
      this.objects.push(o);
      if (o.block) {
        for (let j = o.block[1]; j < o.block[1] + o.block[3]; j++) {
          for (let i = o.block[0]; i < o.block[0] + o.block[2]; i++) {
            this.occupied.add(i + ',' + j);
          }
        }
      }
      if (o.act) this.acts[tx + ',' + ty] = o.act;
      return o;
    }
    addAct(tx, ty, act) { this.acts[tx + ',' + ty] = act; }
    addNpc(kind, name, tx, ty, dir, talk, opts) {
      opts = opts || {};
      const n = {
        kind, name, tx, ty, dir: dir || 'down',
        px: tx * T + 16, py: (ty + 1) * T,
        home: { x: tx, y: ty },
        talk: talk || [],
        action: opts.action || null,
        wander: !!opts.wander,
        radius: opts.radius == null ? 2 : opts.radius,
        moving: false, t: 0, fromX: tx, fromY: ty,
        idleT: 0.8 + Math.random() * 2.5,
        anim: Math.random() * 2,
        faceLock: opts.faceLock || null,
      };
      this.npcs.push(n);
      this.occupied.add(tx + ',' + ty);
      return n;
    }
    addWarp(tx, ty, to, dx, dy, dir) {
      this.warps[tx + ',' + ty] = { to, tx: dx, ty: dy, dir: dir || 'down' };
    }
    addChest(tx, ty, id, reward) {
      const o = this.addObj('chest', Art.chestClosed, tx, ty, {
        id,
        act: { type: 'chest', id, reward },
      });
      this.chests[id] = { obj: o, reward };
      return o;
    }
    finalize() {
      const s = this.solid = [];
      for (let y = 0; y < this.h; y++) {
        const row = [];
        for (let x = 0; x < this.w; x++) {
          const def = TILES[this.tiles[y][x]] || TILES.void;
          row.push(!def.walk);
        }
        s.push(row);
      }
      this.objects.forEach((o) => {
        if (!o.block || o.solid === false) return;
        for (let j = o.block[1]; j < o.block[1] + o.block[3]; j++) {
          for (let i = o.block[0]; i < o.block[0] + o.block[2]; i++) {
            if (i >= 0 && j >= 0 && i < this.w && j < this.h) s[j][i] = true;
          }
        }
      });
      this.buildGround();
      this.lights.forEach((l) => { l.px = l.x; l.py = l.y; });
    }
    buildGround() {
      const { c, ctx } = U.mc(this.w * T, this.h * T);
      for (let y = 0; y < this.h; y++) {
        for (let x = 0; x < this.w; x++) {
          const key = this.tiles[y][x];
          const def = TILES[key] || TILES.void;
          if (key === 'path') {
            // Draw the underlying ground first, then an edge-aware path tile
            // whose open sides are carved away so roads blend into grass.
            const baseArt = (TILES[this.base] || TILES.grass).art;
            const baseArr = Art.tiles[baseArt] || Art.tiles.grass;
            ctx.drawImage(baseArr[hash(x, y, 11) % baseArr.length], x * T, y * T);
            let mask = 0;
            if (this.get(x, y - 1) === 'path') mask |= 1;
            if (this.get(x + 1, y) === 'path') mask |= 2;
            if (this.get(x, y + 1) === 'path') mask |= 4;
            if (this.get(x - 1, y) === 'path') mask |= 8;
            const variants = Art.tiles.pathTiles[mask];
            ctx.drawImage(variants[hash(x, y, 5) % variants.length], x * T, y * T);
            continue;
          }
          let img;
          if (def.art === 'water') img = Art.tiles.water;
          else if (def.art === 'deep') img = Art.tiles.deep;
          else if (def.art === 'bridge') img = Art.tiles.bridge;
          else if (def.art === 'void') img = Art.tiles.void;
          else {
            const arr = Art.tiles[def.art];
            img = arr[hash(x, y, 7) % arr.length];
          }
          if (def.over) ctx.drawImage(Art.tiles.void, x * T, y * T);
          ctx.drawImage(img, x * T, y * T);
        }
      }
      this.ground = c;
    }
    walkable(tx, ty) {
      if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return false;
      return !this.solid[ty][tx];
    }
    npcAt(tx, ty, skip) {
      for (const n of this.npcs) {
        if (n === skip) continue;
        if (n.tx === tx && n.ty === ty) return n;
      }
      return null;
    }
  }

  /* ============================================================
     BUILD HELPERS
     ============================================================ */
  const MAPS = {};

  function newMap(id, name, opts) {
    const m = new MapData(id, name, opts);
    MAPS[id] = m;
    return m;
  }

  function addHouse(m, type, tx, ty, interior, exitTo) {
    const spr = Art.houses[type];
    m.addObj('house_' + type, spr, tx, ty, { block: [tx - 3, ty - 6, 6, 6] });
    if (interior) {
      m.addWarp(tx, ty + 1, interior, 20, 18, 'up');
    }
    return spr;
  }

  function borderTrees(m, rng, opts) {
    opts = opts || {};
    const skip = opts.skip || (() => false);
    const place = (x, y) => {
      if (x < 0 || y < 0 || x >= m.w || y >= m.h) return;
      if (skip(x, y)) return;
      if (m.occupied.has(x + ',' + y)) return;
      if (!m.areaWalk(x, y, 1, 1)) return;
      const tk = m.tiles[y][x];
      if (tk !== 'grass' && tk !== 'darkgrass') return;
      const r = rng.next();
      const spr = r < 0.55 ? Art.trees.oak1 : r < 0.8 ? Art.trees.oak2 : r < 0.9 ? Art.trees.oak3 : Art.trees.pine1;
      m.addObj('tree', spr, x, y);
    };
    for (let x = 0; x < m.w; x++) {
      for (let d = 0; d < (opts.top == null ? 1 : opts.top); d++) place(x, d);
      for (let d = 0; d < (opts.bottom == null ? 1 : opts.bottom); d++) place(x, m.h - 1 - d);
    }
    for (let y = 0; y < m.h; y++) {
      for (let d = 0; d < (opts.side == null ? 1 : opts.side); d++) {
        place(d, y); place(m.w - 1 - d, y);
      }
    }
  }

  function scatterTrees(m, rng, count, opts) {
    opts = opts || {};
    let placed = 0, guard = 0;
    while (placed < count && guard++ < count * 30) {
      const x = rng.int(2, m.w - 3);
      const y = rng.int(2, m.h - 3);
      if (!m.areaWalk(x, y, 1, 1)) continue;
      if (m.tiles[y][x] === 'path' || m.tiles[y][x] === 'stone' || m.tiles[y][x] === 'sand') continue;
      if (m.occupied.has(x + ',' + y)) continue;
      if (opts.avoid && opts.avoid(x, y)) continue;
      let nearPath = false;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const t = m.get(x + i, y + j);
        if (t === 'path' || t === 'water' || t === 'sand' || t === 'bridge') nearPath = true;
      }
      if (nearPath && rng.chance(0.75)) continue;
      const r = rng.next();
      const spr = r < 0.5 ? Art.trees.oak1 : r < 0.78 ? Art.trees.oak2 : r < 0.9 ? Art.trees.pine1 : Art.trees.pine2;
      m.addObj('tree', spr, x, y);
      placed++;
    }
  }

  function scatterProps(m, rng, n, kinds) {
    for (let i = 0; i < n; i++) {
      const x = rng.int(2, m.w - 3), y = rng.int(2, m.h - 3);
      if (!m.areaWalk(x, y, 1, 1) || m.occupied.has(x + ',' + y)) continue;
      const t = m.tiles[y][x];
      if (t === 'path' || t === 'water' || t === 'sand' || t === 'stone' || t === 'wood' || t === 'carpet') continue;
      const kind = kinds[rng.int(0, kinds.length - 1)];
      if (kind === 'rock') m.addObj('rock', Art.rocks[rng.int(0, 3)], x, y);
      else if (kind === 'bush') m.addObj('bush', Art.bushes[rng.int(0, 2)], x, y);
      else if (kind === 'flower') m.addObj('flower', Art.flowers[rng.int(0, 1)], x, y, { block: null });
      else if (kind === 'grass') {
        m.set(x, y, 'grassFlower');
      }
    }
  }

  function edgeFence(m, x, y, w, h) {
    for (let i = 0; i < w; i++) {
      if (m.areaWalk(x + i, y, 1, 1)) m.addObj('fence', Art.fenceH, x + i, y);
      if (m.areaWalk(x + i, y + h - 1, 1, 1)) m.addObj('fence', Art.fenceH, x + i, y + h - 1);
    }
    for (let j = 0; j < h; j++) {
      if (m.areaWalk(x, y + j, 1, 1)) m.addObj('fence', Art.fenceV, x, y + j);
      if (m.areaWalk(x + w - 1, y + j, 1, 1)) m.addObj('fence', Art.fenceV, x + w - 1, y + j);
    }
  }

  /* ============================================================
     VILLAGE
     ============================================================ */
  function buildVillage() {
    const m = newMap('village', '风车村', { music: 'town', zone: 'town' });
    // pond
    m.rect(3, 2, 7, 6, 'sand');
    m.rect(4, 3, 5, 4, 'water');
    // paths
    m.rect(10, 10, 20, 3, 'path');
    m.rect(19, 7, 2, 14, 'path');
    m.hline(7, 17, 27, 'path');
    m.set(12, 9, 'path'); m.set(27, 9, 'path');
    m.set(7, 16, 'path'); m.set(35, 16, 'path');
    m.rect(19, 21, 2, 2, 'path');
    m.set(30, 13, 'path'); m.set(30, 14, 'path'); m.set(30, 15, 'path'); m.set(30, 16, 'path');
    // buildings
    addHouse(m, 'blue', 12, 8, 'shop_item', { x: 12, y: 10 });
    addHouse(m, 'inn', 27, 8, 'inn', { x: 27, y: 10 });
    addHouse(m, 'yellow', 20, 6, 'elder_house', { x: 20, y: 8 });
    addHouse(m, 'red', 7, 15, 'hero_home', { x: 7, y: 17 });
    m.addObj('house_green', Art.houses.green, 35, 15, { block: [32, 9, 6, 6] });
    // well
    m.addObj('well', Art.well, 15, 12, { block: [15, 11, 2, 1] });
    // signs
    m.addObj('sign', Art.sign, 21, 20, { act: { type: 'sign', lines: ['↓ 南：微风草原', '穿过草原就是王都阿斯特利亚。'] } });
    m.addObj('sign', Art.sign, 10, 9, { act: { type: 'sign', lines: ['道具屋「月见堂」', '药草、解毒草、魔法之水。'] } });
    m.addObj('sign', Art.sign, 29, 9, { act: { type: 'sign', lines: ['旅店「安眠羊」', '一晚 8 金币。'] } });
    m.addObj('sign', Art.sign, 22, 13, { act: { type: 'sign', lines: ['风车村', '——愿风指引旅人。'] } });
    m.addObj('sign', Art.sign, 17, 18, { act: { type: 'sign', lines: ['阿尔的家', '烟囱里飘着面包的香味。'] } });
    // fences around the little garden
    m.addObj('fence', Art.fenceH, 31, 19); m.addObj('fence', Art.fenceH, 32, 19);
    m.addObj('fence', Art.fenceH, 33, 19); m.addObj('fence', Art.fenceH, 34, 19);
    m.addObj('fence', Art.fenceH, 35, 19); m.addObj('fence', Art.fenceH, 36, 19);
    m.addObj('fence', Art.fenceV, 31, 20); m.addObj('fence', Art.fenceV, 31, 21);
    m.addObj('fence', Art.fenceV, 36, 20); m.addObj('fence', Art.fenceV, 36, 21);
    // props
    m.addObj('barrel', Art.barrel, 15, 8); m.addObj('barrel', Art.barrel, 16, 8);
    m.addObj('crate', Art.crate, 17, 10);
    m.addObj('barrel', Art.barrel, 24, 13);
    m.addObj('bush', Art.bushes[0], 3, 9); m.addObj('bush', Art.bushes[1], 37, 9);
    m.addObj('rock', Art.rocks[0], 6, 6);
    m.addObj('flower', Art.flowers[0], 13, 14, { block: null });
    m.addObj('flower', Art.flowers[1], 14, 13, { block: null });
    m.addObj('flower', Art.flowers[0], 8, 19, { block: null });
    m.addObj('flower', Art.flowers[1], 24, 14, { block: null });
    m.addChest(2, 20, 'v_chest', { gold: 50 });
    // NPCs
    m.addNpc('elder', '长老', 18, 9, 'right', () => {
      const f = (DQ.game && DQ.game.flags) || {};
      if (f.bossDefeated) return ['你做到了，阿尔……', '村子会永远记住你的名字。'];
      if (f.metKing) return ['国王把希望托付给你了。', '北方的森林尽头，有一个洞窟。', '愿光明与你同在。'];
      return [
        '哦，阿尔，你终于来了。',
        '王都传来消息……暗龙帝的阴影，再次笼罩了北方。',
        '去王都谒见国王吧。沿南边的大路一直走。',
        '路上小心魔物。若体力不支，就回旅店休息。',
      ];
    });
    m.addNpc('villagerF', '村妇', 14, 13, 'up', ['井水最近有点发苦。', '是不是地底有什么东西醒了？'], { wander: true, radius: 1 });
    m.addNpc('villagerM', '农夫', 30, 18, 'left', ['今年的麦子长得不好。', '北边的天空，夜里总有红光。'], { wander: true, radius: 1 });
    m.addNpc('villagerB', '少年', 10, 18, 'right', ['大哥哥，你腰上的剑是真的吗？', '我长大也要当勇者！'], { wander: true, radius: 2 });
    m.addNpc('guard', '卫兵', 21, 20, 'down', ['南边是微风草原。', '穿过草原就是王都。别在夜里赶路。'], { faceLock: 'down' });
    m.addNpc('villagerF', '少女', 24, 12, 'down', ['听说商店进了新的魔法之水。', '不过我现在连药草都买不起……'], {});
    m.addAct(35, 16, { type: 'sign', lines: ['门锁着。', '屋里传来轻轻的歌声。'] });
    // cat
    const cat = { kind: 'cat', name: '小猫', talk: ['喵～', '（小猫蹭了蹭你的裤脚，喉咙里发出呼噜声）'], tx: 17, ty: 14, px: 17 * T + 16, py: 15 * T, dir: 'right', wander: true, radius: 3, moving: false, t: 0, idleT: 1.2, anim: 0, isCreature: true };
    m.npcs.push(cat);
    // border trees
    const rng = new U.RNG(1207);
    borderTrees(m, rng, {
      top: 2, bottom: 2, side: 2,
      skip: (x, y) => {
        if (y <= 6 && x >= 17 && x <= 23) return true; // elder house
        if (y >= 2 && y <= 8 && (x >= 9 && x <= 15 || x >= 24 && x <= 30)) return true; // shops
        if (y >= 9 && y <= 16 && (x >= 3 && x <= 10 || x >= 31 && x <= 37)) return true; // houses
        if (x >= 18 && x <= 21 && y >= 20) return true; // south road
        if (x >= 2 && x <= 10 && y >= 1 && y <= 8) return true; // pond
        return false;
      },
    });
    // extra flowers
    for (let i = 0; i < 30; i++) {
      const x = rng.int(2, 37), y = rng.int(9, 20);
      if (m.areaWalk(x, y, 1, 1) && !m.occupied.has(x + ',' + y) && m.tiles[y][x] === 'grass') m.set(x, y, 'grassFlower');
    }
    // warps
    m.addWarp(19, 22, 'field', 19, 2, 'down');
    m.addWarp(20, 22, 'field', 19, 2, 'down');
    m.spawn = { x: 19, y: 15, dir: 'up' };
    return m;
  }

  /* ============================================================
     FIELD
     ============================================================ */
  function buildField() {
    const m = newMap('field', '微风草原', {
      music: 'field', zone: 'field', encRate: 0.10,
      encTable: [
        { m: ['slime'], w: 4, lvl: [1, 2] },
        { m: ['dracky'], w: 2, lvl: [1, 2] },
        { m: ['slime', 'slime'], w: 2, lvl: [1, 2] },
        { m: ['redslime'], w: 1, lvl: [3, 3] },
      ],
    });
    // main path (orthogonal steps so the eroded edges stay connected)
    m.rect(18, 0, 3, 4, 'path');
    m.set(18, 4, 'path'); m.set(17, 4, 'path'); m.set(17, 5, 'path'); m.set(16, 5, 'path'); m.set(16, 6, 'path');
    m.rect(16, 7, 1, 5, 'path');
    [[16, 12], [16, 13], [17, 13], [17, 14], [18, 14], [18, 15], [19, 15], [19, 16], [20, 16], [20, 17]]
      .forEach(([x, y]) => m.set(x, y, 'path'));
    m.rect(19, 18, 3, 5, 'path');
    // pond
    m.rect(27, 4, 9, 7, 'sand');
    m.rect(28, 5, 7, 5, 'water');
    // forest entrance
    m.rect(0, 11, 3, 2, 'path');
    // flowers & tall grass
    const rng = new U.RNG(3301);
    for (let i = 0; i < 70; i++) {
      const x = rng.int(2, 37), y = rng.int(2, 20);
      if (m.areaWalk(x, y, 1, 1) && m.tiles[y][x] === 'grass') m.set(x, y, 'grassFlower');
    }
    // (grass colour variation comes from the tile variants; avoid blocky dark patches)
    // props
    m.addObj('sign', Art.sign, 2, 10, { act: { type: 'sign', lines: ['← 西：幽影森林', '深处有魔物的巢穴。'] } });
    m.addObj('sign', Art.sign, 22, 19, { act: { type: 'sign', lines: ['↓ 南：王都阿斯特利亚', '↑ 北：风车村'] } });
    m.addObj('rock', Art.rocks[0], 12, 9); m.addObj('rock', Art.rocks[2], 12, 10);
    m.addObj('rock', Art.rocks[1], 26, 14);
    m.addObj('rock', Art.rocks[3], 31, 18);
    m.addObj('bush', Art.bushes[0], 8, 13); m.addObj('bush', Art.bushes[2], 9, 13);
    m.addObj('bush', Art.bushes[1], 33, 13);
    m.addObj('flower', Art.flowers[1], 20, 13, { block: null });
    m.addChest(34, 16, 'f_chest', { item: 'herb', n: 2 });
    m.addNpc('merchant', '行商', 18, 17, 'down', ['从王都来，往风车村去。', '北边的洞窟？劝你别去，连卫兵都绕着走。'], { wander: true, radius: 2 });
    // border
    borderTrees(m, rng, {
      top: 2, bottom: 2, side: 2,
      skip: (x, y) => {
        if (x >= 18 && x <= 20 && y <= 2) return true;
        if (x >= 19 && x <= 21 && y >= 20) return true;
        if (x <= 2 && y >= 10 && y <= 12) return true;
        if (x >= 26 && x <= 36 && y >= 3 && y <= 11) return true;
        return false;
      },
    });
    scatterTrees(m, rng, 34, {
      avoid: (x, y) => {
        if (x >= 26 && x <= 36 && y >= 3 && y <= 11) return true;
        return Math.abs(x - 18) < 3 && y > 3 && y < 18;
      },
    });
    scatterProps(m, rng, 26, ['rock', 'bush', 'flower', 'grass']);
    m.addWarp(19, 0, 'village', 19, 21, 'up');
    m.addWarp(20, 0, 'village', 19, 21, 'up');
    m.addWarp(0, 11, 'forest', 38, 12, 'left');
    m.addWarp(0, 12, 'forest', 38, 12, 'left');
    m.addWarp(19, 22, 'castle_town', 20, 21, 'down');
    m.addWarp(20, 22, 'castle_town', 20, 21, 'down');
    m.spawn = { x: 19, y: 16, dir: 'down' };
    return m;
  }

  /* ============================================================
     CASTLE TOWN
     ============================================================ */
  function buildCastleTown() {
    const m = newMap('castle_town', '王都阿斯特利亚', { music: 'town', zone: 'town' });
    // streets
    m.rect(5, 15, 31, 2, 'stone');
    m.rect(19, 17, 2, 6, 'stone');
    m.rect(13, 13, 16, 3, 'stone');
    m.rect(20, 20, 15, 1, 'stone');
    m.rect(19, 11, 2, 4, 'stone');
    // castle plaza
    for (let i = 0; i < 40; i++) {
      const x = 12 + (i * 7) % 17, y = 13 + (i * 3) % 3;
      m.set(x, y, 'stone');
    }
    // buildings
    addHouse(m, 'inn', 8, 13, 'inn_town', { x: 8, y: 15 });
    addHouse(m, 'shop', 31, 13, 'shop_weapon', { x: 31, y: 15 });
    addHouse(m, 'blue', 35, 19, 'church', { x: 35, y: 21 });
    // decorative houses (no interior) at edges
    m.addObj('house_green', Art.houses.green, 6, 6, { block: [3, 0, 6, 6] });
    m.addObj('house_yellow', Art.houses.yellow, 34, 6, { block: [31, 0, 6, 6] });
    // castle
    m.addObj('castle', Art.castle, 20, 13, { block: [14, 3, 13, 11] });
    m.addWarp(20, 14, 'castle', 20, 20, 'up');
    // well / statue / trees
    m.addObj('well', Art.well, 24, 19, { block: [24, 19, 2, 1] });
    m.addObj('statue', Art.statue, 15, 18, { block: [15, 18, 1, 1] });
    m.addObj('statue', Art.statue, 25, 18, { block: [25, 18, 1, 1] });
    m.addObj('flower', Art.flowers[0], 17, 18, { block: null });
    m.addObj('flower', Art.flowers[1], 23, 18, { block: null });
    m.addObj('barrel', Art.barrel, 10, 14); m.addObj('crate', Art.crate, 11, 14);
    m.addObj('sign', Art.sign, 21, 16, { act: { type: 'sign', lines: ['王都阿斯特利亚', '北面是王城。'] } });
    m.addObj('sign', Art.sign, 7, 15, { act: { type: 'sign', lines: ['旅店「银月亭」', '一晚 10 金币。'] } });
    m.addObj('sign', Art.sign, 29, 14, { act: { type: 'sign', lines: ['武器防具屋「铁砧」', '勇者的装备，从这里开始。'] } });
    m.addChest(36, 21, 't_chest', { gold: 120 });
    // NPCs
    m.addNpc('guard', '卫兵', 17, 16, 'right', ['王城就在前面。', '国王陛下一直在等一位真正的勇者。']);
    m.addNpc('guard', '卫兵', 23, 16, 'left', ['最近北边的魔物变多了。', '出城请务必小心。']);
    m.addNpc('priest', '神官', 33, 20, 'right', ['愿光明庇佑你。', '旅店就在西边，好好休息吧。']);
    m.addNpc('villagerF', '妇人', 12, 18, 'right', ['我家那口子去北边采药，到现在还没回来……'], { wander: true, radius: 1 });
    m.addNpc('villagerB', '孩子', 27, 18, 'left', ['哇！是勇者！', '你能打败暗龙帝吗？'], { wander: true, radius: 2 });
    m.addNpc('merchant', '商人', 12, 16, 'down', ['王都的物价可不便宜。', '不过好东西也多。'], { wander: true, radius: 2 });
    // trees / green
    const rng = new U.RNG(5521);
    borderTrees(m, rng, {
      top: 2, bottom: 2, side: 2,
      skip: (x, y) => {
        if (y <= 13 && x >= 12 && x <= 27) return true;
        if (x >= 18 && x <= 21) return true;
        if (x >= 4 && x <= 10 && y >= 6 && y <= 15) return true;
        if (x >= 29 && x <= 37 && y >= 6 && y <= 20) return true;
        if (x >= 32 && x <= 38 && y >= 20 && y <= 22) return true;
        if (x >= 3 && x <= 10 && y >= 1 && y <= 10) return true;
        return false;
      },
    });
    for (let i = 0; i < 45; i++) {
      const x = rng.int(2, 37), y = rng.int(2, 21);
      if (m.areaWalk(x, y, 1, 1) && m.tiles[y][x] === 'grass') m.set(x, y, 'grassFlower');
    }
    m.addWarp(19, 22, 'field', 20, 21, 'up');
    m.addWarp(20, 22, 'field', 20, 21, 'up');
    m.spawn = { x: 20, y: 21, dir: 'up' };
    return m;
  }

  /* ============================================================
     CASTLE
     ============================================================ */
  function buildCastle() {
    const m = newMap('castle', '王城', { music: 'castle', zone: 'town', base: 'void' });
    m.rect(4, 2, 32, 19, 'cavewall');
    m.rect(5, 3, 30, 17, 'stone');
    m.rect(19, 5, 2, 16, 'carpet');
    m.rect(16, 4, 8, 4, 'carpet');
    m.rect(18, 20, 4, 2, 'carpet');
    // throne platform
    m.rect(16, 4, 8, 1, 'carpet');
    m.addObj('throne', Art.throne, 20, 4, { block: [19, 3, 2, 2] });
    m.addObj('statue', Art.statue, 10, 8, { block: [10, 8, 1, 1] });
    m.addObj('statue', Art.statue, 30, 8, { block: [30, 8, 1, 1] });
    m.addObj('statue', Art.statue, 10, 14, { block: [10, 14, 1, 1] });
    m.addObj('statue', Art.statue, 30, 14, { block: [30, 14, 1, 1] });
    m.addObj('brazier', Art.brazier, 7, 4); m.addObj('brazier', Art.brazier, 32, 4);
    m.addObj('brazier', Art.brazier, 7, 18); m.addObj('brazier', Art.brazier, 32, 18);
    m.addObj('brazier', Art.brazier, 14, 20); m.addObj('brazier', Art.brazier, 26, 20);
    m.addObj('door', Art.door, 20, 21, { block: null });
    m.addWarp(20, 21, 'castle_town', 20, 15, 'down');
    m.addChest(6, 6, 'c_chest1', { gold: 200 });
    m.addChest(34, 6, 'c_chest2', { item: 'wing', n: 1 });
    m.addNpc('king', '国王', 20, 6, 'down', () => {
      const f = (DQ.game && DQ.game.flags) || {};
      if (!f.metKing) {
        return [
          '勇者阿尔……你来得正是时候。',
          '暗龙帝盘踞在北方的洞窟，公主被掳走已经三个月了。',
          '我赐你三百枚金币。去准备行装吧。',
          '北方的幽影森林尽头，就是它的巢穴。',
        ];
      }
      if (f.bossDefeated) return ['你回来了……', '公主也平安无事。', '整个王国都会铭记你的名字。'];
      return ['北方的森林尽头有一个洞窟。', '愿光明指引你。', '需要的话，我可以为你祈祷，恢复体力。'];
    }, { action: { type: 'king' }, faceLock: 'down' });
    m.addNpc('guard', '近卫兵', 16, 7, 'down', ['陛下正在等你。']);
    m.addNpc('guard', '近卫兵', 24, 7, 'down', ['可疑的人一律不得靠近王座。']);
    m.addNpc('elder', '宫廷法师', 25, 10, 'left', ['古籍上记载：暗龙帝怕的不是利剑，', '而是勇者无畏的心。', '……当然，好装备也很重要。'], {});
    m.spawn = { x: 20, y: 18, dir: 'up' };
    return m;
  }

  /* ============================================================
     FOREST
     ============================================================ */
  function buildForest() {
    const m = newMap('forest', '幽影森林', {
      music: 'cave', zone: 'forest', encRate: 0.14, ambient: 'fireflies', base: 'darkgrass',
      encTable: [
        { m: ['dracky'], w: 4, lvl: [2, 3] },
        { m: ['redslime'], w: 3, lvl: [3, 4] },
        { m: ['skeleton'], w: 2, lvl: [5, 5] },
        { m: ['dracky', 'dracky'], w: 2, lvl: [2, 3] },
      ],
    });
    // path
    const pts = [
      [39, 12], [38, 12], [37, 12], [36, 12], [35, 12], [34, 12], [33, 12], [32, 12],
      [32, 11], [31, 11], [31, 10], [30, 10], [30, 9], [29, 9], [29, 8], [28, 8],
      [28, 7], [27, 7], [27, 6], [26, 6], [26, 5], [25, 5], [25, 4], [24, 4],
      [24, 3], [23, 3], [22, 3], [21, 3], [20, 3], [20, 2],
    ];
    pts.forEach((p) => m.set(p[0], p[1], 'path'));
    m.rect(18, 3, 5, 2, 'path');
    // cave entrance
    m.addObj('caveEntrance', Art.caveEntrance, 20, 2, { block: [16, 0, 9, 2] });
    m.addWarp(20, 3, 'cave', 20, 20, 'up');
    // chest & sign
    m.addChest(8, 8, 'for_chest', { gold: 300 });
    m.addObj('sign', Art.sign, 36, 13, { act: { type: 'sign', lines: ['↑ 前方：幽影洞窟', '魔物出没，务必小心。'] } });
    m.addObj('bones', Art.bones[0], 12, 15, { block: null });
    m.addObj('bones', Art.bones[1], 15, 16, { block: null });
    // trees
    const rng = new U.RNG(7717);
    const pathSet = new Set();
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      if (m.tiles[y][x] === 'path') {
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) pathSet.add((x + i) + ',' + (y + j));
      }
    }
    let placed = 0, guard = 0;
    while (placed < 95 && guard++ < 5000) {
      const x = rng.int(1, 38), y = rng.int(2, 21);
      if (!m.areaWalk(x, y, 1, 1) || m.occupied.has(x + ',' + y)) continue;
      if (pathSet.has(x + ',' + y)) continue;
      if (x === 20 && y <= 4) continue;
      if (Math.abs(x - 8) <= 1 && Math.abs(y - 8) <= 1) continue;
      const r = rng.next();
      const spr = r < 0.4 ? Art.trees.oak1 : r < 0.62 ? Art.trees.oak2 : r < 0.78 ? Art.trees.oak3 : r < 0.92 ? Art.trees.pine1 : Art.trees.pine2;
      m.addObj('tree', spr, x, y);
      placed++;
    }
    // forest floor bones and mushrooms are placed as props above
    m.spawn = { x: 38, y: 12, dir: 'left' };
    m.addWarp(39, 12, 'field', 1, 12, 'right');
    return m;
  }

  /* ============================================================
     CAVE
     ============================================================ */
  function buildCave() {
    const m = newMap('cave', '幽影洞窟', {
      music: 'cave', zone: 'cave', base: 'cavewall', dark: true, ambient: 'dust',
      encRate: 0.15,
      encTable: [
        { m: ['skeleton'], w: 4, lvl: [5, 6] },
        { m: ['golem'], w: 2, lvl: [7, 7] },
        { m: ['redslime', 'redslime'], w: 3, lvl: [3, 4] },
        { m: ['skeleton', 'dracky'], w: 2, lvl: [4, 5] },
      ],
    });
    // entrance room
    m.rect(14, 16, 12, 6, 'cavefloor');
    m.rect(19, 12, 2, 5, 'cavefloor');
    // main cavern
    m.rect(5, 11, 30, 6, 'cavefloor');
    m.rect(6, 11, 4, 2, 'cavefloor');
    m.rect(30, 10, 4, 4, 'cavefloor');
    // pillars
    m.rect(9, 12, 2, 2, 'cavewall');
    m.rect(15, 13, 2, 2, 'cavewall');
    m.rect(24, 12, 2, 2, 'cavewall');
    m.rect(28, 14, 2, 2, 'cavewall');
    // boss corridor and room
    m.rect(19, 9, 2, 4, 'cavefloor');
    m.rect(9, 2, 23, 8, 'cavefloor');
    m.rect(10, 1, 21, 2, 'cavefloor');
    // boss room pillars
    m.rect(11, 4, 2, 2, 'cavewall');
    m.rect(28, 4, 2, 2, 'cavewall');
    m.rect(11, 8, 2, 1, 'cavewall');
    m.rect(28, 8, 2, 1, 'cavewall');
    // crystals, stalagmites
    m.addObj('crystal', Art.crystals[0], 7, 15, { block: null });
    m.addObj('crystal', Art.crystals[1], 33, 15, { block: null });
    m.addObj('stalagmite', Art.stalagmites[0], 7, 12);
    m.addObj('stalagmite', Art.stalagmites[1], 22, 15);
    m.addObj('stalagmite', Art.stalagmites[2], 32, 12);
    m.addObj('stalagmite', Art.stalagmites[1], 13, 3);
    m.addObj('stalagmite', Art.stalagmites[2], 26, 3);
    m.addObj('bones', Art.bones[0], 16, 18, { block: null });
    m.addObj('bones', Art.bones[1], 22, 19, { block: null });
    // torches
    [[10, 12], [29, 12], [12, 2], [28, 2], [19, 17]].forEach(([x, y]) => {
      m.addObj('torch', Art.torch, x, y, { block: null });
      m.lights.push({ x: x * T + 16, y: y * T + 10, r: 120, color: '255,176,86' });
    });
    m.addChest(6, 14, 'cave_chest1', { item: 'magicwater', n: 2 });
    m.addChest(10, 3, 'cave_chest2', { item: 'worldleaf', n: 1 });
    // boss
    m.addObj('dragon', Art.monster.dragon.frames[0], 20, 9, { block: [15, 5, 10, 4], solid: true, depth: 5 });
    m.triggers.push({ id: 'dragon', x: 19, y: 10, w: 2, h: 1 });
    m.addWarp(20, 21, 'forest', 20, 4, 'down');
    m.spawn = { x: 20, y: 19, dir: 'up' };
    return m;
  }

  /* ============================================================
     INTERIORS
     ============================================================ */
  function interiorBase(id, name, exit) {
    const m = newMap(id, name, { base: 'void', music: exit.music || 'town', zone: 'town' });
    m.rect(6, 3, 28, 19, 'cavewall');
    m.rect(7, 4, 26, 16, 'wood');
    m.rect(8, 4, 24, 1, 'cavewall');
    m.addObj('door', Art.door, 20, 21, { block: null });
    m.addWarp(20, 19, exit.to, exit.x, exit.y, 'down');
    m.spawn = { x: 20, y: 18, dir: 'up' };
    return m;
  }

  function buildShopItem() {
    const m = interiorBase('shop_item', '月见堂', { to: 'village', x: 12, y: 10, music: 'town' });
    m.addObj('counter', Art.counter, 20, 11, { block: [19, 10, 3, 2] });
    m.addAct(19, 11, { type: 'shop', shop: 'item' });
    m.addAct(20, 11, { type: 'shop', shop: 'item' });
    m.addAct(21, 11, { type: 'shop', shop: 'item' });
    m.rect(19, 13, 2, 6, 'carpet');
    m.addObj('table', Art.table, 27, 14, { block: [26, 13, 3, 1] });
    m.addObj('shelf', Art.shelf, 8, 6);
    m.addObj('shelf', Art.shelf, 11, 6);
    m.addObj('shelf', Art.shelf, 30, 6);
    m.addObj('barrel', Art.barrel, 9, 18); m.addObj('barrel', Art.barrel, 10, 18);
    m.addObj('crate', Art.crate, 30, 17); m.addObj('crate', Art.crate, 31, 17);
    m.addNpc('merchant', '店主', 20, 9, 'down', ['欢迎光临「月见堂」。', '旅途漫长，多备些药草吧。'], { faceLock: 'down' });
    m.addNpc('villagerF', '顾客', 12, 14, 'right', ['听说北边洞窟里有龙。', '……我可不敢去。'], { wander: true, radius: 1 });
    return m;
  }

  function buildInn(id, name, price, exit) {
    const m = interiorBase(id, name, exit);
    m.addObj('counter', Art.counter, 20, 11, { block: [19, 10, 3, 2] });
    m.addAct(19, 11, { type: 'inn', price });
    m.addAct(20, 11, { type: 'inn', price });
    m.addAct(21, 11, { type: 'inn', price });
    m.addObj('bed', Art.bedH, 9, 8, { block: [8, 7, 3, 1] });
    m.addObj('bed', Art.bedH, 9, 11, { block: [8, 10, 3, 1] });
    m.addObj('bed', Art.bedH2, 31, 8, { block: [30, 7, 3, 1] });
    m.addObj('bed', Art.bedH2, 31, 11, { block: [30, 10, 3, 1] });
    m.rect(19, 12, 2, 7, 'carpet');
    m.addObj('table', Art.table, 26, 14, { block: [25, 13, 3, 1] });
    m.addObj('table', Art.table, 11, 14, { block: [10, 13, 3, 1] });
    m.addObj('shelf', Art.shelf, 17, 7);
    m.addObj('shelf', Art.shelf, 24, 7);
    m.addObj('barrel', Art.barrel, 9, 17); m.addObj('crate', Art.crate, 31, 16);
    m.addObj('barrel', Art.barrel, 13, 17); m.addObj('crate', Art.crate, 28, 17);
    m.addObj('brazier', Art.brazier, 7, 4);
    m.addNpc('innkeeper', '旅店老板', 20, 9, 'down', ['欢迎光临。', '住一晚 ' + price + ' 金币，好好休息一下吧。'], { faceLock: 'down' });
    m.addNpc('villagerM', '旅客', 27, 16, 'up', ['床铺很软，就是隔壁的鼾声有点大。'], {});
    return m;
  }

  function buildElderHouse() {
    const m = interiorBase('elder_house', '长老之家', { to: 'village', x: 20, y: 8, music: 'town' });
    m.addObj('table', Art.table, 20, 10, { block: [19, 9, 3, 1] });
    m.addObj('shelf', Art.shelf, 14, 7); m.addObj('shelf', Art.shelf, 30, 7);
    m.addObj('bed', Art.bedH, 9, 8, { block: [8, 7, 3, 1] });
    m.addObj('brazier', Art.brazier, 29, 5);
    m.addObj('barrel', Art.barrel, 10, 18);
    m.addNpc('elder', '长老', 20, 7, 'down', ['坐吧，孩子。', '北方的暗龙帝，正在寻找封印之钥。', '若让它得逞，整个王国都会陷入长夜。'], { faceLock: 'down' });
    return m;
  }

  function buildHeroHome() {
    const m = interiorBase('hero_home', '阿尔的家', { to: 'village', x: 7, y: 17, music: 'town' });
    m.addObj('table', Art.table, 20, 11, { block: [19, 10, 3, 1] });
    m.addObj('bed', Art.bedH, 9, 8, { block: [8, 7, 3, 1] });
    m.addObj('shelf', Art.shelf, 30, 6);
    m.addObj('barrel', Art.barrel, 9, 17); m.addObj('crate', Art.crate, 10, 17);
    m.addObj('brazier', Art.brazier, 28, 5);
    m.addNpc('villagerF', '母亲', 20, 9, 'down', () => {
      const f = (DQ.game && DQ.game.flags) || {};
      if (!f.momHeal) {
        f.momHeal = true;
        return ['你回来啦。', '来，让妈妈看看……', '（休息了一会儿，体力完全恢复了。）'];
      }
      return ['路上小心，别逞强。', '累了就回来，妈妈给你留了面包。'];
    }, { action: { type: 'mom' }, faceLock: 'down' });
    m.addChest(31, 5, 'home_chest', { item: 'herb', n: 1 });
    return m;
  }

  function buildWeaponShop() {
    const m = interiorBase('shop_weapon', '铁砧', { to: 'castle_town', x: 31, y: 15, music: 'town' });
    m.addObj('counter', Art.counter, 20, 11, { block: [19, 10, 3, 2] });
    m.addAct(19, 11, { type: 'shop', shop: 'weapon' });
    m.addAct(20, 11, { type: 'shop', shop: 'weapon' });
    m.addAct(21, 11, { type: 'shop', shop: 'weapon' });
    m.addObj('shelf', Art.shelf, 8, 6); m.addObj('shelf', Art.shelf, 11, 6);
    m.addObj('shelf', Art.shelf, 30, 6);
    m.addObj('crate', Art.crate, 9, 18); m.addObj('barrel', Art.barrel, 30, 17);
    m.addObj('brazier', Art.brazier, 31, 4);
    m.addNpc('merchant', '铁匠', 20, 9, 'down', ['好剑配勇者。', '看看有什么趁手的家伙吧。'], { faceLock: 'down' });
    return m;
  }

  function buildChurch() {
    const m = interiorBase('church', '光明教堂', { to: 'castle_town', x: 35, y: 21, music: 'castle' });
    m.rect(15, 5, 10, 2, 'carpet');
    m.rect(19, 7, 2, 11, 'carpet');
    m.addObj('brazier', Art.brazier, 10, 6); m.addObj('brazier', Art.brazier, 29, 6);
    m.addObj('statue', Art.statue, 20, 5, { block: [19, 4, 2, 1] });
    m.addObj('shelf', Art.shelf, 8, 6);
    m.addNpc('priest', '神官', 24, 12, 'left', ['愿光明与你同在。', '要记录旅途、稍作休息吗？'], { action: { type: 'priest2' } });
    return m;
  }

  /* ============================================================
     BUILD ALL
     ============================================================ */
  function buildAll() {
    buildVillage();
    buildField();
    buildCastleTown();
    buildCastle();
    buildForest();
    buildCave();
    buildShopItem();
    buildInn('inn', '旅店「安眠羊」', 8, { to: 'village', x: 27, y: 10, music: 'town' });
    buildInn('inn_town', '旅店「银月亭」', 10, { to: 'castle_town', x: 8, y: 15, music: 'town' });
    buildElderHouse();
    buildHeroHome();
    buildWeaponShop();
    buildChurch();
    Object.values(MAPS).forEach((m) => m.finalize());
    validate();
  }

  function validate() {
    Object.values(MAPS).forEach((m) => {
      if (!m.walkable(m.spawn.x, m.spawn.y)) console.warn('[world] spawn blocked', m.id, m.spawn);
      Object.entries(m.warps).forEach(([k, w]) => {
        const dest = MAPS[w.to];
        if (!dest) { console.warn('[world] missing map', w.to); return; }
        if (!dest.walkable(w.tx, w.ty)) console.warn('[world] warp dest blocked', m.id, k, '->', w.to, w.tx, w.ty);
      });
      m.objects.forEach((o) => {
        if (!m.walkable(o.tx, o.ty) && o.act && o.act.type !== 'chest') {
          // chest/sign on blocked is fine; counters too
        }
      });
    });
  }

  /* ============================================================
     RUNTIME WORLD
     ============================================================ */
  class World {
    constructor(game) {
      this.game = game;
      this.map = null;
      this.t = 0;
      this.waterFrame = 0;
      this.player = { tx: 20, ty: 18, px: 0, py: 0, dir: 'up', moving: false, t: 0, dur: 0.16, fromX: 0, fromY: 0, anim: 0, frame: 0, running: false };
      this.steps = 0;
      this.grace = 0;
      this.leaving = false;
      this.bumpCd = 0;
      this.camX = 0;
      this.camY = 0;
      this.shake = 0;
    }
    get data() { return this.map; }
    enter(id, tx, ty, dir) {
      const m = MAPS[id];
      if (!m) throw new Error('unknown map ' + id);
      this.map = m;
      const p = this.player;
      p.tx = tx; p.ty = ty; p.px = tx * T + 16; p.py = (ty + 1) * T;
      p.dir = dir || 'up';
      p.moving = false; p.t = 0; p.anim = 0; p.frame = 0;
      this.steps = 0;
      this.grace = 6;
      this.leaving = false;
      this.camX = U.clamp(p.px - 640, 0, m.w * T - 1280);
      this.camY = U.clamp(p.py - 360, 0, m.h * T - 720);
      this.map.npcs.forEach((n) => {
        n.px = n.tx * T + 16; n.py = (n.ty + 1) * T;
        n.moving = false;
      });
      this.game.onEnterMap(m);
    }
    npcAt(tx, ty) {
      if (!this.map) return null;
      for (const n of this.map.npcs) {
        if (n.tx === tx && n.ty === ty) return n;
      }
      return null;
    }
    onBattleEnd() {
      this.grace = 5;
      this.steps = 0;
      this.leaving = false;
      this.player.moving = false;
      this.player.px = this.player.tx * T + 16;
      this.player.py = (this.player.ty + 1) * T;
    }
    canWalk(tx, ty) {
      const m = this.map;
      if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) return false;
      if (!m.walkable(tx, ty)) return false;
      if (this.npcAt(tx, ty)) return false;
      return true;
    }
    warpAt(tx, ty) { return this.map.warps[tx + ',' + ty]; }
    actAt(tx, ty) { return this.map.acts[tx + ',' + ty]; }
    update(dt) {
      const g = this.game;
      this.t += dt;
      this.waterFrame = Math.floor(this.t * 4) % 4;
      this.bumpCd = Math.max(0, this.bumpCd - dt);
      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 20);
      const p = this.player;
      const input = g.input;
      if (!p.moving) {
        p.running = input.isDown('run');
        p.anim = 0;
        p.frame = 0;
        let dir = null;
        if (input.just('up')) dir = 'up';
        else if (input.just('down')) dir = 'down';
        else if (input.just('left')) dir = 'left';
        else if (input.just('right')) dir = 'right';
        if (dir) {
          p.dir = dir;
          const dx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
          const dy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
          const nx = p.tx + dx, ny = p.ty + dy;
          if (this.canWalk(nx, ny)) {
            p.fromX = p.px; p.fromY = p.py;
            p.tx = nx; p.ty = ny;
            p.moving = true; p.t = 0;
            p.dur = p.running ? 0.10 : 0.165;
            p.anim = 0.0001;
          } else {
            if (this.bumpCd <= 0) {
              this.bumpCd = 0.28;
              g.sfx('bump');
              const n = this.npcAt(nx, ny);
              if (n) n.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[dir];
            }
          }
        }
        if (input.just('ok') && !this.leaving) this.interact();
      } else {
        const speed = p.dur;
        p.t += dt;
        const k = Math.min(1, p.t / speed);
        const e = k;
        p.px = U.lerp(p.fromX, p.tx * T + 16, e);
        p.py = U.lerp(p.fromY, (p.ty + 1) * T, e);
        p.anim += dt * (p.running ? 13 : 9);
        p.frame = [0, 1, 2, 3][Math.floor(p.anim) % 4];
        if (k >= 1) {
          p.moving = false;
          p.px = p.tx * T + 16;
          p.py = (p.ty + 1) * T;
          p.anim = 0; p.frame = 0;
          this.onStep();
        }
      }
      // NPCs
      this.updateNpcs(dt);
      // camera
      this.followCamera(dt);
    }
    onStep() {
      const p = this.player;
      this.steps++;
      if (this.grace > 0) this.grace--;
      const warp = this.warpAt(p.tx, p.ty);
      if (warp) {
        this.leaving = true;
        this.game.sfx('door');
        this.game.enterMap(warp.to, warp.tx, warp.ty, warp.dir);
        return;
      }
      for (const tr of this.map.triggers) {
        if (p.tx >= tr.x && p.tx < tr.x + tr.w && p.ty >= tr.y && p.ty < tr.y + tr.h) {
          if (!this.game.flags[tr.id + '_done']) {
            this.game.onTrigger(tr.id);
            return;
          }
        }
      }
      if (this.map.encRate > 0 && this.grace <= 0 && this.steps > 3) {
        if (Math.random() < this.map.encRate) {
          this.steps = 0;
          this.game.startEncounter(this.map.encTable, this.map.zone);
          return;
        }
      }
    }
    interact() {
      const p = this.player;
      const dx = p.dir === 'left' ? -1 : p.dir === 'right' ? 1 : 0;
      const dy = p.dir === 'up' ? -1 : p.dir === 'down' ? 1 : 0;
      const tx = p.tx + dx, ty = p.ty + dy;
      // NPC first
      const npc = this.npcAt(tx, ty);
      if (npc) {
        npc.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[p.dir] || npc.dir;
        this.game.talkNpc(npc);
        return;
      }
      const act = this.actAt(tx, ty);
      if (act) {
        this.game.runAct(act);
        return;
      }
      // generic flavor based on tile
      const t = this.map.get(tx, ty);
      if (t === 'water') this.game.toast('水面闪着微光。');
      else if (t === 'cavewall') this.game.toast('岩壁冰冷而坚硬。');
      else if (t === 'cavefloor') this.game.toast('潮湿的岩石。');
      else if (t === 'wood') this.game.toast('地板发出轻微的吱呀声。');
    }
    followCamera(dt) {
      const m = this.map, p = this.player;
      let tx = p.px - 640, ty = p.py - 360;
      if (m.camera === 'fixed') { tx = (m.w * T - 1280) / 2; ty = 0; }
      tx = U.clamp(tx, 0, Math.max(0, m.w * T - 1280));
      ty = U.clamp(ty, 0, Math.max(0, m.h * T - 720));
      const k = 1 - Math.pow(0.001, dt);
      this.camX = U.lerp(this.camX, tx, k);
      this.camY = U.lerp(this.camY, ty, k);
      if (Math.abs(this.camX - tx) < 0.4) this.camX = tx;
      if (Math.abs(this.camY - ty) < 0.4) this.camY = ty;
    }
    updateNpcs(dt) {
      const m = this.map;
      for (const n of m.npcs) {
        if (n.isCreature) { this.updateCreature(n, dt); continue; }
        if (!n.wander) { n.anim = 0; continue; }
        if (n.moving) {
          n.t += dt;
          const k = Math.min(1, n.t / 0.3);
          n.px = U.lerp(n.fromPx, n.tx * T + 16, k);
          n.py = U.lerp(n.fromPy, (n.ty + 1) * T, k);
          n.anim += dt * 6;
          if (k >= 1) {
            n.moving = false;
            n.px = n.tx * T + 16; n.py = (n.ty + 1) * T;
            n.idleT = 1.6 + Math.random() * 3;
          }
          continue;
        }
        n.idleT -= dt;
        if (n.idleT <= 0) {
          const dirs = ['up', 'down', 'left', 'right'];
          const dir = dirs[Math.floor(Math.random() * 4)];
          const dx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
          const dy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
          const nx = n.tx + dx, ny = n.ty + dy;
          n.dir = dir;
          if (Math.abs(nx - n.home.x) <= n.radius && Math.abs(ny - n.home.y) <= n.radius &&
            m.walkable(nx, ny) && !m.npcAt(nx, ny, n) && !m.warps[nx + ',' + ny] &&
            !m.npcs.some((o) => o !== n && o.tx === nx && o.ty === ny) &&
            !this.map.acts[nx + ',' + ny] && !(this.player.tx === nx && this.player.ty === ny)) {
            n.fromPx = n.px; n.fromPy = n.py;
            n.tx = nx; n.ty = ny; n.t = 0; n.moving = true;
          } else {
            n.idleT = 1.2 + Math.random() * 2;
          }
        }
      }
    }
    updateCreature(n, dt) {
      if (n.moving) {
        n.t += dt;
        const k = Math.min(1, n.t / 0.5);
        n.px = U.lerp(n.fromPx, n.tx * T + 16, k);
        n.py = U.lerp(n.fromPy, (n.ty + 1) * T, k);
        if (k >= 1) { n.moving = false; n.idleT = 2 + Math.random() * 4; }
        return;
      }
      n.idleT -= dt;
      if (n.idleT <= 0) {
        const dirs = ['up', 'down', 'left', 'right'];
        const dir = dirs[Math.floor(Math.random() * 4)];
        const dx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
        const dy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
        const nx = n.tx + dx, ny = n.ty + dy;
        const hx = n.home ? n.home.x : n.tx;
        const hy = n.home ? n.home.y : n.ty;
        const rad = n.radius == null ? 2 : n.radius;
        n.dir = dir;
        if (Math.abs(nx - hx) <= rad && Math.abs(ny - hy) <= rad && this.map.walkable(nx, ny) && !this.npcAt(nx, ny) && !this.map.warps[nx + ',' + ny]) {
          n.fromPx = n.px; n.fromPy = n.py;
          n.tx = nx; n.ty = ny; n.t = 0; n.moving = true;
        } else n.idleT = 1.5;
      }
    }
    /* ---------------- draw ---------------- */
    draw(ctx) {
      const m = this.map;
      if (!m) return;
      const camX = Math.round(this.camX + (this.shake ? (Math.random() - 0.5) * this.shake : 0));
      const camY = Math.round(this.camY + (this.shake ? (Math.random() - 0.5) * this.shake : 0));
      ctx.drawImage(m.ground, -camX, -camY);
      const x0 = Math.max(0, Math.floor(camX / T)), x1 = Math.min(m.w - 1, Math.ceil((camX + DQ.W) / T));
      const y0 = Math.max(0, Math.floor(camY / T)), y1 = Math.min(m.h - 1, Math.ceil((camY + DQ.H) / T));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const k = m.tiles[y][x];
          if (TILES[k] && TILES[k].water) {
            ctx.drawImage(Art.tiles.waterFrames[(this.waterFrame + ((x * 3 + y * 5) % 2)) % 4], x * T - camX, y * T - camY);
          }
        }
      }
      // ambient glow for cave
      if (m.dark) this.drawCaveGlow(ctx, camX, camY);
      // drawables
      const list = [];
      for (const o of m.objects) {
        if (!o.spr) continue;
        if (o.hidden) continue;
        if (o.px < camX - 200 || o.px > camX + DQ.W + 200 || o.py < camY - 60 || o.py > camY + DQ.H + 220) continue;
        list.push({ base: o.py, kind: 'obj', o });
      }
      for (const n of m.npcs) {
        if (n.px < camX - 80 || n.px > camX + DQ.W + 80 || n.py < camY - 40 || n.py > camY + DQ.H + 80) continue;
        list.push({ base: n.py, kind: 'npc', n });
      }
      const p = this.player;
      list.push({ base: p.py, kind: 'player' });
      list.sort((a, b) => a.base - b.base || (a.o ? a.o.depth : 0) - (b.o ? b.o.depth : 0));
      for (const it of list) {
        if (it.kind === 'obj') {
          const o = it.o;
          ctx.drawImage(o.spr.c, Math.round(o.px - o.spr.ax), Math.round(o.py - o.spr.ay));
        } else if (it.kind === 'npc') {
          this.drawNpc(ctx, it.n, camX, camY);
        } else {
          this.drawPlayer(ctx, camX, camY);
        }
      }
      // ambient particles
      if (m.ambient) this.drawAmbient(ctx, camX, camY);
      // darkness
      if (m.dark) this.drawDarkness(ctx, camX, camY);
    }
    drawNpc(ctx, n, camX, camY) {
      let spr;
      if (n.isCreature) {
        spr = Art.cat[Math.floor((this.t * 2 + n.anim) % 2)];
      } else {
        const set = Art.char[n.kind] || Art.char.villagerM;
        const frames = set[n.dir] || set.down;
        let f = 0;
        if (n.moving) f = [0, 1, 2, 3][Math.floor(n.anim) % 4];
        spr = frames[f];
      }
      const x = Math.round(n.px - camX), y = Math.round(n.py - camY);
      ctx.fillStyle = 'rgba(0,0,0,.22)';
      U.ellipse(ctx, x, y - 2, 10, 3.4, 'rgba(0,0,0,.22)');
      ctx.drawImage(spr.c, x - spr.ax, y - spr.ay);
      // name tag when close
      if (n.name && DQ.game && DQ.game.state === 'explore') {
        const dx = Math.abs(this.player.px - n.px), dy = Math.abs(this.player.py - n.py);
        if (dx < 70 && dy < 70) {
          ctx.font = '13px "Microsoft YaHei",sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(0,0,0,.55)';
          const w = ctx.measureText(n.name).width + 10;
          ctx.fillRect(x - w / 2, y - spr.ay - 18, w, 17);
          ctx.fillStyle = '#f4ecd4';
          ctx.fillText(n.name, x, y - spr.ay - 5);
          ctx.textAlign = 'left';
        }
      }
    }
    drawPlayer(ctx, camX, camY) {
      const p = this.player;
      const set = Art.char.hero[p.dir] || Art.char.hero.down;
      const spr = set[p.moving ? p.frame : 0];
      const x = Math.round(p.px - camX), y = Math.round(p.py - camY);
      U.ellipse(ctx, x, y - 2, 10, 3.4, 'rgba(0,0,0,.25)');
      ctx.drawImage(spr.c, x - spr.ax, y - spr.ay);
    }
    drawCaveGlow(ctx, camX, camY) {
      // warm light from torches & crystals (additive)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const l of this.map.lights) {
        const x = l.x - camX, y = l.y - camY;
        const r = l.r * (0.95 + Math.sin(this.t * 7 + l.x) * 0.05);
        const g = ctx.createRadialGradient(x, y, 4, x, y, r);
        g.addColorStop(0, 'rgba(' + l.color + ',.28)');
        g.addColorStop(1, 'rgba(' + l.color + ',0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      ctx.restore();
    }
    drawDarkness(ctx, camX, camY) {
      if (!this._dark) {
        const mc = U.mc(DQ.W, DQ.H);
        this._dark = mc.c;
        this._dctx = mc.ctx;
      }
      const dc = this._dctx;
      dc.globalCompositeOperation = 'source-over';
      dc.clearRect(0, 0, DQ.W, DQ.H);
      dc.fillStyle = 'rgba(4,6,14,.90)';
      dc.fillRect(0, 0, DQ.W, DQ.H);
      dc.globalCompositeOperation = 'destination-out';
      const px = this.player.px - camX, py = this.player.py - camY - 18;
      const r = 236 + Math.sin(this.t * 5.2) * 8;
      let g = dc.createRadialGradient(px, py, 10, px, py, r);
      g.addColorStop(0, 'rgba(0,0,0,.98)');
      g.addColorStop(0.55, 'rgba(0,0,0,.88)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      dc.fillStyle = g;
      dc.beginPath(); dc.arc(px, py, r, 0, Math.PI * 2); dc.fill();
      for (const l of this.map.lights) {
        const x = l.x - camX, y = l.y - camY;
        const lr = l.r * 0.8 * (0.95 + Math.sin(this.t * 7 + l.x) * 0.05);
        g = dc.createRadialGradient(x, y, 2, x, y, lr);
        g.addColorStop(0, 'rgba(0,0,0,.85)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        dc.fillStyle = g;
        dc.beginPath(); dc.arc(x, y, lr, 0, Math.PI * 2); dc.fill();
      }
      dc.globalCompositeOperation = 'source-over';
      ctx.drawImage(this._dark, 0, 0);
    }
    drawAmbient(ctx, camX, camY) {
      const t = this.t;
      if (this.map.ambient === 'fireflies') {
        for (let i = 0; i < 22; i++) {
          const bx = (i * 173 + 40) % 1240;
          const by = 120 + ((i * 97) % 480);
          const x = bx + Math.sin(t * 0.6 + i * 1.7) * 26 - camX * 0.15;
          const y = by + Math.cos(t * 0.8 + i * 2.1) * 18;
          const a = 0.35 + 0.45 * Math.abs(Math.sin(t * 1.6 + i));
          ctx.fillStyle = 'rgba(190,255,150,' + a.toFixed(2) + ')';
          ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
        }
      } else if (this.map.ambient === 'dust') {
        for (let i = 0; i < 34; i++) {
          const bx = (i * 211 + 60) % 1240;
          const by = ((i * 131 + t * (8 + (i % 5) * 3)) % 620) + 40;
          const a = 0.12 + 0.18 * Math.abs(Math.sin(t * 0.9 + i));
          ctx.fillStyle = 'rgba(210,215,235,' + a.toFixed(2) + ')';
          ctx.fillRect(Math.round(bx + Math.sin(t * 0.5 + i) * 10 - camX * 0.1), Math.round(by), 1, 1);
        }
      }
    }
  }

  World.MAPS = MAPS;
  DQ.WorldData = { maps: MAPS, build: buildAll, TILES, MapData };
  DQ.World = World;
})();
