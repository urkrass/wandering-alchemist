# Anatomy of a journey

The title opens on a village still while the preview loads its renderer and cast. The preview animates the village behind the play controls. Starting the chapter frees the preview renderer and opens the playable scene with input, sound and quest state.

| Path | Responsibility |
| --- | --- |
| game/main.js | Title, preview and game lifecycle, settings, private invitations and solo saves |
| game/title-preview.js | Village camera and cast animation for the title screen |
| game/play.js | Camera-relative controls, click interactions, character interpolation, field folio, subtitles and action acknowledgements |
| game/world.js and game/art/ | Orthographic camera, visual collision occlusion, lighting, materials and village objects |
| game/navigation.js and shared/terrain.js | Walkable space, collision and obstacle-aware routes shared with authority |
| game/chapter.js and shared/chapter.js | Instrument UI, source locations, chemistry, story, proximity rules and puzzle progression |
| server/ | Private reservations, Colyseus rooms, authoritative action validation, host succession and teacher console |
| sdk/ and examples/ | Versioned browser module, templates, cooperative starter and student integration material |

## Play alone

The browser predicts character movement over the same terrain mask used by the server. Consequential actions go through the shared reducer. After successful actions, and periodically during walking, the game writes the current chapter and position to localStorage. A returning visitor can continue on the same browser and origin. Closing a tab during a timed mechanism releases the mechanism in the solo save.

## Play together

A teacher opens a time-limited creation gate in the separate administration application. One traveller creates a room using the class access code and gives its six-character invitation to the others. Players receive generated aliases and different character colours. The server checks proximity, speed, destination, inventory, timings and partner participation. The local traveller predicts movement while remote characters interpolate between server snapshots. The SDK can recover a temporarily disconnected seat. A closed room can be carried into a solo journey on that device.

NPC movement follows village-specific short routes and a shared clock. Cosmetic water, swaying leaves, falling petals, footstep selection and camera easing run locally. Quest state drives visible changes to the ferry chest, workshop and square.

## Teaching games

The five generic templates accept named, validated actions. RPG-specific logic lives in an explicitly registered server room and the shared chapter reducer. Student input never installs code on the school server. The public versioned SDK includes its network client. A student game can import it from a static HTTPS page.

## Dependencies

Three.js renders real-time geometry. Vite produces a static client with a relative base for project Pages. A small uniform-grid search suits the compact static village. The game uses the same authored footpaths for local and network travel. Three.js skeletal animation drives characters. On a software WebGL device, baked colour and depth layers stand in for static scenery. A browser without WebGL draws the same camera projection using Canvas 2D and frame atlases from the character rigs. The folio and shared reducer work across all three paths. Accelerated browsers can also open an interactive close-up of the blending bench. The free-hosting blueprint runs one Node process, with ephemeral in-memory rooms. Lockfiles are maintained separately for the client, backend and SDK.
