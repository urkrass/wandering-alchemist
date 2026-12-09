# Classroom SDK · v1.1.0

The ES module at `sdk/v1/classroom.js` contains the browser client and its pinned Colyseus transport. It runs in a static HTTPS page. To use it in a separate project, copy it alongside the project's source, or import the full URL of the deployed module. Match the room's game ID on every device. The school supplies one HTTPS service origin and authorizes the game's web origin on that service.

## RPG wardrobe

In the RPG, each `state.players[id].appearance` has four short wardrobe IDs. The player can change their own outfit after receiving the first room snapshot.

```js
session.setAppearance({character: "archivist", coat: "madder", hat: "cap", kit: "folio"});
```

| Field | Choices |
| --- | --- |
| character | `wayfarer`, `archivist`, `boatwright` |
| coat | `petrol`, `madder`, `lichen` |
| hat | `field`, `cap`, `bare` |
| kit | `vials`, `folio`, `roll` |

The server publishes accepted choices with the next shared snapshot. A reconnect within the seat grace period and a chapter reset both preserve the outfit. `setAppearance` returns `false` for an invalid selection, a disconnected session, or a server or template without wardrobe support. Existing student games can continue using the original v1 methods.

## First room

```js
import { Classroom } from "https://urkrass.github.io/wandering-alchemist/sdk/v1/classroom.js";

const school = new Classroom({
  endpoint: "https://wandering-alchemist-classroom-33wa.onrender.com",
  game: "ink-garden",
  template: "puzzle"
});

// The host types the temporary key obtained from the teacher.
const session = await school.create(classKeyFromForm);
// On another device use: const session = await school.join(invitationFromForm);
roomCodeOutput.textContent = session.code;

const unsubscribe = session.on("state", snapshot => {
  const me = snapshot.players[session.id];
  nameOutput.textContent = me.alias;
  gateButton.setAttribute("aria-pressed", !!snapshot.values.gate);
});
gateButton.onclick = () => session.toggle("gate");
session.on("notice", n => { statusOutput.textContent = n.message; });
session.on("status", (status, reason) => { connectionOutput.textContent = reason || status; });

// When removing this game view: unsubscribe(); await session.leave();
```

The latest snapshot is replayed when registering a state listener. Treat it as read-only. For live games, remove local assignments that would change the same world variable before the server accepts the associated action. Let the renderer consume the snapshot, then animate the resulting change locally.

## Operations

| Call or property | Result |
| --- | --- |
| `new Classroom({endpoint,game,template})` | Configure a game. Lowercase game IDs start with a letter and contain 2–40 lowercase letters, digits or hyphens. Reserve a different ID for each game. |
| `await school.create(classKey)` | Make a new private room while teacher access is open. Returns a session. |
| `await school.join(code)` | Join this game's room using the six-character invitation. No student account or class key is required to join. |
| `await school.resume()` | Attempt to restore a seat following a tab reload. Returns a session or null. The browser stores a temporary seat token in sessionStorage under the endpoint, game and template. |
| `s.id`, `s.code`, `s.status`, `s.state` | Local session ID, invite, connection status, latest shared snapshot (initially null). |
| `s.on(name, fn)` | Subscribe. Returns an unsubscribe function. Events are described below. |
| `s.move({x,z,facing,animation})` | Send finite coordinates, facing in radians and one of idle/walk/run/interact. Coalesces movement to at most ten messages per second. Rendering should interpolate remote avatars. |
| `s.claim(key)` | Request a single-winner claim. The winner's session ID appears in objects[key]. |
| `s.set(key,value)` | Update one bounded number, boolean, or short identifier in values. |
| `s.toggle(key)` | Atomically switch a boolean in values on the server. |
| `s.endTurn()` | Advance the current player's turn to the next connected participant. |
| `s.score()` | Request one point for the calling player. Server bounds the count and rate. |
| `s.reset()`, `s.close()` | Host-only actions. Reset shared progress while retaining the room, or close it for everyone. |
| `await s.leave()` | Voluntarily exit and clear this tab's seat token. Other players continue. |
| `s.act(type,fields)` | Advanced API underlying the documented operations. Returns false if disconnected. True means sent. Acceptance appears in the subsequent server event or snapshot. When retrying one intended action, preserve its numeric requestId. |

