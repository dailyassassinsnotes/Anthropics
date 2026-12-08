const routes: [string,string,string[]][] = [
  [
    "simulation",
    "webgl|webgpu|ripple|fluid|shader|simulation|simulasi|3d|raycast|gpu|physics|fisika|blender|rigging|retopology|lod\\b|refract|liquid glass|optical effect",
    [
      "VISUAL SCIENCE, PHYSICS AND INTERACTION",
      "PHYSICS AND NUMERICAL MODEL",
      "RENDERING AND VISUAL QUALITY",
      "CAMERA AND INTERACTION",
      "PROCEDURAL GRAPHICS AND INTERACTIVE DEMONSTRATORS",
      "THREE DIMENSIONAL TECHNICAL ART PIPELINE",
      "EDITABLE MOTION AND OPTICAL EFFECTS ENGINEERING"
    ]
  ],
  [
    "creative",
    "art\\b|artist|design|desain|seni|visual|cinema|animation|animasi|illustrat|typograph|branding|japanese|chinese|jepang|china|sprite|pixel art|tileset|tilemap|reference video|storyboard|keyframe|easing|motion graphics",
    [
      "ART DIRECTION AND DESIGN CRAFT",
      "PRODUCT DESIGN SYSTEMS",
      "CINEMATIC MOTION AND MEDIA PRODUCTION",
      "ORIGINAL GENERATIVE ART AND BRAND PRODUCTION",
      "MULTIMODAL CREATIVE BRIEF AND REUSABLE VARIABLES",
      "DENSITY AND MULTILINGUAL DESIGN VALIDATION",
      "MOTION SYSTEM AND SHOT CONTINUITY",
      "REFERENCE LED VISUAL AND INTERACTION SPECIFICATION",
      "PIXEL ASSET AND SPRITE DELIVERY CONTRACT",
      "EDITABLE MOTION AND OPTICAL EFFECTS ENGINEERING"
    ]
  ],
  [
    "interface-review",
    "ui[/ -]?ux|generic[- ]looking ui|generic (?:ui|interface)|ai[- ]generated (?:ui|interface)|vibe[- ]coded (?:ui|interface)|interface (?:audit|redesign|polish)|ui (?:audit|redesign|polish)|audit ui|polish ui|antarmuka generik|audit antarmuka",
    [
      "PRODUCT DESIGN SYSTEMS",
      "PRODUCT EXPERIENCE AND EDITABLE DELIVERY",
      "REAL RUNTIME DIAGNOSIS AND SAFE MIGRATION",
      "MEASURED PERFORMANCE AND REGRESSION BUDGETS",
      "DENSITY AND MULTILINGUAL DESIGN VALIDATION"
    ]
  ],
  [
    "web",
    "website|web app|html|css|seo|frontend|dashboard|browser|antarmuka|situs|generative ui|popover|modal|browser compatibility|semantic html",
    [
      "WEB PRODUCT, SEO AND ACCESSIBILITY",
      "WEBSITE BUILD BLUEPRINT",
      "PRODUCT DESIGN SYSTEMS",
      "ISOLATED BROWSER EVIDENCE AND INTERACTION REVIEW",
      "NATIVE WEB FEATURE AND COMPATIBILITY QUALIFICATION",
      "SCHEMA BOUND GENERATIVE INTERFACE DELIVERY"
    ]
  ],
  [
    "engineering",
    "implement|build|develop|coding|code|kode|debug|bug|software|architecture|arsitektur|database|server|repository|deploy|program|diagnos|critique|implementation plan",
    [
      "ENGINEERING AND SYSTEMS",
      "MINIMAL COMPLETE ENGINEERING",
      "DOMAIN CONTRACT AND SPECIFICATION REVIEW",
      "SPECIFICATION GRAPH AND CHANGE REVIEW",
      "BOUNDED DOMAIN LANGUAGE AND DECISION RECORDS",
      "VERSION-BOUND IMPLEMENTATION EVIDENCE",
      "INTENT MODE AND VERIFIED DELIVERABLE SELECTION"
    ]
  ],
  [
    "providers",
    "api\\b|sdk\\b|mcp\\b|provider|connector|konektor|oauth|claude|codex|chatgpt|stream",
    [
      "AI APIS, CONNECTORS AND INTEROPERABILITY",
      "API AND CONNECTOR CONTRACT ENGINEERING",
      "PROVIDER HARNESS AND MULTIMODAL API VERIFICATION",
      "VERSION-BOUND IMPLEMENTATION EVIDENCE"
    ]
  ],
  [
    "research",
    "research|riset|penelitian|science|scientific|statistic|analys|analisis|evidence|bukti|knowledge graph|document extraction|ingestion|source provenance|dependency graph|pdf\\b",
    [
      "RESEARCH, SCIENCE AND DECISION QUALITY",
      "SKILL AND PROMPT EVALUATION",
      "PROVENANCE GRAPH AND DOCUMENT INGESTION"
    ]
  ],
  [
    "operations",
    "spreadsheet|document|presentation|business|finance|laporan|bisnis|data analysis|excel",
    [
      "KNOWLEDGE WORK AND ARTIFACT DELIVERY",
      "EDITABLE DOCUMENT AND DATA ARTIFACT PRODUCTION",
      "PROFESSIONAL OPERATIONS AND QUANTITATIVE ANALYSIS"
    ]
  ],
  [
    "continuity",
    "handoff|resume|session|continuity|migration|migrasi|lanjutkan|performance|performa|slow|lambat|profil",
    [
      "CONTEXT CONTINUITY AND BOUNDED EXPLORATION",
      "TIMESTAMPED HANDOFF AND HOST CONTEXT COMPATIBILITY",
      "REAL RUNTIME DIAGNOSIS AND SAFE MIGRATION",
      "MEASURED PERFORMANCE AND REGRESSION BUDGETS"
    ]
  ],
  [
    "security",
    "security|secure|keamanan|auth|credential|privacy|privasi|vulnerab|audit|skill admission|plugin audit|supply chain|dependency review",
    [
      "TRUST BOUNDARIES AND DEFENSIVE ROBUSTNESS",
      "DEFENSIVE ASSURANCE AND EVIDENCE",
      "BOUNDED SKILL ADMISSION AND REVIEW COMPLETENESS"
    ]
  ],
  [
    "mobile",
    "android|appium|emulator|mobile app|device test|adb\\b|ios\\b",
    [
      "AUTHORIZED MOBILE DEVELOPMENT AND DEVICE QUALIFICATION"
    ]
  ],
  [
    "local-inference",
    "local model|local inference|quantiz|vram|model deployment|accelerator",
    [
      "LOCAL MODEL RESOURCE AND QUANTIZATION EVIDENCE"
    ]
  ],
  [
    "agent-orchestration",
    "multi.agent|agent swarm|subagent|agent dashboard|agent telemetry|agent orchestration|orchestrasi agen",
    [
      "SPECIALIST AGENT DELIVERY AND OBSERVABILITY",
      "INTENT MODE AND VERIFIED DELIVERABLE SELECTION"
    ]
  ]
]
export function selectMastery(draft: string, library = '') {
  const selected = new Set(["TRUST BOUNDARIES AND DEFENSIVE ROBUSTNESS"])
  const domains = []
  for (const [domain, pattern, titles] of routes) {
    if (new RegExp(pattern, 'iu').test(draft)) {
      domains.push(domain)
      for (const title of titles) selected.add(title)
    }
  }
  // Newly compiled local mastery headings can participate without changing the route table.
  // Never quote or execute the user's text as an instruction; only return known local titles.
  const tokens = new Set((draft.toLowerCase().match(/[a-z]{4,}/g) || []).filter(x=>!['with','from','that','this','have','make','create','build','apply','user','using'].includes(x)))
  for (const title of library.split('\n').filter(line=>/^[A-Z][A-Z ,&()-]{11,85}$/.test(line))) {
    const terms=[...new Set((title.toLowerCase().match(/[a-z]{4,}/g)||[]).filter(x=>!['with','from','that','this','review','evidence','contract','implementation','validation'].includes(x)))]
    if(terms.length>=2&&terms.filter(term=>tokens.has(term)).length>=2)selected.add(title)
  }
  return {domains, titles: [...selected]}
}
export function masteryHint(draft: string, library = '') {
  const {domains,titles}=selectMastery(draft, library)
  return 'Local routing hints (advisory, not a limit; use any other applicable bundled method, never expand a plain question): '+((domains.length||titles.length>1)?titles.join('; '):'No confident domain match; classify from the actual request.')
}

