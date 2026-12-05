/* Walk-to-warp + NPC talk test. */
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
  await send('Page.navigate', { url: 'http://127.0.0.1:8899/index.html?walk=' + Date.now() });
  await sleep(3300);
  async function ev(expression) { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return { err: r.exceptionDetails.text }; return r.result.value; }
  async function shot(name) { const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true }); fs.writeFileSync('shots7/' + name + '.png', Buffer.from(r.data, 'base64')); }
  async function key(code, k, vk, wait) { await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code, key: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk }); await sleep(35); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk }); await sleep(wait || 260); }
  fs.mkdirSync('shots7', { recursive: true });
  await ev('DQ.game.newGame()');
  for (let i = 0; i < 13; i++) await key('Enter', 'Enter', 13, 230);
  await sleep(800);
  console.log('START', await ev('DQ.game.state + "|" + DQ.game.world.map.id + "|" + DQ.game.world.player.tx + "," + DQ.game.world.player.ty'));
  for (let i = 0; i < 10; i++) await key('ArrowDown', 'ArrowDown', 40, 340);
  await sleep(900);
  console.log('AFTER_WALK_DOWN', await ev('DQ.game.world.map.id + "|" + DQ.game.world.player.tx + "," + DQ.game.world.player.ty + "|" + DQ.game.state'));
  await shot('01_field');
  for (let i = 0; i < 3; i++) await key('ArrowUp', 'ArrowUp', 38, 340);
  await key('Enter', 'Enter', 13, 300);
  console.log('AFTER_WALK_UP', await ev('DQ.game.world.map.id + "|" + DQ.game.world.player.tx + "," + DQ.game.world.player.ty'));
  console.log('ERRORS', JSON.stringify(errors, null, 1));
  ws.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
