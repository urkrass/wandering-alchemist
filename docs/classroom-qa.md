# Classroom client acceptance run

Tested on 9 December 2026 with Chromium 143.0.7499.0, the pinned Colyseus server and the published-format browser bundle. The server and static site listened on different loopback origins. A fresh, random teacher credential opened a temporary classroom gate. Test code created two independent browser contexts.

| Scenario | Observed result |
| --- | --- |
| Tide House solo | A deliberately misaligned lens kept the boat at sea and gave feedback. The correct bearing brought the first boat in. Reset returned the ledger to zero. |
| Tide House cooperative | One profile ran the chart table and a second ran the lantern. Each of the three transmissions enabled the partner's controls. Both profiles showed three of three vessels home. |
| Page reload | The lantern profile resumed its original room and alias after a reload. Its existing one-boat progress survived. |
| Reset and exit | The host reset both clients to zero. Explicit exits returned each client to its room form. |
| Exploration | The peer saw the marker's first claimant and a coordinate change from the host's arrow-key input. |
| Cooperative puzzle | North and south sluices were opened from different devices. Combined state filled the basin. |
| Turn game | The host planted a plot and transferred the turn. The peer claimed another plot and the host saw the peer's alias there. |
| Score game | A correctly timed host input incremented the host's score in the peer's tally. |
| Sandbox | Setting a high tide on one screen raised the other screen's basin. |
| Client errors | The final run recorded no uncaught page errors. |
| Clean SDK build | A fresh install from the SDK lockfile rebuilt the module. The JS bundle measured 133,222 bytes, or 42,740 bytes compressed with gzip. |

The first browser run exposed an interoperability issue during cross-origin reconnection. The distributed SDK now restores a reserved seat via a credential-free request containing the short-lived seat token. The repeated browser test covered the correction.

## Live Pages and Render run

At 12:03 UTC on 9 December 2026, two independent Chromium browser contexts completed Tide House from the public GitHub Pages site using the Frankfurt Render service. The host created a room and the second browser joined through its invitation. Each operated its own station. After bringing the first boat home, the lantern keeper reloaded the page and recovered the original seat and shared progress. The pair then delivered boats two and three, the host reset the voyage, and both participants voluntarily left. The run recorded no uncaught page errors. [Play the tested starter](https://urkrass.github.io/wandering-alchemist/examples/tide-house/)

This run exposed an earlier recovery timing issue. The browser could reach the matchmaker while its previous socket was still releasing the seat. After extending retries within the server's 30-second grace, five temporary refusals were followed by an accepted reservation and a new secure WebSocket. The recorded create and join HTTP calls took 9.1 and 8.7 seconds on this test route. For capacity and latency measurements, see the server performance report.

The public module returned cross-origin access and matched the compiled local file. Its checked SHA-256 was `26e88f624d3e7317dec6c2a9a7a06a4fef0bb361a83ba95d93976ce2436b95b1`. [Browser SDK v1.0.0](https://urkrass.github.io/wandering-alchemist/sdk/v1/classroom.js)

Reproduce with `CHROMIUM_PATH=/path/to/chromium python sdk/tests/classroom_browser.py` from the repository root. Set `CLASSROOM_SCREENSHOT` to an output path to capture the local-practice screen used in the visual student guide.
