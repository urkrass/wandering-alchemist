# Classroom multiplayer operations

The service runs one Node process. Colyseus handles seats, private rooms, binary WebSocket transport and reconnection. Public game code receives room-scoped player IDs and generated aliases. The RPG validates movement and chapter actions with the same terrain and chapter rules as solo play. Rendering, audio, NPC pose interpolation and particles stay in the browser.

## Before class

1. Open the Render service URL followed by `/teacher`. Use HTTPS for production.
2. Retrieve **TEACHER_SECRET** privately from the service environment and sign in. The page keeps this bearer credential in tab memory. Signing out or reloading removes it.
3. Choose **Open class**. Give its eight-character class key to students who will host games. Each host picks a game and receives a separate six-character room invitation. Classmates join in the same game with that invitation.
4. Watch room occupancy in the console. **Rotate class key** issues a replacement for future hosts. **Pause entry** blocks new rooms and joins. Current students can finish playing. **Close** ends one room immediately.
5. Pause entry and close any remaining rooms after the lesson.

The entry window lasts two hours. An idle room expires after 15 minutes, and every room expires after 90 minutes. A disconnected student's seat is held for 30 seconds. A consenting departure frees the seat immediately and passes hosting to another player. A process restart removes rooms, transient credentials, class keys and session progress.

![Classroom keeper after pausing access](server-teacher.png)

The browser QA run exercised teacher sign-in, opening access, displaying the class key, pausing entry and signing out.

## Start or deploy

Run from the repository root with Node 22 or newer. For a shell-local staff key, generate a value with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`, then store it in a password manager and set it privately in your shell or hosting environment.

```sh
npm ci --prefix server
npm start --prefix server
```

The Render web service uses repository root as its working directory, `npm ci --omit=dev --prefix server` as its build command, and `node server/index.js` as its start command. Set a generated **TEACHER_SECRET** of at least 32 characters. Render supplies **PORT**. Set the health check path to `/health`. Keep the server at one instance. Optional **ALLOWED_ORIGINS** accepts a comma-separated list of exact frontend origins (scheme, hostname, and port where applicable). Include every approved student host if setting this list. With the default empty list, a private key or invitation authorizes entry from different student sites. The room API uses no cookies.

Render Free can sleep after 15 minutes without incoming traffic. Its first request can take about a minute. Open the staff page before class. A redeploy interrupts active rooms. Free traffic, build minutes and compute hours are account-level limits. See [Render Free](https://render.com/docs/free) and [Render WebSockets](https://render.com/docs/websocket).

## Room authority

| Operation | Validation |
| --- | --- |
| Create | Open class access, matching class key, allowlisted template, bounded game slug, service room limit |
| Join | Open class access, matching game and invitation, four seats including reservations |
| Move | Finite coordinates, bounded heading, known animation. RPG additionally checks speed over elapsed server time and samples the walkable path |
| Chapter | Server-owned actor position, connected partners and wall clock. Accepted changes update the one shared chapter immediately |
| Claim | One collector for each object in a room. Simultaneous claims resolve in arrival order |
| Set or toggle | One of 32 named slots, approved scalar types and bounded values |
| Turns | Only the current player can mutate turn-based game state or pass |
| Score | Only the sending player's score increments. Each increment is one, at most twice per second up to 999 |
| Reset or close | Current host or authenticated staff for closure |
| Retry | Optional integer request ID deduplicates the latest 64 actions from the same player. RPG receipts carry the original result and revision |
| Reconnect | Existing Colyseus reconnection token during the 30-second grace window |

A room broadcasts dirty snapshots at up to 10 Hz. Join, reconciliation and a successful chapter action can also deliver a direct snapshot. Snapshots contain up to four actors, one chapter, at most 32 object keys and 32 value keys. Chat, uploads and server-side student code are absent. Use new reviewed server rules for competitive scoring tied to level-specific goals.

The service caps open rooms at 16 and WebSockets at 64. These are operational limits. HTTP reservations and socket openings each have a 150-per-minute peer budget. A school network or reverse proxy can share that budget. Teacher sign-in failures are limited separately. Each client has a 48-message/second overall cap and a 10-action/second budget. Input payloads are limited to 2 KiB. Proxy access logs and infrastructure-level retention are controlled by the hosting provider. This service retains no application-level student identities or history.

## Run checks

```sh
npm test --prefix server
npm run test:chapter --prefix server
npm run load --prefix server
```

The integration suite starts a new local server with a temporary random staff key. It verifies normal room workflows, isolated state, conflicting actions, seat limits, reconnection, turns, scores, host transfer and staff closure. The cooperative chapter test uses two independent clients, walks routes at normal speed and completes the two-person mechanisms. The load harness tests 10, 20 and 30 clients. Append `-- --record` to the load command to update the raw measurement report.

For local UI development, `node server/tests/dev-room.js` binds the service to loopback and prints a temporary student class key. The production start command always requires a private teacher key and begins with access paused.

The backend uses pinned [Colyseus 0.16](https://0-16-x.docs.colyseus.io/server) and [the private seat reservation API](https://0-16-x.docs.colyseus.io/server/matchmaker). Input handling and connection limits follow the [OWASP WebSocket Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html).
