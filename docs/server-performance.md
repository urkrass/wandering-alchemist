# Local multiplayer measurements

For results from the deployed Frankfurt service, see [public classroom verification](hosted-classroom-qa.md).

The benchmark opened real Colyseus WebSocket clients in groups of four, with a final smaller room when necessary. Each client sent 10 movement updates per second and one application-level ping per second. Each run used a separate server process and a 16-second observation interval after all players joined.

| Concurrent players | Rooms | Snapshots per player/s | Median RTT, ms | p95 RTT, ms | Server CPU, % of one core | Server RSS, MiB | In / out, KiB/s |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 3 | 9.90 | 0.60 | 1.34 | 2.40 | 61.5 | 6.9 / 68.0 |
| 20 | 5 | 9.75 | 0.76 | 4.20 | 3.33 | 62.4 | 13.8 / 142.5 |
| 30 | 8 | 9.92 | 0.57 | 1.24 | 3.43 | 62.1 | 20.7 / 213.2 |

All runs used Node 24.22.3 on the same Linux development host as the clients. There were 150, 300 and 450 completed ping observations and zero server movement corrections. CPU usage is the server's process CPU delta divided by elapsed wall time. RSS is the end-of-run process value. Traffic uses live WebSocket TCP socket byte counters, including framing. Clients repeatedly moved within the RPG's walkable starting area. Check the measured environment and raw values in [server-load.json](server-load.json).

These short loopback samples describe synchronization cost for this workload. The public trial measures network latency and throughput over TLS. Classroom Wi-Fi, cold starts, late-chapter state size and a full lesson's sustained traffic remain distinct conditions.
