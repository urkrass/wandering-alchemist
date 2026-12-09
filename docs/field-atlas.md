# Designing The Last Perfumer

A class can enter the village solo or gather a room of four. Once inside, the player needs to recognise a sample, operate an instrument or find a person. The same mineral-green selection colour, Roboto type and Material 3 focus treatment carry those actions from the title to the final bottle. The village, scent materials and characters supply the colour and detail.

| Screen | What leads | What the player can do |
| --- | --- | --- |
| Chapter selection | The chapter and its setting | Start or continue, invite classmates, open the wardrobe |
| Wardrobe | A full-screen view of the equipped character | Turn the model, select a body area, try an item and save the outfit |
| Exploration | The village and the next objective | Walk, fold the map, choose a destination or track the next quest stop |
| Field folio | A diagram, specimen or structure | Inspect a material, compare witnesses and record a choice |
| Blending bench | Bottles, beaker and poured liquid | Handle the glass and assemble the recipe |
| Controls and room access | The setting or invitation being edited | Adjust a channel, learn a control, create or join a room |

## Shared controls

The role palette and font are defined in [game/style.css](../game/style.css). The primary ink is #276350. Green-grey surfaces distinguish a sheet from the scene behind it. Scent colours, positional markers and error red retain specific meanings. A selected option also has text, a check or an outline. Material Web supplies the sliders, tabs and touch feedback. The font and runtime are packaged with the game for offline use.

## Visual decisions

Google’s Material 3 guidance informs the hierarchy, component states, typography, shape and motion. Uizze’s free UI Design and Anti-UI-Slop workflows guided the review of the main action, empty/error states, phone composition and live interactions. The wardrobe’s spatial controls draw on the way the Pedestal Studio configurator in Refero lets a person choose a part on the model while keeping the catalogue alongside it. The character, meshes, controls and game layout are original to this project.

[Material 3](https://m3.material.io/) · [Material Web](https://material-web.dev/) · [Uizze’s public workflows](https://github.com/uizze/uizze/tree/main/skills) · [Refero configurator reference](https://refero.design/pages/f7d25d2b-5ce5-4d0d-b369-8c65b9e18254)

The title opens on the playable village. After completing the solo chapter, returning players see the bottle they blended. The perfume still is built from a hollow, fluted glass bottle, a separate liquid mesh, lavender stems and a two-sided orange peel. [Render source](../scripts/render-chapter-cover.py)

The loading art frames the ferry and the perfumery using the opening’s own 3D sets. The atlas, minimap and folio share a north-up render of the playable village. The route overlay and quest chevron use the same walkable paths, and the folio uses seven hand-authored object diagrams. [Loading art](../scripts/render-loading-art.py) · [Aerial map](../scripts/render-village-map.py) · [Field diagrams](../game/art/quest/README.md)
