# Phones: sharp picture and touch

Plan for phones from the start. [../assets/mobile/mobile.js](../assets/mobile/mobile.js) holds tested code for everything below.

## Blurry on a phone

Phones pack two to four pixels into each page unit. If the canvas holds fewer, the browser stretches it and the whole picture turns soft. Compare `canvas.width` with `clientWidth * devicePixelRatio` before touching any shader.

| Cause | Fix |
| --- | --- |
| `devicePixelRatio` capped at 2, or multiplied by a scale | Size the canvas to the screen's true pixels. Draw smaller only on purpose. |
| The browser stretches the smaller picture | Draw to a texture and enlarge it yourself as the last step, along edges. |
| An automatic speed control keeps cutting | Give it a lowest level that still looks good, and undo any cut that bought no speed. |
| Motion blur tuned on a desktop | Cut it hard on small screens. Bloodline went from 0.75 to 0.22. |

Swell drew 585 by 1266 pixels for a 1170 by 2532 screen, a quarter of them. It now starts at 975 by 2110, enlarges to the full screen, and moves up or down from there.

- **Spend on pixels before effects.** On phones, reduce shadows and scenery first, and resolution last.
- **Choose the speed to protect.** Bloodline cuts quality below about 40 frames a second. Swell, being slow and calm, waits until about 29.
- **`device-pixel-content-box` can mislead.** Phone emulation reports it without the density, so trusting it made the picture worse than before. Use it only when it agrees with the page size. Not every browser has it.
- **Compare at real pixels.** Crop the same spot from the old and new versions, side by side, both still and at full speed. A shrunken screenshot hides the blur.
- Changing the canvas size clears it, so set it only when it changes and draw in the same task.

## Upright screens

A camera with a fixed vertical angle shows very little width on an upright phone, so the subject runs off both sides. Widen the angle as the screen narrows. The starter keeps the full width below square. Bloodline widens by up to 1.45 times, so the road does not look too far away.

## Touch controls

- A stick for direction, and separate buttons for actions held at the same time. Use pointer events, remember each `pointerId`, and capture it, so two thumbs work together.
- Leave a small dead zone in the middle and ease outwards.
- Let go of everything on `blur`, `pointercancel`, pause and hidden controls. Otherwise the engine sticks on.
- Set `touch-action:none` on the canvas and controls, and turn off text selection and the long-press menu.
- Keep controls clear of notches with `env(safe-area-inset-*)`. This needs `viewport-fit=cover` in the viewport tag. Make buttons at least 44 px.
- Detect fingers with `(pointer:coarse)` and with the first real touch. Screen width does not tell you.
- Start sound from `pointerup` or `click` as well as `pointerdown`. Some browsers ignore the earlier event.

## Menus

- Show the scene and the controls. Put everything else behind one labelled button that is always in reach.
- Hide panels with a class on `body`. An `#id` rule that sets `display` beats a class rule, and leaves that panel showing.
- Hide sliders rather than removing them if the code reads their values.
- In a game with danger, opening the menu should pause.

## Test it

```sh
PHONE=390x844x3 node live.mjs http://localhost:8000 5 script.js shot.png
```

`PHONE` is width, height and density. The result lists each canvas as `drawn` against `screen`, and a smaller `drawn` means blur. If you enlarge the picture yourself, check your scene's own size too: the canvas will always look right. The script can press real fingers: `await touch('touchStart', [[x, y, 1], [x2, y2, 2]])`, then `touchMove` and `touchEnd`. List every finger still down each time.

- Try 390x844, 844x390 and 320x568. Check that nothing overlaps or leaves the screen.
- Steer with one finger while another holds a button, then lift both and confirm that everything stops.
- This shows layout and logic. It does not show a phone's speed, heat or sound, so say that and ask for a try on a real one.
