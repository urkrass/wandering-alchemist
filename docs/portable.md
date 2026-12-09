# Offline classroom edition

Save the game as `The-Wandering-Alchemist.html` and open it in desktop Chrome. The wardrobe, controls guide, illustrated folio, village map, voices and complete solo chapter work from this file. Keep it at the same path to continue a saved journey on the same browser profile. The title’s **Open online edition** button opens multiplayer, and **Classroom** opens the student guide when internet access is available. [Open the offline edition](https://urkrass.github.io/wandering-alchemist/offline/The-Wandering-Alchemist.html)

## Build and check

From the repository root, install the JavaScript dependencies, build the release and run the checks below. The verification scripts open the file directly with browser networking disabled.

```sh
npm ci
node scripts/standalone.mjs dist/offline/The-Wandering-Alchemist.html https://urkrass.github.io/wandering-alchemist/
python -m pip install playwright Pillow
python -m playwright install chromium
python scripts/verify-standalone.py dist/offline/The-Wandering-Alchemist.html
python tests/browser_field_atlas.py --file dist/offline/The-Wandering-Alchemist.html
python tests/browser_bench.py --file dist/offline/The-Wandering-Alchemist.html
python tests/browser_solo.py --file dist/offline/The-Wandering-Alchemist.html --canvas
```

The optional URL argument configures the links to the published edition. Omit it for a solo-only title page. To use an existing Chromium installation, set `CHROMIUM_EXECUTABLE` for the first check and `CHROMIUM_PATH` for the remaining checks.

## Release verification · 9 December 2026

The release HTML is **16,358,825 bytes (15.60 MiB)**. A byte comparison confirmed 54 embedded game assets, including all six illustrated specimens and instruments, both dressing-room views, four rigged character models and 26 audio files. Fonts, styles, JavaScript and software notices are also embedded.

The SHA-256 digest for the tested download is `0352547641e2d1e31d9be80ac795c5a402b0eaf85c1f2fd041e6bbd39131b29b`.

| Browser check | Result |
| --- | --- |
| Direct file, software WebGL | The title appeared in 3.49 seconds and chapter entry took 4.05 seconds at 1060 × 720. Chromium loaded three font faces, decoded nine audio buffers and started nine audio sources. It recorded one file navigation, internal blob resources and zero HTTP or WebSocket requests. |
| Wardrobe and field atlas | The tester chose an Archivist in madder wool with a work cap and field book, rotated the preview and played its walk cycle. The outfit persisted after reload. Walking advanced the controls guide. Mara’s three mounted illustrations decoded, and choosing lavender set the pocket map and compass to its route. The controls guide could be replayed from Settings. |
| Physical workbench | A saved workshop journey opened the 3D bench. All six bottle pours reached the saved chapter in recipe order. Returning to the folio showed the stopper stage. |
| Full chapter, Canvas 2D | With WebGL disabled, a fresh journey completed the three collections, sluice, ferry board, drying strips, blend, stopper and fountain ending. The test also checked an incorrect wax seal, resumed after reload and restarted the finished chapter. A five-second sample at 960 × 635 averaged 32.7 frames per second on this host. |

All four checks completed without a page exception. Timing and frame rate are measurements from this Chromium host and vary by device.
