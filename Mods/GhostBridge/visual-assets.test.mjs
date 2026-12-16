import test from 'node:test'
import assert from 'node:assert/strict'
import {concepts,generate,createSelection} from './visual-assets.mjs'
test('original bounded candidates have distinct SVGs and no executable content',()=>{
 for(const concept of concepts){
  const items=generate(concept)
  assert.equal(items.length,6)
  assert.equal(new Set(items.map(x=>x.svg)).size,6)
  for(const x of items){assert.match(x.svg,/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);assert.doesNotMatch(x.svg,/<script|onload=|href=|<foreignObject/i)}
 }
 assert.throws(()=>generate('<script>'))
 assert.throws(()=>generate('search',{weight:Infinity}))
 assert.throws(()=>generate('search',{count:7}))
})
test('selection and regeneration invalidate approval; rejected choices cannot export',()=>{
 const s=createSelection(),a=s.generate('shield')
 assert.throws(()=>s.export())
 s.select(a[0].id)
 assert.throws(()=>s.approve(a[1].id))
 s.approve(a[0].id);assert.equal(s.export(),a[0].svg)
 s.select(a[1].id);assert.throws(()=>s.export())
 s.approve(a[1].id);s.generate('shield',{weight:2});assert.throws(()=>s.export())
 s.clear();assert.throws(()=>s.export())
})
