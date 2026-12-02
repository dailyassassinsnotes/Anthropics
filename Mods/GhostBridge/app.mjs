const $ = id => document.getElementById(id)
const draft = $('draft'), ghost = $('ghost'), status = $('status'), provider = $('provider'), preview = $('preview'), candidate = $('candidate')
let config, undo, running = false
const sync = () => { ghost.disabled = running || !config || !Object.values(config.providers).some(Boolean); $('undo').disabled = undo === undefined || running; $('copy').disabled = !draft.value.trim() }
try {
  const res = await fetch('/config')
  if (!res.ok) throw new Error()
  config = await res.json()
  const choices = Object.entries(config.providers).filter(([, enabled]) => enabled).map(([name]) => name)
  for (const option of provider.options) option.disabled = !config.providers[option.value]
  if (choices.length) provider.value = choices[0]
  status.textContent = choices.length ? 'Ready. Choose a provider and press Ghost.' : 'No provider configured. Set an API key and model in the local environment, then restart.'
} catch { status.textContent = 'Cannot reach the local Ghost service.' }
sync()
draft.addEventListener('input', sync)
ghost.addEventListener('click', async () => {
  if (running) return
  const original = draft.value
  if (!original.trim()) { status.textContent = 'Type a prompt first, then press Ghost.'; return }
  running = true; sync(); preview.hidden = true; status.textContent = 'Ghost is improving your prompt...'
  try {
    const response = await fetch('/improve', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Ghost-Token': config.token }, body: JSON.stringify({ draft: original, primary: provider.value, fallback: $('fallback').checked, critique: $('critique').checked }) })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || 'Ghost could not improve the prompt.')
    if (draft.value === original) { undo = original; draft.value = result.prompt }
    else { candidate.value = result.prompt; preview.hidden = false }
    status.textContent = ['Rewrite ready for review. Nothing was submitted to another chat.', 'Provider: ' + result.provider + (result.reviewed ? '; reviewed by ' + result.reviewProvider : ''), result.status, result.notes].filter(Boolean).join(' ')
  } catch (error) { status.textContent = (error.message || 'Request failed.') + ' Your draft was not overwritten.' }
  finally { running = false; sync() }
})
$('undo').addEventListener('click', () => { const old = draft.value; draft.value = undo; undo = old; sync(); status.textContent = 'Previous draft restored.' })
$('apply').addEventListener('click', () => { undo = draft.value; draft.value = candidate.value; preview.hidden = true; sync(); status.textContent = 'Rewrite placed in draft. Review before using.' })
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(draft.value); status.textContent = 'Prompt copied.' }
  catch { draft.focus(); draft.select(); status.textContent = 'Select and copy the prompt manually.' }
})
