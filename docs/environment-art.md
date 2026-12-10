# Building the ferry village

Mara’s town is a daylight architectural miniature. Coral clay tiles and a striped teal awning mark the perfumery. A folded blue roof and an open clock belfry mark the market. Lavender grows behind the garden walls, and the ferry winch stands over a blue-green stream. The south entrance leads across pale limestone to the fountain’s concentric stone courses. Players can enter the perfumery through its front door to see the shelves, stool and open ledger.

## References and interpretation

Grasse's alleys and many small public fountains provided an architectural reference for a fragrance-making village. The original design places the fountain at a crossing, where the market, river and workshop routes meet. The clocks belong to a former ferry tollhouse. [Pays de Grasse tourism](https://www.paysdegrassetourisme.fr/en/cities-villages/grasse/)

The art-direction discussion for *Death's Door* informed the use of silhouettes and a different surface colour for each destination. The game uses its own village layout, characters, architecture, models and palette. [Unity Creator Spotlight with Acid Nerve](https://www.youtube.com/watch?v=pcSmBGkbd-g)

## Assets and provenance

| Asset | Source | Construction |
| --- | --- | --- |
| Architecture and furnishings | Original to this project | Batched Three.js geometry with clay roof courses, standing metal seams, enamel shutters, corner quoins, market produce, and a clock belfry with open stone arches. |
| Trees and herbs | Original to this project | Branch skeletons carry sculpted crown lobes. The cedar has broad horizontal tiers, the cypresses taper vertically, and the foliage on plane and olive trees has a shallow leaf relief. |
| Ground surface | Original to this project | A deterministic 2,048 × 2,048 material generated in game/art/paint-ground.js. Limestone joints, circular fountain paving, turf bands, foundation beds and planted islands use the village’s shared road plan. |
| Water, birds and flowers | Original to this project | The river surface carries a baked current field and procedurally shaded ripples, shores and wakes. Swifts follow offset paths above the river. Shared completion hoists coloured pennants and adds flowers at the fountain. |
| Sign art | Original to this project | A flask emblem and lettering on a blue enamel plaque, fitted to Mara’s exterior wall. |

Environment geometry, textures and sign art use the repository license for original work. No commercial game models, photographs or texture packs were incorporated. Character and cover assets have separate provenance records.

## Review and revisions

The material revision replaces stippled ground and textured leaf prints with broad areas of turf, staggered pale paving and modelled foliage. The perfumery and baker have clay roofs. Folded panels on the tollhouse and lookout introduce a different roof rhythm. A warm white directional sun forms shadows from the tower, trees and eaves, with cool sky fill and a weaker rear light on the modelled edges.

The square and quay were rendered before and after the revision at identical camera positions. [View the material comparison](media/village-material-study.webp)

The camera follows from a fixed high angle. A narrow cutaway around the camera-to-character line preserves orientation beside trees and tall facades. Inside Mara's shop the roof and exterior shell give way to the furnished interior. The sluice basket rises and the water current changes after the river mechanism opens. The flask fills as the player builds the blend and acquires a stopper after bottling.

The [river rendering guide](river-rendering.md) covers the flow field, shading controls and matched gameplay comparisons.

The shared collision map was checked against the same route planner used by the player. All 90 ordered routes from the entrance and nine sites to the nine site coordinates terminated at the chosen site and passed segment collision checks. The village artwork, flowing water and animation run locally in both solo and cooperative sessions.

## Software rendering

Hardware-accelerated browsers draw the mesh village and animated foliage directly. When Chromium reports a software rasterizer, it renders the original village through two precomputed orthographic views, each carrying colour and 16-bit packed depth. The interior uses a separate cutaway view. The camera reprojects these views exactly as it follows the player. Character meshes, animation, contact shadows, water, dialogue interactions, motes, swifts, workshop mechanisms and the final ceremony still run in real time. Foliage remains still in this mode.

The two colour plates and their depth maps occupy approximately 1.27 MiB. The colour bake uses a floating-point intermediate to preserve highlight values through the same display transform as the direct geometry. The Canvas renderer shares these two plates and uses four transparent overlays for the river and ceremony. The street, water and cutaway were compared in the direct Three.js, software WebGL and Canvas modes.

To rebuild the terrain texture and both static views, run the Vite development server, install Python Playwright and Pillow, and run `python scripts/bake-environment-plates.py`. Use `VITE_DEV_URL` for a non-default development address and `CHROMIUM_PATH` for a system Chromium. To rebuild the four transparent scenery overlays, run `SCENERY_ONLY=1 python scripts/bake-cast-atlas.py` with Pillow, NumPy and Playwright installed.
