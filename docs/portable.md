# Offline classroom edition

Download the single HTML file from the published game’s offline folder, then open it in desktop Chrome. The full solo chapter, illustrated atlas, field folio, music, original dialogue and effects work without an internet connection. Keep the file at the same path when continuing a saved journey. Chrome associates local-file storage with the file’s location. The online edition and Classroom links open the published multiplayer and student materials when connectivity is available.

The portable build uses the same game entry and Vite production transforms as the hosted build. It folds dynamic imports into a single module and embeds fonts, artwork, skinned character models, sound clips and software-rendering plates inside the page. Software and typeface licence notices travel with the file.

## Build and check

Run from the repository root after installing dependencies.

```sh
node scripts/standalone.mjs dist/offline/The-Wandering-Alchemist.html https://urkrass.github.io/wandering-alchemist/
python -m pip install playwright
python -m playwright install chromium
python scripts/verify-standalone.py dist/offline/The-Wandering-Alchemist.html
```

The optional final build argument sets the published site for the two online links. Omitting it produces a solo-only title page. The verification script can use an existing Chromium binary through the `CHROMIUM_EXECUTABLE` environment variable.

## Verification

On 9 December 2026, Chromium opened the 9.60 MiB file directly from disk with network access disabled. A byte-level audit found every one of the 37 shipped images, character models and audio tracks in the HTML. Three text faces loaded and ten Web Audio buffers decoded and started in the smoke test. Chromium recorded a single file navigation plus internal blob resources. The title appeared in 1.70 seconds and chapter entry took 1.95 seconds in this software-rendered test run.

A separate offline UI playthrough matched seals, collected the samples, reopened a saved game, operated the sluice, read the ferry board, filed the drying strips, blended and stoppered the fragrance, reached the fountain ending and restarted the chapter. Both tests completed without a page exception. Startup time varies with the browser and machine.
