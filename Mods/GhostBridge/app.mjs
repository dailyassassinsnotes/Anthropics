const $ = id => document.getElementById(id)
const draft = $('draft'), ghost = $('ghost'), status = $('status'), provider = $('provider'), preview = $('preview'), candidate = $('candidate')
let config, undo, running = false, editorEnding=false
const editorKey=new URLSearchParams(location.hash.slice(1)).get('editor')
const editorHeaders=editorKey?{'X-Ghost-Editor':editorKey}:{}
const sync = () => { ghost.disabled = editorEnding || running || !config || !Object.values(config.providers).some(Boolean); $('undo').disabled = undo === undefined || running; $('copy').disabled = !draft.value.trim(); $('editor-save').disabled=running||editorEnding; $('editor-cancel').disabled=running||editorEnding }
let authBusy=false, timer
const authStatus=$('auth-status'), model=$('chatgpt-model'), accounts=$('account'), secondary=$('secondary')
async function loadConfig() {
  const res=await fetch('/config',{headers:editorHeaders})
  if(!res.ok)throw new Error('Cannot reach local Ghost service.')
  const old=provider.value, previousModel=model.value, previousAccount=accounts.value
  config=await res.json()
  const a=config.account
  $('claude-check').disabled=running||!config.providers.anthropic
  for(const option of provider.options) option.disabled=!config.providers[option.value]
  const choices=Object.keys(config.providers).filter(x=>config.providers[x])
  provider.value=choices.includes(old)?old:(choices[0]??'')
  for(const option of secondary.options) option.disabled=option.value!=='' && (!config.providers[option.value]||option.value===provider.value)
  if(secondary.value===provider.value|| (secondary.value&&!config.providers[secondary.value]))secondary.value=''
  model.replaceChildren(...(a.models.length?a.models.map(x=>new Option(x.label,x.id)):[new Option('Connect ChatGPT to choose a model','')]))
  if(a.models.some(x=>x.id===previousModel))model.value=previousModel
  model.disabled=!config.providers.chatgpt
  accounts.replaceChildren(new Option('Add account',''),...a.accounts.map(x=>new Option(x.label,String(x.id))))
  accounts.value=a.accounts.some(x=>String(x.id)===previousAccount)?previousAccount:(a.active===null?'':String(a.active))
  authStatus.textContent='ChatGPT: '+a.status+(a.label?' — '+a.label:'')
  $('login').disabled=authBusy||running||a.active!==null||['pending','exchanging'].includes(a.status)
  $('logout').disabled=authBusy||running||['disconnected','expired'].includes(a.status)
  if(!['pending','exchanging'].includes(a.status)){clearInterval(timer);timer=undefined;$('auth-link').hidden=true}
  sync()
}
async function post(path,payload) {
  const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json','X-Ghost-Token':config.token,...editorHeaders},body:JSON.stringify(payload)})
  const result=await response.json()
  if(!response.ok)throw new Error(result.error||'Ghost request failed.')
  return result
}
$('login').addEventListener('click',async()=>{
  if(authBusy||running||config?.account?.active!==null||['pending','exchanging'].includes(config?.account?.status))return
  authBusy=true;$('login').disabled=true
  try {
    const result=await post('/auth/start',{index:accounts.value===''?null:Number(accounts.value)})
    const link=$('auth-link');link.href=result.url;link.hidden=false
    window.open(result.url,'_blank','noopener,noreferrer')
    clearInterval(timer)
    timer=setInterval(()=>loadConfig().catch(()=>{}),1500)
    authStatus.textContent='Complete the sign-in in your browser, then return here.'
  }catch(e){authStatus.textContent=e.message}
  finally{authBusy=false;$('login').disabled=config?.account?.active!==null && config?.account?.active!==undefined}
})
$('logout').addEventListener('click',async()=>{
  if(authBusy||running)return
  authBusy=true
  try{await post('/auth/logout',{});await loadConfig()}catch(e){authStatus.textContent=e.message}
  finally{authBusy=false;$('login').disabled=false}
})
provider.addEventListener('change',()=>{for(const option of secondary.options)option.disabled=option.value!==''&&(!config.providers[option.value]||option.value===provider.value);if(secondary.value===provider.value)secondary.value=''})
try{await loadConfig();if(config.editorMode){
  const initial=await post('/editor/read',{});draft.value=initial.draft
  $('editor-actions').hidden=false;$('editor-hint').hidden=false
  document.title='Ghost — Codex Draft Editor'
  $('headline').textContent='Improve your Codex draft.'
}status.textContent=Object.values(config.providers).some(Boolean)?'Ready. Choose a provider and press Ghost.':'Connect ChatGPT or configure an API key and model.'}catch(e){status.textContent=e.message}
sync()
draft.addEventListener('input', sync)
ghost.addEventListener('click', async () => {
  if (running||editorEnding) return
  const original = draft.value
  if (($('fallback').checked||$('critique').checked)&&(!secondary.value||secondary.value===provider.value)){status.textContent='Choose a different second provider first.';return}
  if (!original.trim()) { status.textContent = 'Type a prompt first, then press Ghost.'; return }
  running = true; $('login').disabled=true; $('logout').disabled=true; $('claude-check').disabled=true; sync(); preview.hidden = true; status.textContent = 'Ghost is improving your prompt...'
  try {
    const response = await fetch('/improve', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Ghost-Token': config.token,...editorHeaders }, body: JSON.stringify({ draft: original, primary: provider.value, secondary: secondary.value||null, chatgptModel:model.value, fallback: $('fallback').checked, critique: $('critique').checked }) })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || 'Ghost could not improve the prompt.')
    if (draft.value === original) { undo = original; draft.value = result.prompt }
    else { candidate.value = result.prompt; preview.hidden = false }
    status.textContent = ['Rewrite ready for review. Nothing was submitted to another chat.', 'Provider: ' + result.provider + (result.reviewed ? '; reviewed by ' + result.reviewProvider : ''), result.status, result.notes].filter(Boolean).join(' ')
  } catch (error) { status.textContent = (error.message || 'Request failed.') + ' Your draft was not overwritten.' }
  finally { running = false; await loadConfig().catch(()=>{}); sync() }
})
$('undo').addEventListener('click', () => { const old = draft.value; draft.value = undo; undo = old; sync(); status.textContent = 'Previous draft restored.' })
$('apply').addEventListener('click', () => { undo = draft.value; draft.value = candidate.value; preview.hidden = true; sync(); status.textContent = 'Rewrite placed in draft. Review before using.' })
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(draft.value); status.textContent = 'Prompt copied.' }
  catch { draft.focus(); draft.select(); status.textContent = 'Select and copy the prompt manually.' }
})

