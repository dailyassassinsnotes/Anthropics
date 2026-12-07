import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {collectionStore} from './collections.mjs'
test('explicit collections persist, update, delete and reject secrets',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ghost-collection-'))
 try{
 const store=collectionStore(dir,x=>x.includes('PRIVATE_FIXTURE'))
 const [item]=store.change({action:'save',title:'Example',prompt:'Create a website',favorite:false})
 assert.deepEqual(collectionStore(dir,()=>false).list(),[item])
 const [updated]=store.change({action:'save',id:item.id,title:'Updated',prompt:'Create a mobile website',favorite:true})
 assert.equal(updated.favorite,true)
 assert.throws(()=>store.change({action:'save',title:'Private',prompt:'PRIVATE_FIXTURE',favorite:false}))
 assert.ok(!readFileSync(join(dir,'collections.json'),'utf8').includes('PRIVATE_FIXTURE'))
 assert.deepEqual(store.change({action:'delete',id:item.id}),[])
 }finally{rmSync(dir,{recursive:true,force:true})}
})
