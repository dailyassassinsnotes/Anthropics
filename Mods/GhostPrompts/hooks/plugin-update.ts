import type { EngineInterface } from 'claude-code'
import { GHOST_VERSION } from './release-version'

const MARKET = 'ghostprompts-mods'
const ID = 'ghost@ghostprompts-mods'
const REPO = 'dailyassassinsnotes/Anthropics'
const ROOT = 'https://raw.githubusercontent.com/dailyassassinsnotes/Anthropics/main/'
const MANIFESTS = ['Mods/GhostPrompts/.claude-plugin/plugin.json','Mods/GhostCodex/.codex-plugin/plugin.json']
const VERSION = /^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})(?:-rc\.(0|[1-9]\d{0,5}))?$/
export function compareVersions(a:string,b:string):number {
  const parse=(s:string)=>{
    const m=VERSION.exec(s)
    if(!m)throw Error('Unsupported Ghost version')
    return [Number(m[1]),Number(m[2]),Number(m[3]),m[4]===undefined?1000000:Number(m[4])]
  }
  const aa=parse(a),bb=parse(b)
  for(let i=0;i<aa.length;i++){const diff=aa[i]!-bb[i]!;if(diff)return Math.sign(diff)}
  return 0
}
export function approvedVersion(texts: string[]):string {
  if(texts.length!==2)throw Error('Incomplete release information')
  const versions=texts.map(text=>{
    if(text.length>16000)throw Error('Invalid manifest size')
    const data=JSON.parse(text)
    if(data?.name!=='ghost'||typeof data.version!=='string'||!VERSION.test(data.version))throw Error('Invalid Ghost manifest')
    return data.version as string
  })
  if(versions[0]!==versions[1])throw Error('Claude and Codex release versions differ')
  return versions[0]!
}
// Only accept the expected GitHub marketplace, not a replacement with the same name.
// Unknown list formats intentionally fail closed; native UI remains the supported fallback.
export function trustedMarketplace(raw:string):boolean {
  try {
    const parsed=JSON.parse(raw)
    const entries=Array.isArray(parsed)?parsed:Array.isArray(parsed?.marketplaces)?parsed.marketplaces:[]
    const matches=entries.filter((x: any)=>x?.name===MARKET)
    if(matches.length!==1)return false
    // Claude Code's own list prints a flat entry ({name, source:'github', repo});
    // a nested {source:{source, repo, ref}} form is accepted too.
    const entry=matches[0]
    const source=entry.source&&typeof entry.source==='object'?entry.source:entry
    return source?.source==='github'&&source.repo===REPO&&(source.ref===undefined||source.ref==='main'||source.ref==='refs/heads/main')
  } catch {return false}
}
export function installedScope(raw:string):string|undefined {
  try {
    const data=JSON.parse(raw)
    const entries=Array.isArray(data)?data:Array.isArray(data?.installed)?data.installed:[]
    const items=entries.filter((x:any)=>(x?.id??x?.pluginId)===ID)
    if(items.length!==1)return undefined
    const scope=items[0].scope
    return ['user','project','local'].includes(scope)?scope:undefined
  } catch{return undefined}
}
const FALLBACK='Use the host Plugins manager: Ghost → Update now, then reopen the session. Only use the dailyassassinsnotes/Anthropics marketplace. Terminal alternative: claude plugin marketplace update ghostprompts-mods, then claude plugin update ghost@ghostprompts-mods.'
type UpdateDeps={
  fetchManifest:(url:string)=>Promise<string>
  confirm:(version:string)=>Promise<boolean>
  run:(argv:string[])=>Promise<{exitCode:number;stdout:string;isStdoutTruncated?:boolean}>
  openManager:()=>Promise<boolean>
  notify:(text:string)=>void
}
export async function updateGhost(deps:UpdateDeps,current=GHOST_VERSION):Promise<void>{
  let latest:string
  try {latest=approvedVersion(await Promise.all(MANIFESTS.map(p=>deps.fetchManifest(ROOT+p))))}
  catch {deps.notify('Ghost update check unavailable or release manifests disagree. Nothing installed.');return}
  if(compareVersions(latest,current)<=0){deps.notify('Ghost '+current+' is up to date with the published main branch.');return}
  if(!await deps.confirm(latest)){deps.notify('Ghost update cancelled.');return}
  let result
  try {
    const market=await deps.run(['claude','plugin','marketplace','list','--json'])
    const installed=await deps.run(['claude','plugin','list','--json'])
    const scope=installedScope(installed.stdout)
    if(market.exitCode!==0||market.isStdoutTruncated||!trustedMarketplace(market.stdout)||installed.exitCode!==0||installed.isStdoutTruncated||!scope)throw Error('Cannot verify installed marketplace and scope')
    const refresh=await deps.run(['claude','plugin','marketplace','update',MARKET])
    if(refresh.exitCode!==0)throw Error('Marketplace refresh failed')
    result=await deps.run(['claude','plugin','update',ID,'--scope',scope])
    if(result.exitCode!==0)throw Error('Plugin update failed')
    // The host owns the installation and the running code is deliberately not replaced here.
    const after=await deps.run(['claude','plugin','list','--json'])
    const data=JSON.parse(after.stdout)
    const entries=Array.isArray(data)?data:Array.isArray(data?.installed)?data.installed:[]
    const actual=entries.filter((x:any)=>(x?.id??x?.pluginId)===ID&&x.scope===scope)
    if(after.exitCode!==0||after.isStdoutTruncated||actual.length!==1||actual[0].version!==latest){
      deps.notify('Native update returned, but Ghost could not verify the installed target version. Check Plugins before restarting.');return
    }
    deps.notify('Ghost '+latest+' installed. Reopen the session or use the host Reload plugins action to apply. Your prompt was not changed.')
  } catch {
    let opened=false
    try {opened=await deps.openManager()} catch {}
    deps.notify((opened?'Native Plugins manager opened. Complete the update there. ':'Automatic installation unavailable on this host. ')+FALLBACK)
  }
}
export async function hostUpdate($:EngineInterface){
  $.ui.toast('Checking the published Ghost version...', {timeoutMs:5000})
  await updateGhost({
    fetchManifest:async url=>{
      const r=await $.http.fetch(url,{timeoutMs:12000,redirect:'manual'})
      if(!r.ok||r.status!==200)throw Error('Manifest request failed')
      return r.text
    },
    confirm:async version=>(await $.ui.ask('Update Ghost from '+GHOST_VERSION+' to '+version+' using the existing Ghost marketplace? Your draft will remain unchanged.',{header:'Ghost update',options:['Update now','Cancel']}))==='Update now',
    run:argv=>$.process.run(argv,{timeoutMs:90000}),
    openManager:async()=>{
      const list=await $.command.list()
      if(!list.some(c=>c.name==='plugin'&&c.source==='builtin'))return false
      await $.command.run({command:'plugin',args:''})
      return true
    },
    notify:text=>{ $.ui.toast(text,{timeoutMs:12000}) }
  })
}
