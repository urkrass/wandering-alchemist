# Fitting room

Open **Choose your traveller** from the title, or **Dress your traveller** in the field settings. The full-screen studio offers three travellers, three wool dyes, three headwear options and three pieces of field equipment.

* Drag the figure sideways to turn it. The arrow controls turn it in fixed steps. **Walk** previews the gait. Pinch, scroll or choose **Inspect outfit** to examine a piece more closely.
* Tap a worn garment or piece of equipment to open its shelf. The category tabs also open each shelf.
* Drag a piece from the shelf onto the traveller to try it on. A tap or click also equips it. With a keyboard, use Tab to reach the shelf and the arrow keys to choose a piece.
* Undo reverses a change. **Wear this outfit** saves the selection. The back arrow or Escape discards unconfirmed changes.

Desktop gives the character its own stage beside the wardrobe. A compact screen stacks the stage above a three-piece tray that can be reached with a thumb. The stage supports direct picking against the animated character mesh with both WebGL and Canvas2D. Pose, rotation and bone attachments are shared between the renderers. The studio shares the game's glazed teal controls, plaster panels and brass trim.

The Wayfarer, Archivist and Boatwright use the existing Rogue, Mage and Barbarian rigs. The mantle, embroidered sprig, hats, satchel, field book and roll are original geometry attached to the animated head and chest bones. The wool weave and brass trim were made for this release. The shelf illustrations were rendered from the same character and equipment models. The sunlit fitting studio is a Blender scene, lit and rendered in Cycles. [Studio source](../game/wardrobe-art/studio-material.py) · [Cast provenance and licences](assets.md)

Confirmed choices are stored under `first-ferry:wardrobe:v1`. In a private room, the SDK sends the four enumerated IDs to the server. Each client dresses its peers from the validated player snapshot. Costumes leave movement, inventory and quest progression unchanged.
