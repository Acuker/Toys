/* End-to-end: cave trigger -> dialogue -> boss battle -> ending. */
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
  const key = async (code, k, vk, wait) => { await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code, key: k, windowsVirtualKeyCode: vk }); await sleep(20); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k, windowsVirtualKeyCode: vk }); await sleep(wait || 350); };
  const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, '..', 'screenshots', name), Buffer.from(r.data, 'base64')); };
  await send('Page.navigate', { url: 'http://127.0.0.1:8899/index.html?boss=' + Date.now() });
  await sleep(3200);
  await ev('DQ.game.newGame()');
  for (let i = 0; i < 13; i++) await key('Enter', 'Enter', 13, 140);
  await sleep(400);
  await ev('(()=>{const p=DQ.game.player;p.lvl=12;p.maxHp=999;p.maxMp=99;p.baseAtk=80;p.baseDef=40;DQ.game.recalc(p);p.hp=999;p.mp=99;p.spells=["mera","hoimi","skult"];})()');
  await ev('DQ.game.world.enter("cave",20,11,"up")');
  await sleep(300);
  await key('ArrowUp', 'ArrowUp', 38, 500);
  console.log('TRIGGER', await ev('({state:DQ.game.state,lines:DQ.game.dialog&&DQ.game.dialog.list.length})'));
  for (let i = 0; i < 6; i++) {
    if ((await ev('DQ.game.state')) === 'battle') break;
    await key('Enter', 'Enter', 13, 500);
  }
  console.log('BATTLE START', await ev('({state:DQ.game.state,phase:DQ.game.battle.phase,enemy:DQ.game.battle.enemies[0]&&DQ.game.battle.enemies[0].name,hp:DQ.game.battle.enemies[0]&&DQ.game.battle.enemies[0].hp})'));
  for (let i = 0; i < 40; i++) {
    const s = await ev('({state:DQ.game.state,phase:DQ.game.battle.phase,hp:DQ.game.battle.enemies[0]&&DQ.game.battle.enemies[0].hp})');
    if (s.state === 'ending' || s.state === 'explore') { console.log('DONE', s); break; }
    if (s.state === 'dialog') { await key('Enter', 'Enter', 13, 400); continue; }
    if (s.phase === 'command') { await key('Enter', 'Enter', 13, 300); await key('Enter', 'Enter', 13, 1200); }
    else if (s.phase === 'target') { await key('Enter', 'Enter', 13, 1200); }
    else { await key('Enter', 'Enter', 13, 700); }
  }
  console.log('FINAL', await ev('({state:DQ.game.state,flags:DQ.game.flags,phase:DQ.game.battle.phase})'));
  await sleep(600); await shot('07_ending.png');
  console.log('ENDING UI', await ev('({title:document.querySelector("#ending .ending-title")&&document.querySelector("#ending .ending-title").textContent,stats:document.querySelector("#ending .ending-stats")&&document.querySelector("#ending .ending-stats").innerText})'));
  console.log('ERRORS', JSON.stringify(errors.filter(e => !/404/.test(e)).slice(0, 6), null, 1));
  ws.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
