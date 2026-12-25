# Water, floating bodies and smoke

From building [Swell](https://github.com/vidya-hub/swell), a sea with a boat on it. The first half is specific to water. The second applies to any simulation.

## A sea that looks like one

- **Take wave sizes from a measured spectrum**, such as JONSWAP, driven by wind speed and fetch. Sums of a few sine waves repeat visibly.
- **Give each wave its own speed**: `omega = sqrt(9.81 * k)` in deep water. Long waves outrun short ones. This does more for realism than extra detail.
- **Use several tiles of unrelated sizes** and split the wavelengths between them. Swell uses 1024 m, 143 m and 19 m, 256 x 256 each. One tile shows its repeat.
- **Move points sideways as well as up**, to sharpen crests. The surface is then no longer `height(x, z)`: to find the water at a place, solve for the point that moved there. A few fixed-point steps are enough.
- **Put foam where the surface folds**, and let it fade slowly.
- **Fade detail into roughness with distance.** Otherwise far water sparkles and crawls.

In Swell three tiles take about 4 ms a step in WebAssembly and the wake patch about 1 ms, on an M4 Pro. This is work per step, whatever the screen size.

## A boat that sits in the water

- **Fill the hull with small blocks.** Each one under water pushes up by the weight of water it displaces. Floating, rolling and righting follow without special cases.
- **Float on the surface that is drawn.** Physics and picture must read the same height, the wake included. If they differ, the hull hovers or sinks.
- **A pressed-down wake needs the hull's own volume put back.** Pressing on the water makes a good wake but digs a pit. Seen from outside, the hull fills that pit. Add the displaced depth back where you draw and where you float.
- **Look up the wake at the final position**, after the sideways movement. Otherwise it slides off the hull.
- **Added mass applies only when wet.** Left on, a boat in the air falls too slowly. Check for 9.8.
- **Discard water inside the hull**, or waves appear on deck.

### Pictures and causes

| What you see | Likely cause |
| --- | --- |
| A trench round the hull | The pressed-down water is drawn without the hull's volume added back. |
| Grainy or torn reflections of the boat | Screen-space search. Draw the boat again, mirrored in the water plane, and sample that. |
| A bright strip under the waterline | The submerged hull is lit as if in air. Absorb light by depth, red first. |
| The underwater edge is jagged | Refraction follows the tiny ripples. Bend it by the broad slope only. |
| A large dark rectangle on the water | Points outside the shadow map are treated as shaded. Test all three axes, depth too, and fade at the edge. |

## Make it survive anything

**Cap what a sudden change can do.** Velocity found by subtracting two frames is huge when the scene jumps. Drag grows with its square, so one bad frame can launch an object. In Swell, going from storm to calm threw a 17-tonne boat 1.8 km up, and every steady-weather test still passed.

- Limit the measured flow to a speed the real thing could reach.
- Limit the speed used in the drag coefficient, so a step cannot reverse the motion it opposes.
- When the scene changes on purpose, set objects down on the new surface with no velocity.
- Test the jump itself: run in one state, switch in a single step, and check height and speed.

**Test against the world, not against your own output.** Useful checks: wave height from the spectrum, crest speed, the Kelvin wake angle of about 19.5 degrees, falling at 9.8, floating at the right depth. One Swell test accepted the trench round the hull because it only confirmed what the code did. When a picture looks wrong and the tests pass, doubt the test.

**Drive sound and picture from one value.** The engine's speed sets both the thumps and the smoke puffs, so they agree without syncing.

## Smoke

- Puff once per cylinder firing. Black smoke means high load at low speed, not just high throttle.
- Start with the boat's own velocity, then ease toward the wind.
- Release several overlapping puffs along the path covered in the frame. One per firing looks like beads.
- Break up the edges with noise, or puffs look like balls.
- Soot absorbs light. Lighting it like water vapour makes it glow.

## Players in tests

A plain robot that steers with the real inputs shows whether a level can be won. Run it on several random layouts, and check that doing nothing loses. It says nothing about whether the game is fun or fair to a person.
