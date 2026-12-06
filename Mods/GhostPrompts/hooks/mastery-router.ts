const routes: [string,string,string[]][] = [
  [
    "simulation",
    "webgl|webgpu|ripple|fluid|shader|simulation|simulasi|3d|raycast|gpu|physics|fisika",
    [
      "VISUAL SCIENCE, PHYSICS AND INTERACTION",
      "PHYSICS AND NUMERICAL MODEL",
      "RENDERING AND VISUAL QUALITY",
      "CAMERA AND INTERACTION",
      "PROCEDURAL GRAPHICS AND INTERACTIVE DEMONSTRATORS"
    ]
  ],
  [
    "creative",
    "art\\b|artist|design|desain|seni|visual|cinema|animation|animasi|illustrat|typograph|branding|japanese|chinese|jepang|china",
    [
      "ART DIRECTION AND DESIGN CRAFT",
      "PRODUCT DESIGN SYSTEMS",
      "CINEMATIC MOTION AND MEDIA PRODUCTION",
      "ORIGINAL GENERATIVE ART AND BRAND PRODUCTION",
      "MULTIMODAL CREATIVE BRIEF AND REUSABLE VARIABLES",
      "DENSITY AND MULTILINGUAL DESIGN VALIDATION",
      "MOTION SYSTEM AND SHOT CONTINUITY"
    ]
  ],
  [
    "web",
    "website|web app|html|css|seo|frontend|dashboard|browser|antarmuka|situs",
    [
      "WEB PRODUCT, SEO AND ACCESSIBILITY",
      "WEBSITE BUILD BLUEPRINT",
      "PRODUCT DESIGN SYSTEMS",
      "ISOLATED BROWSER EVIDENCE AND INTERACTION REVIEW"
    ]
  ],
  [
    "engineering",
    "implement|build|develop|coding|code|kode|debug|bug|software|architecture|arsitektur|database|server|repository|deploy|program",
    [
      "ENGINEERING AND SYSTEMS",
      "MINIMAL COMPLETE ENGINEERING",
      "DOMAIN CONTRACT AND SPECIFICATION REVIEW",
      "SPECIFICATION GRAPH AND CHANGE REVIEW",
      "BOUNDED DOMAIN LANGUAGE AND DECISION RECORDS",
      "VERSION-BOUND IMPLEMENTATION EVIDENCE"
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
    "research|riset|penelitian|science|scientific|statistic|analys|analisis|evidence|bukti",
    [
      "RESEARCH, SCIENCE AND DECISION QUALITY",
      "SKILL AND PROMPT EVALUATION"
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
    "security|secure|keamanan|auth|credential|privacy|privasi|vulnerab|audit",
    [
      "TRUST BOUNDARIES AND DEFENSIVE ROBUSTNESS",
      "DEFENSIVE ASSURANCE AND EVIDENCE"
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
