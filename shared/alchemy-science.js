import { COMPOUNDS, NODES, PROCESSES } from './alchemy-content.js'

export const MAX_ALIQUOT = 48
const equipmentLabels = {
  bench: 'an accessible workbench', ventilation: 'ventilation serving this bench',
  waste: 'a reachable waste receiver', eyewash: 'accessible emergency eyewash',
  water: 'an accessible cooling-water supply for the condenser', drainage: 'a cooling-water return at the wash sink',
  stand: 'a support stand', flask: 'a reaction flask', condenser: 'a condenser',
  'separating-funnel': 'a separating funnel', receiver: 'a receiving vessel'
}
const optionalCarry = ['ethanol','acetic-acid']
const block = (code, message) => ({ code, message })
const validRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key)

// The server must derive capabilities from the current layout and equipment holdings.
// Client-provided approvals, money and player rank are intentionally not inputs here.
export function assessSafety(processId, context = {}) {
  if (!own(PROCESSES, processId)) return [block('process', 'Choose a process from the approved catalogue.')]
  const process = PROCESSES[processId]
  const available = new Set(Array.isArray(context.capabilities) ? context.capabilities : [])
  const issues = []
  for (const capability of process.capabilities) {
    if (!available.has(capability)) issues.push(block('facility-' + capability, 'This setup needs ' + equipmentLabels[capability] + '.'))
  }
  if (available.has('ignition')) issues.push(block('ignition', 'Use a station clear of open ignition sources. The ester and alcohol are flammable.'))
  if (available.has('blocked-exit')) issues.push(block('egress', 'Clear the route from the station to the exit.'))
  return issues
}

// The reference binary phases contain approximately 2 and 85 mol% ester.
// These round teaching constants and the pooled co-solutes are not a phase diagram.
function canFormReferenceLayers(feed) {
  const fraction = feed['ethyl-acetate'] / (feed['ethyl-acetate'] + feed.water)
  return fraction > 0.02 && fraction < 0.85
}
export function assessExperiment(plan, context = {}) {
  if (!validRecord(plan) || typeof plan.process !== 'string' || !own(PROCESSES, plan.process)) {
    return { ok: false, issues: [block('process', 'Choose a process from the approved catalogue.')] }
  }
  const process = PROCESSES[plan.process]
  const issues = []
  const known = validRecord(context.knowledge) ? context.knowledge : {}
  const available = new Set(Array.isArray(context.capabilities) ? context.capabilities : [])
  for (const id of process.knowledge) {
    if (!['studied','mastered'].includes(known[id])) issues.push(block('knowledge-' + id, 'Study ' + NODES[id].name + ' in the Codex.'))
  }
  const input = validRecord(plan.inputs) ? plan.inputs : {}
  const stock = validRecord(context.inventory) ? context.inventory : {}
  for (const id of Object.keys(process.inputs)) {
    if (!own(input, id)) issues.push(block('missing-' + id, 'Select ' + COMPOUNDS[id].name + ' for the feed.'))
  }
  const allowed = Object.keys(process.inputs)
  if (process.kind === 'separation') allowed.push(...optionalCarry)
  for (const [id, units] of Object.entries(input)) {
    if (!allowed.includes(id)) {
      issues.push(block('unapproved', 'Only identified feed materials listed for this process may enter the apparatus.'))
      continue
    }
    const minimum = own(process.inputs, id) ? 3 : 1
    if (!Number.isSafeInteger(units) || units < minimum || units > MAX_ALIQUOT) {
      issues.push(block('quantity-' + id, 'Choose ' + minimum + '–' + MAX_ALIQUOT + ' whole mmol of ' + COMPOUNDS[id].name + '.'))
    } else if (!Number.isSafeInteger(stock[id]) || stock[id] < units) {
      issues.push(block('stock-' + id, 'The selected feed lacks enough ' + COMPOUNDS[id].name + '.'))
    }
  }
  if (!issues.length && process.kind === 'separation' && !canFormReferenceLayers(input)) {
    issues.push(block('one-phase', 'This reference feed forms one phase. Choose a feed with enough water and enough ester to form two layers.'))
  }
  const installed = process.apparatus.filter(id => !available.has(id))
  for (const id of installed) issues.push(block('equipment-' + id, 'The laboratory needs ' + equipmentLabels[id] + '.'))
  if (!Array.isArray(plan.apparatus) || plan.apparatus.length !== process.apparatus.length ||
      !process.apparatus.every((id, i) => id === plan.apparatus[i])) {
    issues.push(block('assembly', 'Connect the apparatus in order: ' + process.apparatus.map(id => equipmentLabels[id]).join(' → ') + '.'))
  }
  if (plan.mode !== process.mode) {
    issues.push(block('method', process.kind === 'reaction' ? 'Choose the reversible reaction programme.' : 'Choose liquid-layer separation.'))
  }
  issues.push(...assessSafety(plan.process, context))
  return { ok: issues.length === 0, issues }
}

