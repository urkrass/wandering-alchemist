import { NODES } from '../shared/alchemy-content.js'
import { EXERCISES, evaluatePractice } from '../shared/alchemy-practice.js'
import { esc, molecule } from './alchemy-plates.js'
import { icon } from './quest-plates.js'
import './alchemy-practice.css'

const drafts = new WeakMap()
function plateMarkup(plate, amount) {
  if (!plate.sites) {
    const illustration = plate.drawing ? molecule({ name: plate.title, structure: plate.title, drawing: plate.drawing }) : ''
    return `<button type="button" class="al-evidence-card" aria-pressed="false" data-part="${esc(plate.id)}">
      ${illustration}<strong>${esc(plate.title)}</strong>${plate.note ? `<span>${esc(plate.note)}</span>` : ''}<i aria-hidden="true"></i></button>`
  }
  const [x,y,width,height] = plate.drawing.viewBox.split(' ').map(Number)
  // The buttons sit on the actual skeletal sites. Use percentages from the same
  // viewport as the drawing so a resized manuscript never drifts off its bonds.
  const targets = plate.sites.map((s,index) => `<button type="button" class="al-atom-pick" data-part="${esc(s.id)}"
      aria-label="${esc(plate.title)}, ${s.symbol === 'C' ? 'carbon' : s.symbol} site ${index+1}" aria-pressed="false"
      style="left:${100*(s.x-x)/width}%;top:${100*(s.y-y)/height}%"><i aria-hidden="true"></i></button>`).join('')
  return `<figure class="al-atom-plate"><figcaption>${esc(plate.title)}</figcaption>
    <div class="al-atom-frame" style="--plate-width:${width};--plate-height:${height};--plates:${amount}">
      ${molecule({name:plate.title,structure:plate.title,drawing:plate.drawing})}${targets}</div></figure>`
}

export function drawPractice(nodeId, status) {
  if (!Object.hasOwn(EXERCISES,nodeId) || !['studied','mastered'].includes(status)) return ''
  const task=EXERCISES[nodeId], name=NODES[nodeId].name
  return `<section class="al-practice" data-exercise="${esc(nodeId)}">
    <button type="button" class="al-practice-open game-button game-button--primary">${status==='mastered'?'Revisit the field plate':'Annotate a field plate'}</button>
    <dialog class="al-practice-panel" aria-label="${esc(name + ' field plate')}"><div class="al-practice-inner">
      <header><div><small>Field exercise</small><h3>${esc(name)}</h3></div><button class="al-practice-close game-button game-button--quiet game-button--icon" aria-label="Return to the Codex" type="button">${icon('close')}</button></header>
      <p class="al-practice-prompt">${esc(task.prompt)}</p>
      <div class="al-practice-gallery" data-count="${task.plates.length}">${task.plates.map(p=>plateMarkup(p,task.plates.length)).join('')}</div>
      <footer><p class="al-practice-message" aria-live="polite"></p>
      <button type="button" class="al-practice-submit game-button game-button--craft">${status==='mastered'?'Check annotation':'Record observation'}</button></footer>
    </div></dialog></section>`
}

export function bindPractice(container, nodeId, submit) {
  const wrap=container.querySelector('.al-practice')
  if (!wrap || wrap.dataset.exercise !== nodeId) return
  const task=EXERCISES[nodeId], panel=wrap.querySelector('dialog')
  let draft=drafts.get(container)
  if (!draft || draft.node !== nodeId) {
    draft={node:nodeId, picks:[], open:false, message:''}
    drafts.set(container,draft)
  }
  const opener=wrap.querySelector('.al-practice-open'), verdict=wrap.querySelector('.al-practice-message')
  const confirm=wrap.querySelector('.al-practice-submit')
  const rehearsal=confirm.textContent==='Check annotation'

  function refresh() {
    for (const button of panel.querySelectorAll('[data-part]')) {
      const i=draft.picks.indexOf(button.dataset.part)
      button.setAttribute('aria-pressed',String(i>=0))
      const marker=button.querySelector('i')
      if (marker) marker.textContent=i>=0 && task.ordered ? String(i+1) : ''
    }
    confirm.disabled=!draft.picks.length
    verdict.textContent=draft.message || (draft.picks.length ? draft.picks.length+' marked' : (task.plates.some(p=>p.sites)?'Touch the circled sites to mark your observation.':'Choose the relevant plates.'))
  }
  function show() {
    draft.open=true
    if (!panel.open) panel.showModal()
    refresh()
  }
  function close() {
    draft.open=false
    if (panel.open) panel.close()
    opener.focus({preventScroll:true})
  }
  opener.onclick=show
  wrap.querySelector('.al-practice-close').onclick=close
  panel.oncancel=e=>{e.preventDefault();e.stopPropagation();close()}
  panel.onkeydown=e=>{if (e.key==='Escape') e.stopPropagation()}
  panel.onclick=e=>{
    const button=e.target.closest('button[data-part]')
    if (!button) return
    const key=button.dataset.part
    if (draft.picks.includes(key)) draft.picks=draft.picks.filter(id=>id!==key)
    else draft.picks.push(key)
    draft.message=''
    refresh()
  }
  confirm.onclick=async()=>{
    if (!evaluatePractice(nodeId,draft.picks)) {
      draft.message=task.ordered?'Trace the evidence in the order asked. Touch a selected plate to remove it.':'Look again at the marked sites or plates. Touch a selection to change it.'
      refresh()
      return
    }
    if (rehearsal) {
      draft.message='The annotation matches the reference.'
      refresh()
      return
    }
    // The reducer checks the evidence independently; no client-side approval is persisted.
    const picks=[...draft.picks]
    draft.open=false
    confirm.disabled=true
    const result=await submit(picks)
    if (result?.ok===false) {
      draft.open=true;draft.message=result.reason || 'The observation could not be recorded.';refresh()
    } else {
      draft.picks=[];draft.message='';close()
    }
  }
  refresh()
  if (draft.open && container.isConnected) show()
}
