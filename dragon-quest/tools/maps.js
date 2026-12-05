/* Map gallery + NPC dialog + save/load checks. */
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
  async function ev(expression) { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return { err: r.exceptionDetails.text }; return r.result.value; }
  async function shot(name) { const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true }); fs.writeFileSync('shots8/' + name + '.png', Buffer.from(r.data, 'base64')); }
  async function key(code, k, vk, wait) { await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code, key: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk }); await sleep(35); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk }); await sleep(wait || 220); }
  fs.mkdirSync('shots8', { recursive: true });
  await send('Page.navigate', { url: 'http://127.0.0.1:8899/index.html?maps=' + Date.now() });
  await sleep(3300);
  await ev('DQ.game.newGame()');
  for (let i = 0; i < 13; i++) await key('Enter', 'Enter', 13, 200);
  await sleep(700);
  const maps = ['village', 'field', 'forest', 'cave', 'castle_town', 'castle', 'shop_item', 'inn', 'church'];
  for (const m of maps) {
    await ev(`DQ.game.enterMap('${m}', ...(DQ.WorldData.maps['${m}'].spawn.x !== undefined ? [DQ.WorldData.maps['${m}'].spawn.x, DQ.WorldData.maps['${m}'].spawn.y, DQ.WorldData.maps['${m}'].spawn.dir] : []))`);
    await sleep(1100);
    await shot(m);
  }
  console.log('MAPS_DONE');
  // NPC dialog: field merchant
  await ev("DQ.game.enterMap('field',18,17,'down')"); await sleep(900);
  console.log('NPC', await ev("JSON.stringify(DQ.game.world.map.npcs.map(n=>n.kind+':'+n.name))"));
  await ev("DQ.game.talkNpc(DQ.game.world.map.npcs.find(n=>n.kind==='merchant'))");
  await sleep(300);
  await key('Enter', 'Enter', 13, 500);
  await shot('dialog');
  console.log('DIALOG', await ev('DQ.game.state + "|" + (document.getElementById("dlgText").textContent)'));
  // advance until closed
  for (let i = 0; i < 8; i++) await key('Enter', 'Enter', 13, 250);
  // save then reload and continue
  await ev("DQ.game.saveGame(); DQ.game.startTitle();");
  await sleep(300);
  const hasSave = await ev("!!DQ.U.store.get('dq_star_save_v1',null)") === false ? await ev("!!localStorage.getItem('dq_star_save_v1')") : true;
  await ev("DQ.game.loadGame();");
  await sleep(1200);
  console.log('SAVE', JSON.stringify(hasSave), await ev("DQ.game.world.map.id+':'+DQ.game.world.player.tx+','+DQ.game.world.player.ty+' lv'+DQ.game.player.lvl"));
  await shot('loaded');
  console.log('ERRORS', JSON.stringify(errors, null, 1));
  ws.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
