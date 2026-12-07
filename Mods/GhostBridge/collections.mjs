import {randomUUID} from 'node:crypto'
import {mkdirSync,lstatSync,readFileSync,writeFileSync,renameSync,unlinkSync} from 'node:fs'
import {join} from 'node:path'
export function collectionStore(dir,checkSecret){
 const file=join(dir,'collections.json')
 const validId=x=>typeof x==='string'&&/^[a-f0-9-]{36}$/.test(x)
 const text=(x,max)=>typeof x==='string'&&x.trim()&&x.length<=max
 function validate(x){
  if(!x||!validId(x.id)||!text(x.title,100)||!text(x.prompt,60000)||typeof x.favorite!=='boolean')throw Error('Invalid collection entry.')
  return {id:x.id,title:x.title,prompt:x.prompt,favorite:x.favorite}
 }
 function load(){
  try{
   if(!lstatSync(dir).isDirectory()||lstatSync(dir).isSymbolicLink())throw Error('Unsafe collection directory.')
   const stat=lstatSync(file)
   if(!stat.isFile()||stat.isSymbolicLink()||stat.size>2000000)throw Error('Invalid collection file.')
   const data=JSON.parse(readFileSync(file,'utf8'))
   if(!Array.isArray(data)||data.length>50)throw Error('Invalid collection data.')
   const items=data.map(validate)
   if(new Set(items.map(x=>x.id)).size!==items.length)throw Error('Duplicate collection IDs.')
   return items
  }catch(e){if(e.code==='ENOENT')return [];throw e}
 }
 function save(items){
  const data=JSON.stringify(items)
  if(Buffer.byteLength(data)>2000000||items.length>50)throw Error('Collection capacity reached.')
  mkdirSync(dir,{recursive:true,mode:0o700})
  if(!lstatSync(dir).isDirectory()||lstatSync(dir).isSymbolicLink())throw Error('Unsafe collection directory.')
  const tmp=join(dir,'.collections-'+randomUUID())
  try{writeFileSync(tmp,data,{flag:'wx',mode:0o600});renameSync(tmp,file)}finally{try{unlinkSync(tmp)}catch{}}
 }
 return {list:()=>load(),change(p){
  const items=load()
  if(p.action==='save'){
   if(!text(p.title,100)||!text(p.prompt,60000)||typeof p.favorite!=='boolean'||checkSecret(p.title+'\n'+p.prompt))throw Error('Invalid collection entry or likely secret.')
   if(p.id!==undefined&&!validId(p.id))throw Error('Invalid collection ID.')
   const index=items.findIndex(x=>x.id===p.id)
   if(p.id!==undefined&&index<0)throw Error('Collection entry not found.')
   const entry=validate({id:p.id??randomUUID(),title:p.title,prompt:p.prompt,favorite:p.favorite})
   if(index<0)items.unshift(entry);else items[index]=entry
  }else if(p.action==='delete'){
   const index=items.findIndex(x=>x.id===p.id);if(index<0)throw Error('Collection entry not found.');items.splice(index,1)
  }else throw Error('Unknown collection action.')
  save(items);return items
 }}
}
