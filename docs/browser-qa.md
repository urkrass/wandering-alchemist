# Browser QA and performance

## Material 3 release

The title’s primary action, classroom access, accessible slider and controls tabs were exercised at 1280×800, 390×720, 320×568 and 812×375 in Chromium. A phone shows both launch actions on first view. Opening the full-screen wardrobe, dropping an item, turning the traveller, selecting a worn garment, saving, and reopening all work through the normal interface. The test also checks that correcting an invalid room invitation clears its error.

For the navigation regression, the same Chromium route followed two corners on the way to the sluice. Before the change, the largest position difference between consecutive frames was 39.46 CSS pixels. With damped screen position and heading, the largest difference was 2.97 pixels in that comparison. In reduced-motion mode the pointer stayed fixed while its heading changed. The final build also limits each visible normal-motion turn to eight degrees after a slow frame. A repeat recorded 3.14 pixels while walking and 7.31 pixels during destination reselection. The automated test checks both normal and reduced-motion runs.

The two-player browser run used a disposable classroom on loopback and ended with both players at the fountain. Reloading restored the guest seat, and a host restart reset both journals. The separate Chromium tests also exercised the controls coach, all seven quest diagrams, 3D pouring, and the non-WebGL renderer. Free Uizze checks plus a separate visual review covered the main launch, focus and responsive states. One review change replaced the initial still-life title with a close view of the actual characters exchanging a sample.

[Chapter selection](media/title.webp) · [Fitting room](media/wardrobe.webp) · [Village plan](media/village-plan.webp) · [Settings](media/settings.webp) · [Recipe](media/workshop.webp)

## Field atlas update

The first-visit guide advances after walking, inspecting an object and opening the map or folio. The controls replay and skip actions, outfit selection and restoration after reload, direct specimen inspection, route selection and pocket map folding were exercised through the normal interface. Separate viewport checks covered 320-pixel portrait and short landscape windows. [Visual design](field-atlas.md) · [The specimen request](media/maras-specimens.webp) · [Wardrobe](media/wardrobe.webp)

Two independent classroom clients kept their own outfits through reconnection and reset. The older SDK joined the same test room as the updated SDK. Four quest-navigation tests cover new samples, cooperative wheel and treadle assignments, the completed chapter and unobstructed path segments.

## Chapter playthroughs

- The full hosted-build solo browser test travelled to the nine sites using the clickable map and real pathfinding. It accepted Mara’s folio, matched all three seals, collected the samples, saved and reloaded, wedged the sluice, read the ferry board, compared three drying witnesses, blended the recipe, worked the treadle, delivered First Ferry, displayed the ending and restarted.
- Two independent Chromium processes in separate profiles created and joined the same Colyseus room through the forms. They divided the expedition, compared molecular structures, shared their sample case, opened the wheel and latch together, filled and stoppered the flacon together, and reached the same ending. The guest reloaded and reclaimed its seat. A host restart reset both journals. This full-length run used a private loopback backend serving the same rules as production.
- A file-origin Chromium session completed a full solo playthrough with networking disabled. It verified the save after reload, both solo mechanisms and the ending. The embedded edition ships the scene, four character models, fonts, voices, music and effects together.
- A separate two-profile test exercised the five generic room templates and Tide House. See the classroom QA record for scope and outcomes.
- The release includes [screenshots](media/) and a [browser gameplay recording](media/gameplay.mp4). The film shows live game interactions, including shots started from saved chapter states. The moving shot is a frame-locked capture. Its playback rate is independent of the benchmark below.

A separate browser replay opened the physical blending bench through the normal village interaction, poured vanilla, and confirmed that the village journal and saved chapter both reflected the dose. [Instrument view](media/instruments.webp)

With WebGL and GPU acceleration disabled, Chromium reached the ending and restarted on a fresh run, including save recovery, the timed mechanisms and blending. At 960 × 635, the Canvas renderer averaged 57.6 frames/s in a five-second sample with a median frame interval of 16.7 ms. It displays directional animation sheets baked from the same rigged cast. Two independent Chromium profiles with WebGL disabled also completed the shared chapter, recovered the guest seat after a reload and reset both journals from the host.

## Initial release measurements

A separate fresh Chromium 143 profile at 1280 × 720, using SwiftShader and a 1024 × 576 render buffer, averaged **22.6 frames/s at rest** and **15.7 frames/s while walking** over two six-second intervals. The title reached network idle in 0.61 seconds. Clicking Start reached the chapter in 2.23 seconds. Resource timing reported 6,489,855 encoded bytes during the sample and 16.4 MiB of JavaScript heap. No page exceptions occurred. Reproduce with `python tests/browser_profile.py`. These are browser measurements from a software rasterizer.

The production frontend was served locally to Chromium with SwiftShader, an entirely CPU-based WebGL implementation. The run used a 960 × 635 CSS-pixel viewport and a 768 × 508 render buffer. While several browser tests and captures shared the machine, click-to-ready was 3.14 seconds. A 5.45-second sample averaged 4.4 animation callbacks per second. The JavaScript heap was 19.6 MiB. That heap figure excludes decoded textures, GPU resources, browser-process memory and other tabs.

The first build, drawing full scenery in SwiftShader, used 68.9 MiB of JavaScript heap and averaged 2.5 animation callbacks per second in a comparably contended run. The compatibility path for software WebGL now reprojects colour and depth images baked from the same full-resolution scene. The characters, interactions, river and shared world changes still update live. For a scenery-only GPU-finished sample after warm-up, the median frame took 53 ms; measured frames ranged from 40 to 89 ms. An accelerated browser draws the original geometry.

The settings page under **Graphics on this device** shows recent frame rate, render resolution and JavaScript heap where the browser exposes it. No performance telemetry leaves the browser. Physical classroom computers and a human-timed 10–15 minute first playthrough remain unmeasured.

## Repeat locally

Install root, backend and SDK lockfiles. Build the game. Install Python Playwright, Pillow and Chromium for UI tests. CHROMIUM_PATH can select an installed Chromium executable.

```sh
npm test
npm test --prefix server
npm run test:chapter --prefix server
npm run build
python tests/browser_solo.py --media
python tests/browser_coop.py
python tests/browser_field_atlas.py
python tests/browser_pocket_map.py
python sdk/tests/classroom_browser.py
```

Hosted rooms use secure WebSockets. The load-test record distinguishes actual public network timing from loopback latency. The tests create project-owned sessions and clear them on completion.
