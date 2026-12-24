// Runs the module without a browser. Works with bun or node: node check.mjs
import fs from 'node:fs';
const m = new WebAssembly.Module(fs.readFileSync(new URL('dist/app.wasm', import.meta.url)));
const e = new WebAssembly.Instance(m, {}).exports; e.__wasm_call_ctors?.();
const f = (p, n) => new Float32Array(e.memory.buffer, p, n), al = (n) => e.blood_alloc(n * 4, 16) >>> 0, fails = [];
const ok = (name, good, note = '') => { console.log(good ? 'ok  ' : 'FAIL', name, note); if (!good) fails.push(name); };
ok('no host imports', WebAssembly.Module.imports(m).length === 0);
const n = e.g_state_size() >>> 0, s = al(n), i = al(2), u = al(20);
f(s, n).fill(NaN); e.g_init(s, n); ok('init clears state', f(s, n).every(Number.isFinite));
f(i, 2).set([1, 0]); for (let k = 0; k < 3600; k++) e.g_step(s, n, i, 2, 1 / 60);
ok('a minute stays finite', f(s, n).every(Number.isFinite), `time ${f(s, n)[0].toFixed(1)}`);
e.g_frame(s, n, 1.6, u, 20); ok('frame is finite', f(u, 20).every(Number.isFinite));
const v = al(1024), x = al(1024), c = e.g_mesh(v, 1024, x, 1024) >>> 0;
ok('mesh indices in range', c === 36 && new Uint32Array(e.memory.buffer, x, c).every((q) => q < 24));
const a = al(8), p = al(2), l = al(128), r = al(128); f(a, 8).fill(0); f(p, 2).set([1, 1]); let peak = 0, sum = 0, bad = 0, z = 0;
for (let b = 0; b < 375; b++) { e.g_audio(a, 8, p, 2, l, 128, r, 128, 48000); for (const q of f(l, 128)) { if (!Number.isFinite(q)) bad++; peak = Math.max(peak, Math.abs(q)); sum += q * q; z++; } }
ok('sound is clean', !bad && peak < 1 && Math.sqrt(sum / z) > 0.01, `peak ${peak.toFixed(2)}, rms ${Math.sqrt(sum / z).toFixed(3)}`);
process.exit(fails.length ? 1 : 0);
