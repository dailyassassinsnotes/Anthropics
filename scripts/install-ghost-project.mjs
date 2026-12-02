// Explicit local installation; no credentials, no shell, no overwrite.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const source=fileURLToPath(new URL('../Mods/GhostCodex/skills/',import.meta.url))
export function install(project) {
  const root=fs.realpathSync(project)
  if(!fs.statSync(root).isDirectory())throw new Error('Select an existing project directory.')
  const names=fs.readdirSync(source,{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>x.name)
  const targets=[]
  for(const host of ['.agents','.claude']){
    let current=root
    for(const part of [host,'skills']){
      current=path.join(current,part)
      if(fs.existsSync(current)){
        const s=fs.lstatSync(current)
        if(s.isSymbolicLink()||!s.isDirectory())throw new Error('Unsafe skill directory: '+current)
      }
    }
    for(const name of names){
      const dest=path.join(current,name)
      if(fs.existsSync(dest)){
        const s=fs.lstatSync(dest)
        if(s.isSymbolicLink()||!s.isDirectory())throw new Error('Unsafe skill destination: '+dest)
        // Never overwrite an existing installation; project/user owns updates.
        targets.push({dest,name,skip:true})
      }else targets.push({dest,name,skip:false})
    }
  }
  const result=[]
  for(const t of targets){
    if(!t.skip){
      fs.mkdirSync(path.dirname(t.dest),{recursive:true})
      fs.cpSync(path.join(source,t.name),t.dest,{recursive:true,errorOnExist:true,force:false})
    }
    result.push({path:t.dest,status:t.skip?'existing (unchanged)':'installed'})
  }
  return result
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(process.argv.length!==3)throw new Error('Usage: node scripts/install-ghost-project.mjs PATH_TO_PROJECT')
  for(const x of install(process.argv[2]))console.log(x.status+': '+x.path)
}
