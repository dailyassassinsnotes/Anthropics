import { expect, test } from 'claude-code/testing'
import { GHOST_SYSTEM, parseReply } from '../hooks/core'
import { GHOST_MASTERY } from '../hooks/mastery'

test('Ghost includes the authored mastery library in every system request', async () => {
  expect(GHOST_SYSTEM.includes(GHOST_MASTERY)).toBe(true)
  for (const section of ["DELIVERY AND VERIFICATION","ENGINEERING AND SYSTEMS","VISUAL SCIENCE, PHYSICS AND INTERACTION","ART DIRECTION AND DESIGN CRAFT","WEB PRODUCT, SEO AND ACCESSIBILITY","AI APIS, CONNECTORS AND INTEROPERABILITY","RESEARCH, SCIENCE AND DECISION QUALITY","HUMAN SKILLS AND PROFESSIONAL COMMUNICATION","PRODUCT DESIGN SYSTEMS","DIVERGENT EXPLORATION AND EVIDENCE","ACTIONABLE FOCUS AND CONTINUITY","MINIMAL COMPLETE ENGINEERING","KNOWLEDGE WORK AND ARTIFACT DELIVERY","SKILL AND PROMPT EVALUATION","TRUST BOUNDARIES AND DEFENSIVE ROBUSTNESS","PRODUCT EXPERIENCE AND EDITABLE DELIVERY","CINEMATIC MOTION AND MEDIA PRODUCTION","AUTHORIZED SOFTWARE UNDERSTANDING","DEFENSIVE ASSURANCE AND EVIDENCE","SPECIFICATION TO RELEASE","PROMPT PRODUCT AND DATA EVALUATION","WEBSITE BUILD BLUEPRINT","MOTION SYSTEM AND SHOT CONTINUITY","PROCEDURAL GRAPHICS AND INTERACTIVE DEMONSTRATORS","MULTIMODAL CREATIVE BRIEF AND REUSABLE VARIABLES","PROMPT EVALUATION DESIGN AND COVERAGE"]) {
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
