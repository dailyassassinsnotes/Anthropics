import { lstatSync, readFileSync, writeFileSync, renameSync, unlinkSync, realpathSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import path from 'node:path'
const LIMIT=60_000
export function createEditorSession(filename){
  const originalPath=path.resolve(filename)
  const stat=lstatSync(originalPath)
  if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||stat.size>LIMIT*4)throw Error('Expected a single regular Codex draft file.')
  const file=realpathSync(originalPath)
  const original=readFileSync(file,'utf8')
  if(original.length>LIMIT)throw Error('Codex draft is too large.')
  const secret=randomBytes(32).toString('hex')
  let closed=false
  const unchanged=()=>{
    const current=lstatSync(file)
    return current.isFile()&&!current.isSymbolicLink()&&current.nlink===1&&current.dev===stat.dev&&current.ino===stat.ino&&readFileSync(file,'utf8')===original
  }
  return {secret,read(){if(closed)throw Error('Editor already closed.');return original},
    save(text){
      if(closed||typeof text!=='string'||text.length>LIMIT)throw Error('Invalid editor draft.')
      if(!unchanged())throw Error('Draft changed outside Ghost. Cancel and reopen.')
      if(text!==original){
        const tmp=path.join(path.dirname(file),'.ghost-'+randomBytes(16).toString('hex')+'.tmp')
        try{
          writeFileSync(tmp,text,{encoding:'utf8',flag:'wx',mode:0o600})
          if(!unchanged())throw Error('Draft changed outside Ghost. Cancel and reopen.')
          renameSync(tmp,file)
        }finally{try{unlinkSync(tmp)}catch(e){if(e.code!=='ENOENT')throw e}}
      }
      closed=true
    },
    cancel(){closed=true}
  }
}
