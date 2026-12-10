"""Optional authoring check. Requires Node.js and RDKit; the game ships neither Python nor RDKit."""
import json
import subprocess
from pathlib import Path

from rdkit import Chem, rdBase
from rdkit.Chem import rdMolDescriptors

ROOT = Path(__file__).resolve().parents[1]
script = "import {REFERENCE_PLATES} from './shared/alchemy-practice.js';console.log(JSON.stringify(REFERENCE_PLATES));"
records = json.loads(subprocess.check_output(
    ["node", "--input-type=module", "-e", script], cwd=ROOT, text=True
))
queries = {
    "alcohol": "[CX4][OX2H1]",
    "phenol": "[c][OX2H1]",
    "ether": "[#6;!$(C=O)][OX2H0][#6;!$(C=O)]",
    "carboxylic acid": "[CX3](=[OX1])[OX2H1]",
    "ester": "[CX3](=[OX1])[OX2H0][#6]",
    "aldehyde": "[CX3H1](=[OX1])[#6]",
    "ketone": "[#6][CX3](=[OX1])[#6]",
    "alkene": "[CX3]=[CX3]",
}
substructures = {name: Chem.MolFromSmarts(query) for name, query in queries.items()}
digits = str.maketrans("₀₁₂₃₄₅₆₇₈₉", "0123456789")
for key, record in records.items():
    mol = Chem.MolFromSmiles(record["smiles"])
    assert mol is not None, key
    if "formula" in record:
        assert rdMolDescriptors.CalcMolFormula(mol) == record["formula"].translate(digits), key
        groups = {name for name, query in substructures.items() if mol.HasSubstructMatch(query)}
        assert groups == set(record["groups"]), (key, groups, record["groups"])
    diagram = Chem.RWMol()
    for atom in record["graph"]["atoms"]:
        diagram.AddAtom(Chem.Atom(atom["symbol"]))
    for edge in record["graph"]["connections"]:
        kind = {1: Chem.BondType.SINGLE, 2: Chem.BondType.DOUBLE, 3: Chem.BondType.TRIPLE}[edge["order"]]
        diagram.AddBond(edge["a"], edge["b"], kind)
    depiction = diagram.GetMol()
    Chem.SanitizeMol(depiction)
    assert Chem.MolToSmiles(depiction) == Chem.MolToSmiles(mol), key
    print(f"{key:<15} {rdMolDescriptors.CalcMolFormula(mol):<8} {Chem.MolToSmiles(mol)}")
chemical_ids = [k for k,r in records.items() if "formula" in r]
print(f"Verified {len(records)} identities and drawn graphs, including {len(chemical_ids)} curated formulae and group sets, with RDKit {rdBase.rdkitVersion}.")
