/* Walk into shop / inn / church doors, open a chest, talk to an NPC. */
const fs = require('fs');
const http = require('http');
const PORT = 9222;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
function get(path) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port: PORT, path }, (res) => {
      let d = ''; res.on('data', c => d += c); res.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { reject(e); } });
    }).on('error', reject);
  });
}
(async () => {
  const list = await get('/json/list'); const page = list.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pend = new Map(); const errors = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.j(new Error(m.error.message)) : p.r(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') { const d = m.params.exceptionDetails; errors.push((d.exception && d.exception.description) || d.text); }
    else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('LOG: ' + m.params.entry.text);
  };
  const send = (method, params) => new Promise((r, j) => { const i = ++id; pend.set(i, { r, j }); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return { err: (r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text }; return r.result.value; };
  const key = async (code, k, vk, wait) => { await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code, key: k, windowsVirtualKeyCode: vk }); await sleep(20); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k, windowsVirtualKeyCode: vk }); await sleep(wait || 600); };
  const info = () => ev('({state:DQ.game.state,map:DQ.game.world.map&&DQ.game.world.map.id,x:DQ.game.world.player.tx,y:DQ.game.world.player.ty})');
  await send('Page.navigate', { url: 'http://127.0.0.1:8899/index.html?doors=' + Date.now() });
  await sleep(3200);
  await ev('DQ.game.newGame()');
  for (let i = 0; i < 13; i++) await key('Enter', 'Enter', 13, 150);
  await sleep(400);
  // village item shop door (12,9)
  await ev('DQ.game.world.enter("village",12,10,"up")');
  await sleep(250); await key('ArrowUp', 'ArrowUp', 38, 900);
  console.log('SHOP DOOR', await info());
  // exit shop
  await ev('DQ.game.world.enter("shop_item",20,18,"down")');
  await sleep(250); await key('ArrowDown', 'ArrowDown', 40, 900);
  console.log('SHOP EXIT', await info());
  // castle town weapon shop door (31,14)
  await ev('DQ.game.world.enter("castle_town",31,15,"up")');
  await sleep(250); await key('ArrowUp', 'ArrowUp', 38, 900);
  console.log('WEAPON DOOR', await info());
  // church door (35,20)
  await ev('DQ.game.world.enter("castle_town",35,21,"up")');
  await sleep(250); await key('ArrowUp', 'ArrowUp', 38, 900);
  console.log('CHURCH DOOR', await info());
  // village inn door (27,9)
  await ev('DQ.game.world.enter("village",27,10,"up")');
  await sleep(250); await key('ArrowUp', 'ArrowUp', 38, 900);
  console.log('INN DOOR', await info());
  // field chest at 34,16, stand below facing up
  await ev('DQ.game.world.enter("field",34,17,"up")');
  await sleep(250); await key('Enter', 'Enter', 13, 700);
  console.log('CHEST', await info(), await ev('JSON.stringify(DQ.game.flags)'));
  for (let i = 0; i < 3; i++) if ((await ev('DQ.game.state')) === 'dialog') await key('Enter', 'Enter', 13, 300);
  // merchant at 18,17, stand at 18,18 facing up
  await ev('DQ.game.world.enter("field",18,18,"up")');
  await sleep(250); await key('Enter', 'Enter', 13, 800);
  console.log('NPC', await info(), await ev("document.querySelector('#dialog .dlg-text').textContent"));
  console.log('ERRORS', JSON.stringify(errors.filter(e => !/404/.test(e)).slice(0, 6), null, 1));
  ws.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
