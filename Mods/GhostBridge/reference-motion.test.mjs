import test from 'node:test'
import assert from 'node:assert/strict'
import {analyzeTrace,compareTraces,buildMotionContract} from './reference-motion.mjs'
const trace=(scale=1)=>({schema:1,trigger:'click',viewport:{width:800,height:600,dpr:1},clock:'imported',reducedMotion:false,samples:[0,50,100,200,300].map((t,i)=>({t,x:[0,10,20,0,0][i]*scale,y:0,width:100,height:30,opacity:1}))})
test('observed motion bounds and final-window settling',()=>{
 const r=analyzeTrace(trace())
 assert.equal(r.firstObservedMovementMs,50);assert.equal(r.peakTranslationPx,20);assert.equal(r.peakTranslationTimeMs,100)
 assert.equal(r.settledBySampleMs,200);assert.equal(r.peakSampledSpeedPxPerSecond,200)
})
test('same conditions, normalized translations and different candidates',()=>{
 const a=trace(),b=trace(2)
 assert.equal(compareTraces(a,a).relativeTranslationRmsePx,0)
 assert.ok(compareTraces(a,b).relativeTranslationRmsePx>0)
 assert.equal(compareTraces(a,b).peakTranslationDifferencePx,20)
 assert.throws(()=>compareTraces(a,{...b,reducedMotion:true}))
 assert.throws(()=>compareTraces(a,{...b,clock:'controlled'}))
})
test('reject unbounded, malformed, executable or incompatible input',()=>{
 const a=trace()
 assert.throws(()=>analyzeTrace({...a,script:'alert(1)'}))
 assert.throws(()=>analyzeTrace({...a,samples:[...a.samples,a.samples.at(-1)]}))
 assert.throws(()=>analyzeTrace({...a,samples:a.samples.map(s=>({...s,x:Infinity}))}))
 assert.throws(()=>buildMotionContract('invented',a))
 assert.equal(buildMotionContract('fidelity',a).comparison,null)
 assert.equal(buildMotionContract('adaptation',a).approval,'required-before-target-project-write')
})
