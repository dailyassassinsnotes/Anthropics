import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
test('11 equivalent sidebar SVGs match pinned reference exactly; Ghost identity remains',()=>{
 const html=read('./index.html')
 const {routes}=JSON.parse(read('./qa/sidebar-icon-reference.json'))
 assert.equal(Object.keys(routes).length,11)
 for(const [route,{svg}] of Object.entries(routes)){
   const link=html.match(new RegExp('<a\\b[^>]*data-route="'+route+'"[^>]*>[^]*?</a>'))?.[0]
   assert.ok(link?.includes(svg),route)
 }
 assert.match(html,/GHOST<small>Management center/)
 assert.match(html,/data-route="draft-heading"/)
})
