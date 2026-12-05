/* Final gallery: title, village, castle town, battle command. */
const fs = require('fs');
const path = require('path');
const http = require('http');
const PORT = 9222;
const OUT = path.join(__dirname, '..', 'screenshots');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
function get(p) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port: PORT, path: p }, (res) => {
      let d = ''; res.on('data', c => d += c); res.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { reject(e); } });
    }).on('error', reject);
  });
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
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
  const key = (code, k, vk, wait) => send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code, key: k, windowsVirtualKeyCode: vk }).then(() => sleep(20)).then(() => send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k, windowsVirtualKeyCode: vk })).then(() => sleep(wait || 400));
  const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name), Buffer.from(r.data, 'base64')); console.log('shot', name); };
  await send('Page.navigate', { url: 'http://127.0.0.1:8899/index.html?gallery=' + Date.now() });
  await sleep(3200);
  await shot('01_title.png');
  await ev('DQ.game.newGame()');
  for (let i = 0; i < 13; i++) await key('Enter', 'Enter', 13, 150);
  await sleep(450);
  await shot('02_village.png');
  await ev('DQ.game.enterMap("castle_town",20,21,"up")');
  await sleep(500);
  await shot('03_castle_town.png');
  await ev('DQ.game.enterMap("forest",38,12,"left")');
  await sleep(450);
  await shot('04_forest.png');
  await ev('DQ.game.enterMap("cave",20,19,"up")');
  await sleep(450);
  await shot('05_cave.png');
  await ev('DQ.game.startEncounter([{m:["slime"],w:1,lvl:[1,1]},{m:["redslime"],w:1,lvl:[1,1]}],"field")');
  await sleep(900);
  for (let i = 0; i < 4; i++) { await key('Enter', 'Enter', 13, 450); if ((await ev('DQ.game.battle.phase')) === 'command') break; }
  await sleep(500);
  await shot('06_battle.png');
  console.log('STATE', await ev('({state:DQ.game.state,phase:DQ.game.battle.phase})'));
  console.log('ERRORS', JSON.stringify(errors.filter(e => !/404/.test(e)).slice(0, 6), null, 1));
  ws.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
