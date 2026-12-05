/* Screenshot the current headless page. */
const fs = require('fs');
const http = require('http');
const PORT = 9222;
const OUT = process.argv[2] || 'shot.png';

http.get({ host: '127.0.0.1', port: PORT, path: '/json/list' }, (res) => {
  let d = ''; res.on('data', c => d += c); res.on('end', async () => {
    const page = JSON.parse(d).find(t => t.type === 'page' && /index\.html/.test(t.url)) || JSON.parse(d).find(t => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    let id = 0; const pend = new Map();
    ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.j(m.error) : p.r(m.result); } };
    const send = (method, params) => new Promise((r, j) => { const i = ++id; pend.set(i, { r, j }); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
    fs.writeFileSync(OUT, Buffer.from(r.data, 'base64'));
    ws.close();
    console.log('saved', OUT);
  });
});
