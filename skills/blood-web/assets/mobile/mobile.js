// Phone helpers from Bloodline and Swell: a true-pixel canvas, a speed control, sharp enlarging and a joystick.
// Copy what you need into main.js. If you import this file instead, version its address like the others.

export const phone = () => matchMedia('(pointer: coarse)').matches;
export const density = () => Math.min(devicePixelRatio || 1, 4);

// The canvas size in real screen pixels. At any other size the browser stretches it, and it looks soft.
export function screenSizer(canvas) {
  let exact = null;
  try { new ResizeObserver(([r]) => { const b = r.devicePixelContentBoxSize?.[0]; exact = b ? [b.inlineSize, b.blockSize] : null; }).observe(canvas, { box: 'device-pixel-content-box' }); } catch { /* not supported: use the page size */ }
  return () => {
    const r = devicePixelRatio || 1, page = [canvas.clientWidth * r, canvas.clientHeight * r];
    // Phone emulation reports this without the density. Believe it only when it agrees with the page.
    const ok = exact && exact.every((v, i) => Math.abs(v - page[i]) < 2);
    return (ok ? exact : page).map((v) => Math.max(2, Math.round(v * density() / r)));
  };
}

// Steps through quality levels, best first. Feed it each frame's time in ms.
// A step down that buys no speed is undone. A step up is kept only if the frame time holds.
// It never goes past the last level, so pick one that still looks good.
//   const pace = pacer([3, 2.5, 2, 1.7, 1.5], 1, 25);  pace.feed(ms);  pace.now
// Leave out frames from a paused or hidden page.
export function pacer(levels, at, slow) {
  let sum = 0, n = 0, calm = 0, skip = 1, trial = null, stuck = false, topped = false;
  const go = (to, avg) => { trial = { from: at, avg }; at = to; skip = 1; calm = 0; };
  return { get now() { return levels[at]; }, feed(ms) {
    sum += ms; if (++n < 60) return; const avg = sum / n; sum = n = 0; if (skip) return void skip--;
    if (trial) { const up = at < trial.from; if (up ? avg > Math.max(18.5, trial.avg * 1.12) : avg > trial.avg * 0.92) { at = trial.from; skip = 1; up ? (topped = true) : (stuck = true); } trial = null; return; }
    if (avg > slow && at < levels.length - 1 && !stuck) { topped = true; go(at + 1, avg); } else if (avg < 17.6 && at > 0 && !topped && ++calm > 2) go(at - 1, avg);
  } };
}

// Enlarges a finished picture along its edges, so lines stay thin. Run it last, after tone mapping.
//   const big = enlarger(gl);  big.begin(w, h);  ...draw the scene...  big.end(W, H);
const VS = `#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),0.,1.);}`;
const FS = `#version 300 es
precision highp float;precision highp int;uniform highp sampler2D uA;uniform vec2 uOut;out vec4 o;
vec3 px(ivec2 p){return texelFetch(uA,clamp(p,ivec2(0),textureSize(uA,0)-1),0).rgb;}
float cubic(float x){return x<1.?(1.35*x-2.35)*x*x+1.:x<2.?-.65*(((x-5.)*x+8.)*x-4.):0.;}
void main(){
  vec2 p=gl_FragCoord.xy/uOut*vec2(textureSize(uA,0))-.5,b=floor(p),f=p-b;ivec2 q=ivec2(b);vec3 c[16];float l[16];
  for(int i=0;i<16;i++){c[i]=px(q+ivec2(i&3,i>>2)-1);l[i]=dot(c[i],vec3(.3,.59,.11));}
  vec2 t=vec2(0);float e=0.; // which way the edge runs, from the four nearest pixels
  for(int i=0;i<4;i++){int k=5+(i&1)+(i>>1)*4;vec2 g=vec2(l[k+1]-l[k-1],l[k+4]-l[k-4]);float w=((i&1)==1?f.x:1.-f.x)*((i>>1)==1?f.y:1.-f.y);t+=w*vec2(g.x*g.x-g.y*g.y,2.*g.x*g.y);e+=w*dot(g,g);}
  float m=length(t),k=m/(e+1e-5)*smoothstep(.0004,.012,e);vec2 n=vec2(1,0);if(m>1e-7){float a=.5*atan(t.y,t.x);n=vec2(cos(a),sin(a));}
  vec3 s=vec3(0),lo=min(min(c[5],c[6]),min(c[9],c[10])),hi=max(max(c[5],c[6]),max(c[9],c[10]));float sum=0.;
  for(int i=0;i<16;i++){vec2 d=vec2(i&3,i>>2)-1.-f;float w=cubic(length(vec2(dot(d,n),dot(d,vec2(-n.y,n.x))*mix(1.,.55,k))));s+=c[i]*w;sum+=w;}
  vec3 room=(hi-lo)*.12;o=vec4(clamp(s/sum,lo-room,hi+room),1.); // no halos
}`;
export function enlarger(gl) {
  const g = gl.createProgram(), none = gl.createVertexArray(), f = gl.createFramebuffer(); let t, z, w = 0, h = 0;
  for (const [kind, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(g, s); }
  gl.linkProgram(g); const uOut = gl.getUniformLocation(g, 'uOut');
  return {
    begin(W, H) {
      if (W !== w || H !== h) {
        w = W; h = H; gl.deleteTexture(t); gl.deleteRenderbuffer(z);
        t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h);
    },
    // Leaves its own program, texture and empty vertex array bound, with depth test and blending off.
    end(W, H) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(g); gl.uniform2f(uOut, W, H); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3); },
  };
}

// A joystick. `el` is a round element whose first child is the knob. move(x, y) gets -1..1, with up positive.
// Give `el` touch-action:none. Returns a function that lets go: call it on blur, pause and when hiding it.
export function stick(el, move) {
  const knob = el.firstElementChild, ease = (v) => Math.sign(v) * Math.min(1, Math.max(0, Math.abs(v) - 0.1) * 1.35); let held = null;
  const at = (ev) => { const b = el.getBoundingClientRect(), r = b.width * 0.34; let x = (ev.clientX - b.left - b.width / 2) / r, y = (ev.clientY - b.top - b.height / 2) / r; const d = Math.max(1, Math.hypot(x, y)); x /= d; y /= d; knob.style.transform = `translate(${x * r}px,${y * r}px)`; move(ease(x), ease(-y)); };
  const free = (ev) => { if (ev && ev.pointerId !== held) return; held = null; knob.style.transform = ''; el.classList.remove('on'); move(0, 0); };
  el.addEventListener('pointerdown', (ev) => { ev.preventDefault(); if (held !== null) return; held = ev.pointerId; el.setPointerCapture(held); el.classList.add('on'); at(ev); });
  el.addEventListener('pointermove', (ev) => { if (ev.pointerId === held) at(ev); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, free);
  return () => free();
}
