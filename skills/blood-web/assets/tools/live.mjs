// Measures real frame timing in a separate headless Chrome, then closes it. Needs Node 22+ and Chrome.
//   node live.mjs http://localhost:8000 [seconds] [script.js] [shot.png]
// PHONE=390x844x3 (width, height, density) acts as a touch phone, and gives the script
// touch('touchStart' | 'touchMove' | 'touchEnd', [[x, y, finger], ...]).
// script.js runs in the page first, as the body of an async function. Use '' to skip it.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [url, secs = '5', script, shot] = process.argv.slice(2), wait = (ms) => new Promise((r) => setTimeout(r, ms));
if (!url) { console.error('Give a page address.'); process.exit(2); }
const phone = process.env.PHONE?.split('x').map(Number); if (phone && !(phone.length === 3 && phone.every((v) => v > 0))) { console.error('PHONE looks like 390x844x3.'); process.exit(2); }
const mac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', chrome = process.env.CHROME || (process.platform === 'darwin' ? mac : 'google-chrome');
const dir = mkdtempSync(join(tmpdir(), 'live-')); let failed = 0;
const p = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--mute-audio', '--window-size=1280,800', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), 'about:blank'], { stdio: 'ignore' });
const gone = new Promise((r) => { p.on('exit', r); p.on('error', (err) => { console.error(`Chrome did not start: ${err.message}. Set CHROME to its path.`); failed = 1; r(); }); });
const limit = setTimeout(() => { console.error('Timed out.'); p.kill(); process.exitCode = 1; }, (+secs + 50) * 1000);
try {
  const file = join(dir, 'DevToolsActivePort'); for (let i = 0; i < 100 && !existsSync(file) && !failed; i++) await wait(100);
  if (failed) throw 0; await wait(200);
  const port = readFileSync(file, 'utf8').split('\n')[0], tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(tab.webSocketDebuggerUrl), calls = new Map(), errors = []; let id = 0; await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id) calls.get(m.id)?.(m); else if (m.method === 'Runtime.bindingCalled') finger(JSON.parse(m.params.payload)); else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' ')); };
  const send = (method, params = {}) => new Promise((r) => { calls.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (js) => { const m = await send('Runtime.evaluate', { expression: `(async()=>{${js}\n})()`, awaitPromise: true, returnByValue: true }); if (m.result.exceptionDetails) throw new Error(m.result.exceptionDetails.exception?.description); return m.result.result.value; };
  const finger = async ([n, type, pts]) => { const r = await send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) }); await send('Runtime.evaluate', { expression: `touch.done(${n},${JSON.stringify(r.error?.message ?? '')})` }); };
  await send('Runtime.enable'); await send('Page.enable');
  if (phone) {
    await send('Emulation.setDeviceMetricsOverride', { width: phone[0], height: phone[1], deviceScaleFactor: phone[2], mobile: true }); await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await send('Runtime.addBinding', { name: '__finger' });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `{const w=new Map;let n=0;window.touch=(type,pts=[])=>new Promise((y,x)=>{w.set(++n,[y,x]);__finger(JSON.stringify([n,type,pts]))});touch.done=(k,bad)=>{const [y,x]=w.get(k);w.delete(k);bad?x(Error(bad)):y()}}` });
  }
  await send('Page.navigate', { url }); await wait(5000);
  const said = script ? await run(readFileSync(script, 'utf8')) : undefined;
  const t = await run(`const a=[];let l=0;const t0=performance.now();await new Promise(q=>{const f=n=>{l&&a.push(n-l);l=n;performance.now()-t0<${+secs * 1000}?requestAnimationFrame(f):q()};requestAnimationFrame(f)});a.sort((x,y)=>x-y);const c=document.createElement('canvas').getContext('webgl2'),d=c&&c.getExtension('WEBGL_debug_renderer_info');return{median:a[a.length>>1],p99:a[a.length*.99|0],worst:a.at(-1),frames:a.length,gpu:d?c.getParameter(d.UNMASKED_RENDERER_WEBGL):'unknown'}`);
  const canvases = await run(`return [...document.querySelectorAll('canvas')].filter(c=>c.clientWidth).map(c=>({id:c.id,drawn:[c.width,c.height],screen:[c.clientWidth,c.clientHeight].map(v=>Math.round(v*devicePixelRatio))}))`);
  if (shot) writeFileSync(shot, Buffer.from((await send('Page.captureScreenshot')).result.data, 'base64'));
  console.log(JSON.stringify({ ...t, canvases, script: said, errors }, null, 1)); if (errors.length) process.exitCode = 1; ws.close();
} catch (err) { if (err) console.error(err.message ?? err); process.exitCode = 1; } finally { clearTimeout(limit); p.kill(); await gone; try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {} }
