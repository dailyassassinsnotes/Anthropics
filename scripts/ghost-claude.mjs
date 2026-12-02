// Launch the published native Claude Code client in the user's own terminal.
// No OAuth token extraction, headless inference, proxy, or credential forwarding.
import { spawnSync } from 'node:child_process'
import { realpathSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { install } from './install-ghost-project.mjs'

export function runClaude(args,{spawn=spawnSync,installSkills=install,cwd=process.cwd(),platform=process.platform}={}){
  const [action,project,...extra]=args
  if(extra.length||!['login','status','logout','open'].includes(action)||(action==='open'?!project:project!==undefined))throw Error('Usage: node scripts/ghost-claude.mjs login|status|logout | open PATH_TO_PROJECT')
  let directory=cwd, flags
  if(action==='open'){
    directory=realpathSync(project)
    if(!statSync(directory).isDirectory())throw Error('Select an existing project directory.')
    installSkills(directory)
    flags=[]
  }else flags=action==='status'?['auth','status','--text']:['auth',action]
  const result=spawn(platform==='win32'?'claude.exe':'claude',flags,{cwd:directory,stdio:'inherit',shell:false})
  if(result.error)throw Error('Could not start native Claude Code. Install the official native executable and make it available on PATH. Then retry.')
  return result.status??1
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{process.exitCode=runClaude(process.argv.slice(2))}
  catch(e){console.error(e.message);process.exitCode=1}
}
