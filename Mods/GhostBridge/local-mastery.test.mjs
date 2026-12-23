import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, copyFileSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'

test('Ghost Bridge rewrites with only bundled mastery and no research registry or remote catalog', async () => {
  const dir=mkdtempSync(path.join(tmpdir(),'ghost-local-mastery-'))
  const source=fileURLToPath(new URL('../../',import.meta.url))
  try {
    const paths=['Mods/GhostBridge/engine.mjs','Mods/GhostBridge/mastery-router.mjs','Mods/GhostBridge/siwc.mjs','Mods/GhostBridge/reply-budget.mjs','Mods/GhostCodex/skills/ghost/references/mastery.md']
    for(const file of paths){
      const dest=path.join(dir,file)
      mkdirSync(path.dirname(dest),{recursive:true})
      copyFileSync(path.join(source,file),dest)
    }
    assert.equal(existsSync(path.join(dir,'Mods/GhostPrompts/research/upstream.json')),false)
    const {improve}=await import(pathToFileURL(path.join(dir,'Mods/GhostBridge/engine.mjs')).href)
    const cfg={openai:{key:'fixture',model:'fixture'},anthropic:{key:'fixture',model:'fixture'}}
    const seen=[]
    for(const primary of ['openai','anthropic']){
      const result=await improve({draft:'Build an original interactive railway in one HTML file',primary},cfg,async(url,opts)=>{
        const body=JSON.parse(opts.body)
        const prompt=body.instructions??body.system
        for(const title of ['WEBSITE BUILD BLUEPRINT','MOTION SYSTEM AND SHOT CONTINUITY','PROCEDURAL GRAPHICS AND INTERACTIVE DEMONSTRATORS','MULTIMODAL CREATIVE BRIEF AND REUSABLE VARIABLES','SKILL AND PROMPT EVALUATION',"DOMAIN CONTRACT AND SPECIFICATION REVIEW","API AND CONNECTOR CONTRACT ENGINEERING","CONTEXT CONTINUITY AND BOUNDED EXPLORATION","REAL RUNTIME DIAGNOSIS AND SAFE MIGRATION","ORIGINAL GENERATIVE ART AND BRAND PRODUCTION","EDITABLE DOCUMENT AND DATA ARTIFACT PRODUCTION","PROFESSIONAL OPERATIONS AND QUANTITATIVE ANALYSIS"])assert.ok(prompt.includes(title))
        for(const title of ["SPECIFICATION GRAPH AND CHANGE REVIEW","TIMESTAMPED HANDOFF AND HOST CONTEXT COMPATIBILITY","PROVIDER HARNESS AND MULTIMODAL API VERIFICATION","DENSITY AND MULTILINGUAL DESIGN VALIDATION","MEASURED PERFORMANCE AND REGRESSION BUDGETS"])assert.ok(prompt.includes(title),title)
        for(const title of ["BOUNDED SKILL ADMISSION AND REVIEW COMPLETENESS","REFERENCE LED VISUAL AND INTERACTION SPECIFICATION","PIXEL ASSET AND SPRITE DELIVERY CONTRACT","THREE DIMENSIONAL TECHNICAL ART PIPELINE","EDITABLE MOTION AND OPTICAL EFFECTS ENGINEERING","SPECIALIST AGENT DELIVERY AND OBSERVABILITY","PROVENANCE GRAPH AND DOCUMENT INGESTION","SCHEMA BOUND GENERATIVE INTERFACE DELIVERY","NATIVE WEB FEATURE AND COMPATIBILITY QUALIFICATION","AUTHORIZED MOBILE DEVELOPMENT AND DEVICE QUALIFICATION","LOCAL MODEL RESOURCE AND QUANTIZATION EVIDENCE","INTENT MODE AND VERIFIED DELIVERABLE SELECTION"])assert.ok(prompt.includes(title),title)
        seen.push(url)
        const wire='<prompt>Original offline railway specification</prompt><notes>Fixture</notes>'
        return primary==='openai'?Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:wire}]}]}):Response.json({stop_reason:'end_turn',content:[{type:'text',text:wire}]})
      })
      assert.equal(result.prompt,'Original offline railway specification')
    }
    assert.deepEqual(seen,['https://api.openai.com/v1/responses','https://api.anthropic.com/v1/messages'])
    for(const primary of ['openai','anthropic']){
      await improve({draft:'Create a pixel art sprite atlas with six frames',primary},cfg,async(url,opts)=>{
        const body=JSON.parse(opts.body),system=body.instructions??body.system
        assert.ok(system.includes('PIXEL ASSET AND SPRITE DELIVERY CONTRACT'))
        assert.ok(system.includes('TRUST BOUNDARIES AND DEFENSIVE ROBUSTNESS'))
        assert.ok(!system.includes('AUTHORIZED MOBILE DEVELOPMENT AND DEVICE QUALIFICATION'))
        const wire='<prompt>Sprite contract fixture</prompt><notes>Fixture</notes>'
        return primary==='openai'?Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:wire}]}]}):Response.json({stop_reason:'end_turn',content:[{type:'text',text:wire}]})
      })
    }
  }finally{rmSync(dir,{recursive:true,force:true})}
})
