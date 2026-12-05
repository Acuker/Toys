/* ============================================================
   勇者斗恶龙 · 星之继承者
   game.js — 主循环 / 场景 / 对话 / 菜单 / 商店 / 存档
   ============================================================ */
(function () {
  'use strict';

  const DQ = window.DQ;
  const U = DQ.U;
  const SAVE_KEY = 'dq_star_save_v1';

  const WEAPONS = {
    copper: { name: '铜剑', atk: 4, price: 0, desc: '村里铁匠打的铜剑，剑刃有些钝。' },
    iron: { name: '铁剑', atk: 9, price: 180, desc: '王都铁匠铺的招牌货，结实耐用。' },
    steel: { name: '钢剑', atk: 15, price: 460, desc: '经过反复锻打的精钢长剑。' },
    flame: { name: '火焰剑', atk: 24, price: 1200, desc: '剑身流转着赤红的光，据说能斩开龙鳞。' },
  };

  const ARMORS = {
    cloth: { name: '旅人布衣', def: 2, price: 0, desc: '母亲缝的布衣，针脚很密。' },
    leather: { name: '皮甲', def: 6, price: 150, desc: '鞣制过的硬皮甲，轻便可靠。' },
    chain: { name: '锁子甲', def: 11, price: 420, desc: '细密的铁环层层相扣。' },
    silver: { name: '银铠甲', def: 18, price: 1100, desc: '泛着银光的重甲，能挡下龙息。' },
  };

  const ITEM_INFO = {
    herb: { name: '药草', price: 12, desc: '恢复 35 点 HP。' },
    magicwater: { name: '魔法圣水', price: 30, desc: '恢复 12 点 MP。' },
    worldleaf: { name: '世界树之叶', price: 200, desc: '战斗中倒下时自动复活一次。' },
    wing: { name: '飞翔之翼', price: 80, desc: '使用后回到风车村。' },
  };

  const SHOP_ITEMS = ['herb', 'magicwater', 'worldleaf', 'wing'];
  const SHOP_WEAPONS = ['iron', 'steel', 'flame'];
  const SHOP_ARMORS = ['leather', 'chain', 'silver'];

  const EXPLORE_HINT = '方向键 移动　Enter 对话 / 调查　Esc 菜单　Shift 奔跑　M 静音';
  const MENU_HINT = '↑↓ 选择　←→ 切换页签　Enter 确定　Esc 关闭';
  const BATTLE_HINT = '';

  const INTRO = [
    { text: '很久很久以前，一颗星之碎片从夜空坠落，化作封印之钥。' },
    { text: '星光照耀大地，也照进了北方暗龙帝沉睡的洞窟。' },
    { name: '长老', text: '阿尔，你终于长大了。' },
    { name: '长老', text: '北方的暗龙帝正在寻找封印之钥。带着这把铜剑，去王都见国王吧。' },
    { text: '风车村的少年背起行囊。冒险，从今天开始。' },
  ];

  const BOSS_INTRO = [
    { name: '暗龙帝', text: '渺小的勇者……你也是为了星之碎片而来？' },
    { name: '阿尔', text: '为了村庄，为了王国，也为了天上那些星星——我不会让你得到它！' },
    { text: '暗龙帝展开双翼，洞窟深处亮起猩红的火光。' },
  ];

  const BOSS_END = [
    { name: '暗龙帝', text: '不可能……区区人类，竟能斩断千年的黑暗……' },
    { name: '莉娅', text: '谢谢你，勇者。星星又亮起来了。' },
    { text: '暗龙帝化作黑雾消散，封印之钥重新闪耀。' },
  ];

  const ENDING_STORY =
    '暗龙帝倒下了。\n' +
    '封印之钥化作星光，重新挂上夜空。\n' +
    '风车村的风车再次转动，王都的钟声响彻黎明。\n' +
    '人们说，那一夜，有人看见一颗新的星星，\n' +
    '落在勇者出发的地方。';

  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) return h + ' 小时 ' + m + ' 分';
    return m + ' 分 ' + String(s).padStart(2, '0') + ' 秒';
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  class Game {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;
      this.stageEl = U.el('stage');
      this.titleEl = U.el('title-ui');
      this.dialogEl = U.el('dialog');
      this.dlgName = this.dialogEl.querySelector('.dlg-name');
      this.dlgText = this.dialogEl.querySelector('.dlg-text');
      this.dlgMore = this.dialogEl.querySelector('.dlg-more');
      this.choiceEl = U.el('choice');
      this.menuEl = U.el('menu');
      this.shopEl = U.el('shop');
      this.endingEl = U.el('ending');
      this.endingStory = this.endingEl.querySelector('.ending-story');
      this.endingStats = this.endingEl.querySelector('.ending-stats');
      this.hintEl = U.el('hint');
      this.locationEl = U.el('location');
      this.toastEl = U.el('toast');
      this.fadeEl = U.el('fade');
      this.flashEl = U.el('flash');
      this.battleHud = U.el('battle-hud');

      this.input = DQ.Input;
      this.audio = DQ.Audio;

      this.state = 'boot';
      this.t = 0;
      this.last = 0;
      this.playtime = 0;
      this.transitioning = false;
      this.inBattle = false;

      this.dialog = null;
      this.choice = null;
      this.menu = null;
      this.shop = null;
      this.world = null;
      this.battle = null;

      this.titleIndex = 0;
      this.titleEntries = [];
      this.bannerTimer = 0;
      this.toastTimer = 0;

      this.player = this.newPlayer();
      this.flags = {};
      this.stats = { battles: 0, wins: 0 };

      this.loopBound = this.loop.bind(this);

      this.fit();
      window.addEventListener('resize', () => this.fit());
      window.addEventListener('keydown', (e) => {
        if (e.code === 'KeyM' && this.state !== 'title') {
          const on = !this.audio.enabled;
          this.audio.setEnabled(on);
          if (on && this.audio.musicEnabled) this.audio.playMusic(this.currentMusic());
          this.toast('音效：' + (on ? '开' : '关'));
        }
      });
      document.addEventListener('visibilitychange', () => {
        if (!this.audio.ctx) return;
        if (document.hidden) this.audio.ctx.suspend();
        else if (this.audio.enabled) this.audio.ctx.resume();
      });

      this.bindStaticUI();
    }

    /* ============================================================
       BOOT
       ============================================================ */
    boot() {
      this.drawLoading('正在编织像素世界……');
      setTimeout(() => {
        try {
          DQ.Art.init();
          DQ.Art.initChars();
          DQ.WorldData.build();
          this.world = new DQ.World(this);
          this.battle = new DQ.Battle(this);
          this.player = this.newPlayer();
          this.input.init();
          this.audio.init();
          this.startTitle();
          this.loop(performance.now());
        } catch (err) {
          console.error(err);
          this.fatal(err);
        }
      }, 60);
    }

    drawLoading(msg) {
      const ctx = this.ctx;
      ctx.fillStyle = '#05070f';
      ctx.fillRect(0, 0, 1280, 720);
      ctx.fillStyle = '#e8c56a';
      ctx.font = 'bold 54px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('勇 者 斗 恶 龙', 640, 300);
      ctx.fillStyle = '#8fa4cc';
      ctx.font = '20px "Microsoft YaHei", sans-serif';
      ctx.fillText('星 之 继 承 者', 640, 342);
      ctx.fillStyle = '#6f7f9e';
      ctx.font = '16px "Microsoft YaHei", sans-serif';
      ctx.fillText(msg, 640, 430);
      ctx.textAlign = 'left';
    }

    fatal(err) {
      const ctx = this.ctx;
      ctx.fillStyle = '#180608';
      ctx.fillRect(0, 0, 1280, 720);
      ctx.fillStyle = '#ff9d9d';
      ctx.font = '24px Consolas, monospace';
      ctx.fillText('启动失败：' + (err && err.message ? err.message : String(err)), 60, 90);
      ctx.font = '16px Consolas, monospace';
      ctx.fillStyle = '#e0d8c0';
      const stack = String(err && err.stack || '').split('\n').slice(0, 18);
      stack.forEach((l, i) => ctx.fillText(l, 60, 130 + i * 24));
    }

    fit() {
      const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
      this.stageEl.style.transform = 'translate(-50%,-50%) scale(' + s + ')';
    }

    bindStaticUI() {
      this.titleEl.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.resume();
          const act = btn.getAttribute('data-act');
          this.activateTitle(act);
        });
      });
      this.dialogEl.addEventListener('click', () => {
        if (this.state === 'dialog') this.advanceDialog();
      });
      this.choiceEl.addEventListener('click', (e) => {
        const opt = e.target.closest('.opt');
        if (!opt || this.state !== 'choice') return;
        const i = Number(opt.getAttribute('data-i'));
        if (this.choice && this.choice.options[i] && this.choice.options[i].disabled) return;
        this.choice.index = i;
        this.confirmChoice();
      });
    }

    /* ============================================================
       PLAYER
       ============================================================ */
    newPlayer() {
      const p = {
        name: '阿尔',
        lvl: 1,
        exp: 0,
        next: 18,
        hp: 42,
        maxHp: 42,
        mp: 14,
        maxMp: 14,
        baseAtk: 9,
        baseDef: 4,
        agi: 6,
        gold: 20,
        items: { herb: 3, magicwater: 1 },
        spells: ['mera'],
        weapons: ['copper'],
        armors: ['cloth'],
        weapon: 'copper',
        armor: 'cloth',
        weaponName: '',
        armorName: '',
        atk: 0,
        def: 0,
      };
      this.recalc(p);
      return p;
    }

    recalc(p) {
      p = p || this.player;
      const w = WEAPONS[p.weapon] || WEAPONS.copper;
      const a = ARMORS[p.armor] || ARMORS.cloth;
      p.atk = p.baseAtk + w.atk;
      p.def = p.baseDef + a.def;
      p.weaponName = w.name;
      p.armorName = a.name;
      return p;
    }

    healFull() {
      this.player.hp = this.player.maxHp;
      this.player.mp = this.player.maxMp;
    }

    gainExp(exp, gold) {
      const p = this.player;
      p.exp += exp || 0;
      p.gold += gold || 0;
      const msgs = [];
      while (p.exp >= p.next) {
        p.exp -= p.next;
        p.lvl += 1;
        p.next = Math.round(18 * Math.pow(p.lvl, 1.42));
        p.maxHp += 6;
        p.maxMp += 2;
        p.baseAtk += 2;
        p.baseDef += 1;
        p.hp = p.maxHp;
        p.mp = p.maxMp;
        msgs.push('升到了 Lv ' + p.lvl + '！');
        if (p.lvl === 3 && p.spells.indexOf('hoimi') < 0) {
          p.spells.push('hoimi');
          msgs.push('学会了咒文「荷伊米」！');
        }
        if (p.lvl === 5 && p.spells.indexOf('skult') < 0) {
          p.spells.push('skult');
          msgs.push('学会了咒文「斯库尔托」！');
        }
      }
      this.recalc(p);
      return msgs;
    }

    /* ============================================================
       TITLE
       ============================================================ */
    startTitle() {
      this.state = 'title';
      this.dialog = null;
      this.choice = null;
      this.menu = null;
      this.shop = null;
      U.show(this.dialogEl, false);
      U.show(this.choiceEl, false);
      U.show(this.menuEl, false);
      U.show(this.shopEl, false);
      U.show(this.battleHud, false);
      U.show(this.endingEl, false);
      U.show(this.titleEl, true);
      if (this.toastEl) U.show(this.toastEl, false);
      this.refreshTitle();
      this.showHint('');
      this.hideBanner();
      this.audio.playMusic('title');
    }

    refreshTitle() {
      const buttons = Array.from(this.titleEl.querySelectorAll('button'));
      const hasSave = this.hasSave();
      buttons.forEach((b) => {
        if (b.getAttribute('data-act') === 'continue') {
          b.classList.toggle('disabled', !hasSave);
          b.disabled = !hasSave;
        }
        if (b.getAttribute('data-act') === 'sound') {
          const label = b.querySelector('.label');
          if (label) label.textContent = '音效：' + (this.audio.enabled ? '开' : '关');
        }
        if (b.getAttribute('data-act') === 'music') {
          const label = b.querySelector('.label');
          if (label) label.textContent = '音乐：' + (this.audio.musicEnabled ? '开' : '关');
        }
      });
      this.titleEntries = buttons.filter((b) => !b.classList.contains('disabled'));
      if (this.titleIndex >= this.titleEntries.length) this.titleIndex = 0;
      this.titleEntries.forEach((b, i) => b.classList.toggle('sel', i === this.titleIndex));
    }

    updateTitle() {
      const I = this.input;
      if (I.just('up') || I.just('down')) {
        if (!this.titleEntries.length) return;
        const d = I.just('up') ? -1 : 1;
        this.titleIndex = (this.titleIndex + d + this.titleEntries.length) % this.titleEntries.length;
        this.audio.sfx('cursor');
        this.refreshTitle();
      }
      if (I.just('ok')) {
        const b = this.titleEntries[this.titleIndex];
        if (b) {
          this.audio.resume();
          this.activateTitle(b.getAttribute('data-act'));
        }
      }
      if (I.just('mute')) {
        const on = !this.audio.enabled;
        this.audio.setEnabled(on);
        if (on && this.audio.musicEnabled) this.audio.playMusic('title');
        this.refreshTitle();
      }
    }

    activateTitle(act) {
      if (act === 'new') {
        this.audio.sfx('ok');
        this.newGame();
      } else if (act === 'continue') {
        if (!this.hasSave()) { this.audio.sfx('cancel'); return; }
        this.audio.sfx('ok');
        this.loadGame();
      } else if (act === 'sound') {
        const on = !this.audio.enabled;
        this.audio.setEnabled(on);
        if (on && this.audio.musicEnabled) this.audio.playMusic('title');
        this.refreshTitle();
        this.audio.sfx('cursor');
      } else if (act === 'music') {
        const on = !this.audio.musicEnabled;
        this.audio.setMusicEnabled(on);
        if (on) {
          this.audio.setEnabled(true);
          this.audio.playMusic('title');
        }
        this.audio.sfx('cursor');
        this.refreshTitle();
      }
    }

    newGame() {
      U.show(this.titleEl, false);
      this.player = this.newPlayer();
      this.flags = {};
      this.playtime = 0;
      this.stats = { battles: 0, wins: 0 };
      this.resetWorld();
      this.state = 'dialog';
      this.showHint('');
      this.say(INTRO, () => {
        this.world.enter('village', 19, 15, 'up');
      });
    }

    resetWorld() {
      const maps = DQ.WorldData.maps;
      Object.keys(maps).forEach((id) => {
        const m = maps[id];
        m.objects.forEach((o) => { if (o.kind === 'chest') o.hidden = false; });
      });
      this.world = new DQ.World(this);
      this.battle.active = false;
      U.show(this.battleHud, false);
    }

    hasSave() {
      return !!U.store.get(SAVE_KEY);
    }

    currentMusic() {
      if (this.state === 'battle') return 'battle';
      if (this.state === 'ending') return 'ending';
      if (this.world && this.world.map) return this.world.map.music || 'field';
      return 'title';
    }

    /* ============================================================
       MAIN LOOP
       ============================================================ */
    loop(ts) {
      if (!this.last) this.last = ts;
      let dt = (ts - this.last) / 1000;
      this.last = ts;
      if (dt > 0.05) dt = 0.05;
      if (dt < 0) dt = 0;
      this.t += dt;

      this.update(dt);
      this.draw();
      this.input.clearFrame();
      requestAnimationFrame(this.loopBound);
    }

    update(dt) {
      if (this.state !== 'title' && this.state !== 'boot') this.playtime += dt;

      if (this.bannerTimer > 0) {
        this.bannerTimer -= dt;
        if (this.bannerTimer <= 0) this.locationEl.classList.remove('show');
      }
      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) this.toastEl.classList.remove('show');
      }

      switch (this.state) {
        case 'title':
          this.updateTitle();
          break;
        case 'explore':
          if (!this.transitioning && this.world) {
            if (this.input.just('cancel')) {
              this.openMenu();
              break;
            }
            this.world.update(dt);
          }
          break;
        case 'dialog':
          this.updateDialog(dt);
          break;
        case 'choice':
          this.updateChoice();
          break;
        case 'battle':
          if (this.battle) this.battle.update(dt);
          break;
        case 'menu':
          this.updateMenu();
          break;
        case 'shop':
          this.updateShop();
          break;
        case 'ending':
          if (this.input.just('ok')) {
            U.show(this.endingEl, false);
            this.startTitle();
          }
          break;
        default:
          break;
      }
    }

    draw() {
      const ctx = this.ctx;
      ctx.save();
      ctx.clearRect(0, 0, 1280, 720);

      if (this.state === 'boot') {
        ctx.restore();
        return;
      }

      if (this.state === 'title') {
        this.drawTitle(ctx);
      } else if (this.state === 'battle' && this.battle) {
        this.battle.draw(ctx);
      } else if (this.world && this.world.map) {
        this.world.draw(ctx);
        if (this.state === 'menu' || this.state === 'shop') {
          ctx.fillStyle = 'rgba(2,5,12,.55)';
          ctx.fillRect(0, 0, 1280, 720);
        }
      } else if (DQ.Art.titleBG) {
        ctx.drawImage(DQ.Art.titleBG, 0, 0);
        ctx.fillStyle = 'rgba(2,4,10,.62)';
        ctx.fillRect(0, 0, 1280, 720);
      }

      ctx.restore();
    }

    drawTitle(ctx) {
      if (DQ.Art.titleBG) ctx.drawImage(DQ.Art.titleBG, 0, 0);
      else {
        ctx.fillStyle = '#05070f';
        ctx.fillRect(0, 0, 1280, 720);
      }
      const g = ctx.createLinearGradient(0, 560, 0, 720);
      g.addColorStop(0, 'rgba(2,5,12,0)');
      g.addColorStop(1, 'rgba(2,5,12,.9)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 500, 1280, 220);
      ctx.textAlign = 'left';
    }

    /* ============================================================
       DIALOG
       ============================================================ */
    say(lines, cb) {
      if (!lines) lines = [];
      if (!Array.isArray(lines)) lines = [lines];
      if (!lines.length) lines = ['……'];
      const list = lines.map((l) => (typeof l === 'string' ? { text: l } : l));
      this.dialog = { list: list, i: 0, shown: 0, cb: cb || null };
      this.state = 'dialog';
      this.showHint('');
      U.show(this.choiceEl, false);
      U.show(this.dialogEl, true);
      this.renderDialogLine(true);
    }

    renderDialogLine(reset) {
      const d = this.dialog;
      if (!d) return;
      const line = d.list[d.i] || { text: '' };
      this.dlgName.textContent = line.name || '';
      this.dlgText.textContent = '';
      this.dlgMore.classList.remove('show');
      if (reset) d.shown = 0;
    }

    advanceDialog() {
      const d = this.dialog;
      if (!d) return;
      const line = d.list[d.i] || { text: '' };
      const full = line.text || '';
      if (d.shown < full.length) {
        d.shown = full.length;
        this.dlgText.textContent = full;
        this.dlgMore.classList.add('show');
        return;
      }
      d.i += 1;
      if (d.i >= d.list.length) {
        this.endDialog();
      } else {
        d.shown = 0;
        this.renderDialogLine(true);
      }
    }

    updateDialog(dt) {
      const d = this.dialog;
      if (!d) return;
      const line = d.list[d.i] || { text: '' };
      const full = line.text || '';
      if (d.shown < full.length) {
        d.shown = Math.min(full.length, d.shown + dt * 42);
        this.dlgText.textContent = full.slice(0, Math.floor(d.shown));
      }
      this.dlgMore.classList.toggle('show', d.shown >= full.length);
      if (this.input.just('ok') || this.input.just('cancel')) this.advanceDialog();
    }

    endDialog() {
      const cb = this.dialog ? this.dialog.cb : null;
      this.dialog = null;
      U.show(this.dialogEl, false);
      U.show(this.choiceEl, false);
      this.state = 'explore';
      this.showHint(EXPLORE_HINT);
      if (cb) cb();
    }

    /* ============================================================
       CHOICE
       ============================================================ */
    choose(prompt, options, cb) {
      this.choice = { options: options, index: 0, cb: cb || null };
      this.dialog = null;
      U.show(this.dialogEl, true);
      this.dlgName.textContent = '';
      this.dlgText.textContent = prompt || '';
      this.dlgMore.classList.remove('show');
      this.choiceEl.innerHTML = options.map((o, i) =>
        '<div class="opt' + (o.disabled ? ' disabled' : '') + '" data-i="' + i + '">' +
        '<span class="mark">◆</span>' + esc(o.label) + '</div>'
      ).join('');
      Array.from(this.choiceEl.children).forEach((el) => { el.style.pointerEvents = 'auto'; });
      U.show(this.choiceEl, true);
      this.state = 'choice';
      this.showHint('');
      this.refreshChoiceSel();
    }

    refreshChoiceSel() {
      if (!this.choice) return;
      Array.from(this.choiceEl.children).forEach((el, i) => {
        el.classList.toggle('sel', i === this.choice.index && !this.choice.options[i].disabled);
      });
    }

    updateChoice() {
      if (!this.choice) return;
      const I = this.input;
      const n = this.choice.options.length;
      if (I.just('up') || I.just('down')) {
        const d = I.just('up') ? -1 : 1;
        let i = this.choice.index;
        for (let k = 0; k < n; k++) {
          i = (i + d + n) % n;
          if (!this.choice.options[i].disabled) { this.choice.index = i; break; }
        }
        this.audio.sfx('cursor');
        this.refreshChoiceSel();
      }
      if (I.just('ok')) this.confirmChoice();
      if (I.just('cancel')) {
        this.choice.index = n - 1;
        this.confirmChoice();
      }
    }

    confirmChoice() {
      if (!this.choice) return;
      const c = this.choice;
      const opt = c.options[c.index];
      if (!opt || opt.disabled) { this.audio.sfx('cancel'); return; }
      this.audio.sfx('ok');
      this.choice = null;
      U.show(this.choiceEl, false);
      U.show(this.dialogEl, false);
      this.state = 'explore';
      this.showHint(EXPLORE_HINT);
      if (c.cb) c.cb(c.index);
    }

    /* ============================================================
       WORLD HOOKS
       ============================================================ */
    onEnterMap(m) {
      if (this.state !== 'dialog') {
        this.state = 'explore';
        this.showHint(EXPLORE_HINT);
      }
      this.banner(m.name);
      if (m.music) this.audio.playMusic(m.music);
      this.hideBattleUI();
    }

    hideBattleUI() {
      if (!this.battle || !this.battle.active) U.show(this.battleHud, false);
    }

    enterMap(id, tx, ty, dir) {
      if (this.transitioning) return;
      this.transitioning = true;
      this.fade(true);
      setTimeout(() => {
        this.world.enter(id, tx, ty, dir);
        this.fade(false);
        setTimeout(() => { this.transitioning = false; }, 160);
      }, 220);
    }

    onTrigger(id) {
      if (id === 'dragon') {
        if (this.flags.bossDefeated) return;
        this.state = 'dialog';
        this.say(BOSS_INTRO, () => {
          this.startBoss();
        });
      }
    }

    startBoss() {
      this.audio.sfx('roar');
      this.screenFlash();
      this.state = 'battle';
      this.stats.battles += 1;
      this.battle.start([{ key: 'dragon', lvl: 7 }], 'boss', { boss: true });
    }

    startEncounter(table, zone) {
      if (this.state !== 'explore' || this.transitioning) return;
      if (!table || !table.length) return;
      let total = 0;
      table.forEach((e) => { total += e.w || 1; });
      let r = Math.random() * total;
      let entry = table[0];
      for (let i = 0; i < table.length; i++) {
        r -= table[i].w || 1;
        if (r <= 0) { entry = table[i]; break; }
      }
      const lo = entry.lvl ? entry.lvl[0] : 1;
      const hi = entry.lvl ? entry.lvl[1] : lo;
      const lvl = lo + Math.floor(Math.random() * (hi - lo + 1));
      const list = entry.m.map((k) => ({ key: k, lvl: lvl }));
      this.stats.battles += 1;
      this.audio.sfx('encounter');
      this.screenFlash();
      this.state = 'battle';
      this.battle.start(list, zone, {});
    }

    setBattleMode(on) {
      this.inBattle = !!on;
      if (on) {
        this.showHint('');
        this.hideBanner();
      } else {
        this.showHint(EXPLORE_HINT);
      }
    }

    onBattleEnd(result, data) {
      this.battle.active = false;
      this.state = 'explore';
      this.world.onBattleEnd();
      if (result === 'win') this.stats.wins += 1;
      this.audio.sfx('cursor');
      if (result === 'lose') {
        this.rescue();
        return;
      }
      if (data && data.boss) {
        this.afterBoss();
        return;
      }
      this.showHint(EXPLORE_HINT);
    }

    onBossDefeated() {
      this.flags.bossDefeated = true;
      this.battle.end('win', { boss: true });
    }

    afterBoss() {
      this.state = 'dialog';
      this.say(BOSS_END, () => { this.showEnding(); });
    }

    rescue() {
      const p = this.player;
      const lost = Math.floor(p.gold / 2);
      p.gold -= lost;
      this.healFull();
      this.resetWorld();
      this.applyChests();
      this.state = 'explore';
      this.world.enter('castle_town', 20, 21, 'up');
      this.say([
        '阿尔倒下了……',
        '路过的商队把他抬回了王都。',
        '（失去了 ' + lost + ' 金币，体力完全恢复了。）',
      ]);
    }

    showEnding() {
      this.state = 'ending';
      this.showHint('');
      this.hideBanner();
      this.audio.playMusic('ending');
      this.endingStory.textContent = ENDING_STORY;
      const p = this.player;
      this.endingStats.textContent =
        p.name + '　Lv ' + p.lvl + '　·　金币 ' + p.gold +
        '\n冒险时间 ' + fmtTime(this.playtime) + '　·　战斗 ' + this.stats.battles + ' 场' +
        '\n武器 ' + p.weaponName + '　·　防具 ' + p.armorName;
      U.show(this.endingEl, true);
    }

    /* ============================================================
       NPC / ACTION
       ============================================================ */
    talkNpc(npc) {
      if (this.state !== 'explore' || !npc) return;
      let raw = npc.talk;
      if (typeof raw === 'function') raw = raw();
      if (!raw || (Array.isArray(raw) && !raw.length)) raw = ['……'];
      this.audio.sfx('ok');
      this.say(raw, () => {
        if (npc.action) this.runAct(npc.action);
      });
    }

    runAct(act) {
      if (!act) return;
      switch (act.type) {
        case 'sign':
          this.say(act.lines || ['……']);
          break;
        case 'chest':
          this.openChest(act);
          break;
        case 'shop':
          this.openShop(act.shop || 'item');
          break;
        case 'inn':
          this.inn(act.price || 8);
          break;
        case 'king':
          this.kingAction();
          break;
        case 'mom':
          this.momAction();
          break;
        case 'priest':
        case 'priest2':
          this.priestAction();
          break;
        default:
          break;
      }
    }

    openChest(act) {
      const m = this.world.map;
      const c = m.chests[act.id];
      if (!c) return;
      if (this.flags['chest_' + act.id]) return;
      this.flags['chest_' + act.id] = true;
      c.obj.spr = DQ.Art.chestOpen;
      c.obj.opened = true;
      this.audio.sfx('chest');
      const r = act.reward || {};
      const lines = ['打开了宝箱！'];
      if (r.gold) {
        this.player.gold += r.gold;
        lines.push('获得了 ' + r.gold + ' 金币。');
      }
      if (r.item) {
        const n = r.n || 1;
        this.player.items[r.item] = (this.player.items[r.item] || 0) + n;
        lines.push('获得了「' + (ITEM_INFO[r.item] ? ITEM_INFO[r.item].name : r.item) + '」×' + n + '。');
      }
      this.say(lines);
    }

    applyChests() {
      const maps = DQ.WorldData.maps;
      Object.keys(maps).forEach((id) => {
        maps[id].objects.forEach((o) => {
          if (o.kind === 'chest' && this.flags['chest_' + o.id]) {
            o.spr = DQ.Art.chestOpen;
            o.opened = true;
          }
        });
      });
    }

    kingAction() {
      const p = this.player;
      if (!this.flags.metKing) {
        this.flags.metKing = true;
        p.gold += 300;
        this.healFull();
        this.audio.sfx('save');
        this.say([
          '国王：勇敢的少年，这把铜剑就交给你了。',
          '（获得了 300 金币。体力完全恢复了。）',
          '国王：去北方洞窟，找到暗龙帝，别让封印之钥落入它手中。',
        ]);
        return;
      }
      this.choose('国王：需要我为你祈祷吗？', [
        { label: '祈祷，恢复体力' },
        { label: '告退' },
      ], (i) => {
        if (i === 0) {
          this.healFull();
          this.audio.sfx('heal');
          this.say(['国王：愿星光护佑你。', '（体力完全恢复了。）']);
        }
      });
    }

    momAction() {
      this.healFull();
      this.audio.sfx('heal');
    }

    priestAction() {
      this.choose('神官：愿光明与你同在。', [
        { label: '记录旅途（存档）' },
        { label: '祈祷，恢复体力' },
        { label: '离开' },
      ], (i) => {
        if (i === 0) {
          if (this.saveGame()) this.say(['神官：你的旅途已被记录。']);
          else this.say(['神官：……记录失败了。']);
        } else if (i === 1) {
          this.healFull();
          this.audio.sfx('heal');
          this.say(['神官：愿星光洗去你的疲惫。', '（体力完全恢复了。）']);
        }
      });
    }

    inn(price) {
      this.choose('旅店老板：住一晚 ' + price + ' 金币，要住下吗？', [
        { label: '住下（' + price + ' 金币）' },
        { label: '离开' },
      ], (i) => {
        if (i !== 0) return;
        if (this.player.gold < price) {
          this.audio.sfx('cancel');
          this.say(['旅店老板：金币不够呀，客人。']);
          return;
        }
        this.player.gold -= price;
        this.healFull();
        this.audio.sfx('save');
        this.fade(true);
        setTimeout(() => {
          this.fade(false);
          this.say(['……', '旅途的疲劳一扫而空。']);
        }, 700);
      });
    }

    /* ============================================================
       MENU
       ============================================================ */
    openMenu() {
      if (this.state !== 'explore') return;
      this.menu = { tab: 0, index: 0 };
      this.state = 'menu';
      this.audio.sfx('ok');
      this.showHint('');
      this.hideBanner();
      U.show(this.menuEl, true);
      this.renderMenu();
    }

    closeMenu() {
      U.show(this.menuEl, false);
      this.menu = null;
      this.state = 'explore';
      this.showHint(EXPLORE_HINT);
    }

    menuRows() {
      const p = this.player;
      const tab = this.menu.tab;
      const rows = [];
      if (tab === 1) {
        Object.keys(ITEM_INFO).forEach((key) => {
          const n = p.items[key] || 0;
          if (n > 0) {
            rows.push({
              key: key, kind: 'item',
              label: ITEM_INFO[key].name, sub: '×' + n,
              desc: ITEM_INFO[key].desc,
            });
          }
        });
      } else if (tab === 2) {
        p.weapons.forEach((key) => {
          const w = WEAPONS[key];
          if (!w) return;
          rows.push({
            key: key, kind: 'weapon',
            label: w.name, sub: '攻击 +' + w.atk + (p.weapon === key ? '　装备中' : ''),
            desc: w.desc,
          });
        });
        p.armors.forEach((key) => {
          const a = ARMORS[key];
          if (!a) return;
          rows.push({
            key: key, kind: 'armor',
            label: a.name, sub: '防御 +' + a.def + (p.armor === key ? '　装备中' : ''),
            desc: a.desc,
          });
        });
      } else if (tab === 3) {
        const spells = {
          mera: { name: '美拉', mp: 5, desc: '向敌人放出一团火焰。' },
          hoimi: { name: '荷伊米', mp: 4, desc: '恢复自身约 30 点 HP。' },
          skult: { name: '斯库尔托', mp: 3, desc: '战斗中提升防御力，持续数回合。' },
        };
        p.spells.forEach((key) => {
          const s = spells[key];
          if (!s) return;
          rows.push({
            key: key, kind: 'spell', label: s.name,
            sub: s.mp + ' MP', desc: s.desc,
          });
        });
      } else if (tab === 4) {
        rows.push({ key: 'save', kind: 'save', label: '记录冒险', sub: '', desc: '把当前的旅途记录在星光之中。' });
        rows.push({ key: 'title', kind: 'title', label: '回到标题', sub: '', desc: '返回标题画面（未存档的进度会丢失）。' });
        rows.push({ key: 'close', kind: 'close', label: '关闭菜单', sub: '', desc: '继续冒险。' });
      }
      return rows;
    }

    renderMenu() {
      if (!this.menu) return;
      const p = this.player;
      const m = this.menu;
      const tabs = ['状态', '道具', '装备', '咒文', '存档'];
      const rows = this.menuRows();
      if (m.index >= rows.length) m.index = Math.max(0, rows.length - 1);

      let left = '';
      if (m.tab === 0) {
        left += '<div class="status-name">' + esc(p.name) + '</div>';
        left += '<div class="status-sub">Lv ' + p.lvl + '　·　星之勇者</div>';
        left += '<div class="stat-grid">' +
          '<span class="k">HP</span><span class="v">' + p.hp + ' / ' + p.maxHp + '</span>' +
          '<span class="k">MP</span><span class="v">' + p.mp + ' / ' + p.maxMp + '</span>' +
          '<span class="k">攻击</span><span class="v">' + p.atk + '</span>' +
          '<span class="k">防御</span><span class="v">' + p.def + '</span>' +
          '<span class="k">敏捷</span><span class="v">' + p.agi + '</span>' +
          '</div>';
        left += '<div class="stat-line"></div>';
        left += '<div class="stat-grid">' +
          '<span class="k">武器</span><span class="v">' + esc(p.weaponName) + '</span>' +
          '<span class="k">防具</span><span class="v">' + esc(p.armorName) + '</span>' +
          '<span class="k">金币</span><span class="v">' + p.gold + ' G</span>' +
          '<span class="k">下一级</span><span class="v">' + Math.floor(p.exp) + ' / ' + p.next + '</span>' +
          '</div>';
        left += '<div class="menu-desc">' + this.mapName() + '　·　冒险时间 ' + fmtTime(this.playtime) + '</div>';
      } else {
        left += '<div class="menu-list">';
        if (!rows.length) {
          left += '<div class="menu-empty">什么都没有。</div>';
        } else {
          rows.forEach((r, i) => {
            left += '<div class="menu-row' + (i === m.index ? ' sel' : '') + '">' +
              '<span class="arrow">◆</span>' + esc(r.label) +
              (r.sub ? '<span class="sub">' + esc(r.sub) + '</span>' : '') +
              '</div>';
          });
        }
        left += '</div>';
        const cur = rows[m.index];
        left += '<div class="menu-desc">' + (cur ? esc(cur.desc) : '') + '</div>';
      }

      this.menuEl.innerHTML =
        '<div class="menu-tabs">' + tabs.map((t, i) =>
          '<div class="tab' + (i === m.tab ? ' on' : '') + '">' + t + '</div>'
        ).join('') + '</div>' +
        '<div class="menu-main"><div class="menu-left">' + left + '</div>' +
        '<div class="menu-right">' + (m.tab === 0 ? this.adventurePanel() : this.statusPanel()) + '</div></div>' +
        '<div class="menu-foot"><span>勇者斗恶龙 · 星之继承者</span><span>' + MENU_HINT + '</span></div>';
    }

    statusPanel() {
      const p = this.player;
      return '<div class="status-name">' + esc(p.name) + '</div>' +
        '<div class="status-sub">Lv ' + p.lvl + '　·　星之勇者</div>' +
        '<div class="stat-grid">' +
        '<span class="k">HP</span><span class="v">' + p.hp + ' / ' + p.maxHp + '</span>' +
        '<span class="k">MP</span><span class="v">' + p.mp + ' / ' + p.maxMp + '</span>' +
        '<span class="k">攻击</span><span class="v">' + p.atk + '</span>' +
        '<span class="k">防御</span><span class="v">' + p.def + '</span>' +
        '</div>' +
        '<div class="stat-line"></div>' +
        '<div class="stat-grid">' +
        '<span class="k">武器</span><span class="v">' + esc(p.weaponName) + '</span>' +
        '<span class="k">防具</span><span class="v">' + esc(p.armorName) + '</span>' +
        '<span class="k">金币</span><span class="v">' + p.gold + ' G</span>' +
        '<span class="k">经验</span><span class="v">' + Math.floor(p.exp) + ' / ' + p.next + '</span>' +
        '</div>' +
        '<div class="stat-line"></div>' +
        '<div style="color:#8f9ab4;font-size:14px;line-height:1.8">' + this.mapName() + '<br>' +
        '冒险时间 ' + fmtTime(this.playtime) + '<br>' +
        '战斗 ' + this.stats.battles + ' 场 · 胜利 ' + this.stats.wins + ' 场</div>';
    }

    adventurePanel() {
      const f = this.flags || {};
      const mapId = this.world && this.world.map ? this.world.map.id : 'village';
      const steps = [
        '离开风车村，穿过微风草原前往王都',
        '谒见国王，打听暗龙帝与星之碎片的线索',
        '穿越幽影森林，找到北方的幽影洞窟',
        '深入洞窟，击败暗龙帝，救出莉娅公主',
      ];
      let cur = 0;
      if (f.bossDefeated) cur = 4;
      else if (mapId === 'cave') cur = 2;
      else if (f.metKing) cur = 1;
      const list = steps.map((s, i) => {
        const color = i === cur ? '#f0d894' : i < cur ? '#7f8ba3' : '#5d687f';
        const mark = i < cur ? '✓' : i === cur ? '◆' : '·';
        return '<div style="font-size:15px;line-height:1.85;color:' + color + ';' +
          (i === cur ? 'text-shadow:0 0 12px rgba(232,197,106,.35);' : '') + '">' +
          '<span style="display:inline-block;width:22px;color:#c9a95e">' + mark + '</span>' + s + '</div>';
      }).join('');
      return '<div class="status-name">旅途指引</div>' +
        '<div class="status-sub">星之继承者</div>' +
        '<div style="height:10px"></div>' + list +
        '<div class="stat-line"></div>' +
        '<div style="color:#8f9ab4;font-size:13px;line-height:1.95">' +
        'Shift 奔跑　·　M 静音<br>' +
        'Enter 调查 / 对话<br>' +
        'Esc 打开菜单</div>';
    }

    mapName() {
      if (!this.world || !this.world.map) return '';
      return this.world.map.name || '';
    }

    updateMenu() {
      const I = this.input;
      const m = this.menu;
      if (!m) return;
      if (I.just('cancel')) { this.audio.sfx('cancel'); this.closeMenu(); return; }
      if (I.just('left')) {
        m.tab = (m.tab + 4) % 5;
        m.index = 0;
        this.audio.sfx('cursor');
        this.renderMenu();
      }
      if (I.just('right')) {
        m.tab = (m.tab + 1) % 5;
        m.index = 0;
        this.audio.sfx('cursor');
        this.renderMenu();
      }
      const rows = this.menuRows();
      if (I.just('up') || I.just('down')) {
        if (!rows.length) return;
        const d = I.just('up') ? -1 : 1;
        m.index = (m.index + d + rows.length) % rows.length;
        this.audio.sfx('cursor');
        this.renderMenu();
      }
      if (I.just('ok')) this.menuConfirm(rows);
    }

    menuConfirm(rows) {
      const m = this.menu;
      if (!m) return;
      if (m.tab === 0) { this.audio.sfx('cursor'); return; }
      const row = rows[m.index];
      if (!row) return;
      if (row.kind === 'item') {
        this.useItem(row.key);
      } else if (row.kind === 'weapon' || row.kind === 'armor') {
        this.equip(row.kind, row.key);
      } else if (row.kind === 'spell') {
        this.castOutside(row.key);
      } else if (row.kind === 'save') {
        if (this.saveGame()) this.toast('冒险记录已保存。');
        else this.toast('记录失败……');
      } else if (row.kind === 'title') {
        this.choose('要回到标题画面吗？未存档的进度会丢失。', [
          { label: '回到标题' }, { label: '继续冒险' },
        ], (i) => {
          if (i === 0) { this.closeMenu(); this.startTitle(); }
        });
        return;
      } else if (row.kind === 'close') {
        this.closeMenu();
        return;
      }
      if (this.state === 'menu') this.renderMenu();
    }

    useItem(key) {
      const p = this.player;
      if (!p.items[key]) return;
      if (key === 'herb') {
        if (p.hp >= p.maxHp) { this.audio.sfx('cancel'); this.toast('HP 已经满了。'); return; }
        p.hp = Math.min(p.maxHp, p.hp + 35);
        p.items[key] -= 1;
        this.audio.sfx('heal');
        this.toast('恢复了 35 点 HP。');
      } else if (key === 'magicwater') {
        if (p.mp >= p.maxMp) { this.audio.sfx('cancel'); this.toast('MP 已经满了。'); return; }
        p.mp = Math.min(p.maxMp, p.mp + 12);
        p.items[key] -= 1;
        this.audio.sfx('heal');
        this.toast('恢复了 12 点 MP。');
      } else if (key === 'wing') {
        p.items[key] -= 1;
        this.closeMenu();
        this.enterMap('village', 19, 15, 'up');
        this.toast('飞翔之翼带着你回到了风车村。');
      } else if (key === 'worldleaf') {
        this.audio.sfx('cancel');
        this.toast('世界树之叶会在战斗中自动生效。');
      }
      if (p.items[key] !== undefined && p.items[key] <= 0) delete p.items[key];
    }

    equip(kind, key) {
      const p = this.player;
      if (kind === 'weapon') {
        if (p.weapon === key) { this.audio.sfx('cancel'); return; }
        p.weapon = key;
      } else {
        if (p.armor === key) { this.audio.sfx('cancel'); return; }
        p.armor = key;
      }
      this.recalc(p);
      this.audio.sfx('ok');
      this.toast('装备了「' + (kind === 'weapon' ? WEAPONS[key].name : ARMORS[key].name) + '」。');
    }

    castOutside(key) {
      const p = this.player;
      if (key === 'hoimi') {
        if (p.mp < 4) { this.audio.sfx('cancel'); this.toast('MP 不够。'); return; }
        if (p.hp >= p.maxHp) { this.audio.sfx('cancel'); this.toast('HP 已经满了。'); return; }
        p.mp -= 4;
        p.hp = Math.min(p.maxHp, p.hp + 30);
        this.audio.sfx('heal');
        this.toast('荷伊米：恢复了 30 点 HP。');
      } else if (key === 'mera') {
        this.audio.sfx('cancel');
        this.toast('美拉只能在战斗中使用。');
      } else {
        this.audio.sfx('cancel');
        this.toast('这个咒文只能在战斗中使用。');
      }
    }

    /* ============================================================
       SHOP
       ============================================================ */
    openShop(kind) {
      if (this.state !== 'explore') return;
      this.shop = { kind: kind, mode: 'buy', index: 0 };
      this.state = 'shop';
      this.audio.sfx('ok');
      this.showHint('');
      this.hideBanner();
      U.show(this.shopEl, true);
      this.renderShop();
    }

    closeShop() {
      U.show(this.shopEl, false);
      this.shop = null;
      this.state = 'explore';
      this.showHint(EXPLORE_HINT);
    }

    shopRows() {
      const p = this.player;
      const s = this.shop;
      const rows = [];
      if (s.mode === 'buy') {
        if (s.kind === 'item') {
          SHOP_ITEMS.forEach((id) => {
            rows.push({
              key: id, type: 'item', name: ITEM_INFO[id].name,
              price: ITEM_INFO[id].price, owned: p.items[id] || 0,
              desc: ITEM_INFO[id].desc, disabled: false,
            });
          });
        } else {
          SHOP_WEAPONS.forEach((id) => {
            rows.push({
              key: id, type: 'weapon', name: WEAPONS[id].name,
              price: WEAPONS[id].price, owned: p.weapons.indexOf(id) >= 0 ? 1 : 0,
              desc: WEAPONS[id].desc + '（攻击 +' + WEAPONS[id].atk + '）',
              disabled: p.weapons.indexOf(id) >= 0,
            });
          });
          SHOP_ARMORS.forEach((id) => {
            rows.push({
              key: id, type: 'armor', name: ARMORS[id].name,
              price: ARMORS[id].price, owned: p.armors.indexOf(id) >= 0 ? 1 : 0,
              desc: ARMORS[id].desc + '（防御 +' + ARMORS[id].def + '）',
              disabled: p.armors.indexOf(id) >= 0,
            });
          });
        }
      } else {
        Object.keys(ITEM_INFO).forEach((id) => {
          const n = p.items[id] || 0;
          if (n > 0) {
            rows.push({
              key: id, type: 'item', name: ITEM_INFO[id].name,
              price: Math.max(1, Math.floor(ITEM_INFO[id].price / 2)), owned: n,
              desc: ITEM_INFO[id].desc, disabled: false,
            });
          }
        });
        p.weapons.forEach((id) => {
          if (id === p.weapon) return;
          rows.push({
            key: id, type: 'weapon', name: WEAPONS[id].name,
            price: Math.max(1, Math.floor(WEAPONS[id].price / 2)), owned: 1,
            desc: WEAPONS[id].desc, disabled: false,
          });
        });
        p.armors.forEach((id) => {
          if (id === p.armor) return;
          rows.push({
            key: id, type: 'armor', name: ARMORS[id].name,
            price: Math.max(1, Math.floor(ARMORS[id].price / 2)), owned: 1,
            desc: ARMORS[id].desc, disabled: false,
          });
        });
      }
      return rows;
    }

    renderShop() {
      if (!this.shop) return;
      const s = this.shop;
      const rows = this.shopRows();
      if (s.index >= rows.length) s.index = Math.max(0, rows.length - 1);
      const isBuy = s.mode === 'buy';
      const title = s.kind === 'item' ? '月见堂 · 道具屋' : '铁砧 · 武具店';
      const cur = rows[s.index];
      let list = '';
      if (!rows.length) {
        list = '<div class="menu-empty">没有可以' + (isBuy ? '购买' : '出售') + '的东西。</div>';
      } else {
        rows.forEach((r, i) => {
          list += '<div class="shop-row' + (i === s.index ? ' sel' : '') + (r.disabled ? ' disabled' : '') + '">' +
            '<span class="arrow">◆</span>' +
            '<span>' + esc(r.name) + (r.owned ? '<span class="owned">　持有 ' + r.owned + '</span>' : '') + '</span>' +
            '<span class="price">' + r.price + ' G</span></div>';
        });
      }
      this.shopEl.innerHTML =
        '<div class="shop-head"><h3>' + title + '</h3><div class="shop-gold">所持金 ' + this.player.gold + ' G</div></div>' +
        '<div class="shop-sub">' + (isBuy ? '购买' : '出售') + '　·　←→ 切换买卖　↑↓ 选择　Enter 成交　Esc 离开</div>' +
        '<div class="shop-list">' + list + '</div>' +
        '<div class="shop-desc">' + (cur ? esc(cur.desc) : '') + '</div>' +
        '<div class="shop-foot"><span>' + (isBuy ? '买下' : '卖出') + '：' + (cur ? cur.price + ' G' : '—') + '</span><span>拥有 ' + this.player.gold + ' G</span></div>';
    }

    updateShop() {
      const I = this.input;
      const s = this.shop;
      if (!s) return;
      if (I.just('cancel')) { this.audio.sfx('cancel'); this.closeShop(); return; }
      if (I.just('left') || I.just('right')) {
        s.mode = s.mode === 'buy' ? 'sell' : 'buy';
        s.index = 0;
        this.audio.sfx('cursor');
        this.renderShop();
        return;
      }
      const rows = this.shopRows();
      if (I.just('up') || I.just('down')) {
        if (!rows.length) return;
        const d = I.just('up') ? -1 : 1;
        s.index = (s.index + d + rows.length) % rows.length;
        this.audio.sfx('cursor');
        this.renderShop();
        return;
      }
      if (I.just('ok')) {
        const row = rows[s.index];
        if (!row) return;
        if (row.disabled) { this.audio.sfx('cancel'); return; }
        if (s.mode === 'buy') this.buy(row);
        else this.sell(row);
      }
    }

    buy(row) {
      const p = this.player;
      if (p.gold < row.price) {
        this.audio.sfx('cancel');
        this.toast('金币不够。');
        return;
      }
      p.gold -= row.price;
      if (row.type === 'item') p.items[row.key] = (p.items[row.key] || 0) + 1;
      else if (row.type === 'weapon') p.weapons.push(row.key);
      else p.armors.push(row.key);
      this.audio.sfx('coin');
      this.toast('买下了「' + row.name + '」。');
      this.renderShop();
    }

    sell(row) {
      const p = this.player;
      if (row.type === 'item') {
        if (!p.items[row.key]) return;
        p.items[row.key] -= 1;
        if (p.items[row.key] <= 0) delete p.items[row.key];
      } else if (row.type === 'weapon') {
        const i = p.weapons.indexOf(row.key);
        if (i < 0) return;
        p.weapons.splice(i, 1);
      } else {
        const i = p.armors.indexOf(row.key);
        if (i < 0) return;
        p.armors.splice(i, 1);
      }
      p.gold += row.price;
      this.audio.sfx('coin');
      this.toast('卖出了「' + row.name + '」，获得 ' + row.price + ' G。');
      this.renderShop();
    }

    /* ============================================================
       SAVE / LOAD
       ============================================================ */
    saveGame() {
      if (!this.world || !this.world.map) return false;
      const p = this.player;
      const data = {
        v: 1,
        player: {
          name: p.name, lvl: p.lvl, exp: p.exp, next: p.next,
          hp: p.hp, maxHp: p.maxHp, mp: p.mp, maxMp: p.maxMp,
          baseAtk: p.baseAtk, baseDef: p.baseDef, agi: p.agi,
          gold: p.gold, items: p.items, spells: p.spells,
          weapons: p.weapons, armors: p.armors,
          weapon: p.weapon, armor: p.armor,
        },
        flags: this.flags,
        map: this.world.map.id,
        tx: this.world.player.tx,
        ty: this.world.player.ty,
        dir: this.world.player.dir,
        playtime: this.playtime,
        stats: this.stats,
      };
      const ok = U.store.set(SAVE_KEY, JSON.stringify(data));
      if (ok) {
        this.audio.sfx('save');
        this.toast('冒险记录已保存。');
      }
      return ok;
    }

    loadGame() {
      const raw = U.store.get(SAVE_KEY);
      if (!raw) return false;
      let d;
      try { d = JSON.parse(raw); } catch (e) { return false; }
      if (!d || !d.player) return false;
      const base = this.newPlayer();
      const p = Object.assign(base, d.player);
      p.items = Object.assign({}, d.player.items || {});
      p.spells = (d.player.spells || ['mera']).slice();
      p.weapons = (d.player.weapons || ['copper']).slice();
      p.armors = (d.player.armors || ['cloth']).slice();
      this.player = p;
      this.recalc(p);
      this.flags = d.flags || {};
      this.playtime = d.playtime || 0;
      this.stats = d.stats || { battles: 0, wins: 0 };
      this.resetWorld();
      U.show(this.titleEl, false);
      this.state = 'explore';
      this.world.enter(d.map || 'village', d.tx || 19, d.ty || 15, d.dir || 'up');
      this.applyChests();
      this.audio.sfx('ok');
      this.toast('读取了冒险记录。');
      return true;
    }

    /* ============================================================
       HUD HELPERS
       ============================================================ */
    showHint(text) {
      if (!text) {
        this.hintEl.textContent = '';
        this.hintEl.style.display = 'none';
      } else {
        this.hintEl.style.display = '';
        this.hintEl.textContent = text;
      }
    }

    banner(name) {
      this.locationEl.textContent = name;
      this.locationEl.classList.add('show');
      this.bannerTimer = 2.2;
    }

    hideBanner() {
      this.locationEl.classList.remove('show');
      this.bannerTimer = 0;
    }

    toast(text) {
      this.toastEl.classList.remove('hidden');
      this.toastEl.textContent = text;
      this.toastEl.classList.add('show');
      this.toastTimer = 1.9;
    }

    fade(on) {
      this.fadeEl.classList.toggle('on', !!on);
    }

    screenFlash() {
      this.flashEl.style.transition = 'opacity .18s ease';
      this.flashEl.style.opacity = '0.9';
      setTimeout(() => { this.flashEl.style.opacity = '0'; }, 70);
    }

    sfx(name) {
      this.audio.sfx(name);
    }
  }

  DQ.Game = Game;

  window.addEventListener('load', () => {
    const canvas = U.el('screen');
    const game = new Game(canvas);
    DQ.game = game;
    window.__DQ__ = game;
    game.boot();
    window.__dqReady = true;
  });
})();
