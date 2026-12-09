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

On 9 December 2026, Chromium opened the **16,035,873-byte (15.29 MiB)** release HTML directly from disk with networking disabled. A byte-level audit found all 48 shipped media files in the HTML, including the four rigged models, character animation atlases, village plates and voice recordings. The smoke test loaded three font faces, decoded ten Web Audio buffers and started eleven audio sources. Chromium recorded one file navigation and internal blob resources, with zero HTTP or WebSocket requests. The title appeared in 0.84 seconds and chapter entry took 0.87 seconds in this software-rendered run.

The physical-bench test resumed a saved chapter after the drying-strip investigation. Through the workshop interaction, the tester opened the 3D glassware, selected and poured all six measures into the flacon, then returned to the village. The saved blend and the workbench's stopper stage both reflected those pours.

A separate offline playthrough disabled WebGL and verified that the village used the Canvas 2D compatibility renderer. Starting with a new folio, the tester matched the seals, collected all three samples, reopened the saved chapter, operated the sluice, read the ferry board, compared the drying strips, blended and stoppered the fragrance, reached the fountain ending and restarted. The compatibility version uses the folio's blending controls. During its five-second sample at 960 × 635, Chromium averaged 58.2 frames per second on this host. All three browser checks completed without a page exception. Loading and frame rates vary with the browser and device.
