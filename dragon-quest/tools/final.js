/* Final visual + shop sell + continue test. */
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
  const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true }); fs.writeFileSync('shots11/' + name + '.png', Buffer.from(r.data, 'base64')); };
  const key = async (code, k, vk, wait) => { await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code, key: k, windowsVirtualKeyCode: vk }); await sleep(30); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k, windowsVirtualKeyCode: vk }); await sleep(wait || 220); };
  fs.mkdirSync('shots11', { recursive: true });
  await send('Page.navigate', { url: 'http://127.0.0.1:8899/index.html?final=' + Date.now() });
  await sleep(3300);
  await shot('01_title');
  await ev('DQ.game.newGame()');
  for (let i = 0; i < 13; i++) await key('Enter', 'Enter', 13, 170);
  await sleep(900);
  await shot('02_village');
  await ev("DQ.game.enterMap('field',19,4,'down')"); await sleep(1100); await shot('03_field');
  await ev("DQ.game.enterMap('inn',20,18,'up')"); await sleep(1100); await shot('04_inn');
  await ev("DQ.game.enterMap('castle',20,18,'up')"); await sleep(1100); await shot('05_castle');
  await ev("DQ.game.enterMap('shop_item',20,16,'up')"); await sleep(1000);
  await ev("DQ.game.openShop('item')"); await sleep(400); await shot('06_shop_buy');
  console.log('SHOP_BUY', await ev("DQ.game.state+'|'+DQ.game.shop.mode+' gold'+DQ.game.player.gold+' herb'+DQ.game.player.items.herb"));
  await key('ArrowRight', 'ArrowRight', 39, 350);
  await shot('07_shop_sell');
  console.log('SHOP_SELL', await ev("DQ.game.shop.mode+' rows='+DQ.game.shopRows().length"));
  await key('Enter', 'Enter', 13, 450);
  console.log('AFTER_SELL', await ev("DQ.game.player.gold+' herb'+DQ.game.player.items.herb+' mode'+DQ.game.shop.mode"));
  await shot('08_after_sell');
  // save and continue
  await ev("DQ.game.closeShop(); DQ.game.saveGame(); DQ.game.startTitle();");
  await sleep(400);
  await shot('09_title_continue');
  await key('ArrowDown', 'ArrowDown', 40, 300);
  await key('Enter', 'Enter', 13, 1200);
  console.log('CONTINUE', await ev("DQ.game.state+'|'+DQ.game.world.map.id+'|'+DQ.game.player.gold+'|lv'+DQ.game.player.lvl"));
  await shot('10_continued');
  console.log('ERRORS', JSON.stringify(errors.slice(0, 8), null, 1));
  ws.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
