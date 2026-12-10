# The workshop ledger

The first commission links a real village journey to the laboratory. Elise’s satchel is a reliable, noncombat source of her ester manuscript. The sparring prize chest offers another copy and reusable glassware after a verified win. The flood crate depends on the original chapter’s latch. The public reading stand and bookseller keep later manuscripts available without a lucky drop. The first copy goes on the communal shelf; extra copies can be traded.

## First commission

| Stop | Workshop ledger |
| --- | --- |
| Garden | Discover the ester leaf and read the seven leaves leading to esterification. Studying opens a technique. Applying it or interpreting its structure demonstrates personal mastery. |
| Ione and Ada | A fresh purse holds 90 marks. Six mmol each of ethanol and ethanoic acid cost 12 marks. A reusable stand, flask and condenser cost 25 marks together. |
| Workshop plot | An adjacent stone bay and extraction hood cost 12 marks. A successful fictional inspection applies to the current layout. Subsequent changes require inspection again. |
| Work table | Mount the stand, flask and condenser, charge the selected reagents and run the reversible model. The equal six-mmol charge yields four mmol each of ester and water with two mmol each of acid and alcohol remaining. The rounded ester mole fraction for the entire model batch is 33%. |
| Mara’s order desk | Identify the ester from its reference structure and present the batch. Mara pays 56 marks for this sample. The workshop ends with 97 marks, ownership of the equipment and an improved building. |

A characterized sample stays together. Its material is held in one numbered lot, outside free stock. A whole lot can go to a customer or feed another approved process. For separation, the receiver stays with the lot and the other fraction remains on its residue record. Waste quantities remain in the ledger when a lot is discarded or when its separated receiver is sold or reused. The partition model and its limitations are described with the scientific content.

Mara’s next two orders ask for an ester-rich fraction and an acid signal from ester hydrolysis. They can be completed in either order after the first delivery. Market sales continue after the commissions. In the equal-feed example a fresh 12-mark charge yields a 16-mark routine sale. Delivering Ione’s parcel to Mara earns ten marks and gives a player who has spent the starting purse a reliable way to recover.

## Knowledge, ownership and authority

The manuscript shelf, construction, market purse, stockroom and batch rack belong to the workshop. A traveller keeps personal XP, knowledge, specimen annotations, reputation, study exercises and a satchel. The satchel starts with four slots for distinct item types and gains a slot with each rank. Depositing or moving goods grants no XP. A one-time evidence ledger pays a reward only once per distinct discovery, annotation, technique, route or commission. Repeating a market sale can earn legitimate revenue from consumed inputs while XP stays fixed.

Only the keeper and authorized workshop managers may spend shared funds, withdraw stock or dismantle fixtures. All travellers may study, deposit personal materials, annotate specimens, inspect and deliver eligible commission batches. Reusable glassware is checked against physical stock. A single flask cannot mount two simultaneous runs on different work tables.

## Adding content

Add reagent and stock definitions to the scientific catalog and the trading catalog. Define the seller, buyer and per-unit prices in `shared/alchemy-trade.js`. The asset ID is the stable key across transactions and saves. Catalog prices are calculated in the reducer. Set buyback below the lowest purchase price for each freely tradable item.

A manuscript lists its knowledge-node IDs. A source assigns a document and any extra stock to an accessible village landmark. Site awards are one-time for the whole workshop. A commission specifies its actual process, target, minimum amount, mole fraction, fee, reputation and optional preceding commission. Point its target to the scientific process’s characterization signal. Use the economy tests to exercise the journey, the three introductory orders, quantities, rejection without mutation, duplicate receipts, permissions, recovery, simultaneous use and repeat-sale margins.

Prices and demand in this release are authored. There is no speculative exchange, auction house or player-to-player price negotiation. The shop class, station class, route and economy can be extended from the same transaction boundary.

## The analytical commission

Once Neri’s ferry chest opens, the Assay desk offers consignment F-17. The transit case stays sealed and unavailable to ordinary inventory, sales and experiment feeds. A reachable reagent cabinet becomes its reserved quarantine bay. The case must be identified and released before this cabinet may be moved or removed.

At a placed balance desk, record the matched empty carrier and the loaded carrier. Their difference is 0.881 g. The 10.0 mmol manifest quantity implies 88.1 g/mol. Both ethyl ethanoate and butanoic acid have that molar mass. The supplier’s schematic IR trace shows a strong carbonyl and C–O bands without the broad acid O–H absorption. Taken together, those observations distinguish the ester within the manifest’s three candidates. The analyst must personally study the relevant functional groups and submit both the calculated mass and the discriminating observation before signing. Ione takes back the complete sealed consignment at her stall and pays 45 marks.

All masses and the infrared strip are constructed teaching evidence. The trace depicts selected features and does not reproduce a measured spectrum. The quantification and small candidate pool are explicit assumptions of this commission. Reference identities and molar masses can be checked in the [NIST ethyl acetate record](https://webbook.nist.gov/cgi/cbook.cgi?ID=C141786&Type=IR-SPEC) and [NIST butanoic acid record](https://webbook.nist.gov/cgi/cbook.cgi?ID=C107926&Type=IR-SPEC). Characteristic ranges follow [NIU’s FTIR group-frequency table](https://www.niu.edu/clas/chembio/research/analytical-lab/ftir/ir-frequencies-table.shtml).
