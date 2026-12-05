(function () {
  'use strict';
  const DQ = window.DQ;
  const U = DQ.U;
  const Art = DQ.Art;
  const T = 32;

  /* ============================================================
     MONSTER DATA
     ============================================================ */
  const MONSTERS = {
    slime: { hp: 14, atk: 8, def: 2, agi: 3, exp: 4, gold: 3 },
    redslime: { hp: 22, atk: 12, def: 4, agi: 5, exp: 9, gold: 7 },
    dracky: { hp: 18, atk: 11, def: 3, agi: 8, exp: 8, gold: 6 },
    skeleton: { hp: 34, atk: 17, def: 7, agi: 6, exp: 16, gold: 12 },
    golem: { hp: 58, atk: 23, def: 13, agi: 3, exp: 30, gold: 22 },
    dragon: { hp: 240, atk: 32, def: 13, agi: 9, exp: 220, gold: 320, boss: true },
  };

  const SPELLS = {
    mera: { name: '美拉', mp: 5, kind: 'fire', desc: '射出火球' },
    hoimi: { name: '荷伊米', mp: 4, kind: 'heal', desc: '恢复体力' },
    skult: { name: '斯库尔托', mp: 3, kind: 'buff', desc: '提升防御' },
  };

  const ITEMS = {
    herb: { name: '药草', desc: '恢复 35 点体力', battle: true },
    magicwater: { name: '魔法之水', desc: '恢复 12 点魔力', battle: true },
    worldleaf: { name: '世界树之叶', desc: '倒下的瞬间完全恢复', battle: false },
    wing: { name: '翼之杖', desc: '回到风车村', battle: false },
  };

  const CMD = [
    { id: 'attack', name: '攻击' },
    { id: 'spell', name: '咒文' },
    { id: 'item', name: '道具' },
    { id: 'guard', name: '防御' },
    { id: 'flee', name: '逃跑' },
  ];

  const rand = (a, b) => a + Math.random() * (b - a);
  const irand = (a, b) => Math.floor(rand(a, b + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  /* ============================================================
     BATTLE
     ============================================================ */
  class Battle {
    constructor(game) {
      this.game = game;
      this.active = false;
      this.t = 0;
      this.zone = 'field';
      this.enemies = [];
      this.hero = null;
      this.phase = 'idle';
      this.menu = null;
      this.cmdIndex = 0;
      this.target = 0;
      this.msg = '';
      this.msgShown = 0;
      this.msgFull = false;
      this.msgWait = false;
      this.stepTimer = 0;
      this.queue = [];
      this.queueDone = null;
      this.numbers = [];
      this.fx = [];
      this.heroLunge = 0;
      this.heroFlash = 0;
      this.screenFlash = 0;
      this.screenFlashColor = '255,255,255';
      this.shake = 0;
      this.guard = false;
      this.guardBonus = 0;
      this.guardTurns = 0;
      this.dragonPhase = 0;
      this.isBoss = false;
      this.ending = false;
      this.stats = { dmgDealt: 0, dmgTaken: 0, turns: 0 };
      this._lastStatus = '';
      this._lastCmd = '';
      this.msgEl = U.el('battle-msg');
      this.cmdEl = U.el('battle-cmd');
      this.statusEl = U.el('battle-status');
      this.hud = U.el('battle-hud');
    }

    /* ---------------- lifecycle ---------------- */
    start(list, zone, opts) {
      opts = opts || {};
      this.active = true;
      this.zone = zone || 'field';
      this.isBoss = !!opts.boss;
      this.hero = this.game.player;
      this.hero.guard = false;
      this.enemies = list.map((e, i) => this.makeEnemy(e.key, e.lvl || 1, i));
      this.t = 0;
      this.numbers = [];
      this.fx = [];
      this.guard = false;
      this.guardBonus = 0;
      this.guardTurns = 0;
      this.dragonPhase = 0;
      this.ending = false;
      this.stats = { dmgDealt: 0, dmgTaken: 0, turns: 0 };
      this.queue = [];
      this.queueDone = null;
      this.stepTimer = 0;
      this.msgWait = false;
      this._lastStatus = '';
      this._lastCmd = '';
      this.layoutEnemies();
      U.show(this.hud, true);
      this.game.setBattleMode(true);
      this.renderStatus();
      this.renderCmd();
      this.setPhase('intro');
      const intro = opts.intro || (this.enemies.length === 1
        ? this.enemies[0].name + '出现了！'
        : this.enemies.map((e) => e.name).join('、') + '出现了！');
      const seq = [{ msg: intro, waitOk: true }];
      if (this.isBoss) {
        seq.push({ msg: '暗龙帝的双眼在黑暗中燃烧。', waitOk: true });
        seq.push({ msg: '「渺小的勇者……你也想成为星之继承者吗？」', waitOk: true });
      }
      seq.push({ fn: () => this.beginCommand() });
      this.run(seq);
      this.game.audio.playMusic(this.isBoss ? 'battle' : 'battle');
    }

    makeEnemy(key, lvl, i) {
      const base = MONSTERS[key] || MONSTERS.slime;
      const art = Art.monster[key] || Art.monster.slime;
      const hp = Math.round(base.hp * (1 + 0.14 * (lvl - 1)));
      return {
        key, name: art.name, lvl,
        hp, maxHp: hp,
        atk: Math.round(base.atk * (1 + 0.10 * (lvl - 1))),
        def: Math.round(base.def * (1 + 0.08 * (lvl - 1))),
        agi: base.agi,
        exp: Math.round(base.exp * (1 + 0.12 * (lvl - 1))),
        gold: Math.round(base.gold * (1 + 0.10 * (lvl - 1))),
        boss: !!base.boss,
        alive: true, dying: 0, hit: 0, flash: 0,
        x: 0, y: 0, ox: 0, oy: 0, bob: Math.random() * 6,
        art, i,
      };
    }

    layoutEnemies() {
      const n = this.enemies.length;
      const spacing = n <= 2 ? 250 : 220;
      this.enemies.forEach((e, i) => {
        e.x = 640 + (i - (n - 1) / 2) * spacing;
        e.y = this.isBoss ? 492 : 474;
      });
    }

    end(result, data) {
      if (this.ending) return;
      this.ending = true;
      this.phase = 'ending';
      U.show(this.hud, false);
      this.game.setBattleMode(false);
      this.game.onBattleEnd(result, data || {});
    }

    /* ---------------- sequence engine ---------------- */
    run(steps, done) {
      this.queue = steps.slice();
      this.queueDone = done || null;
      this.msgWait = false;
      this.stepTimer = 0;
    }

    processQueue(dt) {
      if (this.msgWait) {
        this.typeText(dt);
        if (this.game.input.just('ok')) {
          this.game.sfx('cursor');
          if (this.msgShown < this.msg.length) this.msgShown = this.msg.length;
          else { this.msgWait = false; }
        }
        this.renderMsg();
        return true;
      }
      if (this.stepTimer > 0) {
        this.stepTimer -= dt;
        return true;
      }
      if (this.queue.length) {
        const s = this.queue.shift();
        if (s.msg != null) {
          this.say(s.msg);
          this.msgWait = true;
          this.msgShown = 0;
          this.renderMsg();
          return true;
        }
        if (s.wait != null) {
          this.stepTimer = s.wait;
          return true;
        }
        if (s.fn) {
          s.fn();
          return true;
        }
        return true;
      }
      if (this.queueDone) {
        const d = this.queueDone;
        this.queueDone = null;
        d();
        return true;
      }
      return false;
    }

    say(text) { this.msg = text; this.msgShown = 0; this.msgFull = false; this.renderMsg(); }

    typeText(dt) {
      if (this.msgShown >= this.msg.length) return;
      this.msgShown = Math.min(this.msg.length, this.msgShown + dt * 46);
    }

    renderMsg() {
      if (!this.msgEl) return;
      const s = this.msg.slice(0, Math.floor(this.msgShown));
      const more = this.msgShown >= this.msg.length ? '<span class="dlg-more">▼</span>' : '';
      this.msgEl.innerHTML = '<div class="btl-text">' + s + '</div>' + more;
    }

    /* ---------------- phases ---------------- */
    setPhase(p) {
      this.phase = p;
      const show = p === 'command' || p === 'target' || p === 'spell' || p === 'item';
      if (this.cmdEl) this.cmdEl.style.visibility = show ? 'visible' : 'hidden';
    }

    beginCommand() {
      this.setPhase('command');
      this.guard = false;
      this.menu = { kind: 'root', index: this.cmdIndex };
      this.say('要怎么做？');
      this.msgShown = this.msg.length;
      this.renderMsg();
      this.renderCmd();
    }

    beginTarget() {
      this.setPhase('target');
      this.targetCtx = 'attack';
      this.target = this.firstAlive();
      this.menu = { kind: 'target' };
      this.say('攻击哪个敌人？');
      this.msgShown = this.msg.length;
      this.renderMsg();
      this.renderCmd();
    }

    beginSpellMenu() {
      const p = this.hero;
      const spells = (p.spells || []).map((id) => {
        const s = SPELLS[id];
        return { id, label: s.name, cost: s.mp + ' MP', desc: s.desc, disabled: p.mp < s.mp };
      });
      spells.push({ id: 'back', label: '返回', cost: '', desc: '', disabled: false });
      this.setPhase('spell');
      this.menu = { kind: 'spell', index: 0, items: spells };
      this.say('念哪一种咒文？');
      this.msgShown = this.msg.length;
      this.renderMsg();
      this.renderCmd();
    }

    beginItemMenu() {
      const p = this.hero;
      const items = [];
      for (const id of Object.keys(p.items || {})) {
        if (!p.items[id] || !ITEMS[id] || !ITEMS[id].battle) continue;
        items.push({ id, label: ITEMS[id].name + ' ×' + p.items[id], cost: '', desc: ITEMS[id].desc, disabled: false });
      }
      items.push({ id: 'back', label: '返回', cost: '', desc: '', disabled: false });
      this.setPhase('item');
      this.menu = { kind: 'item', index: 0, items };
      this.say('使用什么道具？');
      this.msgShown = this.msg.length;
      this.renderMsg();
      this.renderCmd();
    }

    /* ---------------- player actions ---------------- */
    chooseRoot() {
      const c = CMD[this.cmdIndex];
      if (c.id === 'attack') { this.beginTarget(); return; }
      if (c.id === 'spell') {
        if (!this.hero.spells || !this.hero.spells.length) { this.game.sfx('bump'); this.say('还不会任何咒文。'); this.msgShown = this.msg.length; return; }
        this.beginSpellMenu(); return;
      }
      if (c.id === 'item') { this.beginItemMenu(); return; }
      if (c.id === 'guard') { this.doGuard(); return; }
      if (c.id === 'flee') { this.doFlee(); return; }
    }

    doAttack(target) {
      const p = this.hero;
      const e = target;
      this.setPhase('busy');
      this.renderCmd();
      const crit = Math.random() < 0.07;
      const miss = !crit && Math.random() < 0.035;
      const base = p.atk * 1.05 - e.def * 0.55;
      let dmg = Math.max(1, Math.round(base * rand(0.86, 1.16)));
      if (crit) dmg = Math.round(dmg * 1.85);
      const steps = [
        { fn: () => { this.heroLunge = 1; this.game.sfx('slash'); } },
        { wait: 0.18 },
        { fn: () => {
          if (miss) {
            this.game.sfx('bump');
            this.addNumber(e, 'MISS', '#cfd8ee', 26);
            return;
          }
          e.hit = 1; e.flash = 1; e.hp = Math.max(0, e.hp - dmg);
          this.stats.dmgDealt += dmg;
          this.game.sfx(crit ? 'crit' : 'hit');
          this.addNumber(e, String(dmg), crit ? '#ffd45e' : '#ffffff', crit ? 44 : 32);
          this.screenFlash = crit ? 0.22 : 0.10;
          this.screenFlashColor = '255,255,255';
          this.shake = crit ? 9 : 4;
          if (e.hp <= 0) { e.alive = false; e.dying = 0.001; }
        } },
        { wait: 0.35 },
        { fn: () => {
          if (miss) { this.say('攻击落空了！'); this.msgShown = this.msg.length; }
          else if (!e.alive) { this.say('打倒了' + e.name + '！'); this.msgShown = this.msg.length; this.game.sfx('victory'); }
        } },
        { wait: 0.45 },
        { fn: () => this.afterPlayerAction() },
      ];
      this.run(steps);
    }

    doSpell(id) {
      const p = this.hero;
      const s = SPELLS[id];
      if (p.mp < s.mp) { this.game.sfx('bump'); return; }
      p.mp -= s.mp;
      this.setPhase('busy');
      this.renderCmd();
      this.renderStatus();
      const steps = [{ msg: '阿尔念起了' + s.name + '！' }];
      if (s.kind === 'fire') {
        const e = this.enemies[this.target] && this.enemies[this.target].alive ? this.enemies[this.target] : this.enemies[this.firstAlive()];
        const dmg = Math.round((10 + p.lvl * 2.1) * rand(0.9, 1.12));
        steps.push({ fn: () => { this.burst(e.x, e.y - 40, '255,150,60', 34); this.game.sfx('fire'); this.screenFlash = 0.16; this.screenFlashColor = '255,140,60'; } });
        steps.push({ wait: 0.32 });
        steps.push({ fn: () => {
          e.hit = 1; e.flash = 1; e.hp = Math.max(0, e.hp - dmg);
          this.stats.dmgDealt += dmg;
          this.addNumber(e, String(dmg), '#ffb35e', 38);
          this.game.sfx('hit');
          if (e.hp <= 0) { e.alive = false; e.dying = 0.001; this.say('打倒了' + e.name + '！'); this.msgShown = this.msg.length; }
        } });
        steps.push({ wait: 0.55 });
      } else if (s.kind === 'heal') {
        const heal = Math.round((22 + p.lvl * 3) * rand(0.95, 1.1));
        steps.push({ fn: () => { this.healFx(); this.game.sfx('heal'); } });
        steps.push({ wait: 0.3 });
        steps.push({ fn: () => {
          p.hp = Math.min(p.maxHp, p.hp + heal);
          this.addHeroNumber('+' + heal, '#8ff0a0', 34);
          this.say('体力恢复了 ' + heal + ' 点。');
          this.msgShown = this.msg.length;
        } });
        steps.push({ wait: 0.55 });
      } else if (s.kind === 'buff') {
        this.guardBonus = 0.6;
        this.guardTurns = 3;
        steps.push({ fn: () => { this.healFx(); this.game.sfx('magic'); } });
        steps.push({ wait: 0.3 });
        steps.push({ fn: () => { this.say('阿尔的身体被一层光膜包裹住了。'); this.msgShown = this.msg.length; } });
        steps.push({ wait: 0.5 });
      }
      steps.push({ fn: () => { this.renderStatus(); this.afterPlayerAction(); } });
      this.run(steps);
    }

    doItem(id) {
      const p = this.hero;
      if (!p.items[id]) return;
      p.items[id]--;
      if (p.items[id] <= 0) delete p.items[id];
      this.setPhase('busy');
      this.renderCmd();
      const steps = [{ msg: '使用了' + ITEMS[id].name + '！' }];
      if (id === 'herb') {
        const heal = 35;
        steps.push({ fn: () => { this.healFx(); this.game.sfx('heal'); } });
        steps.push({ wait: 0.3 });
        steps.push({ fn: () => {
          p.hp = Math.min(p.maxHp, p.hp + heal);
          this.addHeroNumber('+' + heal, '#8ff0a0', 32);
          this.say('体力恢复了。');
          this.msgShown = this.msg.length;
        } });
      } else if (id === 'magicwater') {
        steps.push({ fn: () => { this.healFx(); this.game.sfx('magic'); } });
        steps.push({ wait: 0.3 });
        steps.push({ fn: () => {
          p.mp = Math.min(p.maxMp, p.mp + 12);
          this.addHeroNumber('+12 MP', '#8fc7ff', 30);
          this.say('魔力恢复了。');
          this.msgShown = this.msg.length;
        } });
      }
      steps.push({ wait: 0.55 });
      steps.push({ fn: () => { this.renderStatus(); this.afterPlayerAction(); } });
      this.run(steps);
    }

    doGuard() {
      this.guard = true;
      this.setPhase('busy');
      this.renderCmd();
      this.run([
        { msg: '阿尔摆出了防御姿态。' },
        { wait: 0.25 },
        { fn: () => this.enemyTurn() },
      ]);
    }

    doFlee() {
      if (this.isBoss) {
        this.say('暗龙帝挡住了退路！');
        this.msgShown = this.msg.length;
        this.run([{ wait: 0.7 }, { fn: () => this.enemyTurn() }]);
        return;
      }
      this.setPhase('busy');
      this.renderCmd();
      const chance = 0.5 + Math.min(0.25, this.hero.agi * 0.01);
      const ok = Math.random() < chance;
      if (ok) {
        this.run([
          { msg: '阿尔转身逃走了！' },
          { wait: 0.9 },
          { fn: () => this.end('flee') },
        ]);
      } else {
        this.run([
          { msg: '没能逃掉！' },
          { wait: 0.5 },
          { fn: () => this.enemyTurn() },
        ]);
      }
    }

    afterPlayerAction() {
      this.stats.turns++;
      if (this.hero.hp <= 0) { this.beginDefeat(); return; }
      if (this.allDead()) { this.beginVictory(); return; }
      this.enemyTurn();
    }

    /* ---------------- enemy turn ---------------- */
    enemyTurn() {
      if (this.hero.hp <= 0) { this.beginDefeat(); return; }
      if (this.allDead()) { this.beginVictory(); return; }
      this.setPhase('busy');
      this.renderCmd();
      const steps = [];
      const alive = this.enemies.filter((e) => e.alive);
      for (const e of alive) {
        steps.push({ fn: () => { if (this.hero.hp > 0) this.enemyWindup(e); } });
        steps.push({ wait: 0.28 });
        steps.push({ fn: () => {
          if (this.hero.hp <= 0) return;
          this.enemyStrike(e);
        } });
        steps.push({ wait: 0.55 });
      }
      steps.push({ fn: () => {
        if (this.hero.hp <= 0) { this.beginDefeat(); return; }
        if (this.allDead()) { this.beginVictory(); return; }
        if (this.guardTurns > 0) { this.guardTurns--; if (this.guardTurns <= 0) this.guardBonus = 0; }
        this.game.audio.playMusic(this.isBoss ? 'battle' : 'battle');
        this.beginCommand();
      } });
      this.run(steps);
    }

    enemyWindup(e) {
      e.ox = -18;
      this.game.sfx('bump');
      const breath = e.boss && (this.stats.turns % 3 === 2 || (e.hp < e.maxHp * 0.5 && Math.random() < 0.5));
      e.moveKind = breath ? 'breath' : 'attack';
      if (breath) {
        this.say('暗龙帝深深地吸了一口气……');
        this.msgShown = this.msg.length;
        this.renderMsg();
      }
    }

    enemyStrike(e) {
      const p = this.hero;
      const kind = e.moveKind || 'attack';
      e.ox = 0;
      if (kind === 'breath') {
        this.screenFlash = 0.3; this.screenFlashColor = '255,120,40';
        this.shake = 12;
        this.burst(760, 600, '255,120,40', 40);
        this.game.sfx('fire');
        const dmg = Math.max(6, Math.round((e.atk * 0.8) * rand(0.85, 1.15) - p.def * 0.15));
        p.hp = Math.max(0, p.hp - dmg);
        this.stats.dmgTaken += dmg;
        this.heroFlash = 1;
        this.addHeroNumber('-' + dmg, '#ff7a6a', 40);
        this.say('烈焰吐息！阿尔受到了 ' + dmg + ' 点伤害。');
        this.msgShown = this.msg.length;
        this.renderStatus();
        if (p.hp <= 0) {
          if (this.tryRevive()) { /* revived */ }
          else this.queue.unshift({ wait: 0.6 }, { fn: () => this.beginDefeat() });
        }
        return;
      }
      const crit = Math.random() < 0.05;
      let dmg = Math.max(1, Math.round((e.atk * 0.95 - p.def * 0.55) * rand(0.85, 1.15)));
      if (crit) dmg = Math.round(dmg * 1.7);
      if (this.guard) dmg = Math.max(1, Math.round(dmg * 0.45));
      if (this.guardBonus) dmg = Math.max(1, Math.round(dmg * (1 - this.guardBonus)));
      p.hp = Math.max(0, p.hp - dmg);
      this.stats.dmgTaken += dmg;
      this.heroFlash = 1;
      this.shake = crit ? 8 : 3;
      this.game.sfx(crit ? 'crit' : 'hurt');
      this.addHeroNumber('-' + dmg, crit ? '#ffd45e' : '#ff8a7a', crit ? 42 : 32);
      this.say(e.name + '的攻击！阿尔受到了 ' + dmg + ' 点伤害。');
      this.msgShown = this.msg.length;
      this.renderStatus();
      if (p.hp <= 0) {
        if (this.tryRevive()) { /* revived */ }
        else this.queue.unshift({ wait: 0.6 }, { fn: () => this.beginDefeat() });
      }
      else if (e.boss && e.hp < e.maxHp * 0.5 && this.dragonPhase === 0) {
        this.dragonPhase = 1;
        this.queue.unshift({ wait: 0.4 }, { msg: '暗龙帝发出了震耳欲聋的咆哮！' }, { fn: () => { e.atk = Math.round(e.atk * 1.15); } });
      }
    }

    /* ---------------- victory / defeat ---------------- */
    allDead() { return this.enemies.every((e) => !e.alive); }
    firstAlive() { return Math.max(0, this.enemies.findIndex((e) => e.alive)); }

    tryRevive() {
      const p = this.hero;
      if (!p.items || !p.items.worldleaf) return false;
      p.items.worldleaf--;
      if (p.items.worldleaf <= 0) delete p.items.worldleaf;
      p.hp = Math.max(1, Math.round(p.maxHp * 0.6));
      this.addHeroNumber('复活！', '#ffe27a', 42);
      this.game.sfx('heal');
      this.queue.unshift({ wait: 0.55 }, { msg: '世界树之叶发出柔和的光芒……阿尔重新站了起来！' });
      return true;
    }

    beginVictory() {
      if (this.ending) return;
      this.setPhase('victory');
      this.renderCmd();
      const p = this.hero;
      let exp = 0, gold = 0;
      this.enemies.forEach((e) => { exp += e.exp; gold += e.gold; });
      const drops = [];
      this.enemies.forEach((e) => { if (Math.random() < 0.10 && !e.boss) drops.push('herb'); });
      drops.forEach((d) => { p.items[d] = (p.items[d] || 0) + 1; });
      const steps = [];
      steps.push({ msg: '战斗胜利！' });
      steps.push({ msg: '获得了 ' + exp + ' 点经验值和 ' + gold + ' 金币。' });
      if (drops.length) steps.push({ msg: '还得到了 ' + drops.map((d) => ITEMS[d].name).join('、') + '。' });
      steps.push({ fn: () => { this.game.sfx('victory'); } });
      steps.push({ wait: 0.5 });
      steps.push({ fn: () => {
        const ups = this.game.gainExp(exp, gold) || [];
        ups.forEach((u, i) => this.queue.splice(i, 0, { msg: u }));
      } });
      steps.push({ wait: 0.3 });
      steps.push({ fn: () => {
        if (this.isBoss) this.game.onBossDefeated();
        else this.end('win', { exp, gold });
      } });
      this.run(steps);
    }

    beginDefeat() {
      if (this.ending) return;
      this.setPhase('defeat');
      this.renderCmd();
      const steps = [
        { msg: '阿尔倒下了……' },
        { wait: 1.2 },
        { fn: () => { this.end('lose'); } },
      ];
      this.run(steps);
    }

    /* ---------------- input / update ---------------- */
    update(dt) {
      if (!this.active) return;
      this.t += dt;
      const I = this.game.input;
      this.heroLunge = Math.max(0, this.heroLunge - dt * 5);
      this.heroFlash = Math.max(0, this.heroFlash - dt * 2.2);
      this.screenFlash = Math.max(0, this.screenFlash - dt * 2.6);
      this.shake = Math.max(0, this.shake - dt * 26);
      this.enemies.forEach((e) => {
        e.hit = Math.max(0, e.hit - dt * 4);
        e.flash = Math.max(0, e.flash - dt * 4);
        if (e.dying > 0 && e.dying < 1) e.dying = Math.min(1, e.dying + dt * 2.2);
      });
      for (let i = this.numbers.length - 1; i >= 0; i--) {
        const n = this.numbers[i];
        n.t += dt; n.y -= dt * 46;
        if (n.t > 1.1) this.numbers.splice(i, 1);
      }
      for (let i = this.fx.length - 1; i >= 0; i--) {
        const f = this.fx[i];
        f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 140 * dt;
        if (f.t > f.life) this.fx.splice(i, 1);
      }

      if (this.processQueue(dt)) { this.renderStatus(); return; }

      if (this.phase === 'command') {
        if (I.just('up') || I.just('left')) { this.cmdIndex = (this.cmdIndex + CMD.length - 1) % CMD.length; this.game.sfx('cursor'); this.renderCmd(); }
        else if (I.just('down') || I.just('right')) { this.cmdIndex = (this.cmdIndex + 1) % CMD.length; this.game.sfx('cursor'); this.renderCmd(); }
        else if (I.just('ok')) { this.game.sfx('ok'); this.chooseRoot(); }
      } else if (this.phase === 'target') {
        if (I.just('left') || I.just('up')) { this.moveTarget(-1); }
        else if (I.just('right') || I.just('down')) { this.moveTarget(1); }
        else if (I.just('ok')) {
          const e = this.enemies[this.target];
          if (e && e.alive) {
            this.game.sfx('ok');
            if (this.targetCtx === 'spell') { const id = this.pendingSpell; this.pendingSpell = null; this.doSpell(id); }
            else this.doAttack(e);
          }
        } else if (I.just('cancel')) {
          this.game.sfx('cancel');
          if (this.targetCtx === 'spell') this.beginSpellMenu();
          else this.beginCommand();
        }
      } else if (this.phase === 'spell' || this.phase === 'item') {
        const items = this.menu.items;
        if (I.just('up')) { this.menu.index = (this.menu.index + items.length - 1) % items.length; this.game.sfx('cursor'); this.renderCmd(); }
        else if (I.just('down')) { this.menu.index = (this.menu.index + 1) % items.length; this.game.sfx('cursor'); this.renderCmd(); }
        else if (I.just('ok')) {
          const it = items[this.menu.index];
          if (it.disabled) { this.game.sfx('bump'); return; }
          if (it.id === 'back') { this.game.sfx('cancel'); this.beginCommand(); return; }
          this.game.sfx('ok');
          if (this.phase === 'spell') {
            if (SPELLS[it.id].kind === 'fire') { this.target = this.firstAlive(); this.pendingSpell = it.id; this.targetCtx = 'spell'; this.setPhase('target'); this.menu = { kind: 'target' }; this.say('对哪个敌人使用？'); this.msgShown = this.msg.length; this.renderMsg(); this.renderCmd(); }
            else this.doSpell(it.id);
          } else {
            this.doItem(it.id);
          }
        } else if (I.just('cancel')) { this.game.sfx('cancel'); this.beginCommand(); }
      }
      this.renderStatus();
      if (this.phase === 'command' || this.phase === 'target') {
        if (this.msgShown < this.msg.length) { this.typeText(dt); this.renderMsg(); }
      }
    }

    moveTarget(d) {
      const alive = this.enemies.map((e, i) => e.alive ? i : -1).filter((i) => i >= 0);
      if (!alive.length) return;
      let pos = alive.indexOf(this.target);
      if (pos < 0) pos = 0;
      pos = (pos + d + alive.length) % alive.length;
      this.target = alive[pos];
      this.game.sfx('cursor');
      this.renderCmd();
    }

    /* ---------------- drawing ---------------- */
    draw(ctx) {
      if (!this.active) return;
      const bg = Art.battleBG[this.zone] || Art.battleBG.field;
      const camShakeX = this.shake ? (Math.random() - 0.5) * this.shake : 0;
      const camShakeY = this.shake ? (Math.random() - 0.5) * this.shake : 0;
      ctx.save();
      ctx.translate(camShakeX, camShakeY);
      ctx.drawImage(bg, 0, 0);
      // enemies (back to front by y)
      const sorted = this.enemies.slice().sort((a, b) => a.y - b.y);
      for (const e of sorted) this.drawEnemy(ctx, e);
      // hero
      this.drawHero(ctx);
      // fx particles
      for (const f of this.fx) {
        const a = Math.max(0, 1 - f.t / f.life);
        ctx.fillStyle = 'rgba(' + f.color + ',' + (a * 0.95).toFixed(2) + ')';
        ctx.fillRect(Math.round(f.x), Math.round(f.y), f.s, f.s);
      }
      // numbers
      for (const n of this.numbers) {
        const a = n.t < 0.75 ? 1 : Math.max(0, 1 - (n.t - 0.75) / 0.35);
        ctx.globalAlpha = a;
        ctx.font = 'bold ' + n.size + 'px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(8,10,20,.85)';
        ctx.strokeText(n.text, n.x, n.y);
        ctx.fillStyle = n.color;
        ctx.fillText(n.text, n.x, n.y);
        ctx.globalAlpha = 1;
        ctx.textAlign = 'left';
      }
      ctx.restore();
      if (this.screenFlash > 0) {
        ctx.fillStyle = 'rgba(' + this.screenFlashColor + ',' + this.screenFlash.toFixed(3) + ')';
        ctx.fillRect(0, 0, DQ.W, DQ.H);
      }
    }

    drawEnemy(ctx, e) {
      const spr = e.art.frames[Math.floor(this.t * 2.2 + e.bob) % e.art.frames.length];
      const dying = e.dying > 0 ? e.dying : 0;
      const alpha = 1 - dying;
      if (alpha <= 0) return;
      const bob = e.alive ? Math.sin(this.t * 2.1 + e.bob) * 3 : 0;
      const hitX = e.hit > 0 ? Math.sin(e.hit * 55) * 8 * e.hit : 0;
      const lunge = e.ox || 0;
      const x = e.x + hitX + lunge;
      const y = e.y + bob + dying * 26;
      const s = 1 - dying * 0.15;
      ctx.save();
      ctx.globalAlpha = alpha;
      // shadow
      ctx.globalAlpha = alpha * 0.5;
      U.ellipse(ctx, x, y + 2, spr.w * 0.34 * s, 9 * s, 'rgba(0,0,0,.35)');
      ctx.globalAlpha = alpha;
      ctx.drawImage(spr.c, Math.round(x - spr.ax * s), Math.round(y - spr.ay * s), Math.round(spr.w * s), Math.round(spr.h * s));
      if (e.flash > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = e.flash * 0.55;
        ctx.drawImage(spr.c, Math.round(x - spr.ax * s), Math.round(y - spr.ay * s), Math.round(spr.w * s), Math.round(spr.h * s));
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.restore();
      if (e.alive && this.phase === 'target' && this.enemies[this.target] === e) {
        const ay = y - spr.ay * s - 16 + Math.sin(this.t * 8) * 5;
        ctx.fillStyle = '#ffd45e';
        ctx.beginPath();
        ctx.moveTo(x, ay + 14); ctx.lineTo(x - 11, ay - 2); ctx.lineTo(x + 11, ay - 2);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(90,50,0,.8)'; ctx.lineWidth = 2; ctx.stroke();
      }
    }

    drawHero(ctx) {
      const p = this.hero;
      const set = Art.char.hero.up;
      const frame = this.phase === 'busy' ? 0 : 0;
      const spr = set[frame];
      const s = 2.05;
      const lunge = this.heroLunge * -26;
      const x = 792 + lunge;
      const y = 696;
      const bob = Math.sin(this.t * 2.4) * 2;
      ctx.save();
      U.ellipse(ctx, x, y + 2, 36, 8, 'rgba(0,0,0,.35)');
      if (this.heroFlash > 0) {
        ctx.globalAlpha = 1;
        ctx.drawImage(spr.c, Math.round(x - spr.ax * s), Math.round(y - spr.ay * s + bob), Math.round(spr.w * s), Math.round(spr.h * s));
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = this.heroFlash * 0.5;
        ctx.fillStyle = 'rgba(255,60,40,.6)';
        ctx.fillRect(x - 50, y - 120, 100, 120);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
      } else {
        ctx.drawImage(spr.c, Math.round(x - spr.ax * s), Math.round(y - spr.ay * s + bob), Math.round(spr.w * s), Math.round(spr.h * s));
      }
      ctx.restore();
    }

    addNumber(e, text, color, size) {
      this.numbers.push({ x: e.x + rand(-18, 18), y: e.y - 90, text, color, size, t: 0 });
    }
    addHeroNumber(text, color, size) {
      this.numbers.push({ x: 792 + rand(-16, 16), y: 590, text, color, size, t: 0 });
    }
    burst(x, y, color, n) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = rand(40, 260);
        this.fx.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, t: 0, life: rand(0.3, 0.75), color, s: irand(2, 4) });
      }
    }
    healFx() {
      for (let i = 0; i < 26; i++) {
        this.fx.push({ x: 792 + rand(-36, 36), y: 700 + rand(-90, 30), vx: rand(-12, 12), vy: rand(-90, -35), t: 0, life: rand(0.5, 1.0), color: '120,240,150', s: irand(2, 3) });
      }
    }

    /* ---------------- DOM ---------------- */
    renderCmd() {
      if (!this.cmdEl) return;
      let html = '';
      if (this.phase === 'target') {
        html += '<div class="battle-sub"><div class="bs-head">攻击目标</div>';
        this.enemies.forEach((e, i) => {
          if (!e.alive) return;
          const sel = i === this.target ? ' sel' : '';
          html += '<div class="bs-row' + sel + '">' + (sel ? '<span class="arrow">◆</span>' : '') + e.name +
            '<span class="cost">' + e.hp + '/' + e.maxHp + '</span></div>';
        });
        html += '<div class="bs-page">← → 选择　Enter 确定　Esc 返回</div></div>';
      } else if (this.phase === 'spell' || this.phase === 'item') {
        const items = this.menu ? this.menu.items : [];
        html += '<div class="battle-sub"><div class="bs-head">' + (this.phase === 'spell' ? '咒文' : '道具') + '</div>';
        items.forEach((it, i) => {
          const sel = i === this.menu.index ? ' sel' : '';
          const dis = it.disabled ? ' disabled' : '';
          html += '<div class="bs-row' + sel + dis + '">' + (sel ? '<span class="arrow">◆</span>' : '') + it.label +
            (it.cost ? '<span class="cost">' + it.cost + '</span>' : '') + '</div>';
        });
        html += '<div class="bs-page">↑↓ 选择　Enter 确定　Esc 返回</div></div>';
      } else if (this.phase === 'command') {
        html += '<div class="cmd-grid">';
        CMD.forEach((c, i) => {
          const sel = i === this.cmdIndex ? ' sel' : '';
          html += '<div class="cmd-item' + sel + '">' + (sel ? '<span class="arrow">◆</span>' : '') + c.name + '</div>';
        });
        html += '</div>';
      } else {
        html += '<div class="battle-sub"><div class="bs-head">战斗</div><div class="bs-page">……</div></div>';
      }
      if (html !== this._lastCmd) { this.cmdEl.innerHTML = html; this._lastCmd = html; }
    }

    renderStatus() {
      if (!this.statusEl) return;
      const p = this.hero;
      const hpPct = Math.max(0, p.hp / p.maxHp * 100);
      const mpPct = Math.max(0, p.mp / p.maxMp * 100);
      const html =
        '<div class="lv"><span>' + p.name + '</span><span>Lv ' + p.lvl + '</span></div>' +
        '<div class="row"><span class="k">HP</span><div class="bar hp' + (hpPct < 30 ? ' low' : '') + '"><i style="width:' + hpPct + '%"></i></div><span class="v">' + p.hp + '/' + p.maxHp + '</span></div>' +
        '<div class="row"><span class="k">MP</span><div class="bar mp"><i style="width:' + mpPct + '%"></i></div><span class="v">' + p.mp + '/' + p.maxMp + '</span></div>' +
        '<div class="row"><span class="k">武器</span><span class="v">' + (p.weaponName || '—') + '</span></div>' +
        '<div class="row"><span class="k">防具</span><span class="v">' + (p.armorName || '—') + '</span></div>';
      if (html !== this._lastStatus) { this.statusEl.innerHTML = html; this._lastStatus = html; }
    }
  }

  Battle.MONSTERS = MONSTERS;
  Battle.SPELLS = SPELLS;
  Battle.ITEMS = ITEMS;
  DQ.Battle = Battle;
})();
