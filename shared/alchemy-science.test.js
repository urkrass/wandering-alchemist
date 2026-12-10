import test from 'node:test'
import assert from 'node:assert/strict'
import { COMPOUNDS, NODES, PROCESSES } from './alchemy-content.js'
import { assessExperiment, assessSafety, isPossibleBatch, simulateExperiment } from './alchemy-science.js'

function sample(processId = 'esterification', first = 6, second = 6) {
  const process = PROCESSES[processId]
  const [a, b] = Object.keys(process.inputs)
  return {
    plan: {
      process: processId, inputs: { [a]: first, [b]: second }, apparatus: [...process.apparatus], mode: process.mode
    },
    context: {
      knowledge: Object.fromEntries(process.knowledge.map(id => [id,'studied'])),
      inventory: { [a]: first, [b]: second },
      capabilities: [...process.capabilities, ...process.apparatus]
    }
  }
}
function atomTotals(...records) {
  const amounts = {}
  for (const record of records) {
    for (const [id, mmol] of Object.entries(record)) {
      assert.ok(Number.isSafeInteger(mmol) && mmol >= 0)
      for (const [element, n] of Object.entries(COMPOUNDS[id].composition)) {
        amounts[element] = (amounts[element] || 0) + n * mmol
      }
    }
  }
  return amounts
}
test('all Codex branches are reachable in a finite dependency graph', () => {
  const visited = new Set()
  function visit(id, parents) {
    assert.ok(!parents.includes(id), 'cycle through ' + id)
    if (visited.has(id)) return
    const node = NODES[id]
    assert.equal(node?.id, id)
    for (const field of ['name','branch','diagram','explanation','example','application']) assert.ok(node[field])
    for (const other of node.prerequisites) visit(other, [...parents, id])
    visited.add(id)
  }
  for (const id of Object.keys(NODES)) visit(id, [])
  assert.equal(visited.size, 30)
})
test('reference formulas and group recognition agree with curated structures', () => {
  const expected = {
    ethanol: 'C2H6O', 'acetic-acid': 'C2H4O2', 'ethyl-acetate': 'C4H8O2', water: 'H2O', 'butanoic-acid': 'C4H8O2',
    linalool: 'C10H18O', limonene: 'C10H16', vanillin: 'C8H8O3'
  }
  for (const [id, reference] of Object.entries(expected)) {
    const { composition, formula, drawing, sources } = COMPOUNDS[id]
    const hill = ['C','H','O'].filter(e => composition[e]).map(e => e + (composition[e] > 1 ? composition[e] : '')).join('')
    assert.equal(hill, reference)
    assert.equal(formula.replace(/[₀-₉]/g, n => '₀₁₂₃₄₅₆₇₈₉'.indexOf(n)), reference)
    assert.ok(sources.length)
    assert.ok(drawing.bonds.length || drawing.labels.length)
    for (const bond of drawing.bonds) assert.ok(Object.values(bond).every(Number.isFinite))
  }
  assert.deepEqual(COMPOUNDS['acetic-acid'].groups, ['carboxylic acid'])
  assert.deepEqual(COMPOUNDS['ethyl-acetate'].groups, ['ester'])
  assert.deepEqual(new Set(COMPOUNDS.vanillin.groups), new Set(['aldehyde','phenol','ether']))
  assert.deepEqual(new Set(COMPOUNDS.linalool.groups), new Set(['alkene','alcohol']))
})
test('approved reactions balance in both directions; physical separation preserves molecules', () => {
  for (const process of Object.values(PROCESSES)) {
    assert.deepEqual(atomTotals(process.inputs), atomTotals(process.outputs))
    assert.ok(process.knowledge.every(id => NODES[id]))
  }
  const forward = sample()
  const run = simulateExperiment(forward.plan, forward.context)
  assert.deepEqual(run.produced, { 'ethyl-acetate': 4, water: 4 })
  assert.deepEqual(run.residue, { ethanol: 2, 'acetic-acid': 2 })
  assert.equal(run.purity, 33)
  assert.equal(run.theoretical, 6)
  const reverse = sample('hydrolysis')
  const hydrolysis = simulateExperiment(reverse.plan, reverse.context)
  assert.equal(hydrolysis.extent, 2)
  const richer = sample('esterification', 6, 18)
  assert.ok(simulateExperiment(richer.plan, richer.context).extent > run.extent)
})
test('conserve all atoms across feed proportions, limiting reagents and allowed processes', () => {
  for (const id of Object.keys(PROCESSES)) {
    for (const a of [3,4,5,6,11,24,48]) {
      for (const b of [3,4,5,6,11,24,48]) {
        const { plan, context } = sample(id, a, b)
        const r = simulateExperiment(plan,context)
        if (!r.ok) {
          assert.deepEqual(r.issues.map(e => e.code), ['one-phase'])
          continue
        }
        assert.ok(isPossibleBatch({ ...r, process:id }))
        assert.deepEqual(atomTotals(r.consumed), atomTotals(r.produced,r.residue))
        assert.ok(r.purity >= 0 && r.purity <= 100)
        assert.ok(r.amount > 0 && r.amount <= r.theoretical)
        assert.deepEqual(context.inventory,plan.inputs)
        if (id === 'separation') {
          assert.equal(r.extent, 0)
          for (const [k,v] of Object.entries(plan.inputs)) assert.equal((r.produced[k] || 0) + (r.residue[k] || 0), v)
        }
      }
    }
  }
})
test('separation accounts for carried co-solutes and returns two receivers', () => {
  const { plan, context } = sample('separation',4,4)
  Object.assign(plan.inputs, { ethanol: 2, 'acetic-acid': 2 })
  context.inventory = { ...plan.inputs }
  const r = simulateExperiment(plan,context)
  assert.equal(r.ok,true)
  assert.deepEqual(r.produced,{ 'ethyl-acetate':4, water:1 })
  assert.deepEqual(r.residue,{ water:3, ethanol:2, 'acetic-acid':2 })
  assert.equal(r.purity,80)
  assert.deepEqual(atomTotals(r.consumed), atomTotals(r.produced,r.residue))
  const singlePhase = sample('separation',48,3)
  assert.equal(assessExperiment(singlePhase.plan,singlePhase.context).issues[0].code,'one-phase')
})
test('specifying a plan cannot confer missing knowledge, glassware or station capability', () => {
  const { plan, context } = sample()
  for (const id of PROCESSES.esterification.capabilities) {
    const ctx = { ...context, capabilities: context.capabilities.filter(x => x !== id), level:999, approved:true }
    assert.ok(assessSafety(plan.process,ctx).some(issue => issue.code === 'facility-' + id))
    assert.equal(simulateExperiment({ ...plan, capabilities: context.capabilities },ctx).ok,false)
  }
  assert.equal(assessExperiment(plan,{...context, knowledge:{},level:999}).ok,false)
  for (const hazard of ['ignition','blocked-exit']) {
    assert.equal(assessExperiment(plan,{...context, capabilities:[...context.capabilities,hazard]}).ok,false)
  }
  assert.equal(assessExperiment(plan,{...context,capabilities:context.capabilities.filter(x => x !== 'flask')}).ok,false)
  assert.equal(assessExperiment({...plan,apparatus:[...plan.apparatus].reverse()},context).ok,false)
  assert.equal(assessExperiment({...plan,mode:'anything'},context).ok,false)
})
test('reject unidentifiable, missing or unaccounted inputs including non-finite and fractional amounts', () => {
  const { plan, context } = sample()
  for (const value of [-1,0,1,2,0.5,49,NaN,Infinity,null,'6',Number.MAX_SAFE_INTEGER]) {
    assert.equal(simulateExperiment({...plan,inputs:{...plan.inputs,ethanol:value}},context).ok,false)
  }
  for (const id of ['unknown','__proto__','constructor','toString']) {
    assert.equal(simulateExperiment({...plan,process:id},context).ok,false)
    assert.equal(simulateExperiment({...plan,inputs:{...plan.inputs,[id]:3}},context).ok,false)
  }
  assert.equal(assessExperiment({...plan,inputs:{ethanol:6}},context).ok,false)
  assert.equal(assessExperiment(plan,{...context,inventory:{ethanol:6}}).ok,false)
  assert.equal(assessExperiment(plan,{...context,inventory:{ethanol:6,'acetic-acid':3}}).ok,false)
})

