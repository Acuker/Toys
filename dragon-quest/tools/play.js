/* End-to-end gameplay probe: shop, battle, level-up, save/load, maps, boss, ending. */
const fs = require('fs');
const http = require('http');
const PORT = 9222;
const OUT = 'shots4';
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
      const d = m.params.exceptionDetails;
      errors.push((d.exception && d.exception.description) || d.text);
    } else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
      errors.push('LOG: ' + m.params.entry.text);
    }
  };
  const send = (method, params) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://127.0.0.1:8899/index.html?play=' + Date.now() });
  await sleep(3400);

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
  async function ok(n) { for (let i = 0; i < (n || 1); i++) { await key('Enter', 'Enter', 13); await sleep(250); } }

  console.log('BOOT', await ev('DQ.game && DQ.game.state'));
  await ok(1);           // title -> new game
  await ok(13);          // opening dialog
  await sleep(700);
  console.log('START', await ev('DQ.game.state + "|" + DQ.game.world.map.id + "|" + DQ.game.world.player.tx + "," + DQ.game.world.player.ty'));

  // ---------- shop ----------
  await ev("DQ.game.openShop('item')");
  await sleep(250);
  const before = await ev('({g:DQ.game.player.gold,h:DQ.game.player.items.herb||0})');
  await ok(1);
  await sleep(250);
  const after = await ev('({g:DQ.game.player.gold,h:DQ.game.player.items.herb||0,state:DQ.game.state})');
  console.log('SHOP buy', JSON.stringify(before), '->', JSON.stringify(after));
  await shot('01_shop');
  await key('Escape', 'Escape', 27); await sleep(250);

  // ---------- battle ----------
  await ev("DQ.game.state='explore'; DQ.game.world.player.hp=DQ.game.world.player.maxHp; DQ.game.startEncounter([{m:['slime'],w:1,lvl:[1,1]}],'field')");
  await sleep(700);
  await ok(2);
  await sleep(300);
  console.log('B1', await ev('DQ.game.battle.phase'));
  await shot('02_battle_cmd');
  await ok(1); // attack -> target
  await sleep(250);
  await ok(1); // choose target
  await sleep(2600);
  console.log('B2', await ev('DQ.game.state + "|" + (DQ.game.battle&&DQ.game.battle.phase) + "|" + (DQ.game.battle&&DQ.game.battle.enemies.map(e=>e.hp).join(","))'));
  await shot('03_battle_hit');
  for (let i = 0; i < 8; i++) {
    const st = await ev('DQ.game.state');
    if (st !== 'battle') break;
    const ph = await ev('DQ.game.battle.phase');
    if (ph === 'command') { await ok(1); await sleep(200); await ok(1); }
    else { await ok(1); }
    await sleep(1800);
  }
  console.log('B_END', await ev('DQ.game.state + "|" + DQ.game.player.lvl + "|" + DQ.game.player.exp + "|" + DQ.game.player.gold'));
  await shot('04_after_battle');

  // ---------- level up ----------
  await ev('DQ.game.player.exp=17; DQ.game.player.next=18; DQ.game.player.hp=20;');
  await ev("DQ.game.state='explore'; DQ.game.startEncounter([{m:['slime'],w:1,lvl:[1,1]}],'field')");
  await sleep(600); await ok(2); await sleep(200); await ok(1); await sleep(200); await ok(1);
  await sleep(2600);
  for (let i = 0; i < 8; i++) {
    const st = await ev('DQ.game.state'); if (st !== 'battle') break;
    const ph = await ev('DQ.game.battle.phase');
    if (ph === 'command') { await ok(1); await sleep(150); await ok(1); } else await ok(1);
    await sleep(1600);
  }
  console.log('LEVEL', await ev('DQ.game.player.lvl + "|" + DQ.game.player.maxHp + "|" + DQ.game.player.exp'));

  // ---------- save / load ----------
  await ev("DQ.game.state='explore'; DQ.game.saveGame()");
  const sv = await ev('({map:DQ.game.world.map.id,tx:DQ.game.world.player.tx,hp:DQ.game.player.hp,lvl:DQ.game.player.lvl})');
  await ev('DQ.game.player.hp=1; DQ.game.world.player.tx=2; DQ.game.world.player.ty=2;');
  await ev('DQ.game.loadGame()');
  await sleep(300);
  console.log('SAVE/LOAD', JSON.stringify(sv), '->', await ev('({map:DQ.game.world.map.id,tx:DQ.game.world.player.tx,hp:DQ.game.player.hp})'));

  // ---------- map tour ----------
  const maps = [['castle_town', 20, 21, 'up'], ['castle', 20, 18, 'up'], ['village', 19, 15, 'up'], ['field', 19, 16, 'down'], ['forest', 38, 12, 'left'], ['cave', 20, 19, 'up']];
  for (const m of maps) {
    await ev("DQ.game.state='explore'; DQ.game.enterMap(" + JSON.stringify(m[0]) + "," + m[1] + "," + m[2] + "," + JSON.stringify(m[3]) + ")");
    await sleep(700);
    await shot('05_' + m[0]);
    console.log('MAP', m[0], await ev('DQ.game.world.map.id + "|" + DQ.game.world.player.tx + "," + DQ.game.world.player.ty'));
  }

  // ---------- boss + ending ----------
  await ev("DQ.game.enterMap('cave',20,19,'up')");
  await sleep(600);
  await ev('DQ.game.state="explore"; DQ.game.startBoss()');
  await sleep(700);
  await ok(2); await sleep(200); await ok(2); await sleep(200);
  await ev('DQ.game.battle.enemies[0].hp=1;');
  await ok(1); await sleep(200); await ok(1);
  await sleep(4000);
  console.log('BOSS', await ev('DQ.game.state + "|" + (DQ.game.flags.bossDefeated) + "|" + (DQ.game.battle&&DQ.game.battle.phase)'));
  await shot('06_boss');
  await ok(6); await sleep(400);
  await shot('07_ending');
  console.log('ENDING', await ev('DQ.game.state + "|" + document.getElementById("ending").className'));

  console.log('ERRORS', JSON.stringify(errors, null, 1));
  ws.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
