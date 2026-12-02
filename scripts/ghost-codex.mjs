// Start the real Codex terminal client with Ghost as its supported external editor.
import {spawnSync} from 'node:child_process'
import {realpathSync,statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
const editor=fileURLToPath(new URL('../Mods/GhostBridge/server.mjs',import.meta.url))
const quote=(s,platform)=>platform==='win32'?'"'+s.replaceAll('"','\\"')+'"':"'"+s.replaceAll("'","'\\''")+"'"
export function editorCommand(platform=process.platform){return quote(process.execPath,platform)+' '+quote(editor,platform)+' --codex-editor'}
export function runCodex(args,{spawn=spawnSync,platform=process.platform}={}){
 if(args.length>1)throw Error('Usage: node scripts/ghost-codex.mjs [PROJECT_DIRECTORY]')
 const cwd=realpathSync(args[0]||process.cwd())
 if(!statSync(cwd).isDirectory())throw Error('Select an existing project directory.')
 const command=editorCommand(platform)
 const result=spawn(platform==='win32'?'codex.exe':'codex',[],{cwd,env:{...process.env,VISUAL:command,EDITOR:command},shell:false,stdio:'inherit'})
 if(result.error)throw Error('Install the official native Codex executable and put it on PATH; on Windows a codex.exe is required. Alternatively set VISUAL as documented.')
 return result.status??1
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{process.exitCode=runCodex(process.argv.slice(2))}catch(e){console.error(e.message);process.exitCode=1}
}
