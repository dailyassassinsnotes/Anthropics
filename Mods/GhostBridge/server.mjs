import { createServer } from 'node:http'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { collectionStore } from './collections.mjs'
import { createGateway } from './gateway.mjs'
import { spawn } from 'node:child_process'
import { createEditorSession } from './editor-session.mjs'
import { checkClaudeApi } from './claude-api.mjs'
import { nativeClaudeStatus,checkOpenAI,connectionSummary } from './provider-status.mjs'
import { createSIWC, registrationStore } from './siwc.mjs'
import { listApiModels,rateSnapshot } from './catalog.mjs'
import { managementGate,createActivity,updateApi,bundleInfo } from './management.mjs'
import { available, providers, improve, generateVectorPlans, generateCinematicPlans, GhostError, containsSecret } from './engine.mjs'
const args=process.argv.slice(2)
if(args.length && (args.length!==2||args[0]!=='--codex-editor'))throw Error('Usage: node server.mjs [--codex-editor DRAFT_FILE]')
const editor=args.length?createEditorSession(args[1]):null
const port = editor?0:Number(process.env.GHOST_PORT || '4175')
if (!editor && (!Number.isInteger(port) || port < 1024 || port > 65535)) throw new Error('Choose a valid GHOST_PORT (1024–65535).')
let host,origin,siwc,editorTimer
let closing=false
const token = randomBytes(32).toString('hex')
const config = providers(process.env)
const gateway=createGateway(editor?{}:process.env)
const gate=managementGate(editor?'':process.env.GHOST_MANAGEMENT_KEY)
const collections=collectionStore(join(homedir(),'.ghost-collections'),text=>containsSecret(text,config))
const activity=createActivity(),bundle=bundleInfo()
const store=registrationStore()
const checks={},catalogs={},rateLimits={}
let native={status:'not-checked'},nativePending
function refreshNative(){
  if(!nativePending){native={status:'checking'};nativePending=nativeClaudeStatus().then(value=>{native=value;return value}).finally(()=>{nativePending=null})}
  return nativePending
}
const assets = new Map([
  ['/', ['text/html; charset=utf-8', 'index.html']],
  ['/management.html', ['text/html; charset=utf-8', 'index.html']],
  ['/style.css', ['text/css; charset=utf-8', 'style.css']],
  ['/app.mjs', ['text/javascript; charset=utf-8', 'app.mjs']],
  ['/management-ui.mjs', ['text/javascript; charset=utf-8', 'management-ui.mjs']],
  ['/cinematic-plans.mjs', ['text/javascript; charset=utf-8', 'cinematic-plans.mjs']],
  ['/cinematic-studio-ui.mjs', ['text/javascript; charset=utf-8', 'cinematic-studio-ui.mjs']],
  ['/reference-motion.mjs', ['text/javascript; charset=utf-8', 'reference-motion.mjs']],
  ['/reference-motion-ui.mjs', ['text/javascript; charset=utf-8', 'reference-motion-ui.mjs']],
  ['/style-contract.mjs', ['text/javascript; charset=utf-8', 'style-contract.mjs']],
  ['/face-rig.mjs', ['text/javascript; charset=utf-8', '../GhostCodex/skills/ghost-technical-art/scripts/face-rig.mjs']],
  ['/snapshot.mjs', ['text/javascript; charset=utf-8', '../GhostCodex/skills/ghost-connector-contract/scripts/snapshot.mjs']],
  ['/visual-study.mjs', ['text/javascript; charset=utf-8', '../GhostCodex/skills/ghost-reference-direction/scripts/visual-study.mjs']],
  ['/study-media.mjs', ['text/javascript; charset=utf-8', 'study-media.mjs']],
  ['/gif.mjs', ['text/javascript; charset=utf-8', '../GhostCodex/skills/ghost-motion-direction/scripts/gif.mjs']],
  ['/timeline.mjs', ['text/javascript; charset=utf-8', '../GhostCodex/skills/ghost-motion-direction/scripts/timeline.mjs']],
  ['/reel-studio.mjs', ['text/javascript; charset=utf-8', 'reel-studio.mjs']],
  ['/puppet-preview.mjs', ['text/javascript; charset=utf-8', 'puppet-preview.mjs']],
  ['/puppet-studio.mjs', ['text/javascript; charset=utf-8', 'puppet-studio.mjs']],
  ['/visual-assets.mjs', ['text/javascript; charset=utf-8', 'visual-assets.mjs']],
  ['/visual-assets-ui.mjs', ['text/javascript; charset=utf-8', 'visual-assets-ui.mjs']],
].map(([route, [type, name]]) => [route, { type, body: readFileSync(new URL(name, import.meta.url)) }]))
let busy = false
const send = (res, status, value) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(value)) }
const matches = (value,expected) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value) && timingSafeEqual(Buffer.from(value), Buffer.from(expected))
const isToken = value => matches(value,token)
const editorAccess=req=>!editor||matches(req.headers['x-ghost-editor'],editor.secret)
function finishEditor(){
  if(closing)return
  closing=true;clearTimeout(editorTimer)
  server.close()
  // Revoke this editor's independently authorized SIWC session where possible.
  const stop=setTimeout(()=>process.exit(0),3000);stop.unref()
  Promise.resolve(siwc?.signOut()).catch(()=>{}).finally(()=>process.exit(0))
}
const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; media-src blob:; img-src blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
  if (req.headers.host !== host) return send(res, 403, { error: 'Invalid local host.' })
  if (req.method === 'GET' && assets.has(req.url)) {
    const asset = assets.get(req.url); res.writeHead(200, { 'Content-Type': asset.type }); return res.end(asset.body)
  }
  if(req.method==='GET'&&req.url==='/management/session')return send(res,200,{required:gate.required,authenticated:gate.authorized(req)})
  if (req.method === 'GET' && req.url === '/config') {
    if(!editorAccess(req))return send(res,403,{error:'Invalid editor session.'})
    if(!gate.authorized(req))return send(res,401,{error:'Management login required.'})
    const account=siwc.info()
    return send(res,200,{providers:{...available(config),chatgpt:account.status==='connected'&&account.models.length>0},account,connections:connectionSummary(config,account,checks,native),token,editorMode:Boolean(editor),management:{keyRequired:gate.required,origin,bundle,activity:activity.snapshot(),catalogs,rateLimits,gateway:gateway.describe()}})
  }
  let url
  try { url=new URL(req.url,origin) } catch { return send(res,400,{error:'Invalid request URL.'}) }
  if(req.method==='GET' && url.pathname==='/auth/callback') {
    if(busy) { res.writeHead(409,{'Content-Type':'text/plain; charset=utf-8'});return res.end('Ghost is busy. Return to the studio and restart sign-in.') }
    busy=true
    let ok=false
    try {await siwc.finish(url.searchParams);ok=true} catch {} finally {busy=false}
    res.writeHead(ok?200:400,{'Content-Type':'text/plain; charset=utf-8'})
    return res.end(ok?'Authorization completed. Return to the Ghost Bridge tab.':'Authorization not completed. Return to Ghost Bridge and try again.')
  }
  if(['/v1/chat/completions','/v1/messages','/v1/models'].includes(req.url)){
    if(!gateway.enabled)return send(res,404,{error:{message:'Gateway disabled.'}})
    if(!gateway.authorized(req.headers))return send(res,401,{error:{message:'Invalid gateway authorization.'}})
    if(req.url==='/v1/models'&&req.method==='GET')return send(res,200,{object:'list',data:gateway.describe().aliases.map(x=>({id:x.id,object:'model',owned_by:'ghost'}))})
    if(req.method!=='POST'||req.url==='/v1/models'||req.headers['content-type']!=='application/json')return send(res,400,{error:{message:'Unsupported gateway request.'}})
    if(busy)return send(res,409,{error:{message:'Ghost is busy.'}})
    busy=true
    try{
      let size=0,chunks=[]
      for await(const chunk of req){size+=chunk.length;if(size>250000)throw Object.assign(Error('Request too large.'),{status:413});chunks.push(chunk)}
      let payload
      try{payload=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw Object.assign(Error('Invalid request JSON.'),{status:400})}
      return send(res,200,await gateway.generate(req.url==='/v1/messages'?'anthropic':'openai',payload))
    }catch(e){return send(res,Number.isInteger(e.status)?e.status:502,{error:{message:Number.isInteger(e.status)?e.message:'Gateway request failed.'}})}
    finally{busy=false}
  }
  if (req.method !== 'POST' || !['/improve','/visual/generate','/cinematic/generate','/auth/start','/auth/logout','/claude/api-check','/openai/api-check','/claude/native-status','/management/unlock','/management/lock','/management/api-config','/management/clear-activity','/management/models','/studio/collections','/editor/read','/editor/save','/editor/cancel'].includes(req.url)) return send(res, 404, { error: 'Not found.' })
  if (!editorAccess(req) || closing || req.headers.origin !== origin || (req.url!=='/management/unlock'&&!isToken(req.headers['x-ghost-token'])) || req.headers['content-type'] !== 'application/json') return send(res, 403, { error: 'Invalid local request.' })
  if(req.url!=='/management/unlock'&&!gate.authorized(req))return send(res,401,{error:'Management login required.'})
  if (busy) return send(res, 409, { error: 'Ghost is already improving a prompt.' })
  busy = true
  try {
    let size = 0, chunks = []
    for await (const chunk of req) {
      size += chunk.length
      if (size > 250_000) throw new GhostError('Request too large.')
      chunks.push(chunk)
    }
    let payload
    try { payload = JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch { throw new GhostError('Invalid request.') }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new GhostError('Invalid request.')
    if(req.url==='/management/unlock'){
      const result=gate.unlock(payload.key)
      if(result.cookie)res.setHeader('Set-Cookie',result.cookie)
      return send(res,result.status==='unlocked'?200:result.status==='rate-limited'?429:401,{status:result.status})
    }
    if(req.url==='/management/lock'){res.setHeader('Set-Cookie',gate.lock());return send(res,200,{locked:gate.required})}
    if(req.url==='/studio/collections'){
      if(editor||!gate.required)return send(res,403,{error:'Persistent collections require management authentication and are disabled in native editor mode.'})
      try{return send(res,200,{entries:payload.action==='list'?collections.list():collections.change(payload)})}catch(e){throw new GhostError('Collection operation failed. Check entry validity, capacity and local storage.')}
    }
    if(req.url==='/management/api-config'){try{updateApi(config,checks,payload);delete catalogs[payload.provider];delete rateLimits[payload.provider]}catch(e){throw new GhostError(e.message)}return send(res,200,{saved:true})}
    if(req.url==='/management/models'){
      const name=payload.provider
      if(!['openai','anthropic'].includes(name))throw new GhostError('Choose an official API provider.')
      catalogs[name]={...await listApiModels(name,config[name]),checkedAt:new Date().toISOString()}
      return send(res,200,catalogs[name])
    }
    if(req.url==='/management/clear-activity'){activity.clear();return send(res,200,{cleared:true})}
    if(req.url.startsWith('/editor/')){
      if(!editor)return send(res,404,{error:'No Codex editor session.'})
      if(req.url==='/editor/read')return send(res,200,{draft:editor.read()})
      try{if(req.url==='/editor/save')editor.save(payload.draft);else editor.cancel()}
      catch(e){return send(res,409,{error:e.message})}
      res.once('finish',finishEditor)
      return send(res,200,{saved:req.url==='/editor/save'})
    }
    if(req.url==='/claude/native-status')return send(res,200,await refreshNative())
    if(req.url==='/claude/api-check'||req.url==='/openai/api-check'){
      const name=req.url.startsWith('/claude')?'anthropic':'openai'
      const result=await (name==='anthropic'?checkClaudeApi:checkOpenAI)(config[name])
      checks[name]={...result,checkedAt:new Date().toISOString()}
      return send(res,200,result)
    }
    if(req.url==='/auth/start') return send(res,200,{url:siwc.start(payload.index??null)})
    if(req.url==='/auth/logout') return send(res,200,{account:await siwc.signOut()})
    if(req.url.endsWith('/generate')&&payload.consent!==true)throw new GhostError('Confirm provider transmission and possible charges.')
    const controller=new AbortController()
    res.once('close',()=>{if(!res.writableFinished)controller.abort()})
    const transport=(url,options)=>{
      controller.signal.throwIfAborted()
      return fetch(url,{...options,signal:AbortSignal.any([options.signal,controller.signal])})
    }
    const requestConfig={...config}
    if(payload.primary==='chatgpt'||((payload.fallback||payload.critique)&&payload.secondary==='chatgpt')) {
      // A token is supplied only after an explicit selection of the subscription route.
      try {requestConfig.chatgpt=await siwc.credential(payload.chatgptModel)}
      catch {requestConfig.chatgpt={}}
    }
    const generator=req.url==='/visual/generate'?generateVectorPlans:req.url==='/cinematic/generate'?generateCinematicPlans:null
    if(generator)return send(res,200,await generator(payload,requestConfig,transport,(name,headers)=>{const sample=rateSnapshot(name,headers);if(sample)rateLimits[name]=sample}))
    const started=Date.now()
    let result
    try{result=await improve(payload,requestConfig,transport,(name,headers)=>{const sample=rateSnapshot(name,headers);if(sample)rateLimits[name]=sample})}
    finally{activity.record({primary:payload.primary,result,started})}
    send(res, 200, result)
  } catch (e) {
    send(res, 400, { error: e instanceof GhostError ? e.message : req.url.startsWith('/auth/') ? 'Authorization could not be completed. Sign out first if an account is connected.' : 'Ghost could not complete the request. Original draft unchanged.' })
  } finally { busy = false }
})
server.requestTimeout = 270_000
server.listen(port, '127.0.0.1', () => {
  host='127.0.0.1:'+server.address().port;origin='http://'+host
  siwc=createSIWC({redirectUri:origin+'/auth/callback',store})
  if(!editor){console.log('Ghost Bridge: '+origin);void refreshNative();return}
  const url=origin+'/#editor='+editor.secret
  console.log('Ghost Codex editor: '+url)
  console.log('Return to Codex after Save or Cancel. Ctrl+C cancels without changing the draft.')
  editorTimer=setTimeout(()=>{editor.cancel();finishEditor()},30*60_000)
  process.once('SIGINT',()=>{editor.cancel();finishEditor()})
  if(process.env.GHOST_EDITOR_NO_OPEN==='1')return
  const [command,args]=process.platform==='win32'?['rundll32.exe',['url.dll,FileProtocolHandler',url]]:process.platform==='darwin'?['open',[url]]:['xdg-open',[url]]
  const opener=spawn(command,args,{shell:false,stdio:'ignore',detached:true})
  opener.on('error',()=>console.error('Open the printed local URL manually.'))
  opener.unref()
})
