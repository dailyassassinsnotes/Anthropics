const $=id=>document.getElementById(id)
const names={chatgpt:'ChatGPT plan',openai:'OpenAI API',anthropic:'Anthropic API',nativeClaude:'Claude Code'}
const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node}
export function setupManagement({editorKey,loadConfig,post,getConfig,isBusy,stateLabel}){
 const views=[...document.querySelectorAll('[data-view]')]
 const nav=[...document.querySelectorAll('[data-route]')]
 const targets=new Set(views.map(v=>v.dataset.view))
 let current=editorKey?'draft-heading':'overview',snapshot,managementBusy=false
 const blocked=()=>managementBusy||isBusy()
 const route=hash=>({ 'openai-heading':'connections','claude-heading':'connections','native-heading':'account-heading',collaboration:'routing','': 'overview' }[hash]??(targets.has(hash)?hash:'overview'))
 function navigate(id,write=true){
  current=route(id)
  for(const view of views)view.hidden=view.dataset.view!==current
  for(const link of nav){if(link.dataset.route===current)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current')}
  if(write&&!editorKey&&location.hash!=='#'+current)history.pushState(null,'','#'+current)
  if(current==='routing')syncRoute()
  window.scrollTo(0,0)
 }
 document.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]');if(!link)return
  e.preventDefault();navigate(link.getAttribute('href').slice(1))
 })
 window.addEventListener('popstate',()=>{if(!editorKey)navigate(location.hash.slice(1),false)})
 window.addEventListener('hashchange',()=>{if(!editorKey)navigate(location.hash.slice(1),false)})
 function showLogin(){
  $('workspace').hidden=true;$('management-login').hidden=false;$('login-origin').textContent=location.origin
  $('management-key').value='';$('management-key').focus()
 }
 async function enter(){
  const response=await fetch('/management/session')
  if(!response.ok)throw Error('Local service unavailable.')
  const session=await response.json()
  if(!session.authenticated){showLogin();return}
  $('management-login').hidden=true;$('workspace').hidden=false
  navigate(editorKey?'draft-heading':location.hash.slice(1),false)
  await loadConfig()
 }
 $('management-form').addEventListener('submit',async e=>{
  e.preventDefault();const input=$('management-key'),key=input.value;input.value=''
  const submit=e.target.querySelector('button');submit.disabled=true
  try{
   const res=await fetch('/management/unlock',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key})})
   if(!res.ok){$('login-status').textContent=res.status===429?'Too many attempts. Try again in one minute.':'Invalid management key.';return}
   $('login-status').textContent='';await enter()
  }catch{$('login-status').textContent='Cannot reach local service.'}
  finally{submit.disabled=false}
 })
 $('management-lock').addEventListener('click',async()=>{
  if(blocked())return
  if($('draft').value.trim()&&!confirm('Lock the workspace and discard the unsaved browser draft?'))return
  try{await post('/management/lock',{});location.reload()}catch(e){$('dashboard-status').textContent=e.message}
 })
 const toggle=$('theme-toggle')
 try{const saved=localStorage.getItem('ghost-theme');if(['dark','light'].includes(saved))document.documentElement.dataset.theme=saved}catch{}
 const themeText=()=>toggle.textContent=document.documentElement.dataset.theme==='dark'?'Light mode':'Dark mode'
 themeText()
 toggle.addEventListener('click',()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';themeText();try{localStorage.setItem('ghost-theme',document.documentElement.dataset.theme)}catch{}})
 function syncRoute(){
  for(const [from,to] of [['provider','route-primary'],['secondary','route-secondary']]){
   const a=$(from),b=$(to);b.replaceChildren(...[...a.options].map(o=>{const n=new Option(o.textContent,o.value);n.disabled=o.disabled;return n}));b.value=a.value
  }
  for(const name of ['fallback','critique'])$('route-'+name).checked=$(name).checked
  $('route-preview').textContent=(names[$('provider').value]??'No primary provider')+' → '+($('critique').checked?'review by ':$('fallback').checked?'fallback to ':'')+(names[$('secondary').value]??'no secondary')
 }
 for(const name of ['provider','secondary','fallback','critique'])$(name).addEventListener('change',syncRoute)
 for(const [a,b] of [['route-primary','provider'],['route-secondary','secondary'],['route-fallback','fallback'],['route-critique','critique']])$(a).addEventListener('change',()=>{const node=$(b);if(node.type==='checkbox')node.checked=$(a).checked;else node.value=$(a).value;node.dispatchEvent(new Event('change'));syncRoute()})
 function renderLogs(){
  if(!snapshot)return
  const filter=$('log-filter').value,events=snapshot.management.activity.events.filter(x=>filter==='all'||x.outcome===filter)
  $('log-rows').replaceChildren(...events.map(x=>{const row=el('tr');for(const value of [new Date(x.time).toLocaleString(),names[x.provider]??'Invalid route',x.outcome,x.durationMs+' ms',x.fallback?'Fallback':x.reviewed?'Reviewed':'Standard'])row.append(el('td',value));return row}))
  $('log-empty').textContent=events.length?events.length+' matching events · up to 200 retained':'No matching rewrite events.'
 }
 $('log-filter').addEventListener('change',renderLogs)
 $('clear-logs').addEventListener('click',async()=>{if(blocked()||!confirm('Clear this process’s activity history and counters?'))return;try{await post('/management/clear-activity',{});await loadConfig()}catch(e){$('log-empty').textContent=e.message}})
 function accounts(){
  if(!snapshot)return
  const a=snapshot.account,q=$('account-search').value.toLowerCase(),items=a.accounts.map(x=>({name:'ChatGPT · '+x.label,status:x.id===a.active?stateLabel(a.status):'Saved registration'}))
  items.push({name:'Claude Code',status:stateLabel(snapshot.connections.nativeClaude.status)})
  for(const name of ['openai','anthropic'])items.push({name:names[name],status:stateLabel(snapshot.connections[name].status)})
  $('account-list').replaceChildren(...items.filter(x=>(x.name+' '+x.status).toLowerCase().includes(q)).map(x=>{const card=el('article',undefined,'provider-card');card.append(el('h3',x.name),el('p',x.status,'detail'));return card}))
 }
 $('account-search').addEventListener('input',accounts)
 function skills(){
  if(!snapshot)return
  const q=$('skill-search').value.toLowerCase(),list=snapshot.management.bundle.skills
  $('skill-count').textContent=list.length+' bundled skill entries'
  $('skill-list').replaceChildren(...list.filter(x=>x.includes(q)).map(x=>el('span',x)))
 }
 $('skill-search').addEventListener('input',skills)
 function apiFields(){const c=snapshot?.connections[$('api-provider').value];$('api-model').value=c?.model??'';$('api-key').value=''}
 $('api-provider').addEventListener('change',apiFields)
 $('api-form').addEventListener('submit',async e=>{
  e.preventDefault();if(blocked())return
  const key=$('api-key').value;$('api-key').value=''
  try{await post('/management/api-config',{provider:$('api-provider').value,model:$('api-model').value,key});await loadConfig();$('api-config-status').textContent='Saved for this process. Verify model access on AI Providers.'}
  catch(e){$('api-config-status').textContent=e.message}
 })
 $('remove-api').addEventListener('click',async()=>{if(blocked()||!confirm('Remove this API configuration from the running Ghost process?'))return
  try{await post('/management/api-config',{provider:$('api-provider').value,remove:true});await loadConfig();apiFields();$('api-config-status').textContent='Removed for this process. Environment settings may return on restart.'}catch(e){$('api-config-status').textContent=e.message}
 })
 function render(c){
  const first=!snapshot;snapshot=c
  const m=c.management,a=m.activity,b=m.bundle
  $('management-lock').hidden=!m.keyRequired||c.editorMode
  $('dashboard-version').textContent=b.version+' · Local service connected'
  $('metric-total').textContent=a.total;$('metric-outcomes').textContent=a.success+' success · '+a.failed+' failure'
  $('metric-rate').textContent=a.total?Math.round(a.success/a.total*100)+'%':'—'
  $('metric-routes').textContent=Object.values(c.providers).filter(Boolean).length
  $('metric-keys').textContent=['openai','anthropic'].filter(x=>c.providers[x]).length
  $('metric-models').textContent=c.account.models.length
  $('dashboard-connections').replaceChildren(...Object.entries(c.connections).map(([id,v])=>{const card=el('article',undefined,'provider-card');card.append(el('h3',names[id]),el('p',stateLabel(v.status),'detail'));const a=el('a','Manage','action');a.href=id==='chatgpt'||id==='nativeClaude'?'#account-heading':'#connections';card.append(a);return card}))
  $('runtime-address').textContent=m.origin;$('runtime-lock').textContent=m.keyRequired?'Management key required':'Local-only mode; management key not configured'
  $('system-version').textContent=b.version;$('system-claude').textContent=b.claudeVersion;$('system-endpoint').textContent=m.origin;$('system-started').textContent=new Date(a.startedAt).toLocaleString()
  const models=c.account.models.map(x=>'ChatGPT · '+x.id)
  for(const n of ['openai','anthropic']){
   const api=c.connections[n],cat=m.catalogs[n]
   $('catalog-'+n).disabled=!c.providers[n]||blocked()
   if(cat)for(const id of cat.models)models.push(names[n]+' · '+id)
   if(api.status==='verified')models.push(names[n]+' · '+api.model)
   const r=m.rateLimits[n]
   $('rate-'+n).textContent=r?'Last response '+new Date(r.checkedAt).toLocaleString()+' · Requests remaining: '+(r.requests??'not reported')+' · Tokens remaining: '+(r.tokens??'not reported'):'No observed rate-limit headers yet.'
  }
  $('model-list').replaceChildren(...(models.length?[...new Set(models)]:['No model access verified yet']).map(x=>el('span',x)))
  if(first)apiFields()
  accounts();skills();renderLogs();syncRoute()
 }
 for(const name of ['openai','anthropic'])$('catalog-'+name).addEventListener('click',async()=>{
  if(blocked())return
  managementBusy=true;$('catalog-openai').disabled=true;$('catalog-anthropic').disabled=true
  $('catalog-status').textContent='Reading official model catalog…'
  try{const result=await post('/management/models',{provider:name});await loadConfig();$('catalog-status').textContent=names[name]+': '+result.status+' · '+result.models.length+' entries'}
  catch(e){$('catalog-status').textContent=e.message}
  finally{managementBusy=false;if(snapshot)render(snapshot)}
 })
 return {enter,render,showLogin}
}
