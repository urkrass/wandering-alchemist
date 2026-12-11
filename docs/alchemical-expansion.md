# Elise’s workshop

[Playthrough, screenshots and measured performance](alchemy-qa.md) · [First commission film](media/alchemy-commission.mp4) · [Shared building film](media/alchemy-coop.mp4)

Mara buys a characterized sample from the village laboratory. Her order ties the new field notebook, supply shops, study, construction and quantitative chemistry into one playable expedition. Open the journal at the lower right of the title screen. In the village, choose **Folio → Alchemical journal**, press **C** or select a lettered stop on the map. Village travel uses the same character, terrain and time as First Ferry. Near a counter, E opens that particular merchant or station.

## From a blank journal to a commission

1. Visit Elise’s satchel in the old gardens, or earn an expedition kit in the sparring yard. Bring the manuscript back into the journal and read its structures. A collected original-chapter specimen can also provide evidence of a functional group.
2. Read Mara’s order. Visit Ione for measured stock and Ada for reusable glassware. A sealed parcel route provides income if you have spent your starting purse.
3. Enter the plot. In the ground plan, extend the workshop floor. In the furnishing view, put an extraction hood within reach of the work table. A wall or misplaced fixture can change access. Visit mode lets the dressed traveller walk inside what you built.
4. At the bench, choose a transformation, a charge and an allowed process setting. Seat its glassware. The setup check reports missing knowledge, apparatus or facilities. Inspect the completed workshop before delivering a batch.
5. Run the model, interpret the product evidence and label the resulting lot. Deliver it to Mara, use it as a feed for another approved process, or account for it as waste. The ledger distinguishes consumed reagents, new products, unreacted material and separated fractions.

Opening the ferry chest also gives access to Neri’s cargo. At the public reading stand, the field atlas and guild ledger introduce additional organic structures. One character can pursue several branches. Stock remains measured in integer mmol, glassware in pieces and manuscripts in copies. Each workshop shares one purse. Personal satchels and mastery travel with the individual.

## Architecture and authoring

| Area | Where to work | What to verify |
|---|---|---|
| Village | shared/alchemy-sites.js, game/art/alchemy-furniture.js, game/guild-cast.js | A site has a reachable visitor position and a separate furniture footprint. Check the map, physical arrival and E prompt against the original chapter. |
| Materials and manuscripts | shared/alchemy-content.js, shared/alchemy-trade.js | Match drawn atom connectivity to the curated structure and cite the underlying record. Natural extracts, literature references and tradeable individual compounds have different roles. |
| Study and mastery | shared/alchemy-practice.js, game/alchemy-codex.js | A reliable field or merchant source must reveal every prerequisite. Verify the learner can study it before applying it, and that a repeat cannot farm experience. |
| Production | shared/alchemy-science.js, shared/alchemy.js | Declare the atom ledger, apparatus and operating envelope. Two independent transactions cannot consume one charge. Bench safety uses the current room and station. |
| Plot and furniture | shared/lab-layout.js, game/lab-layout-art.js and game/lab-layout-scene.js | Define each fixture’s price, mounting, footprint and service. Plan, furnish and visit modes all derive from the same layout. Invalid changes must leave the purse and layout intact. |
| Multiplayer | server/room.js and server/lab-checkpoints.js | A connected seat proposes actions. The server supplies location, permissions, possessions and revision. Generic student templates remain independent. |

To refresh reduced-renderer guild scenery, open scripts/bake-guild-cast.html under Vite and save its canvas as game/art/guild-stalls.webp at its intrinsic resolution. It uses the same joined furniture, character rigs, outfits, camera bearing and light direction used by the village. Hardware WebGL animates the nearby merchants. Software WebGL draws the atlas in a single call. Canvas uses the same sheet. The guild’s five prerecorded lines are generated using the existing offline voice pipeline.

## Save and release operations

Solo saves retain their original storage key. They now include the versioned laboratory state. An old journey missing this state starts with an empty workshop, preserving chapter and equipment progress. Moving, spending and study are saved through normal game entry points. The workshop journal provides portable JSON export and recovery. When a stored save fails validation or belongs to a later version, Sound & controls provides a download of the preserved original. See the multiplayer guide for signed shared journals, individual passes and host succession.

The Pages workflow builds the client, checks the room and original chapter and generates the offline HTML. The existing Render service redeploys from main. For a rollback, export active workshops before reverting expansion changes and redeploying the previous client and server revision. An older client can resume First Ferry, but saving there loses expansion fields it does not know about. Retain the exported workshop until a compatible version is restored.

## Current scope

The working production catalogue covers reversible esterification, hydrolysis and two-fraction physical separation. Additional transformations are taught using structure and evidence plates. The F-17 consignment adds mass and infrared evidence, quarantine, identification and a signed analytical report. The spatial workshop is an instanced plot reached through its village gate. Room layout, spending, inventory, commission results and study are synchronized. Indoor walking and glass presentation are local views. Current merchants have authored price lists and quality-dependent orders. Unattended server backups, additional geographical regions, extended production catalogues and a changing regional market remain opportunities for later chapters.

[Spatial construction](laboratory-construction.md) · [Scientific validation](alchemical-science.md) · [Balances and prices](alchemical-economy.md) · [Classroom workshops](laboratory-multiplayer.md)
