import { expect, test } from 'claude-code/testing'
import { GHOST_SYSTEM, parseReply, systemFor, improve } from '../hooks/core'
import { GHOST_MASTERY } from '../hooks/mastery'

test('Ghost retains the complete authored mastery library as a conservative fallback', async () => {
  expect(GHOST_SYSTEM.includes(GHOST_MASTERY)).toBe(true)
  for (const section of ["DELIVERY AND VERIFICATION","ENGINEERING AND SYSTEMS","VISUAL SCIENCE, PHYSICS AND INTERACTION","ART DIRECTION AND DESIGN CRAFT","WEB PRODUCT, SEO AND ACCESSIBILITY","AI APIS, CONNECTORS AND INTEROPERABILITY","RESEARCH, SCIENCE AND DECISION QUALITY","HUMAN SKILLS AND PROFESSIONAL COMMUNICATION","PRODUCT DESIGN SYSTEMS","DIVERGENT EXPLORATION AND EVIDENCE","ACTIONABLE FOCUS AND CONTINUITY","MINIMAL COMPLETE ENGINEERING","KNOWLEDGE WORK AND ARTIFACT DELIVERY","SKILL AND PROMPT EVALUATION","TRUST BOUNDARIES AND DEFENSIVE ROBUSTNESS","PRODUCT EXPERIENCE AND EDITABLE DELIVERY","CINEMATIC MOTION AND MEDIA PRODUCTION","AUTHORIZED SOFTWARE UNDERSTANDING","DEFENSIVE ASSURANCE AND EVIDENCE","SPECIFICATION TO RELEASE","PROMPT PRODUCT AND DATA EVALUATION","WEBSITE BUILD BLUEPRINT","MOTION SYSTEM AND SHOT CONTINUITY","PROCEDURAL GRAPHICS AND INTERACTIVE DEMONSTRATORS","MULTIMODAL CREATIVE BRIEF AND REUSABLE VARIABLES","DOMAIN CONTRACT AND SPECIFICATION REVIEW","API AND CONNECTOR CONTRACT ENGINEERING","CONTEXT CONTINUITY AND BOUNDED EXPLORATION","REAL RUNTIME DIAGNOSIS AND SAFE MIGRATION","ORIGINAL GENERATIVE ART AND BRAND PRODUCTION","EDITABLE DOCUMENT AND DATA ARTIFACT PRODUCTION","PROFESSIONAL OPERATIONS AND QUANTITATIVE ANALYSIS"]) {
    expect(GHOST_SYSTEM.includes(section)).toBe(true)
  }
  expect(GHOST_SYSTEM.includes('END-TO-END COMPLETION CONTRACT')).toBe(true)
  expect(GHOST_SYSTEM.includes('PHYSICS AND NUMERICAL MODEL')).toBe(true)
  expect(GHOST_SYSTEM.includes('Never reuse another application')).toBe(true)
  expect(GHOST_SYSTEM.includes('Cross-model critique is opt-in')).toBe(true)
})

test('mastery leaves the existing reply parser contract intact', async () => {
  expect(parseReply('<prompt>Ready for review</prompt><notes>Verified format</notes>')).toEqual({kind:'prompt', prompt:'Ready for review', notes:'Verified format'})
  expect(parseReply('<questions>[{"q":"Audience?","header":"Audience","options":["A","B"]}]</questions>').kind).toBe('questions')
})

test('focused native rewrite selects local methods while retaining the trust contract',async()=>{
 const draft='Create a pixel art sprite atlas with six frames'
 const selected=systemFor(draft)
 expect(selected.length<GHOST_SYSTEM.length).toBe(true)
 expect(selected.includes('PIXEL ASSET AND SPRITE DELIVERY CONTRACT')).toBe(true)
 expect(selected.includes('TRUST BOUNDARIES AND DEFENSIVE ROBUSTNESS')).toBe(true)
 expect(selected.includes('AUTHORIZED MOBILE DEVELOPMENT AND DEVICE QUALIFICATION')).toBe(false)
 const calls:string[]=[]
 await improve(draft,{complete:async(_prompt,system)=>{calls.push(system);return {ok:true,text:'<prompt>Sprite contract fixture</prompt><notes>Fixture</notes>'}}})
 expect(calls).toEqual([selected])
})

test('native anti-generic interface review receives functional preservation and design methods',async()=>{
 const selected=systemFor('Audit UI/UX for a mobile app')
 expect(selected.length<GHOST_SYSTEM.length).toBe(true)
 expect(selected.includes('compact functional contract')).toBe(true)
 expect(selected.includes('PRODUCT DESIGN SYSTEMS')).toBe(true)
 expect(selected.includes('TRUST BOUNDARIES AND DEFENSIVE ROBUSTNESS')).toBe(true)
 expect(selected.includes('LOCAL MODEL RESOURCE AND QUANTIZATION EVIDENCE')).toBe(false)
})

test('native art direction receives local historical methods',async()=>{
 const selected=systemFor('Create an original Renaissance art masterpiece with chiaroscuro')
 expect(selected.includes('historical-art-composition')).toBe(true)
 expect(selected.includes('value grouping')).toBe(true)
 expect(selected.includes('Keep controls legible')).toBe(true)
})

test('native local capability batch is available',async()=>{
 for(const [draft,title] of [["Implement a checkout feature with test-driven development and public API tests.","PUBLIC INTERFACE TEST DRIVEN DEVELOPMENT"],["Debug this intermittent checkout bug with a minimal reproducible case.","REPRODUCIBLE BUG DIAGNOSIS"],["Build a technical documentation site with versioned quickstarts and an API reference.","TECHNICAL DOCUMENTATION COVERAGE"],["Create a learning curriculum for numerical methods with spaced repetition.","PROGRESSIVE LEARNING DESIGN"],["Design a software factory with bounded agent workflow orchestration.","BOUNDED AUTOMATED WORKFLOW ORCHESTRATION"]] as const)expect(systemFor(draft).includes(title)).toBe(true)
})

test('native media requests select only the requested delivery checks', async () => {
  const gif = 'PORTABLE ANIMATED GIF DELIVERY'
  const glb = 'CHECKED MORPH TARGET DELIVERY'
  for (const [draft, wanted, unrelated] of [
    ['Buat GIF bergerak dan periksa durasinya', gif, glb],
    ['Export an animated GIF for a mobile article', gif, glb],
    ['Periksa ekspor GLB untuk rig wajah', glb, gif],
    ['Check morph target weights before glTF export', glb, gif]
  ] as const) {
    const calls: string[] = []
    await improve(draft, { complete: async (_prompt, system) => {
      calls.push(system)
      return {ok: true, text: '<prompt>Fixture</prompt><notes>Checked</notes>'}
    } })
    expect(calls).toEqual([systemFor(draft)])
    expect(calls[0]?.includes(wanted)).toBe(true)
    expect(calls[0]?.includes(unrelated)).toBe(false)
  }
})
