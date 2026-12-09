# Building the ferry village

Mara's town follows the work of a perfumer through its architecture. Warm tile and hanging brass mark the workshop, blue-green cloth marks citrus at the tollhouse, an enclosed garden shelters the lavender, and a patched plank landing holds the ferry winch. Players can enter the perfumery through its front doorway to see the pharmacist's shelves, stool and open ledger.

## References and interpretation

Grasse's alleys and many small public fountains provided an architectural reference for a fragrance-making village. The original design places the fountain at a crossing, where the market, river and workshop routes meet. The clocks belong to a former ferry tollhouse. [Pays de Grasse tourism](https://www.paysdegrassetourisme.fr/en/cities-villages/grasse/)

The art-direction discussion for *Death's Door* informed the use of silhouettes and a different surface colour for each destination. The game uses its own village layout, characters, architecture, models and palette. [Unity Creator Spotlight with Acid Nerve](https://www.youtube.com/watch?v=pcSmBGkbd-g)

## Assets and provenance

| Asset | Source | Construction |
| --- | --- | --- |
| Architecture and furnishings | Original to this project | Batched Three.js geometry with tapered tile courses, stone voussoirs, corner quoins, hinged shutters, drying fruit, etched signboards and a clock belfry. |
| Trees and herbs | Original to this project | Branch skeletons with nonuniform crown lobes, solid leaf clusters, paired brush marks, pinned sprigs and locally animated foliage. |
| Ground illustration | Original to this project | A deterministic 2,048 × 2,048 material, baked to WebP from the source in game/art/paint-ground.js. The painting combines weathered joints, asymmetric street edges, leaf litter, silt and stippled meadow tones. |
| Water, ash, birds and flowers | Original to this project | Shadow-receiving stream material with two flow frequencies, bank reeds and limestone. Swifts animate on offset paths above the river. Shared completion hoists painted pennants above the square and adds flowers around the fountain. |
| Sign art | Original to this project | An original flask emblem drawn on distressed lacquer, paired with browser serif lettering. |

Environment geometry, textures and sign art use the repository license for original work. No commercial game models, photographs or texture packs were incorporated. Character and cover assets have separate provenance records.

## Review and revisions

An isolated Chromium scene was rendered before furnishing the rest of the village. The first roofs read cleanly, but sharp yellow highlights obscured the foliage and the streets ended in straight strips. The second canopy pass introduced excessive speckle. Solid leaf groups with a painted crown texture replaced the fine cutout edges. The lighting and meadow palette were cooled, and irregular stones, vegetation, low garden walls and chipped banks disrupted the smooth margins. A clock belfry, bakery portico and timber gallery gave the streets different silhouettes.

The camera follows from a fixed high angle. A narrow cutaway around the camera-to-character line preserves orientation beside trees and tall facades. Inside Mara's shop the roof and exterior shell give way to the furnished interior. The sluice basket rises and the water current changes after the river mechanism opens. The flask fills as the player builds the blend and acquires a stopper after bottling.

The shared collision map was checked against the same route planner used by the player. All 90 ordered routes from the entrance and nine sites to the nine site coordinates terminated at the chosen site and passed segment collision checks. The village artwork, flowing water and animation run locally in both solo and cooperative sessions.

## Software rendering

Hardware-accelerated browsers draw the mesh village and animated foliage directly. When Chromium reports a software rasterizer, it renders the original village through two precomputed orthographic views, each carrying colour and 16-bit packed depth. The interior uses a separate cutaway view. The camera reprojects these views exactly as it follows the player. Character meshes, animation, contact shadows, water, dialogue interactions, motes, swifts, workshop mechanisms and the final ceremony still run in real time. Foliage remains still in this mode.

The four colour/depth assets occupy about 1.9 MiB. With a 1152 × 700 CSS viewport and render ratio 0.8, nine warmed scenery frames on the development machine's software renderer took 40–89 ms each, median 53 ms, including a forced pixel read to wait for GPU completion. The first compiled frame took 491 ms. This scenery microbenchmark excludes characters and the interface. See the release QA for whole-game measurements.

To rebake after revising the village, run the Vite development server, install Python Playwright and Pillow, then run `python scripts/bake-environment-plates.py`. Set `CHROMIUM_PATH` for a system browser or use Playwright's installed Chromium. The script captures the full source mesh scene through Three.js.
