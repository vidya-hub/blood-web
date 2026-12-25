# Rendering without an engine

## Split the work

Blood writes a frame as a flat list of numbers: set this target, use this program, draw this mesh this many times. A short JavaScript loop reads the list and makes the WebGL2 calls. This keeps decisions in Blood and crosses the boundary once per frame.

- Keep shader source in Blood raw strings. Share one uniform block and one set of helper functions across programs.
- Generate meshes once, at load. Upload them and free the scratch memory.
- Draw repeated things with instancing. Write only the visible instances each frame.
- Check every shader's compile and link log on load, and stop with the message.

In Bloodline, 3.4 million triangles took about 80 draw calls. Blood spent 0.6 ms building a frame's commands on an M4 Pro.

## What makes it look good

In rough order of effect for the effort:

1. A strong light: low sun, warm key, cool sky fill, and shadows.
2. HDR targets with a filmic tone curve, then bloom.
3. Reflections on shiny surfaces. A small cube map, redrawn two faces per frame, is enough.
4. Haze that matches the sky colour with distance.
5. Ambient occlusion and contact shadows.
6. Motion blur from camera movement, masked off the subject.

Get the first two right before adding the others.

## Mistakes worth recognising

| What you see | Likely cause |
| --- | --- |
| Dark horizontal bands across flat ground | A half-resolution pass samples depth between rows. Snap to real texels with `texelFetch` and rebuild the position from that texel's centre. |
| Dark lines only at the screen edge | Occlusion samples fall outside the screen. Skip them. |
| A pattern missing from one side of a sign | The test used the world normal on a rotated object. Test in object space. |
| Holes or lit insides on curved bodywork | Flipped normals, or a cut-out that reaches past its panel. Take normals from the surface directions, not from a guess about which way is out. |
| Text on a model is unreadable or glows | Albedo too bright under HDR. Keep white paint near 0.55. |
| A large dark rectangle on the ground or water | Points outside the shadow map count as shaded. Test depth as well as the sides, and fade at the edge. |
| A moving light leaves separate dots | One sprite per time step. Stretch each along its velocity until they overlap. |
| Letters or arrows mirrored | The two faces need opposite horizontal directions. |

Change one thing, then take a screenshot from the same camera.

## Worn materials without image files

Generate a few tileable layers at load, such as wood grain, chipped paint and rust, and mix them in the shader. Let wear follow a cause: paint goes first at seams and edges, rust runs down from nails, weed grows at the waterline. Even noise over everything looks like dirt, not age. Say that the textures are generated if the user asked for real ones.

## Frame time

- Measure real GPU cost with `gl.readPixels` of one pixel after the frame. That forces the work to finish.
- **That cost is not a frame rate.** Confirm it live with [../assets/tools/live.mjs](../assets/tools/live.mjs). Swell cost 14 to 16 ms a frame. It ran at 60 in Chrome and at 30 in an editor's preview pane.
- If lowering resolution does not help, the limit is elsewhere: simulation, uploads, geometry, or the window itself. Remove one part at a time, and include a control that only clears the canvas.
- Timer queries around single draws overlap on Apple graphics chips, so their totals mean little.
- Measure with nothing else running, your own tests included.
- `requestAnimationFrame` intervals include other tabs, a hidden window and power saving.
- When lowering resolution to save time, check that it helped. If it did not, something else sets the pace, so put the quality back. Without this check, a page in a throttled tab slides to its ugliest settings.
- Give that control a lowest level that still looks good. See [mobile.md](mobile.md) for one that also climbs back up.
- Cap `dt` at 0.1 s, and step physics at a fixed rate inside.
