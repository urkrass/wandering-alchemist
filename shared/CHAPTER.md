# First Ferry

The spring ferry traditionally sailed when the whole village wore the same perfume. Mara remembers the formula's constituent materials. Her sister Elise left the missing composition in the ferry board, sample wraps, and drying-cabinet records. A visitor can take the field folio, explore the village, reproduce the composition and carry it to the fountain. Players can revisit all locations after the ending.

## State and staging

The same immutable transition function runs inside the local solo adapter and the authoritative multiplayer room. The server supplies the actor, position, connected peers, room keeper ID and current time. Players cannot supply that context. Only the room keeper can reset. Irreversible collections, paper marks and the final offering are idempotent in effect. The transition returns the original state and a reason on rejected actions.

The market, terrace, ferry and board can be visited in any order. Players may divide fieldwork. At the river and the perfumery, a player operates one mechanism while a different player acts at another coordinate. The server checks both positions and a short time window. The solo alternative uses a pawl or suspended weight. NPCs patrol short work routes from a single time-based function. Players with the folio open can read without pausing other players.

## Scientific content

The three natural materials are mixtures. Each stamp represents one characteristic constituent. The game depicts limonene without stereochemical wedges, since identifying an enantiomer is outside the puzzle. The linalool engraving likewise leaves configuration unspecified. Vanillin's ring bears an aldehyde at position 1, methoxy at 3 and hydroxyl at 4. The paper-witness entries and six measures of the historical perfume are fictional observations and composition. The scent ranking applies to these recorded strips. Actual perception, persistence and volatility vary with concentration, formulation, temperature, paper and observer. The game presents no extraction, synthesis or practical laboratory procedure.

- Limonene structure and citrus association — https://pubchem.ncbi.nlm.nih.gov/compound/440917
- Linalool structure — https://pubchem.ncbi.nlm.nih.gov/compound/6549
- Vanillin structure — https://pubchem.ncbi.nlm.nih.gov/compound/1183

## Original work

The village characters, dialogue, molecules drawn from public chemical facts, instrument and specimen engravings, field map, chapter interface, puzzles and shared rules were authored for this project. The folio uses system typefaces. The orange and flower drawings are original vector sketches, generated directly from the drawing code. No external artwork is incorporated into the folio.

## Verification

The Node rule suite runs complete solo, two-person and four-person sessions, checks stale and missing operators, validates the order and uniqueness of inventory changes, and flood-fills the terrain to prove all nine interaction sites are reachable from spawn. A Playwright Chromium walkthrough also operated every folio control on the complete solo route, deliberately pressed a mismatched seal and recovered, dragged a vanilla sample onto the flacon, filled the remaining measures by keyboard-accessible buttons, offered the finished bottle, and inspected the collected structures in the mobile-width folio. This separate UI test supplied station coordinates directly. It did not measure first-time player duration or network transport.

The integrated browser test in [tests/browser_coop.py](../tests/browser_coop.py) also passed on 9 December 2026. Two independent Chromium processes loaded production assets and connected to a fresh local Colyseus server. The host and guest created and joined through the visible room controls, walked the map, matched the three molecular stamps, shared the sample case, worked the wheel and latch together, completed the six-measure blend using drag and keyboard input, and operated the treadle and stopper together. Both displayed the common fountain ending. The guest recovered its completed seat after reloading, then a host restart reset both folios. The run recorded no uncaught browser errors. It tested the release over loopback and did not measure public-service latency or first-time student playtime.

The [hosted RPG smoke test](../docs/hosted-rpg-smoke.json) subsequently exercised the published GitHub Pages interface and Render service. Two Chromium sessions created and joined a private room through the game, connected over WSS, and rendered both player models. The stationary guest observed the host move approximately 6.6 metres to Mara. The guest saw the quest handoff, and the host saw the guest's orange sample. After both left, the retired invitation returned HTTP 404. The [repeatable public test](../tests/hosted_rpg_smoke.py) accepts a temporary class-key file. No credential appears in the report. The test used the managed HTTPS egress proxy, which requires Chromium to accept the proxy's inspection certificate.
