// The host: owns browser APIs and nothing else. Blood owns state, geometry, shaders and sound.
const code = await (await fetch('app.wasm')).arrayBuffer();
const e = (await WebAssembly.instantiate(code, {})).instance.exports;
e.__wasm_call_ctors?.();
const alloc = (n) => { const p = e.blood_alloc(n, 16) >>> 0; if (!p) throw new Error('Out of memory'); return p; };
// Make views when needed and never keep them: growing the memory detaches old ones.
const f32 = (p, n) => new Float32Array(e.memory.buffer, p, n);

const canvas = document.getElementById('view'), gl = canvas.getContext('webgl2');
if (!gl) throw new Error('This page needs WebGL2');
const text = alloc(65536), prog = gl.createProgram();
for (const half of [0, 1]) {
  const n = e.g_shader(half, text, 65536) >>> 0, s = gl.createShader(half ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
  gl.shaderSource(s, new TextDecoder().decode(new Uint8Array(e.memory.buffer, text, n))); gl.compileShader(s); gl.attachShader(prog, s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
}
gl.linkProgram(prog); gl.useProgram(prog);
const V = 1024, I = 1024, vp = alloc(V * 4), ip = alloc(I * 4), count = e.g_mesh(vp, V, ip, I) >>> 0;
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, f32(vp, V), gl.STATIC_DRAW);
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(e.memory.buffer, ip, I), gl.STATIC_DRAW);
for (const k of [0, 1]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 24, k * 12); }
gl.enable(gl.DEPTH_TEST);
const uVP = gl.getUniformLocation(prog, 'uVP'), uR = gl.getUniformLocation(prog, 'uR');

const sn = e.g_state_size() >>> 0, state = alloc(sn * 4), input = alloc(8), uni = alloc(80);
e.g_init(state, sn);
const keys = new Set();
addEventListener('keydown', (ev) => keys.add(ev.code)); addEventListener('keyup', (ev) => keys.delete(ev.code)); addEventListener('blur', () => keys.clear());

// The same module runs again inside the audio thread, with its own memory.
let node, audio;
const worklet = `registerProcessor('blood',class extends AudioWorkletProcessor{constructor(o){super();
const e=this.e=new WebAssembly.Instance(new WebAssembly.Module(o.processorOptions.code),{}).exports;e.__wasm_call_ctors&&e.__wasm_call_ctors();
const f=n=>e.blood_alloc(n*4,16)>>>0;this.v=(p,n)=>new Float32Array(e.memory.buffer,p,n);this.a=f(8);this.p=f(2);this.l=f(1024);this.r=f(1024);
this.v(this.a,8).fill(0);this.v(this.p,2).fill(0);this.port.onmessage=m=>this.v(this.p,2).set(m.data)}
process(i,o){const c=o[0],n=c[0].length;this.e.g_audio(this.a,8,this.p,2,this.l,n,this.r,n,sampleRate);c[0].set(this.v(this.l,n));c[1]&&c[1].set(this.v(this.r,n));return true}})`;
document.getElementById('start').onclick = async (ev) => {      // Browsers only start sound from a click or key.
  ev.target.remove(); audio = new AudioContext();
  await audio.audioWorklet.addModule(URL.createObjectURL(new Blob([worklet], { type: 'text/javascript' })));
  node = new AudioWorkletNode(audio, 'blood', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { code } });
  node.connect(audio.destination); audio.resume();
};

function tick(dt, w, h) {
  const d = Math.min(devicePixelRatio, 4); // The screen's real pixels: fewer look soft on a phone.
  w ||= Math.max(1, Math.round(canvas.clientWidth * d)); h ||= Math.max(1, Math.round(canvas.clientHeight * d));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  f32(input, 2).set([keys.has('ArrowRight') - keys.has('ArrowLeft'), keys.has('ArrowDown') - keys.has('ArrowUp')]);
  e.g_step(state, sn, input, 2, dt); e.g_frame(state, sn, w / h, uni, 20);
  const u = f32(uni, 20);
  gl.viewport(0, 0, w, h); gl.clearColor(0.08, 0.07, 0.06, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix4fv(uVP, false, u.subarray(0, 16)); gl.uniform4fv(uR, u.subarray(16, 20));
  gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
  node?.port.postMessage([f32(state, sn)[2], 1]);
}
let then = 0;
const loop = (now) => { requestAnimationFrame(loop); tick(Math.min(0.1, (now - (then || now)) / 1000)); then = now; };
// ?manual and window.app let a test step frames itself instead of waiting for the display.
window.app = { tick, keys, gl, state: () => f32(state, sn) };
new URLSearchParams(location.search).has('manual') ? tick(0.016) : requestAnimationFrame(loop);