// Both approved reactions have two reactants and two products, all coefficients 1.
// No inert quantities are created by rounding the reaction extent to integer mmol.
function equilibriumExtent(a, b, modelK) {
  let low = 0, high = Math.min(a, b)
  for (let step = 0; step < 24; step++) {
    const extent = (low + high) / 2
    if (extent * extent > modelK * (a - extent) * (b - extent)) high = extent
    else low = extent
  }
  return Math.round((low + high) / 2)
}
function positiveEntries(record) {
  return Object.fromEntries(Object.entries(record).filter(([, value]) => value > 0))
}
function partition(feed) {
  const ester = feed['ethyl-acetate'], water = feed.water
  // Lever rule, followed by integer mmol rounding in the two receivers.
  const upperSize = (ester - 0.02 * (ester + water)) / (0.85 - 0.02)
  const upperEster = Math.max(0, Math.min(ester, Math.round(upperSize * 0.85)))
  const upperWater = Math.max(0, Math.min(water, Math.round(upperSize * 0.15)))
  const produced = positiveEntries({ 'ethyl-acetate': upperEster, water: upperWater })
  const residue = positiveEntries({ ...feed, 'ethyl-acetate': ester - upperEster, water: water - upperWater })
  return { produced, residue, theoretical: ester, extent: 0 }
}
function react(process, feed) {
  const reagents = Object.keys(process.inputs)
  const [a, b] = reagents.map(id => feed[id])
  const extent = equilibriumExtent(a, b, process.modelK)
  return {
    produced: Object.fromEntries(Object.keys(process.outputs).map(id => [id, extent])),
    residue: positiveEntries(Object.fromEntries(reagents.map(id => [id, feed[id] - extent]))),
    theoretical: Math.min(a,b), extent
  }
}
export function simulateExperiment(plan, context = {}) {
  const check = assessExperiment(plan, context)
  if (!check.ok) return check
  const process = PROCESSES[plan.process], consumed = { ...plan.inputs }
  const streams = process.kind === 'reaction' ? react(process, consumed) : partition(consumed)
  // The reaction report describes the whole batch; the separation report describes the upper receiver.
  const inAssay = process.kind === 'reaction' ? [streams.produced, streams.residue] : [streams.produced]
  const total = inAssay.flatMap(Object.values).reduce((a,b) => a + b, 0)
  const amount = streams.produced[process.target] || 0
  const purity = Math.round(100 * amount / total)
  return {
    ok: true, issues: [], consumed, ...streams, target: process.target, amount, purity,
    observation: process.observation, purityBasis: 'mol%', kind: process.kind
  }
}

// A restored batch must be one the catalogue could actually have produced.
// Reconstruct its original charge from the conserved mmol ledger, then replay
// the deterministic model. Stock and station permissions are checked on each
// new run, independently of this retrospective consistency check.
export function isPossibleBatch(batch) {
  if (!validRecord(batch) || typeof batch.process !== 'string' || !own(PROCESSES,batch.process)) return false
  const process = PROCESSES[batch.process]
  if (batch.target !== process.target) return false
  const streams = [batch.produced,batch.residue]
  if (!streams.every(stream => validRecord(stream) && Object.entries(stream).every(([id,q]) =>
    own(COMPOUNDS,id) && !COMPOUNDS[id].referenceOnly && Number.isSafeInteger(q) && q > 0 && q <= MAX_ALIQUOT))) return false
  const consumed = {}
  if (process.kind === 'reaction') {
    const extent = batch.produced[process.target]
    if (!Number.isSafeInteger(extent)) return false
    for (const [id,coefficient] of Object.entries(process.inputs)) {
      consumed[id] = (batch.residue[id] || 0) + extent * coefficient
    }
  } else {
    for (const stream of streams) for (const [id,q] of Object.entries(stream)) consumed[id]=(consumed[id] || 0) + q
  }
  const plan={process:process.id, inputs:consumed, apparatus:process.apparatus, mode:process.mode}
  const context={
    inventory:consumed,
    knowledge:Object.fromEntries(process.knowledge.map(id => [id,'studied'])),
    capabilities:[...process.apparatus,...process.capabilities]
  }
  const replay=simulateExperiment(plan,context)
  const sameAmounts=(a,b)=>Object.keys(a).length===Object.keys(b).length && Object.entries(a).every(([id,q])=>q===b[id])
  return replay.ok && replay.amount===batch.amount && replay.purity===batch.purity &&
    sameAmounts(replay.produced,batch.produced) && sameAmounts(replay.residue,batch.residue)
}
