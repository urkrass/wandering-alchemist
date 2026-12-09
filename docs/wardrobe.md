# Traveller’s wardrobe

Open **Choose your traveller** from the title, or **Dress your traveller** in the field settings. The cabinet offers three travellers, three wool dyes, three headwear options and three equipment choices. Rotate the figure to see the back of the mantle and the survey roll. **Walk** previews the character’s gait. **Wear this outfit** applies the choices. Closing the cabinet with Escape discards unconfirmed changes.

The three figures use the existing Rogue, Mage and Barbarian character rigs, adapted respectively as the Wayfarer, Archivist and Boatwright. Geometry for the cutaway mantle, embroidered sprig, hats, satchel, field book and survey roll is original to this project. The head and chest bones carry the attached equipment through walking, running and handling animations. The wool weave, dye swatches and brass trim were created for this release. The cabinet and two camera framings are original Blender scenes rendered in Cycles. Its source is in [studio.py](../game/wardrobe-art/studio.py). [Cast provenance and licences](assets.md)

The wardrobe canvas samples the same animated GLTF vertices, textures and accessories used in the WebGL scene. Canvas2D village mode draws the traveller with the same small orthographic rasterizer. It retains a bounded last-frame buffer for each active figure. The three villagers use baked animation sheets in that mode.

Confirmed choices are stored under `first-ferry:wardrobe:v1`. In private rooms the SDK sends the four enumerated IDs to the server. Each client dresses a peer from the validated player snapshot. Costumes do not modify movement, inventory or quest progression. Older servers can keep the local traveller’s selected outfit while using a default for peers.
