/* Walk through every map connection + boss trigger. */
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
  const key = async (code, k, vk, wait) => { await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code, key: k, windowsVirtualKeyCode: vk }); await sleep(20); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k, windowsVirtualKeyCode: vk }); await sleep(wait || 380); };
  const info = () => ev('({state:DQ.game.state,map:DQ.game.world.map&&DQ.game.world.map.id,x:DQ.game.world.player.tx,y:DQ.game.world.player.ty})');
  await send('Page.navigate', { url: 'http://127.0.0.1:8899/index.html?route=' + Date.now() });
  await sleep(3200);
  await ev('DQ.game.newGame()');
  for (let i = 0; i < 13; i++) await key('Enter', 'Enter', 13, 160);
  await sleep(500);
  console.log('START', await info());
  // field -> forest (west edge)
  await ev('DQ.game.world.enter("field",1,12,"left")');
  await sleep(300); await key('ArrowLeft', 'ArrowLeft', 37, 900);
  console.log('FIELD>FOREST', await info());
  // forest -> cave (north entrance)
  await ev('DQ.game.world.enter("forest",20,4,"up")');
  await sleep(300); await key('ArrowUp', 'ArrowUp', 38, 900);
  console.log('FOREST>CAVE', await info());
  // cave -> boss trigger
  await ev('DQ.game.world.enter("cave",20,11,"up")');
  await sleep(300); await key('ArrowUp', 'ArrowUp', 38, 700);
  console.log('CAVE TRIGGER', await info(), await ev('DQ.game.dialog ? DQ.game.dialog.list.length : "no-dialog"'));
  // drop the trigger dialog without running its battle callback
  await ev('DQ.game.dialog=null;DQ.game.state="explore";DQ.game.dialogEl.classList.add("hidden");DQ.game.world.player.moving=false');
  // town -> castle gate
  await ev('DQ.game.world.enter("castle_town",20,15,"up")');
  await sleep(300); await key('ArrowUp', 'ArrowUp', 38, 900);
  console.log('TOWN>CASTLE', await info());
  // castle -> town (walk down through gate)
  await ev('DQ.game.world.enter("castle",20,19,"down")');
  await sleep(300); await key('ArrowDown', 'ArrowDown', 40, 600); await key('ArrowDown', 'ArrowDown', 40, 900);
  console.log('CASTLE>TOWN', await info());
  // village -> field south exit
  await ev('DQ.game.world.enter("village",19,21,"down")');
  await sleep(300); await key('ArrowDown', 'ArrowDown', 40, 900);
  console.log('VILLAGE>FIELD', await info());
  // field -> village north exit
  await ev('DQ.game.world.enter("field",19,1,"up")');
  await sleep(300); await key('ArrowUp', 'ArrowUp', 38, 900);
  console.log('FIELD>VILLAGE', await info());
  console.log('ERRORS', JSON.stringify(errors.filter(e => !/404/.test(e)).slice(0, 6), null, 1));
  ws.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
