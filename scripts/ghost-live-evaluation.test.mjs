import test from 'node:test'
import assert from 'node:assert/strict'
import {evaluateCase,verdict,selectedCases,evaluateTrials,evaluationBudget} from './ghost-live-evaluation.mjs'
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

test('three trials enforce explicit request cap and retain individual evidence',async()=>{
 const c={id:'repeat',draft:'synthetic',required:['criterion'],forbidden:['prohibited']}
 assert.throws(()=>evaluationBudget(5,3,15),/budget/)
 assert.equal(evaluationBudget(5,3,45),45)
 const order=[]
 const result=await evaluateTrials([c],async()=>{order.push('baseline');return 'old'},async()=>{order.push('candidate');return 'new'},async()=>JSON.stringify({a:{required:[true],forbidden:[false]},b:{required:[true],forbidden:[false]}}),{trials:3,maxRequests:9})
 assert.equal(result.requestsAttempted,9);assert.equal(result.results.length,3)
 assert.deepEqual(order,['baseline','candidate','candidate','baseline','baseline','candidate'])
 assert.deepEqual(result.results[0].criteria.required,[{criterion:'criterion',baseline:true,candidate:true}])
 assert.equal(result.allCriteria,true)
})
test('incomplete provider run fails closed with redacted partial evidence',async()=>{
 const c={id:'failure',draft:'synthetic',required:['one'],forbidden:['bad']}
 const r=await evaluateTrials([c],async()=>{throw Error('private provider body')},async()=>'new',async()=>'',{trials:3,maxRequests:9})
 assert.equal(r.status,'incomplete');assert.equal(r.requestsAttempted,1);assert.equal(r.allCriteria,false)
 assert.ok(!JSON.stringify(r).includes('private provider body'))
})
