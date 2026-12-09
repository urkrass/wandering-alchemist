# Public classroom verification

## Two-player acceptance

Two isolated Chromium profiles connected to the free Frankfurt service, created and joined a private student puzzle, and exchanged two authoritative changes in opposite directions. The coordinate and transport clients used the exact browser SDK published on GitHub Pages, verified by a byte-for-byte SHA-256 comparison.

A second pair of independent browser profiles then loaded **Tide House** from its public Pages URL. The chart reader created a room, the lantern keeper joined by invitation, and each operated their own station. All three vessels reached port, both screens displayed **3 of 3 home**, and both players left the session. [Play the published starter](https://urkrass.github.io/wandering-alchemist/examples/tide-house/)

A public browser request to the health endpoint returned HTTP 200 and version 1. The teacher sign-in page returned HTTP 200. An unauthenticated request to its private administration API returned HTTP 401. [Health](https://wandering-alchemist-classroom-33wa.onrender.com/health) · [Teacher sign-in](https://wandering-alchemist-classroom-33wa.onrender.com/teacher)

## Online RPG load measurement

On 9 December 2026 the harness admitted 10, 20 and 30 SDK clients in private RPG rooms, with up to four per room. Each level lasted 61.5 seconds after all clients had joined. The test submitted movement around the arrival lane at a target of 10 Hz and one application-level ping per second. Room admission time is outside the observation windows. All seats were released after the final level.

| Players | Rooms | Connected at end | Median / p95 RTT, ms | Snapshots per player/s | WebSocket payload in / out, KiB/s | Max sampled CPU, % of allocation | Max sampled RAM, MiB |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 3 | 10/10 | 130 / 138 | 3.97 | 6.29 / 27.51 | 22.7% | 48.3 |
| 20 | 5 | 20/20 | 135 / 156 | 3.91 | 12.54 / 57.55 | 19.2% | 49.0 |
| 30 | 8 | 30/30 | 136 / 199 | 3.73 | 18.37 / 80.82 | 22.7% | 49.7 |

The three stages recorded 610, 1,220 and 1,800 complete round trips and zero movement corrections. Bandwidth is summed binary WebSocket message payload across the room clients, measured at Chromium. TLS framing, handshake traffic and asset downloads are outside those totals. Render reported a 0.15 CPU allocation and 512 MiB memory limit. The maxima use platform samples with timestamps inside each stage at 30-second resolution. A brief CPU spike between samples could be larger.

This measures a one-minute movement workload on the warm deployed service through the development network. Classroom Wi-Fi, a cold start, the graphics hardware in student laptops and sustained use over a full lesson can produce different results. The game interpolates remote motion between snapshots.

[Raw stage and Render metric samples](hosted-classroom-load.json) · [Local benchmark](server-performance.md)

## Reproduction

Install Python Playwright and Chromium. Open the class in the teacher console and run `python tests/hosted_classroom_load.py` from the repository. Enter the temporary classroom key at the concealed prompt. `CHROMIUM_PATH` can select an installed Chromium executable. The script creates private sessions on this project's published Render service and writes aggregate client observations to `hosted-classroom-measurements.json`. Render CPU and memory observations are available independently to the workspace owner in Metrics.
