import './reel-studio.mjs'
import './puppet-studio.mjs'
import './visual-assets-ui.mjs'
import './reference-motion-ui.mjs'
import './cinematic-studio-ui.mjs'
import { setupManagement } from './management-ui.mjs'
const $ = id => document.getElementById(id)
const draft = $('draft'), ghost = $('ghost'), status = $('status'), provider = $('provider'), preview = $('preview'), candidate = $('candidate')
let config, undo, running = false, editorEnding=false
let attachments=[],entries=[],attachmentEpoch=0
const clearAttachments=()=>{attachmentEpoch++;attachments=[];$('attachment-files').value='';$('attachment-list').textContent='';$('attachment-consent').checked=false}
$('attachment-clear').addEventListener('click',()=>{if(!running)clearAttachments()})
$('attachment-files').addEventListener('change',async()=>{
 if(running)return
 const chosen=[...$('attachment-files').files]
 clearAttachments();const epoch=attachmentEpoch
 try{
  if(chosen.length>5||chosen.reduce((n,f)=>n+f.size,0)>48000)throw Error('Choose at most five text files, 48 KB total.')
  const next=[]
  for(const f of chosen){
   if(!/^[-a-zA-Z0-9_. ()]{1,120}$/.test(f.name)||!/\.(txt|md|csv|json|log|xml|html|css|js|ts|py)$/i.test(f.name))throw Error('Unsupported attachment name or format.')
   const text=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer())
   if(!text.trim()||text.includes('\0'))throw Error('Empty or binary attachment.')
   next.push({name:f.name,text})
  }
  if(epoch!==attachmentEpoch||running)return
  attachments=next;$('attachment-list').textContent=next.map(x=>x.name).join(', ')
 }catch(e){if(epoch===attachmentEpoch){clearAttachments();$('attachment-list').textContent=e.message}}
})
const selectedCollection=()=>entries.find(x=>x.id===$('collection-entry').value)
function renderCollections(){
 const value=$('collection-entry').value,q=$('collection-search').value.toLowerCase()
 $('collection-entry').replaceChildren(new Option('Choose a saved prompt',''),...entries.filter(x=>(!$('collection-favorites').checked||x.favorite)&&(x.title.toLowerCase().includes(q)||x.prompt.toLowerCase().includes(q))).map(x=>new Option(x.title,x.id)))
 $('collection-entry').value=value
}
function clearCollections(){entries=[];renderCollections();$('collection-title').value='';$('collection-favorite').checked=false}
$('collection-search').addEventListener('input',renderCollections)
$('collection-favorites').addEventListener('change',renderCollections)
$('collection-entry').addEventListener('change',()=>{const x=selectedCollection();$('collection-title').value=x?.title??'';$('collection-favorite').checked=!!x?.favorite})
let collectionBusy=false
async function collectionAction(action){
 if(running||collectionBusy||!config||config.editorMode||!config.management.keyRequired)return
 const entry=selectedCollection()
 if(['update','delete'].includes(action)&&!entry)return
 if(action==='delete'&&!confirm('Delete this saved prompt?'))return
 if(['save','update'].includes(action)&&!confirm('Save this prompt unencrypted to your local user home?'))return
 collectionBusy=true
 try{
  const payload=action==='list'?{action}:action==='delete'?{action,id:entry.id}:{action:'save',...(action==='update'?{id:entry.id}:{}),title:$('collection-title').value,prompt:draft.value,favorite:$('collection-favorite').checked}
  entries=(await post('/studio/collections',payload)).entries;renderCollections();$('collection-status').textContent='Collection updated.'
 }catch(e){$('collection-status').textContent=e.message}
 finally{collectionBusy=false}
}
for(const [id,action] of [['collection-save','save'],['collection-update','update'],['collection-delete','delete'],['collection-refresh','list']])$(id).addEventListener('click',()=>collectionAction(action))
$('collection-load').addEventListener('click',()=>{const x=selectedCollection();if(x&&!running){undo=draft.value;draft.value=x.prompt;preview.hidden=true;sync()}})
const history=[]
let nextHistoryId=0
const historyChoice=$('history-entry')
const setComparison=(original,optimized)=>{
 $('compare-original').value=original;$('compare-optimized').value=optimized
 $('compare-summary').textContent='Original: '+original.length+' characters · Optimized: '+optimized.length+' characters. Length alone is not a quality score.'
 $('studio-comparison').hidden=false
}
function refreshHistory(){
 historyChoice.replaceChildren(new Option(history.length?'Choose a rewrite':'No rewrites yet',''),...history.map(x=>new Option('#'+x.id+' · '+x.profile+' · '+x.provider,String(x.id))))
 $('history-restore').disabled=true;$('history-clear').disabled=!history.length
}
function clearHistory(){history.length=0;refreshHistory();$('compare-original').value='';$('compare-optimized').value='';$('compare-summary').textContent='';$('studio-comparison').hidden=true}
function remember(original,result){
 setComparison(original,result.prompt)
 if(config?.editorMode)return // Native unsent-draft editor does not retain history.
 history.unshift({id:++nextHistoryId,original,optimized:result.prompt,profile:result.profile??'automatic',provider:result.provider})
 if(history.length>10)history.pop();refreshHistory()
}
historyChoice.addEventListener('change',()=>{const entry=history.find(x=>String(x.id)===historyChoice.value);$('history-restore').disabled=!entry||running||editorEnding;if(entry)setComparison(entry.original,entry.optimized)})
$('history-restore').addEventListener('click',()=>{if(running||editorEnding||config?.editorMode)return;const entry=history.find(x=>String(x.id)===historyChoice.value);if(!entry)return;undo=draft.value;draft.value=entry.optimized;preview.hidden=true;sync();status.textContent='Session rewrite restored. Nothing submitted.'})
$('history-clear').addEventListener('click',()=>{if(!running&&!editorEnding)clearHistory()})
const editorKey=new URLSearchParams(location.hash.slice(1)).get('editor')
const editorHeaders=editorKey?{'X-Ghost-Editor':editorKey}:{}
const sync = () => { ghost.disabled = editorEnding || running || statusBusy || !config || !Object.values(config.providers).some(Boolean); $('undo').disabled = undo === undefined || running; $('copy').disabled = !draft.value.trim(); $('editor-save').disabled=running||editorEnding; $('editor-cancel').disabled=running||editorEnding; $('optimization-profile').disabled=running||editorEnding; $('history-restore').disabled=running||editorEnding||!history.some(x=>String(x.id)===historyChoice.value); $('history-clear').disabled=running||editorEnding||!history.length }
let authBusy=false, timer, nativeTimer, statusBusy=false
const statusNames={connected:'Connected',configured:'Configured — unverified',verified:'Model access verified','signed-in':'Signed in (native)','signed-out':'Signed out','not-configured':'Not configured','not-installed':'CLI not found','not-checked':'Not checked',checking:'Checking…',disconnected:'Disconnected',pending:'Awaiting login',exchanging:'Authorizing',expired:'Expired','renewal-needed':'Renewal needed','catalog-unavailable':'No model catalog','consent-required':'Consent required','authorization-denied':'Access denied','connection-failed':'Connection failed','model-unavailable':'Model unavailable','check-failed':'Check failed',error:'Authorization failed','request-failed':'Request failed','invalid-model':'Invalid model','invalid-response':'Invalid response'}
const stateLabel=s=>statusNames[s]??'Unknown'
function renderConnections(){
 const c=config?.connections;if(!c)return
 for(const name of ['chatgpt','openai','anthropic','nativeClaude']){
  const value=c[name],state=$('state-'+name),detail=$('detail-'+name)
  state.textContent=stateLabel(value.status)
  state.dataset.tone=['connected','verified','signed-in'].includes(value.status)?'good':['error','authorization-denied','connection-failed','check-failed','request-failed'].includes(value.status)?'bad':['configured','renewal-needed','pending','exchanging','expired','consent-required','catalog-unavailable'].includes(value.status)?'warn':'neutral'
  const checked=value.checkedAt?' · Checked '+new Date(value.checkedAt).toLocaleTimeString():''
  detail.textContent=name==='chatgpt'?value.models+' available models · '+value.registered+' saved registration(s)':name==='nativeClaude'?(value.method?value.method+(value.plan?' · '+value.plan:'')+' · ':'')+'Native only; not usable as a Bridge API'+checked:(value.model||'No key/model configured')+checked+' · Separate API billing'
 }
 $('native-status').textContent=stateLabel(c.nativeClaude.status)+(c.nativeClaude.method?' — '+c.nativeClaude.method:'')+(c.nativeClaude.checkedAt?' · '+new Date(c.nativeClaude.checkedAt).toLocaleTimeString():'')
 $('connection-count').textContent=Object.values(config.providers).filter(Boolean).length+' selectable rewrite route(s)'
 $('dashboard-status').textContent='Local service online · status from this running Ghost process'
 $('native-check').disabled=running||statusBusy||config.editorMode
 $('refresh-status').disabled=running||statusBusy||editorEnding
 $('openai-check').disabled=running||statusBusy||!config.providers.openai
 if(c.nativeClaude.status==='checking'&&!nativeTimer&&!editorEnding){nativeTimer=setTimeout(()=>{nativeTimer=undefined;loadConfig().catch(()=>{})},1500)}
}
const authStatus=$('auth-status'), model=$('chatgpt-model'), accounts=$('account'), secondary=$('secondary')
async function loadConfig() {
  const res=await fetch('/config',{headers:editorHeaders})
  if(res.status===401){clearHistory();clearCollections();clearAttachments();management.showLogin();throw new Error('Management login required.')}
  if(!res.ok)throw new Error('Cannot reach local Ghost service.')
  const first=!config
  const old=provider.value, previousModel=model.value, previousAccount=accounts.value
  config=await res.json()
  const a=config.account
  $('claude-check').disabled=running||!config.providers.anthropic
  const names={chatgpt:'ChatGPT plan',openai:'OpenAI API',anthropic:'Anthropic API'}
  for(const option of provider.options) {
    option.disabled=!config.providers[option.value]
    option.textContent=names[option.value]+' · '+stateLabel(config.connections[option.value].status)
  }
  for(const option of secondary.options)if(option.value)option.textContent=names[option.value]+' · '+stateLabel(config.connections[option.value].status)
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
  renderConnections()
  management.render(config)
  $('studio-collections').hidden=config.editorMode||!config.management.keyRequired
  $('studio-attachments').hidden=config.editorMode
  if(first)status.textContent=Object.values(config.providers).some(Boolean)?'Ready. Choose a provider and press Ghost.':'Connect ChatGPT or configure an API key and model.'
  sync()
}
async function post(path,payload) {
  const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json','X-Ghost-Token':config.token,...editorHeaders},body:JSON.stringify(payload)})
  const result=await response.json()
  if(response.status===401){clearHistory();clearCollections();clearAttachments();management.showLogin()}
  if(!response.ok)throw new Error(result.error||'Ghost request failed.')
  return result
}
$('cinematic-generate').addEventListener('click',async()=>{
 if(running||statusBusy||editorEnding||!config)return
 const concept=$('cinematic-concept'),plans=$('cinematic-plans'),feedback=$('cinematic-generation-status'),button=$('cinematic-generate'),consent=$('cinematic-consent')
 if(!consent.checked||!config.providers[provider.value]){feedback.textContent='Select a configured provider and confirm transmission first.';return}
 const original=concept.value,previous=plans.value,count=Number($('cinematic-count').value),primary=provider.value
 running=true;button.disabled=true;sync();feedback.textContent='Requesting structured motion plans from '+primary+'…'
 let edited=false
 const changed=()=>{edited=true}
 concept.addEventListener('input',changed);plans.addEventListener('input',changed)
 try{
  const result=await post('/cinematic/generate',{concept:original,count,primary,chatgptModel:model.value,consent:true})
  if(edited||concept.value!==original||plans.value!==previous){feedback.textContent='Inputs changed; generated plans were not applied.';return}
  plans.value=JSON.stringify(result.plans,null,2);plans.dispatchEvent(new Event('input'))
  feedback.textContent='Validated plans received from '+result.provider+'. Render and inspect before selecting; no project files changed.'
 }catch(e){feedback.textContent=e.message}
 finally{concept.removeEventListener('input',changed);plans.removeEventListener('input',changed);consent.checked=false;running=false;button.disabled=false;await loadConfig().catch(()=>{});sync()}
})
$('login').addEventListener('click',async()=>{
  if(authBusy||running||statusBusy||config?.account?.active!==null||['pending','exchanging'].includes(config?.account?.status))return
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
  if(authBusy||running||statusBusy)return
  authBusy=true
  try{await post('/auth/logout',{});await loadConfig()}catch(e){authStatus.textContent=e.message}
  finally{authBusy=false;$('login').disabled=false}
})
provider.addEventListener('change',()=>{for(const option of secondary.options)option.disabled=option.value!==''&&(!config.providers[option.value]||option.value===provider.value);if(secondary.value===provider.value)secondary.value=''})
const management=setupManagement({editorKey,loadConfig,post,getConfig:()=>config,isBusy:()=>running||statusBusy||authBusy||editorEnding,stateLabel})
try{await management.enter();if(config?.editorMode){
  const initial=await post('/editor/read',{});draft.value=initial.draft
  $('editor-actions').hidden=false;$('editor-hint').hidden=false;$('studio-history').hidden=true
  document.title='Ghost — Codex Draft Editor'
  $('headline').textContent='Improve your Codex draft.'
}if(config)status.textContent=Object.values(config.providers).some(Boolean)?'Ready. Choose a provider and press Ghost.':'Connect ChatGPT or configure an API key and model.'}catch(e){status.textContent=e.message}
sync()
draft.addEventListener('input', sync)
let rewriteController
$('stop-rewrite').addEventListener('click',()=>rewriteController?.abort())
$('asset-suggest').addEventListener('click',async()=>{
 if(running||statusBusy||editorEnding||authBusy||!config)return
 const feedback=$('asset-feedback'),consent=$('asset-consent'),button=$('asset-suggest'),root=$('visual-asset-studio')
 const primary=provider.value,chatgptModel=model.value
 if(!consent.checked||!config.providers[primary]){feedback.textContent='Select a configured provider and confirm transmission first.';return}
 const style=Object.fromEntries(['technique','color','corner','palette'].map(k=>[k,$('asset-'+k).value]))
 style.opticalSize=$('asset-optical').value;style.stroke=Number($('asset-weight').value)
 let edited=false
 const changed=()=>{edited=true}
 root.addEventListener('input',changed)
 running=true;button.disabled=true;sync();feedback.textContent='Requesting shapes from '+primary+'…'
 try{
  const result=await post('/visual/generate',{concept:$('asset-label').value,count:Number($('asset-count').value),style,primary,chatgptModel,consent:true})
  if(edited||provider.value!==primary||model.value!==chatgptModel){feedback.textContent='Inputs changed. Response discarded.';return}
  $('asset-plans').value=JSON.stringify(result.plans)
  $('asset-plan-mode').checked=true
  $('asset-generate').click()
  feedback.textContent='Geometry checked locally. Review recognition and contrast before export.'
 }catch(e){feedback.textContent=e.message}
 finally{root.removeEventListener('input',changed);consent.checked=false;running=false;button.disabled=false;await loadConfig().catch(()=>{});sync()}
})
ghost.addEventListener('click', async () => {
  if (running||editorEnding||statusBusy||authBusy||!config) return
  const original = draft.value
  if(attachments.length&&!$('attachment-consent').checked){status.textContent='Confirm attachment transmission first.';return}
  if (($('fallback').checked||$('critique').checked)&&(!secondary.value||secondary.value===provider.value)){status.textContent='Choose a different second provider first.';return}
  if (!original.trim()) { status.textContent = 'Type a prompt first, then press Ghost.'; return }
  rewriteController=new AbortController();$('stop-rewrite').hidden=false
  running = true; $('refresh-status').disabled=true; $('native-check').disabled=true; $('openai-check').disabled=true; $('login').disabled=true; $('logout').disabled=true; $('claude-check').disabled=true; sync(); preview.hidden = true; status.textContent = 'Ghost is improving your prompt...'
  try {
    const response = await fetch('/improve', { signal:rewriteController.signal, method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Ghost-Token': config.token,...editorHeaders }, body: JSON.stringify({ draft: original, primary: provider.value, secondary: secondary.value||null, chatgptModel:model.value, fallback: $('fallback').checked, critique: $('critique').checked, profile: $('optimization-profile').value, attachments, attachmentConsent: $('attachment-consent').checked }) })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || 'Ghost could not improve the prompt.')
    rewriteController.signal.throwIfAborted()
    clearAttachments();remember(original,result)
    if (draft.value === original) { undo = original; draft.value = result.prompt }
    else { candidate.value = result.prompt; preview.hidden = false }
    status.textContent = ['Rewrite ready for review. Nothing was submitted to another chat.', 'Provider: ' + result.provider + (result.reviewed ? '; reviewed by ' + result.reviewProvider : ''), result.status, result.notes].filter(Boolean).join(' ')
  } catch (error) { status.textContent = (error.name==='AbortError'?'Stopped. A request already received may still be billed.':error.message || 'Request failed.') + ' Your draft was not overwritten.' }
  finally { rewriteController=null;$('stop-rewrite').hidden=true;$('attachment-consent').checked=false;running = false; await loadConfig().catch(()=>{}); sync() }
})
$('undo').addEventListener('click', () => { const old = draft.value; draft.value = undo; undo = old; sync(); status.textContent = 'Previous draft restored.' })
$('apply').addEventListener('click', () => { undo = draft.value; draft.value = candidate.value; preview.hidden = true; sync(); status.textContent = 'Rewrite placed in draft. Review before using.' })
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(draft.value); status.textContent = 'Prompt copied.' }
  catch { draft.focus(); draft.select(); status.textContent = 'Select and copy the prompt manually.' }
})

