// Offline only. Never register this module as a Bridge route.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash,randomUUID} from 'node:crypto'
import {generate} from './visual-assets.mjs'
import {compilePlans} from './style-contract.mjs'

const hash=data=>createHash('sha256').update(data).digest('hex')
export function projectFile(root,relative,extensions,maxBytes=256*1024){
  if(typeof relative!=='string'||!extensions.includes(path.extname(relative))||
     relative.split('/').some(part=>!/^[a-zA-Z0-9_-][a-zA-Z0-9_. -]*$/.test(part)||/[. ]$/.test(part)))
    throw Error('Use a project-relative file path with forward slashes.')
  let file=fs.realpathSync(root)
  for(const part of relative.split('/')){
    file=path.join(file,part)
    if(fs.lstatSync(file).isSymbolicLink())throw Error('Symlink rejected')
  }
  const stat=fs.lstatSync(file)
  if(!stat.isFile()||stat.nlink!==1||stat.size>maxBytes)throw Error('Expected an existing, bounded regular file')
  return {file,mode:stat.mode&0o777,data:fs.readFileSync(file)}
}

export function renderRecipe(recipe){
  if(recipe?.schema!==1||!Number.isInteger(recipe.index)||typeof recipe.revision!=='string'||
    !/^[a-f0-9-]{36}$/.test(recipe.revision))throw Error('Invalid project recipe')
  const items=recipe.plans?compilePlans(recipe.concept,recipe.plans,recipe.style):generate(recipe.concept,recipe.options)
  if(!items[recipe.index])throw Error('Invalid selection')
  // Standalone img documents cannot inherit the parent button's currentColor.
  // Only a fixed, root-scoped stylesheet can be added. Never interpolate CSS.
  if(recipe.standalone===true){
    const theme='<style>svg:root{color:#18242a}@media(prefers-color-scheme:dark){svg:root{color:#f8fafc}}</style>'
    return items.map(item=>({...item,svg:item.svg.replace('</svg>',theme+'</svg>')}))
  }
  return items
}

export function inspect(root,target,recipe){
  const current=projectFile(root,target,['.svg'])
  const item=renderRecipe(recipe)[recipe.index]
  const record={root:fs.realpathSync(root),target,mode:current.mode,before:hash(current.data),
    id:item.id,revision:recipe.revision,recipeHash:hash(JSON.stringify(recipe)),after:hash(item.svg)}
  return {...record,approval:hash(JSON.stringify(record)),svg:item.svg}
}

function replace(root,target,before,mode,data){
  const {file}=projectFile(root,target,['.svg'])
  const tmp=path.join(path.dirname(file),'.ghost-'+randomUUID()+'.tmp')
  try{
    fs.writeFileSync(tmp,data,{flag:'wx',mode:0o600})
    fs.chmodSync(tmp,mode)
    const current=projectFile(root,target,['.svg'])
    if(current.file!==file||current.mode!==mode||hash(current.data)!==before)throw Error('Target changed. Reinspect before writing.')
    fs.renameSync(tmp,file)
  }finally{fs.rmSync(tmp,{force:true})}
}

function checkBackup(root,backup){
  const dir=fs.realpathSync(path.dirname(path.resolve(backup)))
  const rel=path.relative(fs.realpathSync(root),dir)
  if(!(rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel)))throw Error('Keep the checkpoint outside the project')
  return path.join(dir,path.basename(backup))
}

export function undo(root,target,backup,approval){
  const file=checkBackup(root,backup)
  const stat=fs.lstatSync(file)
  if(!stat.isFile()||stat.size>400000)throw Error('Invalid checkpoint')
  const {record,original}=JSON.parse(fs.readFileSync(file,'utf8'))
  const data=Buffer.from(original,'base64')
  if(hash(JSON.stringify(record))!==approval||record.target!==target||
     record.root!==fs.realpathSync(root)||hash(data)!==record.before)throw Error('Checkpoint mismatch')
  replace(root,target,record.after,record.mode,data)
  if(hash(projectFile(root,target,['.svg']).data)!==record.before)throw Error('Restore check failed')
  return {state:'ROLLED_BACK',target}
}

export function apply(root,target,recipe,approval,backup,validate=()=>true){
  const {approval:expected,svg,...record}=inspect(root,target,recipe)
  if(approval!==expected)throw Error('Approval missing or stale')
  if(record.before===record.after)throw Error('Already applied')
  const original=projectFile(root,target,['.svg']).data
  if(hash(original)!==record.before)throw Error('Target changed')
  fs.writeFileSync(checkBackup(root,backup),JSON.stringify({record,original:original.toString('base64')}),{mode:0o600,flag:'wx'})
  replace(root,target,record.before,record.mode,svg)
  try{
    const result=projectFile(root,target,['.svg'])
    if(hash(result.data)!==record.after||validate(result.file)!==true)throw Error('Post-application validation failed')
    return {state:'POST_APPLICATION_VALIDATION',target,sha256:record.after,verification:'byte identity'}
  }catch(error){
    undo(root,target,backup,approval)
    throw Error('ROLLED_BACK',{cause:error})
  }
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [action,root,target,input,approval,backup]=process.argv.slice(2)
  if(action==='undo')console.log(undo(root,target,input,approval))
  else if(action==='inspect'||action==='apply'){
    if(fs.statSync(input).size>100000)throw Error('Oversized recipe')
    const recipe=JSON.parse(fs.readFileSync(input,'utf8'))
    const result=action==='inspect'?inspect(root,target,recipe):apply(root,target,recipe,approval,backup)
    console.log(JSON.stringify(result,null,2))
  }else throw Error('Expected inspect, apply or undo')
}
