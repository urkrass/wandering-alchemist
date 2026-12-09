# First Ferry · production journal

The vertical slice is Mara's stone perfumery and the square on its doorstep. Its hallmarks are a cutaway workshop, readable tiled roofs, a dressed and animated traveller and the first recorded conversation. The world should read as an inhabited hillside village from a steep, fixed-bearing orthographic camera. Roof and canopy silhouettes separate streets. Camera movement follows the player. The printed frontispiece and folio use warm paper, oxblood ink and brass detailing.

The opening question is whose memory survives in a perfume. Mara has the recipe, but her late sister carried its marginal notes. The investigation moves between orange barrow, lavender terrace, ferry chest, inscribed ferry board and workshop. Olfactory observations and coloured stitch counts determine blending order and quantities. The mechanical wheel and the air treadle let partners divide work. A mechanical pawl and a weight give a lone traveller time to reach the other station.

## Gates and evidence

1. Review a still of the perfumery section for camera depth, silhouettes, scale, light and material distinction.
2. Use the same JSON game rules for local solo play and a server-owned room. Test concurrent claims and cooperating at separate apparatus before treating multiplayer as complete.
3. Walk from spawn to every location, compare the strips, compose and deliver First Ferry. Inspect the ending in the running browser. Check solo saves and server-unavailability behaviour.
4. Connect an independent browser game through the public SDK interface. Verify isolation, teacher controls, reconnection and the measured 10/20/30-client results.
5. Publish actual gameplay images and a gameplay recording. Review the deployed frontend and run a real online room when the services permit.

## References and choices

The Unity Creator Spotlight interview with Acid Nerve discusses the relationship between silhouettes, depth and level design. The TUNIC GDC talk on discoverable secrets informed the choice to place clues in objects that players interpret as they explore. The terrain, architecture, characters, story and puzzles here are original.

- [Unity Creator Spotlight · Death’s Door](https://www.youtube.com/watch?v=pcSmBGkbd_g)
- [GDC · TUNIC, This Was Here the Whole Time](https://www.gdcvault.com/play/1029384/-TU)
- [Three.js orthographic camera](https://threejs.org/docs/#api/en/cameras/OrthographicCamera)
- [Colyseus rooms](https://docs.colyseus.io/server/room)
- [Render WebSocket hosting](https://render.com/docs/websocket)

## Production record

- The first WebGL scene review showed repetitive silhouettes, faceted crowns and an overly yellow cast. The village gained an arched belfry, gallery, a stocked workshop, market furniture, lavender rows and a river wheel. The tree canopy, stone paths, metal, roof colours and lighting were reworked after inspecting the renders.
- The cast comes from Kay Lousberg’s textured, rigged Adventurers pack. A deterministic adapter removes unused gear and animations, remaps the clothing palette and embeds compact textures. The travellers carry sample vials. The inhabitants wear distinct hats and work clothes. Local and remote characters use crossfaded skeletal clips.
- Image generation produced the original frontispiece. The playable village is built from authored 3D meshes. Kokoro produced the four character voices. Kyutai Pocket TTS produced the narrator's continuous readings. Offline synthesis generated the three musical cues and the location-dependent ambience and foley. Volume controls use independent channels.
- The team chose shared deterministic chapter rules and terrain before wiring up the client. Each meaningful online action passes through a Colyseus room. Successful network actions are acknowledged with a revision, so the folio can respond after authoritative acceptance.
- The first cross-origin student-game reload failed. The SDK now reclaims the specific private seat using a token-only request. The corrected starter and its five templates were retested with independent browser clients.
- Early software-rasterized runs were too slow for a classroom demonstration. Camera-aligned colour and depth plates reduced that cost. The original geometry remains available to hardware WebGL. Performance and coverage are recorded in browser-qa.md.
- A deliberately closed teacher gate protects public room creation. The school’s free service was deployed in Frankfurt. A teacher opened the gate for production testing. No class keys, teacher credentials or student data are published.

- Public smoke testing exposed a desktop browser that could display the title but could not create a WebGL context. The compatibility edition reuses the original 3D artwork through baked direction and movement frames.
- The rendering team added a physical bench close-up so the user can lift, pour and stopper the flask. It shares the same recipe and server checks as the paper instruments and has keyboard controls.