### Events and state

| Event | Payload |
| --- | --- |
| state | `{game,template,code,host,turn,players,objects,values,scores,quest,revision,startedAt,time}`. Player entries are keyed by session ID and contain `{alias,slot,connected,x,z,facing,animation}`. Compare snapshots to detect arrivals, departures or a temporary disconnect. |
| event | Accepted action `{type,actor,revision}`, plus key and current value where applicable. Useful for a shared bell or movement effect. Durable outcomes belong in state. |
| notice | `{message}`. Display in your status line when an action needs attention. |
| status | Arguments `(status,reason)`. Values are connected, reconnecting, disconnected or closed. Temporary transport failures trigger automatic recovery. |
| correction | For the RPG only, an authoritative actor position after predicted movement was rejected. |

### Choose a template

| Template ID | Shared mechanic | Allowed actions beyond movement and host controls |
| --- | --- | --- |
| exploration | Character positions, a shared map and one-time discoveries | claim, set |
| puzzle | Switches, levers and cooperative picks | claim, set, toggle |
| turns | Ordered turns, pieces, cards or board squares | claim, set, turn. Only the current player acts. |
| scores | Rate-bounded point additions and shared pickups | score, claim |
| sandbox | Shared scene settings and limited collaborative editing | claim, set, toggle |

The game ID `wandering-alchemist` and template `rpg` are reserved for the chapter. The RPG adds server rules for proximity, inventory and puzzle progression through `session.chapter(action)`.

### What the server checks

Each room admits four players. It assigns aliases. Each room can hold 32 claimed-object keys and 32 value keys. Use keys starting with a lowercase letter and at most 24 characters from lowercase letters, digits, hyphen and underscore. Use booleans, finite numbers from −10,000 to 10,000 or short identifiers of the same form as keys. Use short enum IDs mapped to fixed UI labels for signals. The server caps generic map coordinates at ±1,000 units, score at 999 and score increments at two per second. Keep movement updates in `move()` and send an action once per input. The transport rate limits apply to each player.

The server authorizes the caller, allowed message type, bounds, claim ownership, selected template and turn. Generic templates do not decide whether a player hit a rendered target, found a secret or aligned two lenses correctly. Competitive ranking, hidden cards and custom win rules need a registered server implementation before those outcomes can be trusted. Snapshots reach every room member. Never put secret answers, private student information or admin credentials in room state.

## Separate game and local preview

Use the template gallery for short, readable working clients. Use Tide House for an example with two roles, reconnect, three shared goals and local practice. The frontend can live on any school-approved HTTPS host. Ask the service operator to add the exact preview or published origin to ALLOWED_ORIGINS if your room form reports an origin error. A different origin cannot recover another site's seat. Test in two different browser profiles or devices.

[Public SDK module v1.1.0](https://urkrass.github.io/wandering-alchemist/sdk/v1/classroom.js) · [Playable examples](https://urkrass.github.io/wandering-alchemist/examples/) · [Service health](https://wandering-alchemist-classroom-33wa.onrender.com/health). The full example distribution references `runtime-config.js` at the Pages root. A standalone game instead passes the service origin when creating Classroom.

## Rebuild the distribution

Run `npm ci` then `npm run build` in `sdk/`. The generated browser module and runtime dependency licences live in `sdk/v1/`. Asset and classroom example source are original to this project. The build includes Colyseus.js, its serializer and supporting browser packages. See `sdk/v1/LICENSES.txt` for the distribution notices.

## Independent browser check

From the repository root, install the locked server packages with `npm ci --prefix server`. Use Python with the Playwright package and a Chromium executable. Run `CHROMIUM_PATH=/path/to/chromium python sdk/tests/classroom_browser.py`. It starts its own local server, teacher gate and static web host; creates two isolated browser profiles; plays Tide House, reloads a peer, resets the room and exercises each template. Credentials are generated for the test and die with the process.