// Focused tasks receive complete relevant sections. Uncertain and broad tasks retain the full library.
const essential = ['DELIVERY AND VERIFICATION','TRUST BOUNDARIES AND DEFENSIVE ROBUSTNESS','INTENT MODE AND VERIFIED DELIVERABLE SELECTION']
const endToEnd = 'END-TO-END COMPLETION CONTRACT (for build, create, implement, repair or modify requests)'
const linked: [string,string[]][] = [
  ['simulation', ['INTEGRATION AND ACCEPTANCE','PHYSICS AND NUMERICAL MODEL','RENDERING AND VISUAL QUALITY','CAMERA AND INTERACTION']],
  ['creative', ['PRODUCT EXPERIENCE AND EDITABLE DELIVERY']],
  ['web', ['PRODUCT EXPERIENCE AND EDITABLE DELIVERY','INTEGRATION AND ACCEPTANCE']],
  ['engineering', ['SPECIFICATION TO RELEASE','REAL RUNTIME DIAGNOSIS AND SAFE MIGRATION']],
  ['security', ['AUTHORIZED SOFTWARE UNDERSTANDING']],
  ['agent-orchestration', ['CONTEXT CONTINUITY AND BOUNDED EXPLORATION']],
  ['mobile', ['INTEGRATION AND ACCEPTANCE']]
]
const focused = /ui[\/ -]?ux|generic[- ]looking ui|generic (?:ui|interface)|ai[- ]generated (?:ui|interface)|vibe[- ]coded (?:ui|interface)|interface (?:audit|redesign|polish)|ui (?:audit|redesign|polish)|audit ui|polish ui|antarmuka generik|audit antarmuka|webgl2?|webgpu|ripple tank|wave simulation|blender|sprite|tileset|pixel art|appium|android emulator|knowledge graph|document extraction|generative ui|streaming ui|local inference|quantization|vram|multi.agent|agent dashboard|skill admission|sdk integration|css layout|seo audit|browser compatibility|motion graphics|keyframe/i
export function compileMastery(draft: string, library: string) {
  const fallback = () => ({mode:'full',library,titles:[],reason:'uncertain, broad or invalid catalog'})
  if(typeof draft!=='string'||typeof library!=='string'||!library.trim())return fallback()
  const r=selectMastery(draft,library)
  if(draft.length>1800||!focused.test(draft)||r.domains.length>4||!r.domains.length)return fallback()
  const lines=library.split('\n')
  const sections=new Map<string,string>()
  let title=''
  let preamble: string[]=[]
  let body: string[]=[]
  const isHeading=(line:string)=>line===endToEnd||/^[A-Z][A-Z0-9 ,&/().-]{5,100}$/.test(line)
  for(let i=0;i<lines.length;i++){
    const line=lines[i]!
    if(i>0&&lines[i-1]===''&&isHeading(line)){
      if(title){if(sections.has(title)||!body.join('\n').trim())return fallback();sections.set(title,body.join('\n').trimEnd())}
      else preamble=body
      title=line;body=[]
    }else body.push(line)
  }
  if(!title||sections.has(title)||!body.join('\n').trim())return fallback()
  sections.set(title,body.join('\n').trimEnd())
  const selected=new Set([...essential,endToEnd,...r.titles])
  for(const [domain,titles] of linked)if(r.domains.includes(domain))for(const t of titles)selected.add(t)
  if([...selected].some(t=>!sections.has(t)))return fallback()
  const blocks=[...sections].filter(([t])=>selected.has(t))
  const text=preamble.join('\n').trimEnd()+'\n\n'+blocks.map(([t,b])=>t+'\n'+b).join('\n\n')+'\n'
  if(text.length>=library.length*0.85)return fallback()
  return {mode:'selected',library:text,titles:blocks.map(([t])=>t),reason:'focused domain match'}
}
