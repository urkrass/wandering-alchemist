# Browser QA and performance

## What passed

- The full hosted-build solo browser test travelled to the nine sites using the clickable map and real pathfinding. It accepted Mara’s folio, matched all three seals, collected the samples, saved and reloaded, wedged the sluice, read the ferry board, compared three drying witnesses, blended the recipe, worked the treadle, delivered First Ferry, displayed the ending and restarted.
- Two independent Chromium processes in separate profiles created and joined the same Colyseus room through the forms. They divided the expedition, compared molecular structures, shared their sample case, opened the wheel and latch together, filled and stoppered the flacon together, and reached the same ending. The guest reloaded and reclaimed its seat. A host restart reset both journals. This full-length run used a private loopback backend serving the same rules as production.
- A file-origin Chromium session completed a full solo playthrough with networking disabled. It verified the save after reload, both solo mechanisms and the ending. The embedded edition ships the scene, four character models, fonts, voices, music and effects together.
- A separate two-profile test exercised the five generic room templates and Tide House. See the classroom QA record for scope and outcomes.
- The release includes [screenshots](media/) and a [31-second browser gameplay recording](media/gameplay.mp4). The film shows live game interactions, including shots started from saved chapter states. The moving shot is a frame-locked capture. Its playback rate is independent of the benchmark below.

## Measurements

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
python sdk/tests/classroom_browser.py
```

Hosted rooms use secure WebSockets. The load-test record distinguishes actual public network timing from loopback latency. The tests create project-owned sessions and clear them on completion.
