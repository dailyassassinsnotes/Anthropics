/* Original bounded motion plan renderer. Data only; no external artwork, scripts or network. */
export const effectKinds=Object.freeze(['smoke','debris','lightning','smear','shockwave'])
const bad=m=>{throw new TypeError(m)}
function fields(o,keys){if(!o||Object.getPrototypeOf(o)!==Object.prototype||Object.keys(o).some(k=>!keys.includes(k)))bad('Unexpected motion plan field')}
function n(v,min,max){if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)bad('Motion parameter outside bounds');return v}
const integer=(v,min,max)=>{n(v,min,max);if(!Number.isInteger(v))bad('Integer required');return v}
const fmt=v=>String(Math.round(v*100)/100)
const clamp=v=>Math.max(0,Math.min(1,v))
const ease=v=>1-(1-v)**3
const point=(x,y)=>fmt(x)+','+fmt(y)
function random(seed){let s=seed>>>0;return()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}}
export function validatePlan(o){
 fields(o,['schema','label','duration','seed','palette','layers'])
 if(o.schema!==1||typeof o.label!=='string'||!o.label.trim()||o.label.length>100||/[<>\u0000-\u001f]/.test(o.label))bad('Invalid motion label')
 const duration=integer(o.duration,200,3000),seed=integer(o.seed,0,4294967295)
 if(!Array.isArray(o.palette)||o.palette.length!==3||o.palette.some(x=>typeof x!=='string'||!/^#[0-9a-f]{6}$/i.test(x)))bad('Use three hex colors')
 if(!Array.isArray(o.layers)||o.layers.length<1||o.layers.length>8)bad('Supply 1–8 effect layers')
 let count=0
 const layers=o.layers.map(l=>{
  fields(l,['kind','start','end','x','y','count','size','speed','angle','spread','gravity'])
  if(!effectKinds.includes(l.kind))bad('Unsupported effect primitive')
  const start=integer(l.start,0,duration-1),end=integer(l.end,start+1,duration)
  const c=integer(l.count,1,24);count+=c
  return Object.freeze({kind:l.kind,start,end,x:n(l.x,0,320),y:n(l.y,0,180),count:c,size:n(l.size,1,36),speed:n(l.speed,0,180),angle:n(l.angle,-360,360),spread:n(l.spread,0,360),gravity:n(l.gravity,-180,180)})
 })
 if(count>96)bad('Combined particle budget exceeded')
 return Object.freeze({schema:1,label:o.label.trim(),duration,seed,palette:Object.freeze(o.palette.slice()),layers:Object.freeze(layers)})
}
function svgShape(tag,attrs){return '<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>'}
function layerFrame(l,u,seed,colors){
 const rng=random(seed),out=[],[ink,body,highlight]=colors
 const fade=clamp((1-u)*3),travel=ease(u)
 for(let i=0;i<l.count;i++){
  const a=(l.angle+(rng()-.5)*l.spread)*Math.PI/180,velocity=l.speed*(.45+.55*rng()),phase=rng()*Math.PI*2,s=l.size*(.4+.6*rng()),x=l.x+Math.cos(a)*velocity*travel,y=l.y+Math.sin(a)*velocity*travel+l.gravity*u*u/2
  const alpha=fmt(fade*Math.min(1,u*12))
  if(l.kind==='smoke'){
   const r=s*(.65+u*1.1),c=Math.cos(phase)*r*.2
   const d='M '+point(x-r,y)+' C '+point(x-r*1.2,y-r*.7)+' '+point(x+c-r*.6,y-r*1.25)+' '+point(x+c,y-r*.8)+' C '+point(x+r*.55,y-r*1.2)+' '+point(x+r*1.2,y-r*.3)+' '+point(x+r,y+r*.2)+' C '+point(x+r*.5,y+r*.9)+' '+point(x-r*.6,y+r*.8)+' '+point(x-r,y)+' Z'
   out.push(svgShape('path',{d,fill:body,stroke:ink,'stroke-width':1.2,opacity:alpha}))
   out.push(svgShape('path',{d:'M '+point(x-r*.5,y-r*.25)+' Q '+point(x,y-r*.8)+' '+point(x+r*.45,y-r*.4),fill:'none',stroke:highlight,'stroke-width':1.3,opacity:fmt(Number(alpha)*.65)}))
  }else if(l.kind==='debris'){
   // Three visible faces of a rotating orthographic cube approximation.
   const r=s*(1-.35*u),yaw=phase+u*4,pitch=.55+.3*Math.sin(phase+u*3)
   const vertices=[]
   for(const z of [-1,1])for(const yy of [-1,1])for(const xx of [-1,1]){
    const X=xx*Math.cos(yaw)-z*Math.sin(yaw),Z=xx*Math.sin(yaw)+z*Math.cos(yaw)
    vertices.push({x:x+X*r*.55,y:y+(yy*Math.cos(pitch)-Z*Math.sin(pitch))*r*.55,z:yy*Math.sin(pitch)+Z*Math.cos(pitch)})
   }
   const faces=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]]
   const visible=faces.map((f,j)=>({f,j,z:f.reduce((v,k)=>v+vertices[k].z,0)/4})).sort((a,b)=>a.z-b.z).slice(-3)
   for(const face of visible)out.push(svgShape('polygon',{points:face.f.map(k=>point(vertices[k].x,vertices[k].y)).join(' '),fill:colors[face.j%3],stroke:ink,'stroke-width':.8,opacity:alpha}))
  }else if(l.kind==='lightning'){
   const len=s*(1+u*.5),dx=Math.cos(a),dy=Math.sin(a),pts=[point(x,y)]
   for(let j=1;j<=5;j++){const d=j*len/5,jitter=(rng()-.5)*s*.55;pts.push(point(x+dx*d-dy*jitter,y+dy*d+dx*jitter))}
   out.push(svgShape('polyline',{points:pts.join(' '),fill:'none',stroke:ink,'stroke-width':3.2,'stroke-linejoin':'round',opacity:alpha}))
   out.push(svgShape('polyline',{points:pts.join(' '),fill:'none',stroke:highlight,'stroke-width':1.4,'stroke-linejoin':'round',opacity:alpha}))
  }else if(l.kind==='smear'){
   const dx=Math.cos(a),dy=Math.sin(a),r=s*(1-.5*u),tail=r*(2+u*2)
   const d='M '+point(x-dx*tail,y-dy*tail)+' Q '+point(x-dy*r*.5,y+dx*r*.5)+' '+point(x+dx*r,y+dy*r)+' Q '+point(x+dy*r*.5,y-dx*r*.5)+' '+point(x-dx*tail,y-dy*tail)+' Z'
   out.push(svgShape('path',{d,fill:i%2?highlight:body,stroke:ink,'stroke-width':.6,opacity:alpha}))
  }else{
   const r=s+velocity*travel
   out.push(svgShape('ellipse',{cx:fmt(l.x),cy:fmt(l.y),rx:fmt(r),ry:fmt(r*.48),fill:'none',stroke:i%2?highlight:ink,'stroke-width':fmt(1.8*(1-u)+.2),opacity:alpha}))
  }
 }
 return out.join('')
}
export function renderFrame(input,time,{reducedMotion=false}={}){
 const p=validatePlan(input),t=n(time,0,p.duration)
 if(typeof reducedMotion!=='boolean')bad('Invalid motion preference')
 const content=reducedMotion?'':p.layers.map((l,i)=>t<=l.start||t>=l.end?'':layerFrame(l,(t-l.start)/(l.end-l.start),(p.seed+Math.imul(i+1,2654435761))>>>0,p.palette)).join('')
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" width="320" height="180" aria-hidden="true"><g>'+content+'</g><rect x="112" y="71" width="96" height="38" rx="5" fill="'+p.palette[0]+'" stroke="'+p.palette[2]+'" stroke-width="1.5"/><path d="M152 90l6 6 11-12" fill="none" stroke="'+p.palette[2]+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
}
export function createCinematicSelection(){
 let revision=0,candidates=[],selected=null,approved=null
 return Object.freeze({
  stage(plans){
   if(!Array.isArray(plans)||plans.length<2||plans.length>6)bad('Supply 2–6 independent plans')
   const valid=plans.map(validatePlan)
   // Reject variants that only change label, palette or seed.
   const signature=p=>JSON.stringify([p.duration,p.layers])
   if(new Set(valid.map(signature)).size!==valid.length)bad('Candidates must differ in timing or geometry, not just colors or seeds')
   revision++;selected=approved=null
   candidates=Object.freeze(valid.map((plan,i)=>Object.freeze({id:revision+':'+i,plan})))
   return candidates
  },
  select(id){const c=candidates.find(x=>x.id===id);if(!c)bad('Unknown candidate revision');selected=c;approved=null;return c},
  approve(id){if(!selected||selected.id!==id)bad('Select exact revision first');approved=selected;return approved},
  export(){if(!approved||approved!==selected)bad('Approval required');return JSON.stringify({schema:1,scope:'plan-export-only',candidate:approved},null,2)},
  clear(){candidates=[];selected=approved=null}
 })
}
const layer=(kind,start,end,count,size,speed,angle,spread,gravity)=>({kind,start,end,x:160,y:90,count,size,speed,angle,spread,gravity})
export const examplePlans=Object.freeze([
 validatePlan({schema:1,label:'Directional impact study',duration:900,seed:123,palette:['#293342','#c0cfdf','#f5d3a5'],layers:[layer('smear',40,260,10,11,100,0,70,0),layer('lightning',100,380,5,28,75,0,130,0),layer('debris',110,800,12,18,135,-90,260,125),layer('smoke',180,900,9,24,65,180,200,-35)]}),
 validatePlan({schema:1,label:'Compressed rebound study',duration:1100,seed:321,palette:['#263f44','#96b8b5','#f0e8cd'],layers:[layer('smear',50,200,8,14,65,-90,45,0),layer('shockwave',190,650,3,22,95,0,0,0),layer('smoke',220,1100,14,20,75,-90,140,-60),layer('debris',260,980,8,13,85,-90,120,140)]})
])
