import test from 'node:test'
import assert from 'node:assert/strict'
import {compilePlans,normalizeStyle} from './style-contract.mjs'
const plans=[[{type:'circle',cx:12,cy:12,r:5}],[{type:'rect',x:7,y:7,width:10,height:10}]]
test('semantic labels and geometry plans support original bounded construction',()=>{
 const r=compilePlans('inventory reconciliation',plans,{corner:'sharp',color:'duo',opticalSize:'small',stroke:2})
 assert.equal(r.length,2);assert.match(r[0].svg,/<circle/);assert.match(r[1].svg,/<rect/)
 assert.match(r[0].svg,/width="16"/);assert.match(r[1].svg,/rx="0"/)
 assert.match(compilePlans('x',plans,{technique:'filled'})[0].svg,/fill="currentColor"/)
})
test('reject unsupported dimensions, clipping, injection and color-only copies',()=>{
 assert.throws(()=>normalizeStyle({technique:'3d'}))
 assert.throws(()=>normalizeStyle({opticalSize:'small',stroke:10}))
 assert.throws(()=>compilePlans('x',[[{type:'circle',cx:2,cy:2,r:9}],plans[1]]))
 assert.throws(()=>compilePlans('x',[[{type:'script'}],plans[1]]))
 assert.throws(()=>compilePlans('x',[[{...plans[0][0],onclick:'evil'}],plans[1]]))
 assert.throws(()=>compilePlans('x',[plans[0],[{...plans[0][0],layer:1}]],{color:'duo'}))
 assert.throws(()=>compilePlans('<script>',plans))
 assert.throws(()=>normalizeStyle({palette:'url(x)'}))
})
test('named East Asian palettes color layers without changing geometry',()=>{
 const duo=[[{type:'circle',cx:12,cy:12,r:5},{type:'rect',x:5,y:5,width:4,height:4,layer:1}],[{type:'rect',x:7,y:7,width:10,height:10}]]
 const seal=compilePlans('seal mark',duo,{color:'duo',palette:'ink-seal'})
 assert.match(seal[0].svg,/stroke="#b3352a"/)
 assert.equal(seal[0].geometryKey,compilePlans('seal mark',duo,{color:'duo'})[0].geometryKey)
 assert.match(compilePlans('glaze',duo,{color:'duo',palette:'celadon',technique:'filled'})[0].svg,/fill="#4f7f6c"/)
 assert.equal(normalizeStyle().palette,'studio')
})
