/* Verify the game boots from file:// (double-click scenario). */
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
  const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return { err: (r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text }; return r.result.value; };
  await send('Page.navigate', { url: 'file:///E:/UserFolders/Desktop/Agent/detect/dragon-quest/index.html' });
  await sleep(3500);
  console.log('FILE BOOT', await ev('({state:window.DQ&&DQ.game&&DQ.game.state,art:!!(window.DQ&&DQ.Art&&DQ.Art.ready),chars:!!(window.DQ&&DQ.Art&&DQ.Art.char),maps:!!(window.DQ&&DQ.WorldData&&DQ.WorldData.maps)})'));
  console.log('FILE STORE', await ev('(()=>{try{DQ.U.store.set("__t",1);const v=DQ.U.store.get("__t");DQ.U.store.set("__t",null);return v}catch(e){return String(e)}})()'));
  console.log('ERRORS', JSON.stringify(errors.filter(e => !/404/.test(e)).slice(0, 8), null, 1));
  ws.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
