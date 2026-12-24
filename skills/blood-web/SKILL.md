---
name: blood-web
description: Build real-time browser apps, games, 3D scenes and generated sound in the Blood programming language, compiled to WebAssembly with WebGL2 and AudioWorklet. Use for starting a Blood web project, writing or fixing a Blood WebAssembly module and its JavaScript host, rendering without Three.js, synthesising audio, testing a module without a browser, or packaging and hosting one. To port existing functions to Blood, use blood-anything instead.
---

# Build for the browser in Blood

Blood owns the state, simulation, geometry, shaders and sound. JavaScript owns only what the browser will not give to WebAssembly: the canvas, WebGL calls, input, page text and the audio device.

These notes come from building [Bloodline](https://github.com/vidya-hub/bloodline), a 3D racing game, with **Blood 0.0.22**. The language is pre-alpha. Run `blood --version` first, and trust the compiler over this file if they disagree.

## Start

1. Check the tools: `blood --version`. If Blood is missing, say so. Do not install it unless asked.
2. Copy [assets/starter](assets/starter) into the project. It is a lit cube with arrow-key input and stereo sound, and covers every boundary below.
3. Run `./build.sh`, then `bun check.mjs` or `node check.mjs`.
4. Serve `dist/` over HTTP and look at it. Modules do not load from `file://`.
5. Replace one part at a time. Keep it building and passing after each change.

Read the compiler's own guides before guessing at syntax: `blood guide language`, `blood guide traps`, `blood guide ffi`.

## Choose the reference

- **Exports, memory, traps, or code that will not compile:** [references/wasm.md](references/wasm.md)
- **Anything drawn, or a slow frame:** [references/rendering.md](references/rendering.md)
- **Sound, or silence:** [references/audio.md](references/audio.md)
- **Testing, screenshots, video, packaging, hosting:** [references/shipping.md](references/shipping.md)

## Rules that save the most time

1. **Keep state in one flat `[f32]` that the host allocates.** Name the slots with constants. It crosses the boundary for free, and a test can read or set any of it.
2. **Clear memory yourself.** `blood_alloc` does not return zeroed memory. Stale values look like random bugs.
3. **Never keep a typed-array view.** Growing WebAssembly memory detaches old views. Make a new one at each use.
4. **Build, do not just check.** `blood check` passes some mistakes that `blood build` refuses, such as an export missing from the package's `ffi` symbols.
5. **Make every step callable without a browser.** Pass `dt`, input and sample rate as arguments. A whole race can then run in a second from the command line.
6. **Let tests drive frames.** Give the page a `?manual` mode and a `tick(dt, width, height)` handle. Do not time or capture through `requestAnimationFrame` in a hidden or automated tab: browsers throttle it.
7. **Version the script and the module together.** A cached script calling a new module fails quietly. In the audio thread that means silence.
8. **Look and measure.** Compiling shaders prove nothing about the picture. Take a screenshot after each visual change. For sound, check levels and draw a spectrogram, and say plainly that nobody has listened to it yet.

## Report honestly

State what ran: the build, the headless check, the browser, the frame time and where it was measured. A frame rate from a hidden or automated tab says little about the user's browser. Say what was not tested, such as phones, gamepads or how the sound actually comes across.

Ask before publishing, deploying or changing global tools.
