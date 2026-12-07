import {expect,test} from 'claude-code/testing'
import {compareVersions,approvedVersion,trustedMarketplace,installedScope,updateGhost} from '../hooks/plugin-update'
const manifest=(version:string)=>JSON.stringify({name:'ghost',version})
const market=JSON.stringify([{name:'ghostprompts-mods',source:{source:'github',repo:'dailyassassinsnotes/Anthropics'}}])
const installed=(version:string)=>JSON.stringify([{id:'ghost@ghostprompts-mods',scope:'user',version}])
test('version order and matching manifests, not draft PRs',async()=>{
 expect(compareVersions('3.0.0-rc.10','3.0.0-rc.9')).toBe(1)
 expect(compareVersions('3.0.0','3.0.0-rc.10')).toBe(1)
 expect(approvedVersion([manifest('3.0.0-rc.10'),manifest('3.0.0-rc.10')])).toBe('3.0.0-rc.10')
 expect(trustedMarketplace(market)).toBe(true)
 expect(trustedMarketplace(market.replace('dailyassassinsnotes/Anthropics','other/repo'))).toBe(false)
 expect(installedScope(installed('3.0.0-rc.9'))).toBe('user')
 // The flat form Claude Code 2.1.318 and 2.1.325 print for `claude plugin marketplace list --json`.
 const flat=JSON.stringify([{name:'ghost-local',source:'directory',path:'/tmp/x'},{name:'ghostprompts-mods',source:'github',repo:'dailyassassinsnotes/Anthropics',installLocation:'/tmp/y'}])
 expect(trustedMarketplace(flat)).toBe(true)
 expect(trustedMarketplace(flat.replace('dailyassassinsnotes/Anthropics','other/repo'))).toBe(false)
 expect(trustedMarketplace(JSON.stringify([{name:'ghostprompts-mods',source:'directory',path:'/tmp/x'}]))).toBe(false)
 expect(trustedMarketplace(JSON.stringify([{name:'ghostprompts-mods',source:'github',repo:'dailyassassinsnotes/Anthropics',ref:'dev'}]))).toBe(false)
})
test('no install on equal version, mismatch or cancellation',async()=>{
 let calls=0,notes:string[]=[]
 const deps={fetchManifest:async()=>manifest('3.0.0-rc.9'),confirm:async()=>false,run:async()=>{calls++;return {exitCode:0,stdout:''}},openManager:async()=>false,notify:(s:string)=>{notes.push(s)}}
 await updateGhost(deps,'3.0.0-rc.9')
 expect(calls).toBe(0)
 await updateGhost({...deps,fetchManifest:async()=>manifest('3.0.0-rc.10')},'3.0.0-rc.9')
 expect(calls).toBe(0)
 expect(notes.some(n=>n.includes('cancelled'))).toBe(true)
})
test('confirmed update uses only fixed native commands and verifies installed version',async()=>{
 const calls:string[][]=[],notes:string[]=[]
 let updated=false
 await updateGhost({fetchManifest:async url=>{expect(url.includes('/main/')).toBe(true);return manifest('3.0.0-rc.10')},confirm:async()=>true,run:async argv=>{
  calls.push(argv)
  if(argv[2]==='marketplace'&&argv[3]==='list')return {exitCode:0,stdout:market}
  if(argv[2]==='list')return {exitCode:0,stdout:installed(updated?'3.0.0-rc.10':'3.0.0-rc.9')}
  if(argv[2]==='update')updated=true
  return {exitCode:0,stdout:''}
 },openManager:async()=>false,notify:s=>{notes.push(s)}},'3.0.0-rc.9')
 expect(calls).toEqual([['claude','plugin','marketplace','list','--json'],['claude','plugin','list','--json'],['claude','plugin','marketplace','update','ghostprompts-mods'],['claude','plugin','update','ghost@ghostprompts-mods','--scope','user'],['claude','plugin','list','--json']])
 expect(notes.some(n=>n.includes('installed. Reopen'))).toBe(true)
})
test('host refusal or untrusted marketplace opens fallback without installation',async()=>{
 let opened=0,calls=0
 const notes:string[]=[]
 await updateGhost({fetchManifest:async()=>manifest('3.0.0-rc.10'),confirm:async()=>true,run:async()=>{calls++;throw Error('unsupported')},openManager:async()=>{opened++;return true},notify:s=>{notes.push(s)}},'3.0.0-rc.9')
 expect(calls).toBe(1);expect(opened).toBe(1)
 expect(notes.some(n=>n.includes('Complete the update there'))).toBe(true)
})
