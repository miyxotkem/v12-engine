<p><img src="assets/hero.png" width="100%" alt="The V12 engine pulled apart in 3D, with a list of its seventeen parts on the left and a slider from Assembled to Exploded below"></p>

# V12 engine

Take a V12 engine apart in your browser, and hear how each part works.

[Try it live](https://v12-engine.hothinhphat06.workers.dev/) or [run it yourself](#run-it-yourself).

## Main objectives

1. Show how the parts of a V12 fit together, by letting you pull them apart and put them back
2. Explain each part in under 30 seconds, while you watch it move
3. Open in a browser with nothing to install

**Not a goal:** copying one particular car's engine. This is a model for learning how a V12 works, not for engineering work.

## Target audience

**Curious people** who have heard of pistons and camshafts but never seen how they work together. You don't need to know anything about engines to start.

**Also useful for** teachers and students who want something to turn around and point at.

## Features

- **Exploded view:** drag one slider to take the engine apart or put it back together
- **17 parts to explore:** pick one from the list or click it on the engine, and it appears on its own, moving
- **Narration you can follow:** every part has a voiceover, and each word lights up as it's spoken
- **See what's normally hidden:** air, fuel, oil, coolant and exhaust flow through the parts that carry them
- **Moves like the real thing:** the pistons follow a proper firing order, and the camshafts turn at half the speed of the crankshaft
- **Adjusts to your computer:** it lowers the picture quality if things get slow, and cuts down on movement if your system asks for that

### A closer look

<p>
  <img src="assets/detail-1.png" width="49%" alt="Twelve pistons on a see-through crankshaft, one lit by combustion, beside the narration text">
  <img src="assets/detail-2.png" width="49%" alt="The intake manifold with blue dots showing air flowing through its pipes, beside the narration text">
</p>

Left: the pistons firing, with the crankshaft shown as glass. Right: air flowing through the intake manifold.

## How to use it

1. Wait a moment for the engine to come apart, or press **Introduction** for a short tour.
2. Drag to rotate and scroll to zoom.
3. Pick a part to see it work and hear about it.
4. Press **Back to engine** to choose another.

While a part is open, you can also use the keyboard: `Space` plays or pauses, `M` mutes and `Esc` goes back.

## Run it yourself

There's nothing to install or build. You need a browser with WebGL 2 and an internet connection, because Three.js loads from the web.

```sh
git clone https://github.com/miyxotkem/v12-engine.git
cd v12-engine
```

Then open `index.html` in your browser.

### Tests

The tests click through the app in a real browser. They need Node.js and Chrome, and are set up for Windows.

```sh
npm install --no-save playwright-core
node tools/test.mjs controls
node tools/test.mjs parts
```

## How it's built

Made with **JavaScript** and **Three.js**, and hosted on **Cloudflare Workers**. The whole app is one HTML file, plus the audio.

```text
v12-engine/
├── index.html      the app: 3D engine, controls and narration text
├── audio/          one voiceover per part, plus the introduction
├── assets/         pictures for this page
├── worker.js       serves the audio in pieces, which Safari needs
├── wrangler.jsonc  Cloudflare settings
└── tools/
    ├── scripts.json   what the narrator says
    ├── narration.py   cuts the recording and times every word
    └── test.mjs       browser tests
```

- **No 3D model files.** Every bolt, gear and spring is made in code, along with the metal textures.
- **One crank angle drives the engine.** Pistons, valves, camshafts, chains and sparks all take their position from it, so they stay in step.
- **The words match the voice.** `narration.py` compares the recording with the script letter by letter, and stops if they differ.

## Questions and ideas

Found a bug or have a suggestion? [Open an issue](https://github.com/miyxotkem/v12-engine/issues).

## Credits

- [Three.js](https://threejs.org/) for the 3D graphics
- [ElevenLabs](https://elevenlabs.io/) for the narration voice
- [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans) for the lettering

## License

[MIT](LICENSE)
