# blood-web

**An agent skill for building browser games, 3D scenes and sound in [Blood](https://blood-lang.org/).**

It teaches a coding agent to write an app in Blood, compile it to WebAssembly and run it with WebGL2 and AudioWorklet. No Three.js and no game engine.

The lessons come from two projects you can open in your browser:

- [Bloodline](https://github.com/vidya-hub/bloodline), a 3D racing game: [play it](https://playbloodline.vercel.app)
- [Swell](https://github.com/vidya-hub/swell), a simulated sea with an old wooden boat: [sail it](https://playswell.vercel.app)

[![Bloodline, a racing game written in Blood](https://raw.githubusercontent.com/vidya-hub/bloodline/main/docs/sunset.jpg)](https://playbloodline.vercel.app)

## Install

In your project folder:

```sh
npx skills add vidya-hub/blood-web
```

Then ask your agent for something like:

> Use blood-web to build a small 3D marble game that runs in the browser.

You need Blood installed. The skill was written and tested with **Blood 0.0.22** on macOS. Blood is pre-alpha, so later versions may differ.

## What is inside

| File | Covers |
| --- | --- |
| [SKILL.md](skills/blood-web/SKILL.md) | How to start, and the rules that save the most time |
| [wasm.md](skills/blood-web/references/wasm.md) | Exports, memory, traps and common compiler errors |
| [rendering.md](skills/blood-web/references/rendering.md) | What makes a scene look good, and causes of visual bugs |
| [water.md](skills/blood-web/references/water.md) | Waves, floating bodies, smoke, and physics that survives sudden changes |
| [mobile.md](skills/blood-web/references/mobile.md) | A sharp picture on phones, joysticks and menus |
| [audio.md](skills/blood-web/references/audio.md) | Generating sound, and what to check when there is none |
| [shipping.md](skills/blood-web/references/shipping.md) | Testing, recording, packaging and hosting |
| [starter](skills/blood-web/assets/starter) | A small app with a lit cube, arrow-key input and stereo sound |
| [live.mjs](skills/blood-web/assets/tools/live.mjs) | Times a page in a separate headless Chrome and lists its errors, with a phone mode for touch and sharpness |
| [mobile.js](skills/blood-web/assets/mobile/mobile.js) | Joystick, sharp enlarging and automatic quality, ready to copy |

## Try the starter without an agent

```sh
git clone https://github.com/vidya-hub/blood-web.git
cd blood-web/skills/blood-web/assets/starter
./build.sh
node check.mjs
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000. Use the arrow keys to spin and tilt the cube, and press **Start sound** to hear it.

## Porting existing code?

Use [blood-anything](https://github.com/vincentkoc/blood-anything). It translates functions from other languages to Blood and checks that they behave the same. Its skill inspired the layout of this one. The two projects are not affiliated with each other or with the Blood authors.

## Licence

[MIT](LICENSE)
