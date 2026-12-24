# Test, record and ship

## Test without a browser

Load the module in Bun or Node and call the exports, as the starter's `check.mjs` does. Useful checks:

- The module imports nothing from the host.
- State starts clean from memory filled with NaN, and stays finite over minutes.
- A scripted player finishes the game at more than one skill level. This tests balance as well as rules.
- Mesh indices stay inside the vertex count.
- Sound stays clean in every situation.

## Test in a browser

- Use `?manual` and `tick(dt, w, h)` for repeatable frames at any size.
- To capture a frame, draw and copy the canvas in the same task. WebGL clears it afterwards.
- Clear held keys on `blur`, or they stick.
- Test a page that has been loaded before, not only a fresh one. That is where stale caches show up.

## Record video

Recording in the user's own browser window slows their machine and breaks if they switch tabs. Use a separate headless browser at low priority, or ask first.

- Step the simulation 1/60 s per captured frame, however long each takes.
- Save the audio controls for each frame, then render the sound offline from the same module. Picture and sound stay in step.
- `canvas.toBlob` and `convertToBlob` can drop to about one frame a second in a hidden page. `getImageData` avoids that encoder. Bloodline's raw-frame recorder was not finished, so test this before relying on it.
- Test the ending first. A wrong cut point is costly to find after a full capture.

## Package

- **One file:** put the module in the page as base64 and inline the script. The game then opens with a double click and needs no server.
- **A folder:** serve `dist/` with versioned names for the script and module.

## Host

Any static host works. Serve only `dist/`. On Vercel, set `outputDirectory` to `dist` and leave the build command empty, because the host has no Blood compiler. After deploying:

- Fetch the page and the `.wasm` file, and confirm the type is `application/wasm`.
- Confirm that source and `.env` files return 404.
- Play it from the public address.

`vercel link` writes a token to `.env.local`. Keep it out of git.

## Before a public push

- Ignore `.blood/`. It is a large compiler cache.
- Add `* text=auto eol=lf` to `.gitattributes`, or `build.sh` can break after a checkout on another machine.
- Search the files for home folder paths, email addresses and keys. Commit with a no-reply address if the user's email is private.
- Clone the public repository somewhere new, then build and test that copy.
