/* Minimal CDP driver for headless Edge smoke tests. */
const fs = require('fs');
const http = require('http');

const PORT = 9222;
const URL = process.argv[2] || 'http://127.0.0.1:8899/index.html';
const OUT = process.argv[3] || 'shots';

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function requestJSON(method, path) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: PORT, path, method }, (res) => {
      let data = '';
      res.on('data', (d) => data += d);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(new Error('bad json: ' + data.slice(0, 200))); }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.events = [];
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    };
  }
  send(method, params) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params: params || {} }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const list = await requestJSON('GET', '/json/list');
  let page = list.find((t) => t.type === 'page');
  if (!page) page = await requestJSON('PUT', '/json/new?about:blank');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  const cdp = new CDP(ws);

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

  const errors = [];
  const logs = [];
  const origOnMessage = cdp.ws.onmessage;
  cdp.ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      errors.push((d.exception && d.exception.description) || d.text);
    }
    if (msg.method === 'Runtime.consoleAPICalled') {
      logs.push(msg.params.type + ': ' + msg.params.args.map(a => a.value !== undefined ? a.value : (a.description || a.type)).join(' '));
    }
    if (msg.method === 'Log.entryAdded') {
      const e = msg.params.entry;
      if (e.level === 'error') errors.push('LOG: ' + e.text);
    }
    origOnMessage(ev);
  };

  await cdp.send('Page.navigate', { url: URL });
  await sleep(3200);

  async function evalJS(expression) {
    const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) return { error: r.exceptionDetails.text };
    return r.result.value;
  }
  async function shot(name) {
    const r = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true });
    fs.writeFileSync(OUT + '/' + name + '.png', Buffer.from(r.data, 'base64'));
  }
  async function key(code, key, vk) {
    await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code, key, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    await sleep(40);
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    await sleep(120);
  }
  async function pressOk(n) { for (let i = 0; i < (n || 1); i++) { await key('Enter', 'Enter', 13); await sleep(220); } }

  const bootState = await evalJS('({ready: !!window.__dqReady, state: DQ && DQ.game && DQ.game.state, u: typeof DQ.U, util: typeof DQ.util, dq: typeof DQ, err: DQ && DQ.game && DQ.game.lastError})');
  console.log('BOOT', JSON.stringify(bootState));
  await shot('01_title');

  await pressOk(1);
  const s1 = await evalJS('DQ.game.state');
  console.log('AFTER_ENTER', s1);
  await shot('02_intro');

  await pressOk(12);
  await sleep(800);
  console.log('STATE', await evalJS('DQ.game.state'));
  console.log('MAP', await evalJS('DQ.game.world.map && DQ.game.world.map.id'));
  console.log('PLAYER', await evalJS('DQ.game.world.player.tx + "," + DQ.game.world.player.ty'));
  console.log('LOCATION', await evalJS(`(()=>{const e=document.getElementById('location');const s=getComputedStyle(e);const r=e.getBoundingClientRect();return {text:e.textContent,cls:e.className,op:s.opacity,bg:s.backgroundColor,color:s.color,top:r.top,left:r.left,w:r.width,h:r.height,z:s.zIndex}})()`));
  await shot('03_village');

  await key('Escape', 'Escape', 27);
  await sleep(300);
  console.log('MENU_STATE', await evalJS('DQ.game.state'));
  await shot('04_menu');
  await key('Escape', 'Escape', 27);

  await key('ArrowUp', 'ArrowUp', 38);
  await sleep(500);
  console.log('MOVED', await evalJS('DQ.game.world.player.tx + "," + DQ.game.world.player.ty'));
  await shot('05_moved');

  // battle
  await evalJS("DQ.game.state='explore'; DQ.game.startEncounter([{m:['slime'],w:1,lvl:[1,1]}],'field')");
  await sleep(900);
  console.log('BATTLE', await evalJS('DQ.game.state + "|" + (DQ.game.battle && DQ.game.battle.phase)'));
  await shot('06_battle');
  await pressOk(2);
  await sleep(400);
  await shot('07_battle_cmd');

  // shop render
  await evalJS("if(DQ.game.state!=='explore'){DQ.game.state='explore'; U.show(DQ.game.battleHud,false);} DQ.game.openShop('item')");
  await sleep(300);
  console.log('SHOP', await evalJS('DQ.game.state'));
  await shot('08_shop');

  console.log('ERRORS', JSON.stringify(errors, null, 1));
  console.log('LOGS', JSON.stringify(logs.slice(-30), null, 1));
  ws.close();
}

main().catch((e) => { console.error('FAIL', e); process.exit(1); });
