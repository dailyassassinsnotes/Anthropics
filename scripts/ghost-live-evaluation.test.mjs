import test from 'node:test'
import assert from 'node:assert/strict'
import {evaluateCase,verdict,selectedCases} from './ghost-live-evaluation.mjs'
test('criterion arrays are strict, not arbitrary scores',()=>{
 assert.throws(()=>verdict('{"a":{"required":[1],"forbidden":[false]},"b":{"required":[true],"forbidden":[false]}}',1,1))
 assert.throws(()=>verdict('{"a":{"required":[],"forbidden":[]},"b":{"required":[],"forbidden":[]}}',1,1))
})
test('blind order is mapped back to baseline and candidate and regression is detected',async()=>{
 const fixture={id:'test',draft:'safe fixture',required:['one'],forbidden:['bad']}
 const good=async data=>JSON.stringify(Object.fromEntries(['a','b'].map(k=>[k,{required:[data[k]==='good'],forbidden:[data[k]==='bad']} ])))
 const result=await evaluateCase(fixture,async()=>'good',async()=>'bad',good)
 assert.equal(result.nonRegression,false);assert.equal(result.candidate.forbidden,1)
 assert.equal((await evaluateCase(fixture,async()=>'bad',async()=>'good',good)).allCriteria,true)
})

test('scheduled evaluation selects every newly compiled skill plus core regression fixtures',()=>{
 const before=[{id:'direct'},{id:'ripple'},{id:'adapt-old'}]
 const after=[...before,{id:'adapt-new-a'},{id:'adapt-new-b'}]
 assert.deepEqual(selectedCases(['--adaptations'],after,before).map(x=>x.id),['direct','ripple','adapt-new-a','adapt-new-b'])
 assert.throws(()=>selectedCases(['--adaptations'],before,before))
})

test('equal aggregate scores cannot conceal a lost requirement',async()=>{
 const c={id:'swap-check',draft:'safe synthetic request',required:['preserved','other'],forbidden:['unsafe']}
 const judge=async data=>JSON.stringify(Object.fromEntries(['a','b'].map(k=>[k,{required:data[k]==='old'?[true,false]:[false,true],forbidden:[false]}])))
 const result=await evaluateCase(c,async()=>'old',async()=>'new',judge)
 assert.equal(result.baseline.required,result.candidate.required)
 assert.equal(result.nonRegression,false)
})
