# Designing The Last Perfumer

A class can enter the village solo or gather a room of four. Once inside, the player needs to recognise a sample, operate an instrument or find a person. The clay roofs, blue-green shutters and brass fittings give the interface its colour palette. Overpass makes short commands easy to scan and Georgia marks chapter and panel titles.

| Screen | What leads | What the player can do |
| --- | --- | --- |
| Chapter selection | The chapter and its setting | Start or continue, invite classmates, open the wardrobe |
| Wardrobe | A full-screen view of the equipped character | Turn the model, select a body area, try an item and save the outfit |
| Exploration | The village and the next objective | Walk, fold the map, choose a destination or track the next quest stop |
| Field folio | A diagram, specimen or structure | Inspect a material, compare witnesses and record a choice |
| Blending bench | Bottles, beaker and poured liquid | Handle the glass and assemble the recipe |
| Controls and room access | The setting or invitation being edited | Adjust a channel, learn a control, create or join a room |

## Shared controls

| Colour | Hex | Role |
| --- | --- | --- |
| Warm plaster | `#F6EDDB` | Main sheets |
| Ivory glaze | `#FFF7E8` | Objective plaque, interaction key and detail surfaces |
| Sand | `#E5D7BD` | Recessed trays and tracks |
| Soft sand | `#EADFC9` | Secondary buttons and tabs |
| Glazed teal | `#23545A` | Main actions, active selections and routes |
| Deep teal | `#15383C` | HUD controls and dark overlays |
| Terracotta | `#9E4434` | Physical workshop actions and warnings |
| Aged brass | `#B47B34` | Waypoints, focal details and hardware |
| Dark brass | `#805218` | Focus outlines and small labels on light surfaces |
| Ink | `#182D2E` | Text |

Action buttons have a softly rounded face and settle one pixel when pressed. Quiet actions respond with a soft fill on hover, and a deeper clay colour marks destructive confirmations. Panels use spacing, colour and a soft shadow to separate them from the village. Selected items carry text or a check alongside colour, and keyboard focus has a visible outline. Sliders, tabs and buttons are built with native HTML controls. Overpass and the styles ship offline. [Styles](../game/style.css)

## Visual decisions

The HUD pairs an ivory objective plaque with a shared teal surface for the map, folio and settings controls. The folio and wardrobe carry the same palette into larger panels. The wardrobe lets a player choose a part on the model while keeping the corresponding catalogue within reach.

The title opens on the playable village. After completing the solo chapter, returning players see the bottle they blended. The perfume still is built from a hollow, fluted glass bottle, a separate liquid mesh, lavender stems and a two-sided orange peel. [Render source](../scripts/render-chapter-cover.py)

The loading art frames the ferry and the perfumery using the opening’s own 3D sets. The atlas, minimap and folio share a north-up render of the playable village. The route overlay and quest chevron use the same walkable paths, and the folio uses seven hand-authored object diagrams. [Loading art](../scripts/render-loading-art.py) · [Aerial map](../scripts/render-village-map.py) · [Field diagrams](../game/art/quest/README.md)
