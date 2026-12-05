/* Full boss fight -> ending flow test. */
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
  const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true }); fs.writeFileSync('shots12/' + name + '.png', Buffer.from(r.data, 'base64')); };
  const key = async (code, k, vk, wait) => { await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code, key: k, windowsVirtualKeyCode: vk }); await sleep(30); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k, windowsVirtualKeyCode: vk }); await sleep(wait || 220); };
  const phase = () => ev('DQ.game.battle ? DQ.game.battle.phase : "none"');
  const state = () => ev('DQ.game.state');
  fs.mkdirSync('shots12', { recursive: true });
  await send('Page.navigate', { url: 'http://127.0.0.1:8899/index.html?boss=' + Date.now() });
  await sleep(3300);
  await ev('DQ.game.newGame()');
  for (let i = 0; i < 13; i++) await key('Enter', 'Enter', 13, 170);
  await sleep(800);
  await ev(`(()=>{const p=DQ.game.player;Object.assign(p,{lvl:12,exp:300,next:320,maxHp:999,hp:999,maxMp:60,mp:60,baseAtk:70,baseDef:28,gold:800,weapons:['copper','flame'],weapon:'flame',armors:['cloth','silver'],armor:'silver',spells:['mera','hoimi','skult'],items:{herb:5,magicwater:2,worldleaf:1,wing:1}});DQ.game.recalc();DQ.game.enterMap('cave',20,19,'up');})()`);
  await sleep(1200);
  await ev('DQ.game.startBoss()');
  await sleep(400);
  // advance intro to command
  for (let i = 0; i < 12; i++) { if (await phase() === 'command') break; await key('Enter', 'Enter', 13, 260); }
  await shot('01_boss_command');
  console.log('BOSS_SELF', await ev('DQ.game.battle.enemies[0].hp+"/"+DQ.game.battle.enemies[0].maxHp'));
  let rounds = 0;
  while (rounds < 40) {
    const p = await phase();
    if (p === 'command') {
      await key('Enter', 'Enter', 13, 300); // 攻击
      await key('Enter', 'Enter', 13, 500); // 目标
      rounds++;
    } else if (p === 'victory') {
      await shot('02_victory');
      break;
    } else if (p === 'none') {
      break;
    } else {
      await key('Enter', 'Enter', 13, 320);
    }
    await sleep(120);
  }
  console.log('ROUNDS', rounds, 'PHASE', await phase(), 'STATE', await state(), 'BOSSHp', await ev('DQ.game.battle.enemies[0].hp'));
  // advance story dialogue to ending
  for (let i = 0; i < 80; i++) {
    const s = await state();
    if (s === 'ending') break;
    await key('Enter', 'Enter', 13, 260);
  }
  console.log('ENDING?', await state(), await ev("document.getElementById('ending').classList.contains('show')+'|'+document.querySelector('#ending .ending-story').innerText.slice(0,40)"));
  await shot('03_ending');
  console.log('ERRORS', JSON.stringify(errors.slice(0, 8), null, 1));
  ws.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
