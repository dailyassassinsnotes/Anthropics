const $=id=>document.getElementById(id)
const names={chatgpt:'ChatGPT plan',openai:'OpenAI API',anthropic:'Anthropic API',nativeClaude:'Claude Code'}
const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node}
export function setupManagement({editorKey,loadConfig,post,getConfig,isBusy,stateLabel}){
 const views=[...document.querySelectorAll('[data-view]')]
 const nav=[...document.querySelectorAll('[data-route]')]
 const targets=new Set(views.map(v=>v.dataset.view))
 let current=editorKey?'draft-heading':'overview',snapshot,managementBusy=false
 const blocked=()=>managementBusy||isBusy()
 const publicRoutes={overview:'dashboard','quick-start':'quick-start','draft-heading':'prompt-studio',connections:'ai-providers','auth-files':'auth-files','account-heading':'oauth',routing:'routing',quota:'quota',logs:'logs','config-panel':'config',plugins:'plugins',system:'system'}
 const route=hash=>{hash=hash.replace(/^\//,'');const aliases={'openai-heading':'connections','claude-heading':'connections','native-heading':'account-heading',collaboration:'routing','':'overview'};return Object.keys(publicRoutes).find(k=>publicRoutes[k]===hash)??(Object.hasOwn(aliases,hash)?aliases[hash]:targets.has(hash)?hash:'overview')}
 function navigate(id,write=true){
  current=route(id)
  for(const view of views)view.hidden=view.dataset.view!==current
  for(const link of nav){if(link.dataset.route===current)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current')}
  if(write&&!editorKey&&location.hash!=='#/'+publicRoutes[current])history.pushState(null,'','#/'+publicRoutes[current])
  if(current==='routing')syncRoute()
  if(current==='config-panel')setConfigView('common')
  window.scrollTo(0,0)
 }
 document.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]');if(!link)return
  e.preventDefault();navigate(link.getAttribute('href').slice(1));if(link.hasAttribute('data-open-api'))setConfigView('api')
 })
 window.addEventListener('popstate',()=>{if(!editorKey)navigate(location.hash.slice(1),false)})
 window.addEventListener('hashchange',()=>{if(!editorKey)navigate(location.hash.slice(1),false)})
 function showLogin(){
  if(!editorKey)history.replaceState(null,'','#/login')
  $('workspace').hidden=true;$('management-login').hidden=false;$('login-origin').textContent=location.origin
  $('management-key').value='';$('management-key').type='password';$('password-toggle').setAttribute('aria-label','Show management key');$('password-toggle').title='Show management key';$('management-key').focus();paintMatrix()
 }
 async function enter(){
  const response=await fetch('/management/session')
  if(!response.ok)throw Error('Local service unavailable.')
  const session=await response.json()
  if(!session.authenticated){showLogin();return}
  $('management-login').hidden=true;$('workspace').hidden=false
  navigate(editorKey?'draft-heading':location.hash.slice(1),false)
  if(!editorKey&&location.hash==='#/login')history.replaceState(null,'','#/dashboard')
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
 $('password-toggle').addEventListener('click',()=>{const input=$('management-key'),visible=input.type==='password';input.type=visible?'text':'password';$('password-toggle').setAttribute('aria-label',visible?'Hide management key':'Show management key');$('password-toggle').title=visible?'Hide management key':'Show management key'})
 const collapse=$('sidebar-toggle')
 const collapsed=value=>{$('workspace').classList.toggle('collapsed',value);collapse.setAttribute('aria-expanded',String(!value));collapse.setAttribute('aria-label',value?'Expand sidebar':'Collapse sidebar');collapse.title=value?'Expand sidebar':'Collapse sidebar'}
 collapse.addEventListener('click',()=>collapsed(!$('workspace').classList.contains('collapsed')))
 function paintMatrix(){
  const canvas=$('login-matrix'),r=canvas.getBoundingClientRect()
  if(!r.width||!r.height)return
  const d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d)
  const ctx=canvas.getContext('2d');ctx.scale(d,d);ctx.fillStyle='#000';ctx.fillRect(0,0,r.width,r.height)
  const step=10,rand=(x,y)=>{const n=Math.sin(x*127.1+y*311.7+37)*43758.5453;return n-Math.floor(n)}
  for(let y=0;y<r.height;y+=step)for(let x=0;x<r.width;x+=step){
   const a=x/step,b=y/step,field=Math.sin(a*.17+Math.sin(b*.12)*2.1)+Math.cos(b*.21+Math.cos(a*.13)*2.6)+.48*Math.sin(a*.53+b*.23)
   if(field<.48||rand(a,b)<.19)continue
   const fade=Math.min(1,(r.width-x)/(r.width*.18)),v=Math.floor((32+rand(a+7,b+3)*47)*fade)
   ctx.fillStyle='rgb('+v+','+v+','+v+')';ctx.fillRect(x+1,y+1,7,7)
  }
 }
 window.addEventListener('resize',()=>{if(!$('management-login').hidden)paintMatrix()})
 const toggle=$('theme-toggle')
 try{const saved=localStorage.getItem('ghost-theme');if(['dark','light'].includes(saved))document.documentElement.dataset.theme=saved}catch{}
 const themeText=()=>{const name=document.documentElement.dataset.theme==='dark'?'Light mode':'Dark mode';toggle.setAttribute('aria-label',name);toggle.title=name}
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
  const filter=$('log-filter').value,q=$('log-search').value.toLowerCase(),events=snapshot.management.activity.events.filter(x=>(filter==='all'||x.outcome===filter)&&[names[x.provider],x.outcome,x.fallback?'fallback':'',x.reviewed?'reviewed':'',new Date(x.time).toLocaleString()].join(' ').toLowerCase().includes(q))
  for(const tab of document.querySelectorAll('[data-log-view]'))tab.setAttribute('aria-pressed',String(tab.dataset.logView===filter))
  $('log-rows').replaceChildren(...events.map(x=>{const row=el('tr');for(const value of [new Date(x.time).toLocaleString(),names[x.provider]??'Invalid route',x.outcome,x.durationMs+' ms',x.fallback?'Fallback':x.reviewed?'Reviewed':'Standard'])row.append(el('td',value));return row}))
  $('log-empty').textContent=events.length?events.length+' matching events · up to 200 retained':'No matching rewrite events.'
 }
 $('log-filter').addEventListener('change',renderLogs)
 $('log-search').addEventListener('input',renderLogs)
 for(const tab of document.querySelectorAll('[data-log-view]'))tab.addEventListener('click',()=>{$('log-filter').value=tab.dataset.logView;renderLogs()})
 for(const id of ['logs-refresh','quota-refresh'])$(id).addEventListener('click',async()=>{if(!blocked())try{await loadConfig()}catch(e){$('dashboard-status').textContent=e.message}})
 $('clear-logs').addEventListener('click',async()=>{if(blocked()||!confirm('Clear this process’s activity history and counters?'))return;try{await post('/management/clear-activity',{});await loadConfig()}catch(e){$('log-empty').textContent=e.message}})
 let accountFilter='all'
 function accounts(){
  if(!snapshot)return
  const a=snapshot.account,q=$('account-search').value.toLowerCase(),state=$('account-state').value,items=a.accounts.map(x=>({name:'ChatGPT · '+x.label,kind:'chatgpt',active:x.id===a.active&&a.status==='connected',status:x.id===a.active?stateLabel(a.status):'Saved registration'}))
  items.push({name:'Claude Code',kind:'nativeClaude',status:stateLabel(snapshot.connections.nativeClaude.status),active:snapshot.connections.nativeClaude.status==='signed-in'})
  for(const name of ['openai','anthropic'])items.push({name:names[name],kind:'api',status:stateLabel(snapshot.connections[name].status),active:snapshot.connections[name].status==='verified'})
  const count=items.filter(x=>x.active).length
  $('account-count').textContent=items.length+' account / provider records · '+count+' authenticated or verified'
  $('auth-nav-count').textContent=count;$('auth-nav-count').hidden=count===0
  const filtered=items.filter(x=>(accountFilter==='all'||x.kind===accountFilter)&&(state==='all'||x.active===(state==='active'))&&(x.name+' '+x.status).toLowerCase().includes(q))
  $('account-list').replaceChildren(...filtered.map(x=>{const card=el('article',undefined,'provider-card');const badge=el('span',x.status,'state');badge.dataset.tone=x.active?'good':'neutral';const link=el('a','Manage','action');link.href=x.kind==='api'?'#config-panel':'#account-heading';if(x.kind==='api')link.setAttribute('data-open-api','');card.append(el('h3',x.name),badge,el('p',x.active?'Authenticated or verified at last check':'No verified active access','detail'),link);return card}))
  if(!filtered.length)$('account-list').append(el('p','No matching account records.','fine'))
 }
 $('account-search').addEventListener('input',accounts)
 $('account-state').addEventListener('change',accounts)
 for(const tab of document.querySelectorAll('[data-account-filter]'))tab.addEventListener('click',()=>{accountFilter=tab.dataset.accountFilter;for(const t of document.querySelectorAll('[data-account-filter]'))t.setAttribute('aria-pressed',String(t===tab));accounts()})
 function setConfigView(view){for(const t of document.querySelectorAll('[data-config-view]'))t.setAttribute('aria-pressed',String(t.dataset.configView===view));$('config-common').hidden=view!=='common';$('api-form').hidden=view!=='api';$('config-source').hidden=view!=='source'}
 for(const tab of document.querySelectorAll('[data-config-view]'))tab.addEventListener('click',()=>setConfigView(tab.dataset.configView))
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
  $('dashboard-version').textContent=b.version+' · Connected'
  if(!c.editorMode){const headline=$('headline');headline.replaceChildren(document.createTextNode(a.total?'Activity recorded':'Quiet for now'),el('span','.','hero-period'))}
  $('metric-total').textContent=a.total;$('metric-outcomes').textContent=a.success+' success · '+a.failed+' failure'
  $('metric-rate').textContent=a.total?Math.round(a.success/a.total*100)+'%':'—'
  $('metric-routes').textContent=Object.values(c.providers).filter(Boolean).length
  $('metric-keys').textContent=['openai','anthropic'].filter(x=>c.providers[x]).length
  $('metric-models').textContent=c.account.models.length
  $('dashboard-connections').replaceChildren(...Object.entries(c.connections).map(([id,v])=>{const card=el('article',undefined,'provider-card');card.append(el('h3',names[id]),el('p',stateLabel(v.status),'detail'));const a=el('a','Manage','action');a.href=id==='chatgpt'||id==='nativeClaude'?'#account-heading':'#connections';card.append(a);return card}))
  $('runtime-address').textContent=m.origin;$('runtime-port').textContent=new URL(m.origin).port;$('config-json').textContent=JSON.stringify({host:'127.0.0.1',port:Number(new URL(m.origin).port),managementKeyRequired:m.keyRequired,providers:{openai:{configured:c.providers.openai,model:c.connections.openai.model},anthropic:{configured:c.providers.anthropic,model:c.connections.anthropic.model},chatgpt:{available:c.providers.chatgpt}},storage:'process-local'},null,2);$('runtime-lock').textContent=m.keyRequired?'Management key required':'Local-only mode; management key not configured'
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