$('claude-check').addEventListener('click',async()=>{
  const button=$('claude-check'), line=$('claude-check-status')
  if(running||statusBusy||!config?.providers?.anthropic)return
  button.disabled=true;line.textContent='Checking official model endpoint…'
  try{
    const result=await post('/claude/api-check',{})
    line.textContent=result.status==='verified'?'API model access verified: '+result.model+'. Generation not tested.':'Claude API: '+result.status
    await loadConfig()
  }catch(e){line.textContent=e.message}
  finally{button.disabled=running||!config?.providers?.anthropic}
})
$('copy-claude-login').addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText('node scripts/ghost-claude.mjs login');$('native-status').textContent='Native login command copied.'}
  catch{$('native-status').textContent='Copy the displayed command manually.'}
})

async function endEditor(save){
  if(running||editorEnding||!config?.editorMode)return
  editorEnding=true;sync()
  try{
    await post(save?'/editor/save':'/editor/cancel',save?{draft:draft.value}:{})
    clearHistory();draft.readOnly=true
    for(const control of document.querySelectorAll('button,select,input'))control.disabled=true
    status.textContent=save?'Draft returned to Codex. Switch back to your terminal; press Enter only when ready.':'Cancelled. Original Codex draft unchanged. Return to your terminal.'
  }catch(e){editorEnding=false;sync();status.textContent=e.message}
}
$('editor-save').addEventListener('click',()=>endEditor(true))
$('editor-cancel').addEventListener('click',()=>endEditor(false))

async function refreshDashboard(nativeCheck){
 if(running||statusBusy||editorEnding||!config)return
 statusBusy=true;renderConnections();sync()
 try{if(nativeCheck&&!config.editorMode)await post('/claude/native-status',{});await loadConfig()}
 catch(e){$('dashboard-status').textContent=e.message}
 finally{statusBusy=false;renderConnections();sync()}
}
$('refresh-status').addEventListener('click',()=>refreshDashboard(true))
$('native-check').addEventListener('click',()=>refreshDashboard(true))
$('openai-check').addEventListener('click',async()=>{
 if(running||statusBusy||!config?.providers.openai)return
 statusBusy=true;renderConnections()
 const line=$('openai-check-status');line.textContent='Checking official model endpoint…'
 try{const result=await post('/openai/api-check',{});line.textContent=result.status==='verified'?'API model access verified: '+result.model+'. Generation not tested.':'OpenAI API: '+stateLabel(result.status);await loadConfig()}
 catch(e){line.textContent=e.message}
 finally{statusBusy=false;renderConnections();sync()}
})
window.addEventListener('focus',()=>{if(config&&!running&&!statusBusy&&!editorEnding)loadConfig().catch(()=>{})})
