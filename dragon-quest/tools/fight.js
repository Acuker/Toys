/* Battle mechanics test: attack, spell, item, victory. */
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
  async function ev(expression) { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return { err: (r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text }; return r.result.value; }
  async function shot(name) { const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true }); fs.writeFileSync('shots9/' + name + '.png', Buffer.from(r.data, 'base64')); }
  async function key(code, k, vk, wait) { await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code, key: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk }); await sleep(35); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk }); await sleep(wait || 240); }
  async function phase() { return await ev('DQ.game.battle ? DQ.game.battle.phase : "none"'); }
  async function toCommand(label, max) {
    for (let i = 0; i < (max || 14); i++) {
      const p = await phase();
      if (p === 'command') return true;
      if (p === 'none' || p === 'victory' || p === 'defeat') return false;
      await key('Enter', 'Enter', 13, 300);
    }
    return (await phase()) === 'command';
  }
  fs.mkdirSync('shots9', { recursive: true });
  await send('Page.navigate', { url: 'http://127.0.0.1:8899/index.html?fight=' + Date.now() });
  await sleep(3300);
  await ev('DQ.game.newGame()');
  for (let i = 0; i < 13; i++) await key('Enter', 'Enter', 13, 180);
  await sleep(900);
  console.log('WORLD', await ev('DQ.game.world.map.id+" "+DQ.game.player.hp+"/"+DQ.game.player.maxHp'));
  // --- attack fight ---
  await ev("DQ.game.startEncounter([{m:['slime'],w:1,lvl:[1,1]}],'field')");
  console.log('ATTACK_CMD?', await toCommand('attack', 10), await phase());
  await shot('01_command');
  console.log('CMD_TEXT', await ev("document.getElementById('battle-cmd').innerText.replace(/\\n+/g,' / ')"));
  await key('Enter', 'Enter', 13, 450);
  console.log('AFTER_ATTACK_PHASE', await phase());
  for (let i = 0; i < 40; i++) {
    const p = await phase();
    if (p === 'victory' || p === 'none' || p === 'explore') break;
    await key('Enter', 'Enter', 13, 320);
  }
  console.log('WIN_PHASE', await phase(), await ev('DQ.game.player.lvl+"/"+DQ.game.player.exp+"/"+DQ.game.player.gold'));
  await shot('02_victory');
  // --- magic fight ---
  await ev("DQ.game.startEncounter([{m:['dracky'],w:1,lvl:[1,1]}],'field')");
  await toCommand('magic', 10);
  await key('ArrowDown', 'ArrowDown', 40, 200); // 咒文
  await key('Enter', 'Enter', 13, 350);
  console.log('SPELL_MENU', await ev("DQ.game.battle.phase+'|'+document.getElementById('battle-cmd').innerText.replace(/\\n+/g,' / ')"));
  await shot('03_spellmenu');
  await key('Enter', 'Enter', 13, 350); // mera
  console.log('SPELL_TARGET', await ev('DQ.game.battle.phase'));
  await key('Enter', 'Enter', 13, 600);
  console.log('SPELL_RESULT', await ev('DQ.game.battle.phase+" mp="+DQ.game.player.mp+"/"+DQ.game.player.maxMp+" log="+JSON.stringify(DQ.game.battle.log.slice(-3))'));
  await shot('04_spellcast');
  for (let i = 0; i < 30; i++) {
    const p = await phase();
    if (p === 'victory' || p === 'none') break;
    await key('Enter', 'Enter', 13, 320);
  }
  // --- item fight ---
  await ev("DQ.game.startEncounter([{m:['skeleton'],w:1,lvl:[2,2]}],'forest')");
  await toCommand('item', 10);
  await ev('DQ.game.player.hp = 12');
  await key('ArrowDown', 'ArrowDown', 40, 160);
  await key('ArrowDown', 'ArrowDown', 40, 160); // 道具
  await key('Enter', 'Enter', 13, 350);
  await shot('05_itemmenu');
  await key('Enter', 'Enter', 13, 350); // herb
  await key('Enter', 'Enter', 13, 500);
  console.log('ITEM_RESULT', await ev('DQ.game.battle.phase+" hp="+DQ.game.player.hp+" items="+JSON.stringify(DQ.game.player.items)'));
  await shot('06_itemused');
  console.log('ERRORS', JSON.stringify(errors.slice(0, 8), null, 1));
  ws.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
