const routes: [string,string,string[]][] = [
  ["animated-gif", "(?:animat(?:ed|ion)|export|encode|create|render|make|animasi|buat|ekspor|kompres) (?:an? )?gif\\b|\\bgif (?:animation|export|encoder|animasi|bergerak)|\\.gif\\b", ["PORTABLE ANIMATED GIF DELIVERY", "FRAME ACCURATE VECTOR MOTION"]],
  ["morph-delivery", "\\bglb\\b|gltf (?:export|morph)|morph target|shape key|ekspor gltf", ["CHECKED MORPH TARGET DELIVERY", "EDITABLE FACIAL RIG AND EXPRESSION FIT"]],
  ["visual-evidence", "visual reference|motion reference|animation reference|vfx reference|referensi (?:visual|animasi|vfx|gerak|3d)|local visual study", ["LOCAL VISUAL EVIDENCE AND ORIGINAL MOTION", "REFERENCE LED VISUAL AND INTERACTION SPECIFICATION"]],
  ["motion-timeline", "motion graphics|motion graphic|kinetic typography|animated counter|frame accurate|motion timeline|data animation|grafis gerak|tipografi kinetik|animasi data|linimasa animasi", ["FRAME ACCURATE VECTOR MOTION", "MOTION SYSTEM AND SHOT CONTINUITY"]],
  ["metric-snapshot", "software without an api|without an api|legacy (?:data|bridge|export|connector)|snapshot (?:adapter|connector|bridge)|read.only metrics|tanpa api|ekspor data lokal|konektor lama|jembatan data", ["READ ONLY SNAPSHOT INTEROPERABILITY", "API AND CONNECTOR CONTRACT ENGINEERING"]],
  ["facial-rig", "facial rig|face rig|facial blend ?shapes?|facial morph targets?|expression sheet|3d puppet|editable 3d head|kepala 3d|rig wajah|lembar ekspresi|boneka 3d", ["EDITABLE FACIAL RIG AND EXPRESSION FIT","THREE DIMENSIONAL TECHNICAL ART PIPELINE"]],
  ["genga-components", "genga fx|genga-fx|sakuga-[a-z]|sakuga vfx|sakuga-vfx|sakuga component|komponen sakuga", ["BUNDLED GENGA FX COMPONENTS","REFERENCE DRIVEN CINEMATIC FIDELITY"]],
  ["reference-cinematic", "sakuga|cinematic interaction|procedural vfx|reference fidelity|reference motion|motion dna|animasi referensi|website referensi|efek sinematik", ["LAYERED CINEMATIC MOTION PLAN GENERATION","REFERENCE DRIVEN CINEMATIC FIDELITY","REFERENCE LED VISUAL AND INTERACTION SPECIFICATION","MOTION SYSTEM AND SHOT CONTINUITY"]],
  ["theme-migration", "theme migration|brand role|theme change|font fallback|migrasi tema|ganti tema", ["APPROVED THEME AND BRAND ROLE MIGRATION","PRODUCT DESIGN SYSTEMS"]],
  ["browser-readiness", "browser readiness|playwright|webapp testing|test local web|readiness contract|uji browser", ["BROWSER READINESS AND OWNED PROCESS LIFECYCLE","ISOLATED BROWSER EVIDENCE AND INTERACTION REVIEW"]],
  ["cli-evidence", "command.line report|cli evidence|exit status|shell pipeline|build and test evidence", ["FAILURE-PRESERVING CLI EVIDENCE","REAL RUNTIME DIAGNOSIS AND SAFE MIGRATION"]],
  ["review-scope", "review all changes|review scope|untracked files|working.tree review|staged changes|merge.base", ["SCOPED REVIEW OF WORKING CHANGES","REAL RUNTIME DIAGNOSIS AND SAFE MIGRATION"]],
  ["east-asian-art", "chinese art|japanese art|seni china|seni jepang|art china|art jepang|tiongkok|sumi-e|ukiyo-e|ink wash|kamon|wagara|gongbi", ["EAST ASIAN ORIGINAL ART DIRECTION","MULTIDIMENSIONAL ORIGINAL VISUAL CONTRACT"]],
  ["visual-style","visual style contract|icon style|duotone icon|parametric svg|optical icon|gaya ikon",["MULTIDIMENSIONAL ORIGINAL VISUAL CONTRACT","CONTEXTUAL ORIGINAL SVG AND APPROVAL"]],
  ["component-contract","web components|custom elements|combobox|data grid|date picker|component theme",["STATEFUL COMPONENT AND THEME CONTRACTS","NATIVE WEB FEATURE AND COMPATIBILITY QUALIFICATION"]],
  ["content-build","static site|eleventy|build awesome|data cascade|content collections|incremental build",["VERSIONED CONTENT BUILD AND INVALIDATION","WEBSITE BUILD BLUEPRINT"]],
  ["visual-assets", "icon preview|pratinjau ikon|project svg|original svg|svg icon|icon family|iconography|icon set|visual asset|aset visual|ikon svg|keluarga ikon", ["CONTEXTUAL ORIGINAL SVG AND APPROVAL","PRODUCT DESIGN SYSTEMS"]],
  [
    "simulation",
    "\\bwebgl2?|\\bwebgpu|\\bripple|\\bfluid|\\bshaders?\\b|\\bsimulat|\\bsimulasi|\\b3d\\b|\\braycast|\\bgpu\\b|\\bphysics|\\bfisika|\\bblender|\\brigging|\\bretopology|\\blod\\b|\\brefract|liquid glass|optical effect|\\bgames?\\b|\\bgameplay|\\bgodot|\\bunity\\b|\\bplatformer|\\bcollisions?\\b|\\bnumerical|differential equation|heat equation|wave equation|finite (?:difference|element)|time.?step",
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
    "\\bart\\b|\\bartist|\\bartwork|\\bart direction|\\bgraphic design|\\bvisual (?:design|identity|style)|\\bbrand(?:ing)?\\b|\\blogo\\b|\\bposter|\\bdesign system|\\bimage (?:prompts?|edit|generation)|\\bdesain grafis|\\bseni\\b|\\bcinema|\\bcinematic|\\banimation|\\banimasi|\\billustrat|\\btypograph|\\bjapanese|\\bchinese|\\bjepang|\\bchina\\b|\\bsprite|pixel art|\\btileset|\\btilemap|reference video|\\bstoryboard|\\bkeyframe|\\beasing\\b|motion graphics|\\bink.wash|\\bpodcast|\\bvideo edit|\\bedit (?:a |the )?video|\\baudio\\b|sound design|\\bcaptions?\\b",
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
    "\\bwebsite|\\bweb app|\\bhtml|\\bcss\\b|\\bseo\\b|\\bfrontend|\\bdashboard|\\bbrowser|\\bantarmuka|\\bsitus\\b|generative ui|\\bpopover|\\bmodal\\b|browser compatibility|semantic html|\\bwebgl2?|\\bwebgpu|\\bcanvas\\b",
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
    "\\bimplement|\\bintegrat|\\bbuild\\b|\\bdevelop|\\bcoding|\\bcode\\b|\\bkode\\b|\\bdebug|\\bbugs?\\b|\\bsoftware|\\barchitecture|\\barsitektur|\\bdatabase|\\bserver\\b|\\brepositor|\\bdeploy|\\bprogram(?:s|ming)?\\b|\\bdiagnos|\\bcritique|implementation plan|\\brefactor|\\bidempoten|\\bwebhooks?\\b|\\brace condition|regression test|\\bdocker(?:file)?\\b|\\bkubernetes|\\bk8s\\b|\\bterraform|\\bci pipeline|github actions|\\bci/cd|\\bfork\\b|upstream changes|merge conflict|\\bthread.safe|\\bcache\\b|\\bschema\\b",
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
    "\\b(?:integrate|integrating|integration with|connect(?:ing)?(?: to)?|call(?:ing)?(?: the)?|consume|wrap)\\b[^.\\n]{0,40}\\bapis?\\b|\\bapi (?:integration|client|key|reference)s?\\b|\\b(?:rest|graphql|third.party|external) apis?\\b|\\bsdk\\b|\\bmcp\\b|\\b(?:ai|model|llm) providers?\\b|\\bprovider (?:api|sdk|keys?)\\b|\\bconnectors?\\b|\\bkonektor|\\boauth|\\bclaude\\b|\\bcodex\\b|\\bchatgpt|\\bopenai|\\banthropic|\\bstreaming\\b",
    [
      "AI APIS, CONNECTORS AND INTEROPERABILITY",
      "API AND CONNECTOR CONTRACT ENGINEERING",
      "PROVIDER HARNESS AND MULTIMODAL API VERIFICATION",
      "VERSION-BOUND IMPLEMENTATION EVIDENCE",
      "CONNECTOR RUNTIME LIMITS AND TASK LIFECYCLE"
    ]
  ],
  [
    "challenge",
    "captcha|recaptcha|turnstile|hcaptcha|anti.?bot|bot detection|bot check|human verification|rate.?limit|access denied|login wall|cloudflare challenge",
    [
      "CHALLENGE-AWARE VERIFICATION HANDOFF",
      "TRUST BOUNDARIES AND DEFENSIVE ROBUSTNESS"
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
    "\\bspreadsheet|\\bdocuments?\\b|\\bpresentation|\\bbusiness|\\bfinance|\\blaporan|\\bbisnis|data analysis|\\bexcel\\b",
    [
      "KNOWLEDGE WORK AND ARTIFACT DELIVERY",
      "EDITABLE DOCUMENT AND DATA ARTIFACT PRODUCTION",
      "PROFESSIONAL OPERATIONS AND QUANTITATIVE ANALYSIS"
    ]
  ],
  [
    "continuity",
    "\\bhandoff|\\bresume (?:the|this|our|my|yesterday|work|from)\\b|\\binterrupted|\\bsessions?\\b|\\bcontinuity|\\bmigration|\\bmigrasi|\\blanjutkan|\\bperformance|\\bperforma|\\bslow\\b|\\blambat|\\bprofil",
    [
      "CONTEXT CONTINUITY AND BOUNDED EXPLORATION",
      "TIMESTAMPED HANDOFF AND HOST CONTEXT COMPATIBILITY",
      "REAL RUNTIME DIAGNOSIS AND SAFE MIGRATION",
      "MEASURED PERFORMANCE AND REGRESSION BUDGETS"
    ]
  ],
  [
    "security",
    "\\bsecurity|\\bsecure|\\bkeamanan|\\bauth(?:entication|orization|n|z)?\\b|\\bcredential|\\bprivacy|\\bprivasi|\\bvulnerab|security audit|audit logs?\\b|code audit|skill admission|plugin audit|supply chain|dependency review|\\blogin\\b",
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
  ],
  ["local-public-interface-tdd","test.driven development|red.green.refactor|test.first|\\btdd\\b|uji sebelum implementasi",["PUBLIC INTERFACE TEST DRIVEN DEVELOPMENT"]],
  ["local-reproducible-bug","debug this|diagnos(?:e|is|ing).*bug|reproduce.*bug|reproduce.*failure|performance regression|bug sulit",["REPRODUCIBLE BUG DIAGNOSIS"]],
  ["local-technical-docs","documentation site|api reference|developer docs|quickstart|quick start|technical documentation|dokumentasi teknis",["TECHNICAL DOCUMENTATION COVERAGE"]],
  ["local-learning-design","learning curriculum|lesson plan|teach me|spaced repetition|retrieval practice|learning path|rencana belajar|ajari saya",["PROGRESSIVE LEARNING DESIGN"]],
  ["batch-jobs","batch job|job queue|polling|long.running job|async(?:hronous)? task|retry budget|backoff|cancel(?:lation)? token|tool allowlist|mcp server limits",["CONNECTOR RUNTIME LIMITS AND TASK LIFECYCLE"]],
  ["local-workflow-orchestration","software factory|agent workflow orchestration|automated engineering workflow|orchestrasi workflow",["BOUNDED AUTOMATED WORKFLOW ORCHESTRATION"]]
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
const essential = ['PURPOSE BEFORE KEYWORDS','CURRENT CLAUDE MODELS AND UNAMBIGUOUS PROMPTS','DELIVERY AND VERIFICATION','TRUST BOUNDARIES AND DEFENSIVE ROBUSTNESS','INTENT MODE AND VERIFIED DELIVERABLE SELECTION']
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
const focused = /(?:animat(?:ed|ion)|export|encode|create|render|make|animasi|buat|ekspor|kompres) (?:an? )?gif\b|\bgif (?:animation|export|encoder|animasi|bergerak)|\.gif\b|\bglb\b|gltf (?:export|morph)|morph target|shape key|ekspor gltf|visual reference|motion reference|animation reference|vfx reference|referensi (?:visual|animasi|vfx|gerak|3d)|local visual study|motion graphics|motion graphic|kinetic typography|animated counter|frame accurate|motion timeline|data animation|grafis gerak|tipografi kinetik|animasi data|linimasa animasi|software without an api|without an api|legacy (?:data|bridge|export|connector)|snapshot (?:adapter|connector|bridge)|read.only metrics|tanpa api|ekspor data lokal|konektor lama|jembatan data|facial rig|face rig|facial blend ?shapes?|facial morph targets?|expression sheet|3d puppet|editable 3d head|kepala 3d|rig wajah|lembar ekspresi|boneka 3d|sakuga|cinematic interaction|procedural vfx|reference fidelity|reference motion|motion dna|animasi referensi|website referensi|efek sinematik|command.line report|cli evidence|exit status|shell pipeline|build and test evidence|review all changes|review scope|untracked files|working.tree review|staged changes|merge.base|visual style contract|icon style|duotone icon|parametric svg|optical icon|gaya ikon|web components|custom elements|combobox|data grid|date picker|component theme|static site|eleventy|build awesome|data cascade|content collections|incremental build|theme migration|brand role|theme change|font fallback|migrasi tema|ganti tema|browser readiness|playwright|webapp testing|test local web|readiness contract|uji browser|icon preview|pratinjau ikon|project svg|original svg|svg icon|icon family|iconography|icon set|visual asset|aset visual|ikon svg|keluarga ikon|test.driven development|red.green.refactor|test.first|\btdd\b|uji sebelum implementasi|debug this|diagnos(?:e|is|ing).*bug|reproduce.*bug|reproduce.*failure|performance regression|bug sulit|documentation site|api reference|developer docs|quickstart|quick start|technical documentation|dokumentasi teknis|learning curriculum|lesson plan|teach me|spaced repetition|retrieval practice|learning path|rencana belajar|ajari saya|software factory|agent workflow orchestration|automated engineering workflow|orchestrasi workflow|ui[\/ -]?ux|generic[- ]looking ui|generic (?:ui|interface)|ai[- ]generated (?:ui|interface)|vibe[- ]coded (?:ui|interface)|interface (?:audit|redesign|polish)|ui (?:audit|redesign|polish)|audit ui|polish ui|antarmuka generik|audit antarmuka|webgl2?|webgpu|ripple tank|wave simulation|blender|sprite|tileset|pixel art|appium|android emulator|knowledge graph|document extraction|generative ui|streaming ui|local inference|quantization|vram|multi.agent|agent dashboard|skill admission|sdk integration|css layout|seo audit|browser compatibility|motion graphics|keyframe/i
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

// Compiled standalone reference cards; only original local methods, not research index content.
const referenceCards = [["seeded-art-studio","algorithmic art|generative art|seeded randomness|seni generatif|generative sketch","Make a visual rule from the brief before choosing an algorithm. Separate a reproducible seed from editable parameters; define parameter ranges, reset and export behavior. Evaluate several fixed seeds for compositional coherence and responsiveness, including reduced motion. Give the artifact its own visual identity; do not borrow example imagery."],["editorial-composition","landing page|editorial (?:website|design|layout)|portfolio website|website portfolio|halaman landing","Set the reading sequence before drawing components. Choose one dominant visual event and supporting rhythm based on real content; use a typographic hierarchy and deliberate whitespace. Compare first-screen comprehension, mobile reading order, and call-to-action accessibility. An image-led hero is optional, not a universal rule."],["workspace-density","dashboard|admin panel|management (?:center|panel)|workspace ui|panel admin","Design the workspace around frequent tasks, information density and stable navigation. Group data using alignment and meaningful separators instead of unnecessary containers. Keep actionable controls visible with clear focus and feedback; verify realistic long labels, empty data, failure and narrow viewport behavior."],["design-contract","design system|design tokens|design\\.md|sistem desain|visual identity|brand guidelines","Write a local product-specific design contract with semantic color roles, type scale, spacing relationships, components and state behavior. Distinguish invariant brand choices from adaptable layout rules. Verify implemented tokens and representative screens in both themes if supported. Use inspiration without cloning third-party brand assets."],["connector-contract","mcp server|mcp connector|build.*mcp|connector schema|model context protocol","Map representative authorized user tasks to narrow tools before defining the implementation. Specify schemas, errors, pagination and least-privilege boundaries, then test discovery and valid and invalid tool calls with synthetic fixtures. Confirm the actual SDK and transport support; never infer permissions from a tool name."],["interface-preservation","audit ui|ui[/ -]?ux audit|polish ui|generic ui|interface redesign|antarmuka generik|audit antarmuka|ui redesign","Record existing routes, controls, data flows and expected outcomes before visual revision. Rank actual friction by task impact, then change only the affected surfaces. Compare the same journeys with keyboard and touch, including failure recovery; record before and after evidence and explicitly list untested behavior."],["dcc-scene-transaction","blender|dcc connector|geometry nodes|3d model|render scene","Plan scene edits as recoverable stages with stable object identities. Inspect geometry, shading and transforms before committing changes; validate export in the target format. Check actual tool capabilities, checkpoints and rendered views rather than trusting a successful tool response alone."],["verified-correction-memory","verified correction|reusable workflow|agent memory|cross-agent memory|session handoff|koreksi terverifikasi","Keep a reviewed correction record with a reproducible failure, remedy, scope and revision. Separate project facts from proposed procedures and discard stale or unrelated matches. Store only authorized minimal facts and test retrieval across changed context before adopting a reusable workflow."],["evidence-extraction","web extraction|web scraping|structured extraction|extract.*csv|scraping web|ekstraksi web","For permitted data collection define a record key, typed fields, evidence anchors and a bounded stopping rule before choosing a connector. Validate missing fields, changed markup and duplicates with synthetic inputs. Respect access restrictions, stop on denial or rate limits, and record uncertain or unavailable records instead of inventing values."],["private-media-library","media library|video library|playback state|koleksi video|perpustakaan media","Separate licensed media, playback state and preferences. Specify profile isolation and consent for cross-device synchronization. Verify resume, offline failure, deletion and keyboard or touch navigation with authorized fixtures; do not assume access to third-party content or circumvent restrictions."],["historical-art-composition","masterpiece|old master|art history|historical art|fine art|chiaroscuro|renaissance art|baroque art|ukiyo.e|shan shui|sumi.e|karya agung|seni klasik|sejarah seni","Translate art history into an original visual thesis, not a collage of famous motifs. Select only relevant methods: Renaissance perspective and proportion for readable depth; chiaroscuro for focal hierarchy; tonal edges and reflected light for material form; Impressionist color relationships for atmospheric changes; geometric simplification for structure; Chinese handscroll pacing, ink-value layers and void-solid balance for spatial storytelling; Japanese screen composition, asymmetry and seasonal restraint for sequential rhythm. Sketch two materially distinct compositions when warranted, then compare silhouette, value grouping, scale, color, narrative and negative space. Transfer chosen principles to the actual medium: responsive reading order for web, camera and lighting for 3D, shot pacing for motion, or surface and brush treatment for illustration. Keep controls legible, preserve user constraints, use original or rights-cleared assets, and verify rendered work against the brief rather than claiming masterpiece status. Do not impose art direction on unrelated functional tasks."]]
export function referenceHint(draft: string, library = '') {
  if(typeof draft!=='string'||draft.length>12000)return ''
  const selected=referenceCards.filter(row=>typeof row[1]==='string' && new RegExp(row[1],'iu').test(draft)).slice(0,3)
  if(!selected.length)return ''
  return '\n\nADVISORY LOCAL REFERENCE CARDS — apply only relevant methods; preserve intent, safety and existing constraints.\n'+selected.map(row=>row[0]+': '+row[2]).join('\n\n')
}