import { EXERCISES, evaluatePractice } from './alchemy-practice.js'
test('each graph leaf has a playable application with precise targets and a non-trivial answer', () => {
  assert.deepEqual(new Set(Object.keys(NODES)),new Set(Object.keys(EXERCISES)))
  for (const [id, practice] of Object.entries(EXERCISES)) {
    const candidates = practice.plates.flatMap(p => p.sites?.map(s => s.id) || [p.id])
    assert.ok(new Set(candidates).size === candidates.length, id)
    assert.ok(practice.answer.every(site => candidates.includes(site)), id)
    assert.ok(evaluatePractice(id, practice.answer), id)
    assert.equal(evaluatePractice(id, []), false)
    assert.equal(evaluatePractice(id, ['unknown']), false)
    assert.equal(evaluatePractice(id, [...practice.answer,practice.answer[0]]), false)
    if (practice.ordered) assert.equal(evaluatePractice(id,[...practice.answer].reverse()),false)
    else {
      assert.ok(practice.answer.length < candidates.length, id + ': a selection must distinguish structures or sites')
      assert.ok(evaluatePractice(id,[...practice.answer].reverse()))
    }
    for (const plate of practice.plates.filter(p => p.sites)) {
      const [x,y,width,height] = plate.drawing.viewBox.split(' ').map(Number)
      assert.ok(plate.sites.every(s => s.x>=x && s.x<=x+width && s.y>=y && s.y<=y+height))
    }
  }
})

