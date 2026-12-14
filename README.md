# The Wandering Alchemist

**Chapter I · The Last Perfumer** is a browser RPG for one to four travellers. Mara remembers her sister’s perfume but has lost the notes in its margins. Follow them through the market, lavender terrace and ferry landing. Compare drying strips at the blending bench and bring the finished fragrance back to the square.

[Play the game](https://urkrass.github.io/wandering-alchemist/) · [Classroom guide](https://urkrass.github.io/wandering-alchemist/examples/guide.html) · [Tide House starter](https://urkrass.github.io/wandering-alchemist/examples/tide-house/) · [SDK v1](https://urkrass.github.io/wandering-alchemist/sdk/v1/classroom.js)

![The Last Perfumer chapter selection](docs/media/title.webp)

[See Mara’s illustrated specimen request](docs/media/maras-specimens.webp) · [Wardrobe preview](docs/media/wardrobe.webp) · [Inventory preview](docs/media/inventory.png) · [Refinement preview](docs/media/field-refinement.png) · [Explore the village plan](docs/media/village-plan.webp)

[Watch the gameplay recording](https://urkrass.github.io/wandering-alchemist/docs/media/gameplay.mp4) · [Offline classroom edition](https://urkrass.github.io/wandering-alchemist/offline/The-Wandering-Alchemist.html) · [Teacher console](https://wandering-alchemist-classroom-33wa.onrender.com/teacher)

## Play

[See the market on a village morning](docs/media/village.webp)

Enter through the pennants and pause by the orange barrow. Piet and Alba meet on the lane to trade news before returning to their rounds. Near the fountain, listen for Remy and Bruno. Pearl waters the flower beds and catches up with Luc by the order desk. These conversations change from one visit to the next as the villagers make their rounds. You can keep walking while they talk.

The title opens over a live village preview. The chapter actions, wardrobe and settings fit in one viewport. Use the pause control to hold the scene still.

Open **Choose your traveller** to turn the character and try on clothes and equipment, then **Begin the chapter** for solo play. The live 3D opening introduces Elise’s perfume and points you to Mara. Use **Skip opening** or Escape to enter the village immediately. Walk with WASD or arrow keys, hold Shift to run, or click or tap the ground. A touchscreen tap shows the joystick in the lower-left corner. Use **Settings → Controls → Joystick side** to move it to the right. Keyboard or mouse input hides the joystick. Nearby characters and objects glow when you can interact. Tap the **E** chip beside them or press **E**. **M** opens an aerial map of the village with walkable destinations, **J** opens the field folio and **Escape** closes a page. The Pocket map sits at the lower right and can be folded away. A faint chevron turns around the traveller as you walk and points along the route around obstacles. With reduced motion enabled, the chevron changes direction in fixed steps and the opening uses fixed camera views of the live scene. The solo journey saves in this browser.

For co-op, a teacher opens class access in the teacher console. One player chooses **Play with friends → Create a room** and enters the teacher’s temporary class code. The host shares the resulting six-character invitation with up to three classmates. Everyone shares the same sample case and chapter progress. One traveller can operate the sluice wheel while another lifts the ferry chest latch. At the workshop, a second pair of hands can work the air treadle. After filing the three drying strips, approach the bench and choose **Handle the glassware** to lift and pour the bottles in 3D. The field folio also supports blending on devices without WebGL.

Open **Inventory → Sparring** with **I**, equip a weapon and choose **Walk to the sparring yard**. Ring the bell to face two bouts against wooden sentries. **F** strikes, **Space** dodges and **Q** uses a Green salve. The yard shows action buttons on touch. Allies ring the same bell to join the bout and each traveller claims their own prize. The first prize chest unlocks the Ironwood maul.

## Gathering and field chemistry

Open **M → Gather** to visit Northmill Mine in the northwest or Hazelwood and its meadow in the southeast. The route stops by a wooden stake tied with red cloth. Use **I → Field kit** to equip a free starter instrument. You can also use **E** at a site to open the kit with the required instrument highlighted. Click its picture to equip it.

Press **E** again to gather. Alternate **N / H** with the geologist’s pick at the mine or **X / C** with botanical snips at the forest and meadow. Tap the two on-screen keys on a touchscreen. Follow the filled ring for six strokes. A missed beat gives you another chance, and Escape cancels. Each site recovers after 45 seconds per traveller.

Press **I** or choose **Pack** to open the inventory. Select a tool to equip or stow it, or drag it onto the traveller to equip it. The traveller shows the current outfit and held instrument. Select a worn item to change it in the fitting room. Use the arrow keys to browse stacks and Enter to use the selected item. Press **I** again or Escape to return to the village.

The grid lists your tools, chapter ingredients, personal satchel, workshop supplies and books. Select a sample to inspect its chemistry. Samples go straight into the shared stockroom. The satchel and stockroom keep separate counts for the same item.

Press **G** or open **Alchemical journal → Contents → Field samples**. Pick a specimen from the shelf. Try magnetite first. It needs no extra reagent. At the workshop, choose a method and press **Refine**. Drag the 3D scene to look around. You can replay the process for free and take the product to Ione to sell.

The correct method always works. A wrong method has a **50% chance of ruining the batch**, costing one portion and the listed reagents. Otherwise you catch the mistake in time and keep the materials. Neither mistake awards a product or experience. In co-op, the materials come from shared stock.

| Source | Workshop preparation | Extra stock |
| --- | --- | --- |
| Magnetite cart | Magnetic separation of magnetite from quartz | None |
| Limestone seam | Calcium ethanoate solution and gas identification | 2 mmol ethanoic acid |
| Halite crystals | Sodium chloride recrystallisation | 1 mmol water |
| Oak galls | Aqueous tannin extract | 1 mmol water |
| Wild violets | Anthocyanin indicator comparison | 1 mmol water |
| Meadow mint | Steam distillation of mint oil | 1 mmol water |

These are guided qualitative simulations. A portion is a game unit and water charges are symbolic. This activity is separate from the quantitative synthesis bench. First collection and first preparation grant personal XP once per source.

## The alchemical workshop

Choose the journal at the lower right of the title screen. In the village, open **Folio → Alchemical journal** or press **C**. The first entry leads your traveller to the satchel containing Elise’s missing ester leaf. The same journey works in the offline edition.

A manuscript goes on the workshop shelf. Each reader studies its prerequisites and can annotate molecular drawings, compare evidence or use the technique at a bench to demonstrate personal mastery. Trade with Ione and Ada, extend a floor, fit out your room and inspect the apparatus before producing a batch for Mara. A later order can take a whole characterized batch as its feed. Building, equipment, materials and compensation use one workshop ledger.

In co-op, one traveller can recover the manuscript while another buys glassware or fits the workshop. The keeper grants spending and building rights from the journal. Export the shared lab and individual seat passes to resume after a service restart.

[Expansion guide](docs/alchemical-expansion.md) · [Chemical records and validation](docs/alchemical-science.md) · [Workshop economy](docs/alchemical-economy.md) · [Co-op persistence](docs/laboratory-multiplayer.md)

## Make a student game

Start with the [visual guide](examples/guide.html), use a [Google AI Studio prompt](docs/classroom-prompts.md), and choose from the [five room templates](examples/). The [versioned module and API reference](docs/classroom-api.md) work independently of the RPG. The [teacher-operated workflow](docs/classroom-prompts.md) lets younger students design mechanics and test the published game in their own browsers.

## Run locally

Use Node 22 or newer. Install from the repository root.

```sh
npm ci
npm ci --prefix server
npm run dev -- --host 127.0.0.1
```

Open the printed local address. Solo works immediately. For a disposable local classroom test, run the following in a second terminal. It opens a local creation gate and prints its temporary class key. For a production teacher login, use the server operations guide.

```sh
node server/tests/dev-room.js
```

The default development client looks for the school service on loopback port 2567. The static production client reads its public HTTPS origin from runtime-config.js or the VITE_MULTIPLAYER_URL build variable. The teacher credential exists only on the service.

```sh
npm test
npm test --prefix server
npm run test:chapter --prefix server
npm run build
```

The dist directory contains the site, standalone SDK distribution, student guide and examples. The SDK is already bundled. To rebuild it, run npm ci and npm run build inside sdk. To generate a portable solo HTML file, run `node scripts/standalone.mjs /absolute/output/The-Wandering-Alchemist.html`.

## Inside the project

- [Architecture](docs/architecture.md), [production decisions](docs/production.md), [chapter design and references](shared/CHAPTER.md)
- [Game interface and colour palette](docs/field-atlas.md), [village art direction](docs/environment-art.md), [asset and licence inventory](docs/assets.md), [voice production](game/voices/README.md)
- [Server operations and teacher access](docs/server-operations.md), [Render deployment](docs/deployment.md)
- [Public RPG test](docs/hosted-rpg-smoke.json), [public 10-, 20- and 30-player trials](docs/hosted-classroom-qa.md), [workshop instruments](docs/media/instruments.webp)
- [Browser playthrough and performance](docs/browser-qa.md), [server load measurements](docs/server-performance.md), [student SDK browser tests](docs/classroom-qa.md)

The GitHub Actions workflow builds and tests the chapter and deploys the frontend to Pages. Render runs a single free Node service with in-memory rooms. A process restart clears those rooms. Paid infrastructure, live AI calls and student accounts are unnecessary for gameplay.
