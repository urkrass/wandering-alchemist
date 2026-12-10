# Chemistry in the workshop

The eight compound records and the Codex graph live in `shared/alchemy-content.js`. The authority and the player’s bench import the same experiment validator from `shared/alchemy-science.js`. The client draws the recorded bonds locally, including when playing offline.

## The reference shelf

| Record | Structure reference | Handling reference |
| --- | --- | --- |
| Ethanol | [NIST Chemistry WebBook](https://webbook.nist.gov/cgi/cbook.cgi?ID=C64175) | [NIOSH Pocket Guide](https://www.cdc.gov/niosh/npg/npgd0262.html) |
| Ethanoic acid | [NIST Chemistry WebBook](https://webbook.nist.gov/cgi/cbook.cgi?ID=C64197) | [NIOSH Pocket Guide](https://www.cdc.gov/niosh/npg/npgd0002.html) |
| Ethyl ethanoate | [NIST Chemistry WebBook](https://webbook.nist.gov/cgi/cbook.cgi?ID=C141786) | [NIOSH Pocket Guide](https://www.cdc.gov/niosh/npg/npgd0260.html) |
| Butanoic acid, sealed reference | [NIST Chemistry WebBook](https://webbook.nist.gov/cgi/cbook.cgi?ID=C107926) | [International Chemical Safety Card 1334](https://inchem.org/documents/icsc/icsc/eics1334.htm) |
| Water | [NIST Chemistry WebBook](https://webbook.nist.gov/cgi/cbook.cgi?ID=C7732185) | Clean reservoir in the workshop |
| Limonene | [PubChem 22311](https://pubchem.ncbi.nlm.nih.gov/compound/22311) | Reported hazard and safety records on the same entry |
| Linalool | [PubChem 6549](https://pubchem.ncbi.nlm.nih.gov/compound/6549) | Reported hazard and safety records on the same entry |
| Vanillin | [PubChem 1183](https://pubchem.ncbi.nlm.nih.gov/compound/1183) | Reported hazard and safety records on the same entry |

The botanical plates study individual constituents. Orange peel, lavender and vanilla pods are mixtures. The drawings of limonene and linalool specify connectivity only. A liquid’s identity is supplied by structural evidence in the simulation. The player is never asked to smell or taste an unknown.

The Codex treats groups as local connectivity. For example, the vanillin drawing has an aldehyde, phenol and ether. Its ring OH is phenolic. Linalool has both alcohol and alkene sites. The class and group terminology follows the IUPAC reference. The accounts of the reversible transformation follow the cited textbook discussion. The molecular drawings and lesson text are original. The links identify the scientific references rather than art assets. [IUPAC, Principles of Chemical Nomenclature](https://iupac.org/wp-content/uploads/2021/12/Principles_Leigh2011-compressed.pdf) · [OpenStax, Chemistry of Esters](https://openstax.org/books/organic-chemistry/pages/21-6-chemistry-of-esters)

## What a measured batch means

Every feed and every retained component has an integer amount in mmol. Each principal reagent must supply 3–48 mmol in the bounded virtual vessel. Trace co-solutes carried from a previous batch may occupy a single mmol. These bounds keep the teaching display readable.

**Reaction.** The approved reversible example is ethanol + ethanoic acid ⇌ ethyl ethanoate + water. Each coefficient is one. The fitted virtual programme represents the catalyst and controlled environment together. A catalyst changes the rate of approach to equilibrium. It does not change the equilibrium position. No operational preparation conditions are supplied.

For feed amounts (a,b), the virtual extent (x) satisfies (x² = K(a-x)(b-x)). The game uses illustrative (K=4) for the forward direction and (1/4) in reverse, with zero initial products for a fresh charge. It rounds the *single extent* to whole mmol before assigning materials. The constants describe an idealized lesson at one fixed state. They do not model activities, actual reagent purity, kinetics, temperature dependence or a measured experimental yield.

For 6 mmol of each starting reagent, the theoretical maximum is 6 mmol of ester. The game predicts 4 mmol of ester, 4 mmol of water and 2 mmol each of unused ethanol and acid. This is a 67% yield relative to the theoretical maximum. The complete 12 mmol mixture contains 33 mol% ester. These percentages answer different questions. Reaction products and remaining feed occupy one reaction batch until the player takes a downstream action. A reaction report's two ledger fields do not describe separate physical vessels.

**Separation.** The reference division uses an ester-rich receiver and an aqueous receiver. This physical operation leaves each chemical identity unchanged. Illustrative binary phase endpoints are 2 and 85 mol% ester. Between these limits the lever rule estimates the relative quantities in each receiver. Outside them the model reports a single phase and declines the separation. Integer rounding is performed once and the remainder is assigned by subtraction.

For example, 4 mmol ester and 4 mmol water yield an upper receiver with 4 mmol ester and 1 mmol water, or 80 mol% ester at this scale. The lower receiver contains the remaining 3 mmol water. Small dissolved amounts can round to zero. If ethanol and acid accompany a characterized production batch, the school model puts these co-solutes in the remainder for accounting. In a real multicomponent system ethanol and ethanoic acid can substantially change phase behaviour and distribute between phases. The virtual composition of such a receiver is a schematic recovery, not a measured phase prediction.

**Safety.** The independent catalogue check requires suitable local facilities, a clear work area, the right mounted parts and applicable knowledge. The reversible programme needs an accessible cooling-water supply and return for its condenser as well as ventilation, waste collection and eyewash. Removing the sink disables this apparatus even if the lab retains its hood. Unknown feeds and unsupported operating modes are rejected. The server calls the same check using authoritative stock, layout, station and player knowledge. These are limited virtual approvals. Real laboratory authorization requires a separate risk assessment, qualified supervision and applicable local arrangements.

## Extending the collection

1. Add the exact compound identity, cited property and hazard references, stable game ID, verified SMILES and drawn connectivity. Set a consistent stereochemical scope. Keep a natural material, modelled mixture or partially purified batch separate from its constituent compound record.
2. The `structure` helper supports neutral C, O, N and Cl with implicit hydrogens. Any additional element, ionic charge, aromatic convention or stereochemistry needs corresponding valence and rendering support before its entry can ship. Each shorthand detection rule has a defined scope.
3. Add new Codex leaves with source-backed examples, independently justified prerequisites, a legible diagram and a practical action. Discovering or reading a page is distinct from producing evidence of mastery.
4. Add a distinct simulation model for each genuinely new relationship. The two-by-two reversible solver assumes unit coefficients for the existing pair only. A new stoichiometry requires a compatible solver. Give physical operations their own accounting model.
5. Extend `assessSafety` with the relevant materials, site capabilities, installed equipment, process and blocked conditions. Client selection is a proposal. The room validates it at execution.
6. Test the formula, actual drawn graph, each declared transformation, integer material balances across common *and* asymmetric feed combinations, near-boundary partitions, authority checks and the natural journey through the game.

## Reproducing the scientific checks

`node --test shared/alchemy-science.test.js` checks the 30-node prerequisite graph, functional groups, eight formulae, balances, simulated yield, two-phase recovery and rejected inputs. It covers 147 combinations of unequal and equal feeds across three processes.

`python tests/validate_alchemy_structures.py` is an optional authoring-stage cross-check for a Python environment with RDKit. Its SMILES parser and SMARTS queries independently check molecular formula, group membership and graph equivalence for each drawn structure. All eight compound records and thirteen additional practice specimens passed their applicable checks using RDKit 2026.09.3. The browser and multiplayer service have no additional dependency. Large general-purpose chemistry runtimes would add transfer and startup cost to a deliberately small curated library. The validation script allows authors to cross-check the content before bundling it.

## Applied field plates

Studying a leaf reveals an illustrated practice plate. Players mark actual atom sites, pair structurally related specimens or arrange observations in the order supported by the evidence. Correct observation supplies personal evidence for the selected leaf. The room verifies the submitted site IDs against the exercise. Completing the same plate again adds no XP. An archive plate contains drawings only. Its representative compounds cannot enter chemical trading or reaction stock.

A new node needs a corresponding exercise in `shared/alchemy-practice.js`. Define observable features and stable site IDs before checking the known answer. Keep the illustrated reference drawing and selectable coordinates attached to the same graph. When asking for a sequence, set `ordered` explicitly. The graph check and the per-node practice test catch cycles, missing leaves, answers referencing absent sites, and duplicate awarding attempts in the authority tests.
