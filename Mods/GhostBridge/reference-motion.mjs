/* Independent evidence analysis. No network, source execution, or project writes. */
export const modes=Object.freeze(['fidelity','adaptation','enhancement','synthesis','original'])
const fail=m=>{throw new TypeError(m)}
function record(o,allowed){
 if(!o||typeof o!=='object'||Array.isArray(o)||Object.getPrototypeOf(o)!==Object.prototype||Object.keys(o).some(k=>!allowed.includes(k)))fail('Invalid evidence fields')
}
function number(n,min,max){if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max)fail('Invalid measurement');return n}
const round=n=>Math.round(n*1000)/1000
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function validateTrace(o){
 record(o,['schema','trigger','viewport','reducedMotion','samples','clock'])
 if(o.schema!==1||!['click','hover','focus','press','release','scroll','touch','drag'].includes(o.trigger)||!['real-time','controlled','imported'].includes(o.clock)||typeof o.reducedMotion!=='boolean')fail('Invalid observation metadata')
 record(o.viewport,['width','height','dpr'])
 const viewport={width:number(o.viewport.width,1,8192),height:number(o.viewport.height,1,8192),dpr:number(o.viewport.dpr,.25,8)}
 if(!Array.isArray(o.samples)||o.samples.length<3||o.samples.length>600)fail('Supply 3–600 samples')
 let previous=-1
 const samples=o.samples.map(s=>{
  record(s,['t','x','y','width','height','opacity'])
  const t=number(s.t,0,30000)
  if(t<=previous)fail('Timestamps must increase strictly')
  previous=t
  return {t,x:number(s.x,-32768,32768),y:number(s.y,-32768,32768),width:number(s.width,0,32768),height:number(s.height,0,32768),opacity:number(s.opacity,0,1)}
 })
 if(samples[0].t!==0)fail('First sample must be the pre-trigger baseline at t=0')
 return {schema:1,trigger:o.trigger,viewport,reducedMotion:o.reducedMotion,clock:o.clock,samples}
}
export function analyzeTrace(input){
 const t=validateTrace(input),s=t.samples,base=s[0],last=s.at(-1)
 let peak=base,peakVelocity=0,firstMovement=null,maxGap=0
 for(let i=1;i<s.length;i++){
  const a=s[i],b=s[i-1],dt=a.t-b.t
  maxGap=Math.max(maxGap,dt)
  if(distance(a,base)>distance(peak,base))peak=a
  peakVelocity=Math.max(peakVelocity,distance(a,b)/dt*1000)
  if(firstMovement===null&&(distance(a,base)>.5||Math.abs(a.width-base.width)>.5||Math.abs(a.height-base.height)>.5||Math.abs(a.opacity-base.opacity)>.01))firstMovement=a.t
 }
 // Settling is a sampled final-window observation, not an inferred spring parameter.
 let settle=null
 if(firstMovement!==null&&last.t>=100){
  for(let i=1;i<s.length;i++){
   if(last.t-s[i].t<100)break
   if(s[i].t>=firstMovement&&s.slice(i).every(a=>distance(a,last)<=.5&&Math.abs(a.width-last.width)<=.5&&Math.abs(a.height-last.height)<=.5&&Math.abs(a.opacity-last.opacity)<=.01)){settle=s[i].t;break}
  }
 }
 return {schema:1,trigger:t.trigger,viewport:t.viewport,clock:t.clock,reducedMotion:t.reducedMotion,measurementStatus:'derived-from-supplied-samples-not-independently-verified',sampleCount:s.length,windowMs:last.t,maxSampleGapMs:round(maxGap),firstObservedMovementMs:firstMovement,peakTranslationPx:round(distance(peak,base)),peakTranslationTimeMs:peak.t,peakSampledSpeedPxPerSecond:round(peakVelocity),settledBySampleMs:settle,finalOffsetPx:round(distance(last,base)),widthRangePx:[round(Math.min(...s.map(a=>a.width))),round(Math.max(...s.map(a=>a.width)))],heightRangePx:[round(Math.min(...s.map(a=>a.height))),round(Math.max(...s.map(a=>a.height)))],opacityRange:[Math.min(...s.map(a=>a.opacity)),Math.max(...s.map(a=>a.opacity))],limitations:['Sampled bounding boxes and opacity only; no pixel, effect-layer, rotation, physics or shader inference.','First movement and peak speed depend on sample spacing; settling requires a stable observed final window.']}
}
function at(s,t){
 let i=1;while(i<s.length-1&&s[i].t<t)i++
 const a=s[i-1],b=s[i],q=(t-a.t)/(b.t-a.t)
 return {x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q,width:a.width+(b.width-a.width)*q,height:a.height+(b.height-a.height)*q,opacity:a.opacity+(b.opacity-a.opacity)*q}
}
export function compareTraces(reference,candidate){
 const a=validateTrace(reference),b=validateTrace(candidate)
 if(a.trigger!==b.trigger||a.reducedMotion!==b.reducedMotion||a.clock!==b.clock||Object.keys(a.viewport).some(k=>a.viewport[k]!==b.viewport[k]))fail('Match trigger, viewport, DPR, clock and reduced-motion condition first')
 const end=Math.min(a.samples.at(-1).t,b.samples.at(-1).t)
 if(end<=0)fail('No common temporal window')
 const aa=a.samples[0],bb=b.samples[0],steps=60
 let motion=0,size=0,opacity=0
 for(let i=0;i<=steps;i++){
  const t=end*i/steps,x=at(a.samples,t),y=at(b.samples,t)
  motion+=((x.x-aa.x)-(y.x-bb.x))**2+((x.y-aa.y)-(y.y-bb.y))**2
  size+=((x.width-aa.width)-(y.width-bb.width))**2+((x.height-aa.height)-(y.height-bb.height))**2
  opacity+=(x.opacity-y.opacity)**2
 }
 const am=analyzeTrace(a),bm=analyzeTrace(b)
 return {commonWindowMs:end,observationWindowDifferenceMs:round(bm.windowMs-am.windowMs),relativeTranslationRmsePx:round(Math.sqrt(motion/(steps+1))),relativeSizeRmsePx:round(Math.sqrt(size/(steps+1))),opacityRmse:round(Math.sqrt(opacity/(steps+1))),peakTranslationDifferencePx:round(bm.peakTranslationPx-am.peakTranslationPx),peakTimeDifferenceMs:round(bm.peakTranslationTimeMs-am.peakTranslationTimeMs),settlingDifferenceMs:am.settledBySampleMs===null||bm.settledBySampleMs===null?null:round(bm.settledBySampleMs-am.settledBySampleMs),limitations:['Interpolation over shared sampled window; not a visual similarity score.','Does not establish artistic quality, functional parity or reference fidelity.']}
}
export function buildMotionContract(mode,reference,candidate){
 if(!modes.includes(mode))fail('Unknown reference interpretation mode')
 const metrics=analyzeTrace(reference)
 return {schema:1,mode,reference:metrics,comparison:candidate?compareTraces(reference,candidate):null,approval:'required-before-target-project-write',unverified:['Source identity and authorization','Visual composition and VFX layers','Actual target application','Human visual review']}
}
