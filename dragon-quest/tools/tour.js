/* Visual tour + interaction checks. */
const fs = require('fs');
const http = require('http');
const PORT = 9222;
const OUT = 'shots6';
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
    } else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('LOG: ' + m.params.entry.text);
  };
  const send = (method, params) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://127.0.0.1:8899/index.html?tour=' + Date.now() });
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

  await ev("DQ.game.newGame()");
  await sleep(400);
  await ev("DQ.game.world.enter('village',19,15,'up'); DQ.game.state='explore'; DQ.game.banner('风车村');");
  await sleep(600);
  await shot('01_village');
  console.log('VILLAGE', await ev('DQ.game.world.map.id'));

  for (const m of [['forest', 38, 12, 'left'], ['cave', 20, 19, 'up'], ['inn', 20, 18, 'up'], ['shop_item', 20, 18, 'up'], ['church', 20, 18, 'up'], ['hero_home', 20, 18, 'up']]) {
    await ev("DQ.game.enterMap(" + JSON.stringify(m[0]) + "," + m[1] + "," + m[2] + "," + JSON.stringify(m[3]) + ")");
    await sleep(750);
    await shot('02_' + m[0]);
    console.log('MAP', m[0], await ev('DQ.game.world.player.tx + "," + DQ.game.world.player.ty'));
  }

  // NPC dialog
  await ev("DQ.game.enterMap('village',18,9,'up'); DQ.game.talkNpc(DQ.game.world.map.npcs.find(n=>n.kind==='elder'))");
  await sleep(700);
  await shot('03_dialog');
  console.log('DIALOG', await ev('DQ.game.state + "|" + (DQ.game.dlg ? DQ.game.dlg.lines[DQ.game.dlg.i] : "")'));

  // chest
  await ev("DQ.game.enterMap('hero_home',20,18,'up')"); await sleep(500);
  await ev("const c=DQ.game.world.map.chests['home_chest']; DQ.game.openChest({id:'home_chest',reward:c.reward})");
  await sleep(400);
  console.log('CHEST', await ev('DQ.game.flags.chest_home_chest + "|" + DQ.game.world.map.chests.home_chest.obj.hidden + "|" + (DQ.game.player.items.herb||0)'));
  await shot('04_chest');

  // inn after decor
  await ev("DQ.game.enterMap('inn',20,18,'up')"); await sleep(600);
  await shot('05_inn');
  console.log('ERRORS', JSON.stringify(errors, null, 1));
  ws.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
