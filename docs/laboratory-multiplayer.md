# Keeping a workshop between classes

A solo journey stores its chapter, position, pack and workshop together on the device. The game adds a workshop when it first reads an older First Ferry save. Export the workshop journal to move a laboratory between browsers. Opening a solo journal restores the workshop, resources and personal learning record. The village chapter and outfit have their own saves.

In a shared class, use the journal before the room closes.

1. The room keeper exports the shared workshop journal. It holds the plot, stocks, treasury, commissions, batches and the participating alchemists’ records.
2. Collaborators export their personal passes. A pass belongs to the student who exported it. Keep journal files and passes private.
3. For the next class the teacher opens classroom access. The keeper creates a new RPG room and opens the shared journal there before making any laboratory changes.
4. Collaborators join that room and open their passes before studying or changing the workshop. This associates their new anonymous seats with their original knowledge and permissions.

A brief connection interruption uses the classroom SDK’s ordinary reconnect window and preserves the current seat automatically. Exported journals concern the laboratory. They do not resume a sparring encounter, the old invitation or an expired connection. If the service stops before the next export, only the last exported journal can be recovered. A new room starts an independent copy of that checkpoint.

## Authority and transport

The server creates the initial workshop, assigns anonymous seat IDs, and derives position, host identity, chapter progress and sparring rewards from the active room. The same deterministic reducer runs on the server and in solo mode. Shared actions carry the current laboratory revision. A stale action returns an updated snapshot so a player can review another member’s change. Simultaneous purchases, stock consumption and construction commit serially. The room sends the full workshop on entry, reconnect, explicit synchronization and accepted changes. Movement-only broadcasts omit the workshop. The five classroom templates retain their previous messages and payloads.

The authenticated checkpoint route requires a current room seat and its private reconnection credential. It only signs server-held workshop state. HMAC-SHA-256 binds an exported document’s contents, role and laboratory identity to this service. The room keeper can restore a shared journal in a fresh room. A personal pass can reclaim its own unoccupied archived identity in the corresponding workshop. Solo JSON is accepted only into solo play. Old signatures become invalid if the service’s teacher secret changes.

## Hosting

The existing free Render service keeps rooms in memory. A Render restart or redeployment discards ephemeral local files; a persistent disk requires a paid instance. The signed journal is stored by the class and needs no database or new infrastructure. Where unattended recovery is required, an authorized durable database or paid disk with a backup and retention policy would be a separate deployment decision. [Render service FAQ](https://render.com/docs/faq) · [Persistent disks](https://render.com/docs/disks)

## Verification

Run `npm --prefix server test` for independent classroom and RPG clients, transaction races, signed restoration and isolation. Run `npm test` for solo migration, layout, scientific accounting and the shared action rules.

## Measured classroom traffic

On 10 December 2026, the existing classroom load script ran twice on the same Linux machine using Node 24.22.3. The first pass used the combat release's server, the second this expansion. Each cohort used fresh rooms, four seats per room where possible, ten movement messages per second and a round-trip ping per second for 16 seconds. These are local WebSocket measurements. Other work on the machine and short sampling windows affect CPU and latency.

| Moving clients | Version | Updates/s per client | p95 ping (ms) | Server CPU (% of one core) | RSS (MiB) | Server outbound (KiB/s) |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 10 | Combat release | 9.71 | 6.67 | 3.47 | 62.2 | 153.2 |
| 10 | Expansion | 9.79 | 6.22 | 3.98 | 62.6 | 156.3 |
| 20 | Combat release | 9.73 | 4.61 | 4.72 | 62.2 | 333.4 |
| 20 | Expansion | 9.39 | 9.93 | 6.47 | 68.2 | 324.7 |
| 30 | Combat release | 9.71 | 15.58 | 5.67 | 63.4 | 486.1 |
| 30 | Expansion | 9.67 | 5.60 | 7.89 | 70.1 | 488.8 |

All six cohorts recorded zero movement corrections. The 30-client expansion process used 6.7 MiB more RSS and 2.22 more percentage points of one CPU core in this run. To repeat the workload, run `npm --prefix server run load` in each checkout.

The separate two-person production walkthrough made 20 accepted laboratory changes in 25.0 seconds, including the shared purchase, construction, reaction, analysis and delivery. The final laboratory alone occupied 2,919 bytes as UTF-8 JSON. Including village movement and all game state messages, the server averaged 22.9 KiB/s outbound and 3.57% of one CPU core, and finished at 62.7 MiB RSS. The integration test prints these diagnostics each time it runs.
