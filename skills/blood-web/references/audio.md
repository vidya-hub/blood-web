# Sound from Blood

## How it runs

The same module runs a second time inside an `AudioWorklet`, with its own memory. The page sends a small array of controls once per frame. Blood fills one block of samples per channel.

- Pass the module's bytes through `processorOptions` and compile them in the worklet's constructor.
- Zero the synth state yourself.
- Smooth every control per sample. Raw per-frame steps click.
- Send continuous values. For one-off events, send a value that changes and let Blood notice the change.
- Set the master level to 0 on pause. Do not tear the node down.

A 384-tap convolution on two channels, five extra engines, echoes and a full music track used about 3% of one core on an M4 Pro.

## Making it convincing

- **Model the cause.** Stacked sine waves sound like a toy. For an engine, send one pressure pulse per cylinder firing through resonant pipes, with small differences between cylinders. Uneven timing between banks gives the burble.
- **Match the machine.** A slow three-cylinder diesel needs separate, slightly uneven thumps. The same code at a car's engine speed sounds like a car.
- **Add short noise reflections.** Convolving with a brief decaying burst of filtered noise makes a tone sound like metal and air.
- **Place other sources.** Pan them, dull them with distance, and shift their pitch by closing speed.
- **Start pulses at their exact time inside a sample**, and round the corners of sawtooth waves. Both remove harsh digital noise.
- **Mix for laptop speakers.** They lose most sound below about 150 Hz, so weight needs energy from 200 Hz to 2 kHz.
- **Leave headroom.** Aim near -14 LUFS and never clip. Constant loudness is tiring.

## No sound?

Check in this order:

1. Has the user clicked or pressed a key? Browsers block sound until then. Call `resume()` in that handler, and again on later input if the context is not `running`.
2. Is it muted, paused, or in a page muted for recording?
3. Is an old cached script calling a new module? Version both together.
4. Did the worklet throw? Handle `onprocessorerror` and show it on the page.
5. Connect an `AnalyserNode` before the output and read its level. This separates "no signal" from "speakers off".

## Checking without ears

Run the synth from the command line for each situation: idle, flat out, crash, silence. Check for NaN, clipping, DC offset and level. Write WAV files, then draw a spectrogram:

```sh
ffmpeg -i race.wav -lavfi showspectrumpic=s=1200x400:scale=log:fscale=log spec.png
ffmpeg -i race.wav -af ebur128=peak=true -f null -
```

This finds missing bass, dull tones and one sound burying another. It cannot tell you whether the result is good. Give the user a file to listen to.
