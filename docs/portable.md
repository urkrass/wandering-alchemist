# Offline classroom edition

Save the game as `The-Wandering-Alchemist.html` and open it in desktop Chrome. The live village title, opening cinematic, wardrobe, illustrated folio, village map, voices and complete solo chapter work from this file. Keep it at the same path to continue a saved journey on the same browser profile. The title’s **Open online edition** button opens multiplayer, and **Classroom** opens the student guide when internet access is available. [Open the offline edition](https://urkrass.github.io/wandering-alchemist/offline/The-Wandering-Alchemist.html)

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

## Release details

The release file is 11,701,056 bytes (11.16 MiB). This build embeds the live village preview, the 3D opening and its narration, both loading illustrations, the aerial village map and pocket map, the joystick for touch input, Overpass Variable, the interactive wardrobe, character rigs, the orange cutaway, the engraved stamp tray, the river winch and hinged chest, village scenery, dialogue and audio. The SHA-256 digest of the local release build is `b5f0044a858bc3f286a00e77b79e9f8f81c5514cca91225fb69b5f6bab62bbb6`.

| Browser check | Result |
| --- | --- |
| Direct file, software WebGL | Chromium rendered the live village title, loaded one variable font, entered the village, opened the map and folio, and played audio. The browser made one file navigation and zero network requests. |
| Wardrobe and field atlas | An offline player dressed the Archivist, turned the character, selected headwear directly, restored the outfit after reloading, inspected Mara’s specimens, tracked lavender. |
| Physical workbench | A saved workshop journey opened the 3D bench. All six physical pours reached the saved chapter in recipe order, and returning to the folio opened the stopper stage. |
| Full solo chapter, Canvas 2D | The offline journey completed all three collections, the sluice, ferry board, drying strips, blend, stopper and fountain ending, then reloaded and restarted. |
