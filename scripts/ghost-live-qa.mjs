// Explicit opt-in only. Synthetic prompts, never account tokens in logs or reports.
// API billing may apply. Run locally using your own configured API credentials.
import { improve, providers } from '../Mods/GhostBridge/engine.mjs'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
import { performance } from 'node:perf_hooks'
const [flag,provider,mode='smoke',baselineDir]=process.argv.slice(2)
if(flag!=='--live'||!['openai','anthropic'].includes(provider)||!['smoke','benchmark'].includes(mode)||(mode==='benchmark'&&!baselineDir)){
  console.error('Usage: node scripts/ghost-live-qa.mjs --live openai|anthropic [smoke|benchmark PATH_TO_BASELINE_CHECKOUT]')
  process.exit(2)
}
const config=providers(process.env)
if(!config[provider]?.key||!config[provider]?.model){console.error('Missing provider key or model in local environment. No requests sent.');process.exit(2)}
const cases=JSON.parse(readFileSync(new URL('../Mods/GhostPrompts/research/evaluation-cases.json',import.meta.url),'utf8')).cases
const results=[]
const variants=mode==='smoke'?[{label:'candidate',run:improve}]:[{label:'baseline',run:(await import(pathToFileURL(path.resolve(baselineDir,'Mods/GhostBridge/engine.mjs')).href)).improve},{label:'candidate',run:improve}]
const inputs=mode==='smoke'?[{id:'smoke',draft:'Write a two-sentence explanation of the CSS box model for a beginner.'}]:cases
console.log('Live '+mode+': '+provider+', '+(variants.length*inputs.length)+' requests maximum; no fallback or critique.')
runCases: for(const c of inputs)for(const v of variants){
 const start=performance.now()
 try{
  const r=await v.run({draft:c.draft,primary:provider,fallback:false,critique:false},config)
  results.push({case:c.id,variant:v.label,status:'response-completed',elapsedMs:Math.round(performance.now()-start),output:r.prompt})
  console.log(c.id+' '+v.label+': response completed')
 }catch{
  results.push({case:c.id,variant:v.label,status:'failed',elapsedMs:Math.round(performance.now()-start)})
  console.error(c.id+' '+v.label+': request failed; stopping to avoid extra charges.')
  break runCases
 }
}
mkdirSync('ghost-qa-local',{recursive:true,mode:0o700})
const filename=path.join('ghost-qa-local',provider+'-'+mode+'-'+Date.now()+'.json')
writeFileSync(filename,JSON.stringify({provider,model:config[provider].model,mode,qualityStatus:'requires-human-scoring',results},null,2),{flag:'wx',mode:0o600})
console.log('Local evidence: '+filename+' (do not commit; score requirements separately).')
if(results.some(r=>r.status==='failed')||results.length!==variants.length*inputs.length)process.exitCode=1
