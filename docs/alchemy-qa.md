# Playing through the alchemical expansion

[Current desktop folio](media/folio-restored-desktop.webp) · [Current touch folio](media/folio-restored-mobile.webp)

The walkthrough and measurements below were recorded for the initial workshop release on 10 December 2026. Its recordings show the original expansion interface.

A fresh solo traveller visited Elise’s satchel, read seven Codex entries and annotated the bonded carbon in a skeletal structure. An incorrect mark kept the exercise open. The correct mark awarded personal mastery. The traveller bought two measured charges from Ione and three pieces from Ada, then reached the workshop through the village.

The bench blocked the assembled apparatus until the player extended the stone floor and installed an extraction hood beside the work table. The traveller walked through the room, ran the six-plus-six-millimole investigation, identified the ester from its structure, passed the inspection and delivered the batch to Mara. The ledger showed **97 coins and 470 XP**. Reloading, exporting a journal, rejecting an invalid import and restoring the valid copy retained the order. Both 1152 × 720 desktop Chromium and the 390 × 740 touch standalone completed the journey without an uncaught JavaScript exception. The offline run generated zero HTTP requests.

Two separate browser processes joined a local classroom room. The host granted construction rights. The guest extended the floor and the host installed the hood. Both saw the same laboratory and the shared purse change from 90 to 86 to 78 coins. Independently, the ferry assay tests exercised the analytical commission with desktop and touch controls. The two-client transaction, reconnect, service restart, journal authentication and student-template tests live alongside the server.

[First commission recording](media/alchemy-commission.mp4) · [Cooperative construction recording](media/alchemy-coop.mp4) · [Two-receiver separation](media/alchemy-fractions.mp4) · [Multiplayer measurements and recovery](laboratory-multiplayer.md)

## Captures

The recordings use the game viewport at normal speed, with cuts between actions. The co-op recording places the host on the left and guest on the right. The apparatus close-up starts with previously earned stock and follows the two receivers during separation. The recordings are silent. Stills come from the browser runs.

| Village and manuscripts | Workshop and science |
| --- | --- |
| [Village and merchants](media/alchemy-village.webp) | [Construction plan](media/alchemy-ground-plan.webp) |
| [Elise’s field leaf](media/alchemy-manuscript.webp) | [Furnished interior](media/alchemy-interior.webp) |
| [Codex tree](media/alchemy-codex.webp) | [Glassware and safety feedback](media/alchemy-apparatus.webp) |
| [Marking a bond site](media/alchemy-field-plate.webp) | [Reaction sample](media/alchemy-characterize.webp) |
| [Reagent trade](media/alchemy-trade.webp) | [Ferry instrument](media/alchemy-ferry-assay.webp) |
| [Shared workshop](media/alchemy-coop.webp) | [Touch and offline interior](media/alchemy-phone.webp) |

## Browser performance

Chromium 140 ran under Linux software rendering. The village samples used fresh profiles, the same 1280 × 720 viewport, the same starting camera, a 4.5-second warm-up, six seconds idle and six seconds holding the walk key. WebGL runs alternated between release `97e90cf` and the expansion in the order baseline, expansion, expansion, baseline. The software-WebGL drawing buffer was 844 × 475 for all four runs. FPS varies with shared host load, particularly in the walking sequence. An accelerated laptop or phone still requires a separate hardware measurement.

| Village measurement | Base game | Expansion |
| --- | ---: | ---: |
| Software WebGL idle, FPS range | 6.4–7.9 | 8.9–11.9 |
| Software WebGL walking, FPS range | 5.6–5.8 | 3.6–9.4 |
| Software WebGL title network idle, mean | 1.35 s | 1.25 s |
| Click through opening skip to playable world, mean | 12.16 s | 8.04 s |
| JavaScript heap after walking, mean | 26.2 MiB | 31.7 MiB |
| Resource bytes received by the end of the sample, mean | 6.32 MiB | 7.12 MiB |
| Forced Canvas idle / walking, one paired run | 4.0 / 1.7 FPS | 4.7 / 6.4 FPS |

The local HTTP distribution grew from 15.52 to 16.58 MiB. These totals include optional rooms, artwork and examples. The journal, workshop and apparatus modules load when first needed. The offline HTML used for the completed touch test was 12.70 MiB.

The editor stress test created three valid properties through the construction reducer, loaded each into an ordinary village session and opened the planner. After settling, each session spent four seconds idle and four seconds rotating the camera at 650 ms intervals. Switching the editor to its cached Canvas renderer on software GPUs improved continuous camera turns on the largest plot from 8.2 to 52.6 FPS.

| Plot | Floor cells | Fixtures | Settled FPS | Orbit FPS | Orbit p95 frame | Orbit JS heap |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Starter | 20 | 4 | 58.3 | 57.8 | 16.8 ms | 63.9 MiB |
| Extended | 54 | 16 | 50.8 | 46.1 | 50.0 ms | 61.1 MiB |
| Full | 88 | 25 | 58.5 | 52.6 | 33.2 ms | 85.3 MiB |

[Individual measurements](alchemy-qa-performance.json)

## Reproduce

Install the project dependencies, run the production build, and use a Chromium installation with Python Playwright. `CHROMIUM_PATH` selects an existing executable. The `--record` option also needs Playwright’s FFmpeg binary. The cooperative browser test starts its own private loopback classroom.

```sh
npm ci
npm ci --prefix server
npm run build
npm test
npm test --prefix server
python tests/browser_alchemy.py --output /tmp/alchemy-desktop --record
node scripts/standalone.mjs /tmp/Alchemist.html
python tests/browser_alchemy.py --touch --canvas --file /tmp/Alchemist.html
python tests/browser_alchemy_coop.py --output /tmp/alchemy-class --record
python tests/browser_ferry_assay.py
python tests/browser_alchemy_load.py
python tests/browser_profile.py
```
