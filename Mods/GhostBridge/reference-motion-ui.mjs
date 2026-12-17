import {buildMotionContract} from './reference-motion.mjs'
const by=id=>document.getElementById(id)
if(by('reference-motion-studio')){
 const inputs=['motion-mode','motion-reference','motion-candidate'].map(by),out=by('motion-contract'),status=by('motion-status'),copy=by('motion-copy')
 function clear(){out.value='';copy.disabled=true;status.textContent='Import authorized measurement traces to analyze.'}
 for(const field of inputs)field.addEventListener('input',clear)
 by('motion-analyze').addEventListener('click',()=>{
  clear()
  try{
   if(inputs.slice(1).some(x=>x.value.length>120000))throw Error('Trace exceeds local input budget')
   const contract=buildMotionContract(inputs[0].value,JSON.parse(inputs[1].value),inputs[2].value.trim()?JSON.parse(inputs[2].value):null)
   out.value=JSON.stringify(contract,null,2);copy.disabled=false
   status.textContent='Local analysis ready. Imported evidence is not independently verified; no reference fetched or project changed.'
  }catch(e){status.textContent='Analysis rejected: '+String(e.message).slice(0,160)}
 })
 copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(out.value);status.textContent='Contract copied. Attach or paste it into the draft explicitly.'}catch{status.textContent='Clipboard unavailable; copy the contract manually.'}})
 clear()
}
