/* Battle test v2: attack victory, then magic, with proper sequencing. */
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
  const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true }); fs.writeFileSync('shots10/' + name + '.png', Buffer.from(r.data, 'base64')); };
  const key = async (code, k, vk, wait) => { await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code, key: k, windowsVirtualKeyCode: vk }); await sleep(30); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k, windowsVirtualKeyCode: vk }); await sleep(wait || 220); };
  const phase = () => ev('DQ.game.battle ? DQ.game.battle.phase : "none"');
  const state = () => ev('DQ.game.state');
  async function waitCommand(max) {
    for (let i = 0; i < (max || 14); i++) {
      const p = await phase();
      if (p === 'command') return true;
      if (p === 'none' || p === 'victory' || p === 'defeat') return false;
      await key('Enter', 'Enter', 13, 280);
    }
    return (await phase()) === 'command';
  }
  async function waitExplore(max) {
    for (let i = 0; i < (max || 30); i++) {
      const s = await state();
      if (s === 'explore' || s === 'title') return true;
      await key('Enter', 'Enter', 13, 300);
    }
    return false;
  }
  fs.mkdirSync('shots10', { recursive: true });
  await send('Page.navigate', { url: 'http://127.0.0.1:8899/index.html?fight2=' + Date.now() });
  await sleep(3300);
  await ev('DQ.game.newGame()');
  for (let i = 0; i < 13; i++) await key('Enter', 'Enter', 13, 180);
  await sleep(800);
  // battle 1: attack to victory
  await ev("DQ.game.startEncounter([{m:['slime'],w:1,lvl:[1,1]}],'field')");
  await waitCommand(10);
  await shot('01_command');
  await key('Enter', 'Enter', 13, 350);
  console.log('TARGET', await phase());
  await key('Enter', 'Enter', 13, 500);
  await sleep(300);
  console.log('BUSY', await phase());
  const won = await waitExplore(36);
  console.log('AFTER_WIN', won, await state(), await ev('DQ.game.player.lvl+"/exp"+DQ.game.player.exp+"/next"+DQ.game.player.next+"/gold"+DQ.game.player.gold'));
  await shot('02_afterwin');
  // battle 2: magic
  await ev("DQ.game.startEncounter([{m:['dracky'],w:1,lvl:[1,1]}],'field')");
  await waitCommand(10);
  await key('ArrowDown', 'ArrowDown', 40, 200);
  await key('Enter', 'Enter', 13, 400);
  console.log('SPELL_PHASE', await phase(), await ev("document.getElementById('battle-cmd').innerText.replace(/\\n+/g,' / ')"));
  await shot('03_spellmenu');
  await key('Enter', 'Enter', 13, 400);
  console.log('SPELL_TARGET_PHASE', await phase());
  await key('Enter', 'Enter', 13, 700);
  console.log('AFTER_CAST', await phase(), await ev('DQ.game.player.mp+"/"+DQ.game.player.maxMp+" enemyHP="+(DQ.game.battle.enemies[0]&&DQ.game.battle.enemies[0].hp)'));
  await shot('04_spellcast');
  await waitExplore(30);
  console.log('AFTER_BATTLE2', await state(), await ev('DQ.game.player.lvl+"/exp"+DQ.game.player.exp+"/gold"+DQ.game.player.gold'));
  console.log('ERRORS', JSON.stringify(errors.slice(0, 6), null, 1));
  ws.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
