/* Systems test: king, priest/save, inn, shop/equip, boss trigger & ending. */
const fs = require('fs');
const http = require('http');
const PORT = 9222;
const OUT = 'shots5';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function get(path) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port: PORT, path }, (res) => {
      let d = ''; res.on('data', c => d += c); res.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { reject(e); } });
    }).on('error', reject);
  });
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const list = await get('/json/list');
  const page = list.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pend = new Map(); const errors = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails; errors.push((d.exception && d.exception.description) || d.text);
    } else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
      errors.push('LOG: ' + m.params.entry.text);
    }
  };
  const send = (method, params) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://127.0.0.1:8899/index.html?sys=' + Date.now() });
  await sleep(3300);

  async function ev(expression) {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) return { __err: r.exceptionDetails.text };
    return r.result.value;
  }
  async function shot(name) {
    const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
    fs.writeFileSync(OUT + '/' + name + '.png', Buffer.from(r.data, 'base64'));
  }
  async function key(code, k, vk) {
    await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code, key: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    await sleep(40);
    await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    await sleep(110);
  }
  async function ok(n) { for (let i = 0; i < (n || 1); i++) { await key('Enter', 'Enter', 13); await sleep(260); } }
  async function state() { return ev('DQ.game.state'); }

  await ev('DQ.game.newGame()');
  await ok(13); await sleep(600);
  console.log('NEW', await ev('DQ.game.state + "|" + DQ.game.world.map.id'));

  // ---- king ----
  await ev("DQ.game.enterMap('castle',20,18,'up')"); await sleep(600);
  await ev("DQ.game.runAct({type:'king'})"); await sleep(300);
  await shot('01_king');
  await ok(6); await sleep(200);
  console.log('KING', await ev('DQ.game.flags.metKing + "|" + DQ.game.player.gold + "|" + DQ.game.state'));

  // ---- priest save ----
  await ev("DQ.game.runAct({type:'priest'})"); await sleep(250);
  await ok(1); await sleep(300); await ok(2);
  console.log('PRIEST', await ev('DQ.game.state + "|" + !!localStorage.getItem("dq_star_save_v1")'));

  // ---- inn ----
  await ev("DQ.game.enterMap('inn_town',20,18,'up')"); await sleep(500);
  await ev("DQ.game.player.hp=5; DQ.game.runAct({type:'inn',price:10})"); await sleep(250);
  await ok(1); await sleep(1200); await ok(2);
  console.log('INN', await ev('DQ.game.player.hp + "/" + DQ.game.player.maxHp + "|" + DQ.game.player.gold + "|" + DQ.game.state'));
  await shot('02_inn');

  // ---- shop weapon buy ----
  await ev("DQ.game.enterMap('shop_weapon',20,18,'up')"); await sleep(500);
  await ev("DQ.game.openShop('weapon')"); await sleep(300);
  await ev("DQ.game.player.gold=999");
  await key('ArrowDown', 'ArrowDown', 40); await sleep(120); await ok(1); await sleep(300);
  console.log('BUY', await ev('DQ.game.player.gold + "|" + DQ.game.player.weapons.join(",")'));
  await shot('03_shop_weapon');
  await key('Escape', 'Escape', 27); await sleep(300);

  // ---- equip iron ----
  await ev('DQ.game.openMenu()'); await sleep(200);
  await key('ArrowRight', 'ArrowRight', 39); await key('ArrowRight', 'ArrowRight', 39); await sleep(250);
  await key('ArrowDown', 'ArrowDown', 40); await sleep(200);
  await ok(1); await sleep(300);
  console.log('EQUIP', await ev('DQ.game.player.weapon + "|" + DQ.game.player.atk + "|" + DQ.game.player.weaponName'));
  await shot('04_equip');
  await key('Escape', 'Escape', 27); await sleep(250);

  // ---- boss trigger ----
  await ev("DQ.game.enterMap('cave',20,19,'up')"); await sleep(600);
  await ev("DQ.game.onTrigger('dragon')"); await sleep(300);
  console.log('TRIGGER', await ev('DQ.game.state'));
  await ok(8); await sleep(400);
  console.log('BOSS_START', await ev('DQ.game.state + "|" + (DQ.game.battle && DQ.game.battle.phase)'));
  await ev('DQ.game.player.hp=200; DQ.game.player.maxHp=200; DQ.game.battle.enemies[0].hp=1;');
  await ev('DQ.game.battle.doAttack(DQ.game.battle.enemies[0])');
  await sleep(1800);
  console.log('BOSS_END', await ev('DQ.game.state + "|" + DQ.game.flags.bossDefeated + "|" + (DQ.game.battle && DQ.game.battle.phase)'));
  await shot('05_boss_win');
  await ok(10); await sleep(600);
  console.log('ENDING', await ev('DQ.game.state + "|" + document.getElementById("ending").className'));
  await shot('06_ending');

  // ---- save load via title? ----
  console.log('ERRORS', JSON.stringify(errors, null, 1));
  ws.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
