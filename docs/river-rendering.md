# Rendering the village river

The stream keeps the village’s existing channel, bed, bridges and water level. The ferry reach is a quieter pool. Flow gathers at the bend and breaks around two small limestone shoals, with clear water between them. Distinct edges and touches of foam keep the current readable at the game’s fixed overhead camera, leaving the landing and quest props visible.

The art direction draws on the waterline and mossy boulders of *Kena: Bridge of Spirits*, the colour separation of *Ori and the Will of the Wisps*’ Luma Pools, and the distinct foam at obstructions in *Uncharted 4*. All geometry, patterns and materials are original to the village. [Kena forest stream](https://www.dexerto.com/gaming/rot-hat-locations-kena-bridge-spirits-1656989/) · [Ori Luma Pools](https://www.mobygames.com/game/142015/ori-and-the-will-of-the-wisps/screenshots/windows/1013896/) · [Uncharted 4 river scene](https://vgtimes.com/games/uncharted-4-a-thiefs-end/screenshots/)

## How it works

- `game/art/river.js` defines the river surface coordinates. `along` and `across` are in village metres. Downstream points toward **decreasing** `along`. The original bank polygon is tessellated through the same control points, so water still meets the existing ground and dry depth plates.
- `river-field.js` bakes continuously interpolated reach values, depth, direction and obstruction fields into that mesh. Longitudinal advection uses the integral of reciprocal speed, so a stroke accelerates through the shoals and slows in the pool without jumping at section boundaries.
- `river-material.js` uses one opaque Three.js material. Broad body colour, directional ripples, finer disturbances, glints, and torn foam have different scales. Individual strokes taper at their ends and lose contrast below pixel scale. Standing crests remain fixed around their stones while shading moves through them. In direct WebGL, the water receives the village lights and shadows.
- `river-bank.js` reproduces the original planted bank and supplies the visible stone coordinates to the field. `river-stones.js` draws five larger, bed-embedded limestone forms in one batch. The same world anchors control each rock’s bow and wake.
- Compact WebGL uses fewer vertices and reuses a pattern for several surface details. Software WebGL composites the live surface against the baked depth of buildings and banks and uses a cheaper material with shade cues from the field. The Canvas version bakes depth-masked phase strips once. During play it blends adjacent frames in visible strips and draws the exposed stone faces from small, sharp crops. The phase buffers for both scenery views use about 6.3 MiB. Both editions use the same local artwork and code.

The river clock advances on the client and responds to the existing sluice state. All per-frame surface detail comes from the GPU or the Canvas renderer’s equivalent of moving marks. No river state is sent over the network.

## Authoring a reach

1. Find its distance in metres using `riverPoint(along, across, out)`. Use `riverField(along, across)` to inspect depth, direction and how much bow or wake passes through that point.
2. Add or tune a row in the sorted `reaches` array in `river-field.js`. Each row holds `along`, relative velocity, turbulence and eddy strength. Keep neighbouring transitions spread over several metres. For a pool, reduce velocity and turbulence and increase shelter. For a riffle over existing bed relief, increase velocity and turbulence around a shoal and taper both on approach and departure.
3. Add a stone in the `riverStones` authoring array using `along`, `across`, three radii and yaw. Choose a point in the bed, away from a crossing, landing or interaction. Its world placement feeds the rendered stone and the obstruction field. The field builds a bow upstream and a wake downstream from its actual size and orientation. Check both banks and the resulting gap at gameplay scale.
4. Adjust `riverStyle` in `river-material.js` for global flow speed, turbulence, foam, glints, caustics, and wave lift. `rippleScales` controls broad, medium and fine pattern frequencies. `palette` provides sRGB colours for deep, current, shallow, pool, aerated, foam and glint terms. Start with muted foam and add it where the current needs more definition.
5. Review both WebGL quality levels and Canvas at the ferry landing, west bridge and north bend. Use camera movement and a stationary review. The current should flow through the bend continuously, the bows should stay attached to stones, and the banks should remain crisp.

The existing bed has no drop suitable for a cascade. If a future level introduces a drop, give it an explicit collision-safe bed and water profile. A short opaque displaced sheet can use the same travel coordinate, splashed colour and raised foam mask. Review the seam and rebake the depth and colour plates if the terrain or bridge geometry changes.

## Review setup

Compare the [original release](https://github.com/urkrass/wandering-alchemist/tree/1d81ffc90796f54c8f626e347bd701927f043a28) and the revised build at the same save positions, facing, chapter state, viewport and render mode. The ferry landing is at `(-10.4, -7.05)`, west bridge at `(-15.1, -9.2)` and north bend at `(-11.2, -16.55)`. These are normal gameplay camera positions. The recordings include an actual keyboard walk with camera tracking. The WebGL capture uses Chromium with SwiftShader at a 1280 × 768 viewport and a 1024 × 614 internal buffer. The Canvas capture uses the same viewport at native buffer size.

The timing test ran on an AMD EPYC 9V74 workspace using Chromium 131. Each build had two 3.5-second samples at each position after a two-second warm-up. The table shows the median of the two readings. Recording and video encoding ran separately from the timing samples.

| Renderer and view | Before FPS | After FPS | Before p95 frame time | After p95 frame time |
| --- | ---: | ---: | ---: | ---: |
| Software WebGL, ferry landing | 28.15 | 27.17 | 50.05 ms | 50.05 ms |
| Software WebGL, west bridge | 32.63 | 30.86 | 33.45 ms | 50.00 ms |
| Software WebGL, north bend | 32.34 | 29.43 | 41.70 ms | 50.00 ms |
| Canvas, ferry landing | 60.00 | 59.72 | 16.80 ms | 16.70 ms |
| Canvas, west bridge | 59.86 | 59.86 | 16.75 ms | 16.75 ms |
| Canvas, north bend | 59.72 | 59.44 | 16.70 ms | 16.75 ms |

Median frame time remained about 33.3 ms in these software WebGL runs. The heavier material initially cost about 18–28% of average FPS in this mode. The shipped software-specific material brought the difference to 3.5–9.0%. Canvas remained near the browser’s 60 Hz limit. Hardware-accelerated gameplay performance remains to be measured on a physical GPU.