test('a new traveller can discover, study and demonstrate every leaf through normal workshop actions', async () => {
  const { initialAlchemy, applyAlchemyAction, ALCHEMY_SITES, MANUSCRIPTS } = await import('./alchemy.js')
  let state=initialAlchemy()
  const actor='first-reader'
  function act(body,site='library') {
    const ctx={...ALCHEMY_SITES[site],id:actor,hostId:actor,now:6000}
    const result=applyAlchemyAction(state,{...body,revision:state.revision},ctx)
    assert.ok(result.ok,result.reason)
    state=result.state
  }
  act({type:'discover',source:'garden'},'garden')
  act({type:'discover',source:'library'})
  act({type:'buy',merchant:'bookseller',item:'cargo-notebook',quantity:1})
  act({type:'buy',merchant:'bookseller',item:'reaction-ledger',quantity:1})
  const revealed=new Set(state.documents.flatMap(id=>MANUSCRIPTS[id].nodes))
  assert.equal(revealed.size,Object.keys(NODES).length)
  const remaining=new Set(revealed)
  while (remaining.size) {
    const next=[...remaining].find(id=>NODES[id].prerequisites.every(pre=>!remaining.has(pre)))
    assert.ok(next,'every revealed node has an obtainable prerequisite')
    act({type:'study',node:next})
    act({type:'practice',node:next,selections:EXERCISES[next].answer})
    remaining.delete(next)
  }
  const acquired=Object.values(state.players[actor].knowledge)
  assert.equal(acquired.length,30)
  assert.ok(acquired.every(status=>status==='mastered'))
})

test('a restored lot must replay as a real reaction or separation with its reported purity', () => {
  const {plan,context}=sample()
  const batch={...simulateExperiment(plan,context),process:plan.process}
  assert.ok(isPossibleBatch(JSON.parse(JSON.stringify(batch))))
  for (const mutation of [
    {purity:77}, {amount:18}, {target:'ethanol'}, {residue:{...batch.residue,'butanoic-acid':4}},
    {produced:{'ethyl-acetate':4,water:3}}, {residue:{ethanol:-1}},
    {produced:{'ethyl-acetate':10000,water:10000}}, {process:'toString'}
  ]) assert.equal(isPossibleBatch({...batch,...mutation}),false)
})
