// Test the actual Codex app-server in a disposable home, not a mocked plugin registry.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url))
const home=mkdtempSync(path.join(tmpdir(),'ghost-codex-qa-'))
const env={...process.env,CODEX_HOME:home,HOME:home,USERPROFILE:home}
for(const k of Object.keys(env))if(/^(OPENAI|ANTHROPIC|CHATGPT|CODEX_.*(TOKEN|KEY))/.test(k))delete env[k]
const child=spawn('codex',['app-server'],{cwd:root,env,stdio:['pipe','pipe','pipe']})
child.stderr.resume()
const pending=new Map()
let next=0
const rejectAll=e=>{for(const x of pending.values())x.reject(e);pending.clear()}
child.on('error',rejectAll)
child.on('exit',code=>rejectAll(Error('Codex exited: '+code)))
createInterface({input:child.stdout}).on('line',line=>{
  let x;try{x=JSON.parse(line)}catch{return}
  const call=pending.get(x.id)
  if(!call)return
  pending.delete(x.id)
  x.error?call.reject(Error(call.method+' failed: '+x.error.code)):call.resolve(x.result)
})
function rpc(method,params){
  return new Promise((resolve,reject)=>{
    const id=++next
    const timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timed out'))},45_000)
    pending.set(id,{method,resolve:x=>{clearTimeout(timer);resolve(x)},reject:e=>{clearTimeout(timer);reject(e)}})
    child.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n')
  })
}
try{
  await rpc('initialize',{clientInfo:{name:'ghost_release_qa',title:'Ghost Release QA',version:'1.0.0'},capabilities:{experimentalApi:true}})
  child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'initialized'})+'\n')
  const marketplaceName='ghostprompts-mods', pluginId='ghost@'+marketplaceName
  const listing=await rpc('plugin/list',{cwds:[root]})
  const market=listing.marketplaces.find(x=>x.name===marketplaceName&&x.path)
  assert.ok(market,'Ghost marketplace must be discovered')
  assert.ok(market.plugins.some(x=>x.id===pluginId),'Ghost must be listed')
  const params={marketplacePath:market.path,pluginName:'ghost'}
  const detail=await rpc('plugin/read',params)
  assert.ok(detail.plugin.summary.interface?.composerIcon,'Native composer icon not resolved')
  const names=readdirSync(path.join(root,'Mods/GhostCodex/skills'),{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>x.name).sort()
  assert.deepEqual(detail.plugin.skills.map(x=>x.name).sort(),names.map(name=>'ghost:'+name).sort())
  const installed=await rpc('plugin/install',params)
  assert.equal(installed.appsNeedingAuth.length,0)
  const after=await rpc('plugin/installed',{cwds:[root]})
  const installedPlugin=after.marketplaces.flatMap(x=>x.plugins).find(x=>x.id===pluginId&&x.installed&&x.enabled)
  assert.ok(installedPlugin,'Ghost is not installed and enabled')
  // The CLI may materialize a versioned local cache, rather than the desktop's "local" directory.
  const cacheRoot=path.join(home,'plugins/cache',marketplaceName,'ghost')
  const versions=readdirSync(cacheRoot,{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>x.name)
  assert.equal(versions.length,1,'Expected one freshly installed cache version')
  const cache=path.join(cacheRoot,versions[0],'skills')
  console.log('Native cache version: '+versions[0])
  for(const name of names){
    const relative=path.join(name,'SKILL.md')
    assert.equal(readFileSync(path.join(cache,relative),'utf8'),readFileSync(path.join(root,'Mods/GhostCodex/skills',relative),'utf8'))
  }
  assert.equal(readFileSync(path.join(cache,'ghost/references/mastery.md'),'utf8'),readFileSync(path.join(root,'Mods/GhostCodex/skills/ghost/references/mastery.md'),'utf8'))
  const bundled={
    'ghost-technical-art':['face-rig.mjs','export-puppet.mjs'],
    'ghost-reference-direction':['visual-study.mjs','analyze-media.mjs'],
    'ghost-motion-direction':['timeline.mjs','render.mjs','gif.mjs'],
    'ghost-connector-contract':['read-metrics.mjs','snapshot.mjs','demo-map.json','demo-rows.json']
  }
  for (const [skill,files] of Object.entries(bundled)) for (const file of files) {
    const relative=path.join(skill,'scripts',file)
    assert.deepEqual(readFileSync(path.join(cache,relative)),readFileSync(path.join(root,'Mods/GhostCodex/skills',relative)))
  }
  console.log('Native Codex app-server: discovery, installation, enabled state and '+names.length+' installed skills verified. No inference or desktop UI tested.')
}finally{
  const exited=new Promise(resolve=>{if(child.exitCode!==null||child.signalCode!==null)resolve();else child.once('exit',resolve)})
  child.kill();await Promise.race([exited,new Promise(resolve=>setTimeout(resolve,3000))])
  rmSync(home,{recursive:true,force:true})
}
