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
  if($('provider-drawer').open)closeDrawer()
  if(current==='routing')syncRoute()
  if(current==='config-panel')setConfigView('common')
  if(current==='account-heading'){if(id==='native-heading')openOAuth('nativeClaude');else if(id==='account-heading'&&snapshot?.account.active!==null)openOAuth('chatgpt')}
  window.scrollTo(0,0)
 }
 document.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]');if(!link)return
  e.preventDefault();navigate(link.getAttribute('href').slice(1));if(link.hasAttribute('data-open-api'))setConfigView('api')
 })
 window.addEventListener('popstate',()=>{if(!editorKey)navigate(location.hash.slice(1),false)})
 window.addEventListener('hashchange',()=>{if(!editorKey)navigate(location.hash.slice(1),false)})
 function showLogin(){
  if($('provider-drawer').open)closeDrawer()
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
  const submit=e.target.querySelector('button[type=submit]');submit.disabled=true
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
 const drawer=$('provider-drawer');let drawerProvider=null
 function openOAuth(name){
  for(const n of ['chatgpt','nativeClaude'])$('oauth-'+n).hidden=n!==name
  for(const b of document.querySelectorAll('[data-oauth-panel]'))b.setAttribute('aria-expanded',String(b.dataset.oauthPanel===name))
 }
 for(const b of document.querySelectorAll('[data-oauth-panel]'))b.addEventListener('click',()=>openOAuth(b.dataset.oauthPanel))
 function drawerList(){drawerProvider=null;$('drawer-list').hidden=false;$('drawer-api-form').hidden=true;$('drawer-key').value='';$('drawer-status').textContent='';$('drawer-heading').textContent='Add provider'}
 function openDrawer(){if(!drawer.open)drawer.showModal();drawerList()}
 function closeDrawer(){drawerList();if(drawer.open)drawer.close()}
 $('add-provider').addEventListener('click',openDrawer)
 for(const id of ['drawer-x','drawer-close'])$(id).addEventListener('click',closeDrawer)
 $('drawer-back').addEventListener('click',drawerList)
 // Native cancel fires before the dialog closes; clear sensitive unsaved input synchronously.
 drawer.addEventListener('cancel',drawerList)
 drawer.addEventListener('close',()=>{if(!drawer.open)drawerList()})
 drawer.addEventListener('click',e=>{if(e.target===drawer){const r=drawer.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDrawer()}})
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-provider-connect]');if(!b)return
  const n=b.dataset.providerConnect;if(blocked())return
  if(n==='chatgpt'||n==='nativeClaude'){if(drawer.open)closeDrawer();navigate('account-heading');openOAuth(n);return}
  if(!['openai','anthropic'].includes(n))return
  if(!drawer.open)drawer.showModal()
  drawerProvider=n;$('drawer-heading').textContent='Configure '+names[n];$('drawer-list').hidden=true;$('drawer-api-form').hidden=false
  $('drawer-api-title').textContent=names[n];$('drawer-model').value=snapshot?.connections[n].model??'';$('drawer-key').value='';$('drawer-status').textContent='';$('drawer-model').focus()
 })
 $('drawer-api-form').addEventListener('submit',async e=>{
  e.preventDefault();if(blocked()||!drawerProvider)return
  managementBusy=true;const provider=drawerProvider,key=$('drawer-key').value; $('drawer-key').value='';const submit=e.target.querySelector('button[type=submit]');submit.disabled=true
  try{await post('/management/api-config',{provider,model:$('drawer-model').value,key});await loadConfig();closeDrawer()}
  catch(e){$('drawer-status').textContent=e.message}
  finally{managementBusy=false;submit.disabled=false;if(snapshot)render(snapshot)}
 })
 for(const id of ['providers-refresh','accounts-refresh','config-refresh','models-refresh'])$(id).addEventListener('click',()=>{if(!blocked())$('refresh-status').click()})
 $('accounts-models').addEventListener('click',()=>navigate('system'))
 $('system-signout').addEventListener('click',()=>{if(!blocked()&&confirm('Sign out of the current ChatGPT session?')){navigate('account-heading');openOAuth('chatgpt');$('logout').click()}})
 function syncRoute(){
  for(const [from,to] of [['provider','route-primary'],['secondary','route-secondary']]){
   const a=$(from),b=$(to);b.replaceChildren(...[...a.options].map(o=>{const n=new Option(o.textContent,o.value);n.disabled=o.disabled;return n}));b.value=a.value
  }
  for(const name of ['fallback','critique'])$('route-'+name).checked=$(name).checked
  $('route-state').textContent=$('provider').value?'Selected route':'No selectable provider'
  $('route-preview').textContent=(names[$('provider').value]??'No primary provider')+' → '+($('critique').checked?'review by ':$('fallback').checked?'fallback to ':'')+(names[$('secondary').value]??'no secondary')
 }
 for(const name of ['provider','secondary','fallback','critique'])$(name).addEventListener('change',syncRoute)
 for(const [a,b] of [['route-primary','provider'],['route-secondary','secondary'],['route-fallback','fallback'],['route-critique','critique']])$(a).addEventListener('change',()=>{const node=$(b);if(node.type==='checkbox')node.checked=$(a).checked;else node.value=$(a).value;node.dispatchEvent(new Event('change'));syncRoute()})
 let visibleEvents=[], logPage=0
 function renderLogs(){
  if(!snapshot)return
  const filter=$('log-filter').value,q=$('log-search').value.trim().toLowerCase(),provider=$('log-provider').value,route=$('log-route').value
  const events=snapshot.management.activity.events.filter(x=>(filter==='all'||x.outcome===filter)&&(provider==='all'||x.provider===provider)&&(route==='all'||(route==='fallback'&&x.fallback)||(route==='reviewed'&&x.reviewed)||(route==='standard'&&!x.fallback&&!x.reviewed))&&[names[x.provider],x.outcome,x.fallback?'fallback':'',x.reviewed?'reviewed':'',new Date(x.time).toLocaleString()].join(' ').toLowerCase().includes(q))
  for(const tab of document.querySelectorAll('[data-log-view]'))tab.setAttribute('aria-pressed',String(tab.dataset.logView===filter))
  const sort=$('log-sort').value
  if(sort==='oldest')events.sort((a,b)=>a.id-b.id)
  else if(sort==='slowest')events.sort((a,b)=>b.durationMs-a.durationMs||b.id-a.id)
  else events.sort((a,b)=>b.id-a.id)
  visibleEvents=events;$('log-placeholder').hidden=events.length>0;$('activity-table').hidden=events.length===0
  const size=Number($('log-page-size').value),pages=Math.max(1,Math.ceil(events.length/size))
  logPage=Math.max(0,Math.min(logPage,pages-1))
  $('log-prev').disabled=logPage===0;$('log-next').disabled=logPage>=pages-1
  $('log-page-status').textContent=events.length?'Page '+(logPage+1)+' of '+pages:'No pages'
  $('log-rows').replaceChildren(...events.slice(logPage*size,(logPage+1)*size).map(x=>{const row=el('tr');for(const value of [new Date(x.time).toLocaleString(),names[x.provider]??'Invalid route',x.outcome,x.durationMs+' ms',x.fallback?'Fallback':x.reviewed?'Reviewed':'Standard'])row.append(el('td',value));return row}))
  $('log-empty').textContent=events.length?events.length+' matching events · up to 200 retained':'No matching rewrite events.'
 }
 const resetLogPage=()=>{logPage=0;renderLogs()}
 for(const id of ['log-filter','log-provider','log-route','log-page-size','log-sort'])$(id).addEventListener('change',resetLogPage)
 $('log-search').addEventListener('input',resetLogPage)
 $('log-prev').addEventListener('click',()=>{logPage--;renderLogs()})
 $('log-next').addEventListener('click',()=>{logPage++;renderLogs()})
 $('log-reset').addEventListener('click',()=>{for(const id of ['log-filter','log-provider','log-route'])$(id).value='all';$('log-search').value='';$('log-sort').value='newest';resetLogPage()})
 // Opt-in, bounded local snapshots only. Never probe providers or start inference.
 let logTimer,logRefreshing=false
 const refreshLogs=async()=>{
  if(current!=='logs'||document.hidden||$('workspace').hidden||blocked()||logRefreshing)return
  logRefreshing=true
  try{await loadConfig()}catch(e){$('log-empty').textContent=e.message}
  finally{logRefreshing=false}
 }
 $('log-auto-refresh').addEventListener('change',()=>{
  if(logTimer!==undefined){clearInterval(logTimer);logTimer=undefined}
  if($('log-auto-refresh').checked){void refreshLogs();logTimer=setInterval(refreshLogs,5000)}
 })
 window.addEventListener('pagehide',()=>{if(logTimer!==undefined)clearInterval(logTimer)})
 $('log-export').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(visibleEvents,null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download='ghost-activity.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)})
 for(const tab of document.querySelectorAll('[data-log-view]'))tab.addEventListener('click',()=>{$('log-filter').value=tab.dataset.logView;resetLogPage()})
 for(const id of ['logs-refresh','quota-refresh'])$(id).addEventListener('click',async()=>{if(!blocked())try{await loadConfig()}catch(e){$('dashboard-status').textContent=e.message}})
 $('clear-logs').addEventListener('click',async()=>{if(blocked()||!confirm('Clear this process’s activity history and counters?'))return;try{await post('/management/clear-activity',{});await loadConfig()}catch(e){$('log-empty').textContent=e.message}})
 let accountFilter='all'
 function accounts(){
  if(!snapshot)return
  const a=snapshot.account,q=$('account-search').value.toLowerCase(),state=$('account-state').value
  const items=a.accounts.map(x=>({name:x.label,provider:'chatgpt',kind:'chatgpt',active:x.id===a.active&&a.status==='connected',configured:true,raw:x.id===a.active?a.status:'saved',status:x.id===a.active?stateLabel(a.status):'Saved registration'}))
  const native=snapshot.connections.nativeClaude
  items.push({name:'Claude Code',provider:'nativeClaude',kind:'nativeClaude',status:stateLabel(native.status),raw:native.status,active:native.status==='signed-in',configured:native.status==='signed-in',checked:native.checkedAt})
  for(const n of ['openai','anthropic']){const c=snapshot.connections[n];items.push({name:names[n],provider:n,kind:'api',status:stateLabel(c.status),raw:c.status,active:c.status==='verified',configured:Boolean(snapshot.providers[n]),checked:c.checkedAt,model:c.model})}
  const count=items.filter(x=>x.active).length,configured=items.filter(x=>x.configured).length
  $('account-count').textContent=configured+' configured records · '+count+' authenticated or verified'
  $('auth-nav-count').textContent=count;$('auth-nav-count').hidden=count===0
  const problems=new Set(['error','authorization-denied','connection-failed','check-failed','request-failed','expired','model-unavailable','renewal-needed'])
  const filtered=items.filter(x=>($('show-unconfigured').checked||x.configured||problems.has(x.raw))&&(accountFilter==='all'||x.kind===accountFilter)&&(state==='all'||(state==='problem'?problems.has(x.raw):x.active===(state==='active')))&&(x.name+' '+x.status+' '+names[x.provider]).toLowerCase().includes(q))
  const sort=$('account-sort').value;if(sort==='name')filtered.sort((a,b)=>a.name.localeCompare(b.name));if(sort==='active')filtered.sort((a,b)=>Number(b.active)-Number(a.active))
  $('account-list').replaceChildren(...filtered.map(x=>{
   const card=el('article',undefined,'provider-card'),top=el('div',undefined,'account-card-head'),badge=el('span',names[x.provider],'account-provider '+(x.provider==='nativeClaude'||x.provider==='anthropic'?'warm':''))
   top.append(badge,el('strong',x.name));card.append(top,el('p',x.model??(x.kind==='nativeClaude'?'Native client · no imported credential':'Account registration'),'mono'))
   const state=el('span',x.status,'state');state.dataset.tone=x.active?'good':problems.has(x.raw)?'bad':'neutral';card.append(state)
   const events=snapshot.management.activity.events.filter(e=>e.provider===x.provider),stats=el('div',undefined,'account-stats')
   stats.append(el('span','REWRITES · PROVIDER LEVEL','eyebrow'),el('span','Success '+events.filter(e=>e.outcome==='success').length+' · Failure '+events.filter(e=>e.outcome==='failure').length,'mono'))
   const bars=el('div',undefined,'activity-blocks');for(let i=0;i<20;i++){const bar=el('span');if(events[i])bar.dataset.outcome=events[i].outcome;bars.append(bar)}card.append(stats,bars)
   card.append(el('p',x.checked?'Checked '+new Date(x.checked).toLocaleString():'No verification timestamp','mono'))
   const quota=el('a','Check quota','quota-link');quota.href='#quota';quota.dataset.quotaTarget=x.provider;card.append(quota)
   const actions=el('div',undefined,'account-actions'),models=el('a','Models','action');models.href='#system';actions.append(models)
   const refresh=el('button','Refresh');refresh.type='button';refresh.addEventListener('click',()=>{if(!blocked())$('refresh-status').click()});actions.append(refresh)
   const manage=el('button','Manage');manage.type='button';manage.dataset.providerConnect=x.provider;actions.append(manage);card.append(actions);return card
  }))
  if(!filtered.length)$('account-list').append(el('p','No matching account records.','fine'))
 }
 for(const id of ['account-search','account-state','account-sort','show-unconfigured'])$(id).addEventListener(id==='account-search'?'input':'change',accounts)
 for(const tab of document.querySelectorAll('[data-account-filter]'))tab.addEventListener('click',()=>{accountFilter=tab.dataset.accountFilter;for(const t of document.querySelectorAll('[data-account-filter]'))t.setAttribute('aria-pressed',String(t===tab));accounts()})
 let quotaFilter='all'
 function quotas(){
  if(!snapshot)return
  const q=$('quota-search').value.toLowerCase(),all=$('quota-all').checked, cards=[...document.querySelectorAll('[data-quota-provider]')]
  let shown=0,loaded=0
  for(const card of cards){const n=card.dataset.quotaProvider,configured=n==='nativeClaude'?snapshot.connections[n].status==='signed-in':Boolean(snapshot.providers[n]);card.hidden=(!all&&!configured)||(quotaFilter!=='all'&&quotaFilter!==n)||!names[n].toLowerCase().includes(q);if(!card.hidden){shown++;if(snapshot.management.rateLimits[n])loaded++}}
  $('quota-count').textContent=shown+' visible provider records · '+loaded+' rate windows loaded'
  $('quota-grid').classList.toggle('list-layout',$('quota-layout').value==='list')
  for(const t of document.querySelectorAll('[data-quota-filter]'))t.setAttribute('aria-pressed',String(t.dataset.quotaFilter===quotaFilter))
 }
 for(const id of ['quota-search','quota-all','quota-layout'])$(id).addEventListener(id==='quota-search'?'input':'change',quotas)
 for(const tab of document.querySelectorAll('[data-quota-filter]'))tab.addEventListener('click',()=>{quotaFilter=tab.dataset.quotaFilter;quotas()})
 document.addEventListener('click',e=>{const link=e.target.closest('[data-quota-target]');if(link){quotaFilter=link.dataset.quotaTarget;quotas()}})
 $('config-export').addEventListener('click',()=>{
  if(!snapshot||blocked()||$('workspace').hidden)return
  // Export only the explicitly constructed redacted source view, never the full server snapshot.
  const url=URL.createObjectURL(new Blob([$('config-json').textContent],{type:'application/json'}))
  const a=el('a');a.href=url;a.download='ghost-runtime-redacted.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
 })
 function setConfigView(view){for(const t of document.querySelectorAll('[data-config-view]'))t.setAttribute('aria-pressed',String(t.dataset.configView===view));for(const [v,id] of [['common','config-common'],['api','api-form'],['network','config-network'],['logging','config-logging'],['source','config-source']])$(id).hidden=v!==view}
 for(const tab of document.querySelectorAll('[data-config-view]'))tab.addEventListener('click',()=>setConfigView(tab.dataset.configView))
 $('config-search').addEventListener('input',()=>{const q=$('config-search').value.trim().toLowerCase();const tabs=[...document.querySelectorAll('[data-config-view]')];const match=tabs.find(t=>t.textContent.toLowerCase().includes(q)||$(t.dataset.configView==='api'?'api-form':'config-'+t.dataset.configView).textContent.toLowerCase().includes(q));$('config-search-status').textContent=q&&!match?'No matching settings':'';if(q&&match)setConfigView(match.dataset.configView)})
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
  $('gateway-policy').textContent=JSON.stringify(m.gateway??{enabled:false},null,2)
  $('runtime-address').textContent=m.origin;$('runtime-port').textContent=new URL(m.origin).port;$('config-json').textContent=JSON.stringify({host:'127.0.0.1',port:Number(new URL(m.origin).port),managementKeyRequired:m.keyRequired,providers:{openai:{configured:c.providers.openai,model:c.connections.openai.model},anthropic:{configured:c.providers.anthropic,model:c.connections.anthropic.model},chatgpt:{available:c.providers.chatgpt}},storage:'process-local'},null,2);$('runtime-lock').textContent=m.keyRequired?'Management key required':'Local-only mode; management key not configured'
  $('system-online').textContent='Connected';$('system-signout').disabled=c.account.active===null;
  $('oauth-chip-chatgpt').textContent=stateLabel(c.connections.chatgpt.status);$('oauth-chip-nativeClaude').textContent=stateLabel(c.connections.nativeClaude.status);
  $('config-key-summary').replaceChildren(...['openai','anthropic'].map(n=>{const row=el('div',undefined,'config-key-row');const button=el('button','Edit');button.type='button';button.dataset.providerConnect=n;row.append(el('strong',names[n]),el('span',c.providers[n]?'Configured · key hidden':'Not configured','mono'),button);return row}));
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
  const groups=[]
  for(const n of ['chatgpt','openai','anthropic']){
   const prefix=n==='chatgpt'?'ChatGPT':names[n],list=[...new Set(models.filter(x=>x.startsWith(prefix+' · ')))]
   if(!list.length)continue
   const group=el('section',undefined,'model-group'),chips=el('div',undefined,'chips')
   group.append(el('h3',prefix),el('p',list.length+' reported models','mono'));chips.append(...list.map(x=>el('span',x)));group.append(chips);groups.push(group)
  }
  if(c.connections.nativeClaude.status==='signed-in'){const group=el('section',undefined,'model-group');group.append(el('h3','Claude Code'),el('p','Native login detected · model catalog not exposed to Ghost','fine'));groups.push(group)}
  $('model-list').replaceChildren(...(groups.length?groups:[el('p','No model access verified yet','fine')]))
  if(first)apiFields()
  accounts();quotas();skills();renderLogs();syncRoute()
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