$('claude-check').addEventListener('click',async()=>{
  const button=$('claude-check'), line=$('claude-check-status')
  if(running||!config?.providers?.anthropic)return
  button.disabled=true;line.textContent='Checking official model endpoint…'
  try{
    const result=await post('/claude/api-check',{})
    line.textContent=result.status==='verified'?'API model access verified: '+result.model+'. Generation not tested.':'Claude API: '+result.status
  }catch(e){line.textContent=e.message}
  finally{button.disabled=running||!config?.providers?.anthropic}
})
$('copy-claude-login').addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText('node scripts/ghost-claude.mjs login');$('claude-check-status').textContent='Native login command copied.'}
  catch{$('claude-check-status').textContent='Copy the displayed command manually.'}
})

async function endEditor(save){
  if(running||editorEnding||!config?.editorMode)return
  editorEnding=true;sync()
  try{
    await post(save?'/editor/save':'/editor/cancel',save?{draft:draft.value}:{})
    draft.readOnly=true
    for(const control of document.querySelectorAll('button,select,input'))control.disabled=true
    status.textContent=save?'Draft returned to Codex. Switch back to your terminal; press Enter only when ready.':'Cancelled. Original Codex draft unchanged. Return to your terminal.'
  }catch(e){editorEnding=false;sync();status.textContent=e.message}
}
$('editor-save').addEventListener('click',()=>endEditor(true))
$('editor-cancel').addEventListener('click',()=>endEditor(false))
