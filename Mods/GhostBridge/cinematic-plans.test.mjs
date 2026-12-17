import test from 'node:test'
import assert from 'node:assert/strict'
import {validatePlan,renderFrame,createCinematicSelection,examplePlans} from './cinematic-plans.mjs'
test('deterministic layered original SVG frames and reduced motion',()=>{
 const p=examplePlans[0],a=renderFrame(p,240)
 assert.equal(a,renderFrame(p,240))
 assert.match(a,/<polygon/);assert.match(a,/<polyline/);assert.match(a,/ C /)
 assert.notEqual(a,renderFrame(p,500))
 assert.equal(renderFrame(p,0),renderFrame(p,p.duration))
 assert.equal(renderFrame(p,240,{reducedMotion:true}),renderFrame(p,0))
 assert.ok(!/script|href=|onload=|NaN|Infinity/.test(a))
})
test('strict bounded plans and rejection of color-only variants',()=>{
 const p=examplePlans[0]
 assert.throws(()=>validatePlan({...p,palette:['url(x)','#ffffff','#000000']}))
 assert.throws(()=>validatePlan({...p,layers:[{...p.layers[0],onload:'x'}]}))
 assert.throws(()=>validatePlan({...p,layers:Array(8).fill({...p.layers[0],count:24})}))
 assert.throws(()=>renderFrame(p,Infinity))
 assert.throws(()=>createCinematicSelection().stage([p,{...p,label:'copy',seed:99}]))
})
test('approval binds immutable candidate revision and only exports plan',()=>{
 const state=createCinematicSelection(),a=state.stage(examplePlans)
 assert.throws(()=>state.export())
 state.select(a[0].id);state.approve(a[0].id)
 assert.equal(JSON.parse(state.export()).scope,'plan-export-only')
 const b=state.stage(examplePlans)
 assert.notEqual(a[0].id,b[0].id)
 assert.throws(()=>state.approve(a[0].id));assert.throws(()=>state.export())
 state.clear();assert.throws(()=>state.select(b[0].id))
})
