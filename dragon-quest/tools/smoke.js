/* Fresh-user smoke: no save, title continue disabled, new game reaches village. */
const fs = require('fs');
const path = require('path');
const http = require('http');
const PORT = 9222;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
function get(p) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port: PORT, path: p }, (res) => {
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
  const key = async (code, k, vk, wait) => { await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code, key: k, windowsVirtualKeyCode: vk }); await sleep(20); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k, windowsVirtualKeyCode: vk }); await sleep(wait || 400); };
  const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, '..', 'screenshots', name), Buffer.from(r.data, 'base64')); };
  await send('Page.navigate', { url: 'http://127.0.0.1:8899/index.html?smoke=' + Date.now() });
  await sleep(3000);
  await ev('localStorage.clear(); location.reload()');
  await sleep(3200);
  console.log('FRESH TITLE', await ev('({state:DQ.game.state,cont:document.querySelector("button[data-act=continue]").disabled,cls:document.querySelector("button[data-act=continue]").className,save:localStorage.getItem("dq_star_save_v1")})'));
  await shot('00_title_new.png');
  await key('Enter', 'Enter', 13, 900);
  for (let i = 0; i < 13; i++) await key('Enter', 'Enter', 13, 150);
  await sleep(500);
  console.log('NEW GAME', await ev('({state:DQ.game.state,map:DQ.game.world.map.id,x:DQ.game.world.player.tx,y:DQ.game.world.player.ty,gold:DQ.game.player.gold})'));
  await shot('00_village_new.png');
  console.log('ERRORS', JSON.stringify(errors.filter(e => !/404/.test(e)).slice(0, 6), null, 1));
  ws.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
