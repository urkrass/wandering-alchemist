# Building the workshop

The parcel uses three orthographic views of one saved layout. In **Ground plan**, choose a structural piece, touch a square, check the ghost and price, then confirm. Doors and windows attach to the selected edge. **Turn** changes that edge. In **Furnish**, put fixtures on compatible flooring. Use **Select** in the catalogue to relocate furniture or remove a selected fixture, edge or tile. Cancellation is free. Committed demolition returns no coins.

The starter work table is at D2. One affordable layout adds a stone foundation at F2 for four coins, then places an extraction hood on it for eight. Other locations work if they meet the same spatial requirements. A second work table can have a different set of services. Under **Property**, buy land, change the roof covering or close the cutaway to see the finished building. The plot grows from 7 × 5 to 11 × 8 cells.

**Visit** uses the current wardrobe and the village walk cycle. Click the work table to walk to an open side and design an experiment. Click a floor or use the arrow keys or WASD to walk inside. E operates a table within reach. Drag to pan. The camera controls rotate, zoom and recenter the plot.

## Authored state and authority

`shared/lab-layout.js` defines the piece catalogue, prices, geometry layers, open aisles, room boundaries and utilities. Coordinates are integer cells with quarter-turn orientations. The main entrance is C4. One cell is 1.65 world units wide. Foundations carry a stable ID. Edges are canonical from either side, so opposing placements cannot stack two walls in the same slot. A door replaces an existing wall on that edge. Furniture needs a floor, a free footprint and an approach from the entrance. A selected proposal has no effect on the ledger until the authority confirms the edit, available funds, permission and layout revision.

For a new fixture, add its footprint convention, price and supplied capabilities to `LAB_PIECES`, specify support requirements in `doesFit`, then model it in `game/lab-layout-art.js`. Every current fixture occupies one grid cell. Fixtures such as the balance include their supporting desk. Portable apparatus is purchased and assembled separately at the bench.

`labZones` groups contiguous indoor floors and outdoor paths. Walls, windows and doors bound rooms. Doors still admit the traveller. Room descriptions follow the installed equipment. An extraction hood needs stone flooring and an open servicing route in the same room. Its service side must be within one walkable cell of a service side of the bench. A passable door in a partition still separates the two workrooms. Eyewash, waste, water, drainage and compatible storage need reachable fittings. **Services** overlays the selected bench's room and marks disconnected fixtures in amber. Selecting another work table switches the overlay. The experiment authority derives its capability list independently using `inspectLab`.

`isValidLabLayout` checks imported dimensions, type/rotation ranges, unique object identities, floor/edge occupancy, physical support and reachable aisles. Restoration of shared workshop files additionally follows the room's ownership and recovery policy.

## Rendering and scope

The scene bakes joinery, glass, slate or clay roofing and equipment with the village's mesh builder. Static materials are shared. The WebGL renderer updates the geometry after edits and draws the scene when needed. The software renderer projects the same geometry into a cached depth buffer. It reuses the cached workshop while compositing the moving dressed traveller. The software view uses simplified lighting and glass.

Placement previews, walking, walls and service checks all use the same authoritative cells. Additional floors and fixtures are charged in the workshop's fictional currency. Construction supplies are included in these fixed prices. Utilities use equipment and reachability checks. Individual water pipes, stored electrical energy, drag-anywhere furniture and multi-storey architecture have no simulation in this release.

The **Inspect workshop** action is available in Services or at a visited work table. The authority reports missing facilities and records a successful inspection against the current layout revision. A subsequent edit requires reinspection.

A local Node 24.22.3 stress check filled the 11 × 8 parcel with 88 floors and 25 fixtures. Across 150 calls each, the service inspection averaged 0.40 ms and complete save validation averaged 0.43 ms. The layout occupied 7,309 JSON bytes. These are rule-engine timings on the development host.
