/* Inspect battle command DOM geometry. */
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
  let id = 0; const pend = new Map();
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.j(new Error(m.error.message)) : p.r(m.result); } };
  const send = (method, params) => new Promise((r, j) => { const i = ++id; pend.set(i, { r, j }); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
  const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); return r.exceptionDetails ? { err: r.exceptionDetails.text } : r.result.value; };
  const key = async (code, k, vk, wait) => { await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code, key: k, windowsVirtualKeyCode: vk }); await sleep(30); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k, windowsVirtualKeyCode: vk }); await sleep(wait || 220); };
  await send('Page.navigate', { url: 'http://127.0.0.1:8899/index.html?inspect=' + Date.now() });
  await sleep(3300);
  await ev('DQ.game.newGame()');
  for (let i = 0; i < 13; i++) await key('Enter', 'Enter', 13, 170);
  await sleep(700);
  await ev("DQ.game.startEncounter([{m:['slime'],w:1,lvl:[1,1]}],'field')");
  for (let i = 0; i < 10; i++) { const p = await ev('DQ.game.battle.phase'); if (p === 'command') break; await key('Enter', 'Enter', 13, 280); }
  const info = await ev(`JSON.stringify({
    html: document.getElementById('battle-cmd').innerHTML,
    items: [...document.querySelectorAll('#battle-cmd .cmd-item')].map(el => {
      const r = el.getBoundingClientRect();
      const a = el.querySelector('.arrow');
      const ar = a && a.getBoundingClientRect();
      const cs = getComputedStyle(el), acs = a && getComputedStyle(a);
      return { text: el.textContent, r: [r.x,r.y,r.w,r.h], itemPos: cs.position, itemPad: cs.padding, arrow: ar && [ar.x,ar.y,ar.w,ar.h], arrowPos: acs && acs.position, arrowDisplay: acs && acs.display };
    })
  }, null, 1)`);
  console.log(info);
  ws.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
