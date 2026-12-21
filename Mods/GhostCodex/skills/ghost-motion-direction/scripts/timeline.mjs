// Original fixed-frame vector compositor. Scene data is never evaluated or loaded as markup.
const invalid=message=>{throw new TypeError(message)}
function checkFields(o,keys) {
  if (!o || Object.getPrototypeOf(o)!==Object.prototype || Object.keys(o).some(k=>!keys.includes(k)))
    invalid('Unexpected scene field.')
}
function number(value,min,max) {
  if (!Number.isFinite(value) || value<min || value>max) invalid('Parameter outside bounds.')
  return value
}
function integer(value,min,max) {
  if (!Number.isInteger(value)) invalid('Integer required.')
  return number(value,min,max)
}
function array(items,max) {
  if (!Array.isArray(items) || !items.length || items.length>max) invalid('Invalid item count.')
  return Array.from(items)
}
function label(value) {
  if (typeof value!=='string' || !value.trim() || value.length>48 || /[<>\p{Cc}\p{Cf}\p{Cs}]/u.test(value))
    invalid('Expected a short plain caption.')
  return value
}
const fmt=x=>String(Math.round(x*1000)/1000)
const xml=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;')
const easing = {
  linear:t=>t, hold:t=>t<1?0:1, soft:t=>t*t*(3-2*t), land:t=>1-(1-t)**4
}
const ranges={x:[-1800,2400],y:[-1200,1500],scale:[.01,6],turn:[-720,720],alpha:[0,1],reveal:[0,1]}
const defaults={x:0,y:0,scale:1,turn:0,alpha:1,reveal:1}
const kinds=['matte','caption','counter','rule','sun','ridges','ripples','fan','columns','orbit','fold','crystal','plume','isobars']

function track(keys,span,limits) {
  let previous=-1
  return array(keys,48).map(key=>{
    if (!Array.isArray(key) || key.length!==3 || typeof key[2]!=='string' || !Object.hasOwn(easing,key[2]))
      invalid('Expected [frame, value, easing].')
    previous=integer(key[0],previous+1,span-1)
    return [previous,number(key[1],...limits),key[2]]
  })
}
function sample(keys,f) {
  let [a,v]=keys[0]
  if (f<=a) return v
  for (let i=1;i<keys.length;i++) {
    const [b,w,curve]=keys[i]
    if (f<=b) return v+(w-v)*easing[curve]((f-a)/(b-a))
    a=b
    v=w
  }
  return v
}

export function compileScene(input) {
  checkFields(input,['schema','title','fps','frames','poster','background','layers','tones'])
  if (input.schema!==1 || ![24,25,30,60].includes(input.fps)) invalid('Check schema and frame rate.')
  const fps=input.fps, frames=integer(input.frames,2,Math.min(fps*30,900))
  const poster=integer(input.poster,0,frames-1), title=label(input.title)
  const paint=s=>{
    if (typeof s!=='string' || !/^#[0-9a-f]{6}$/i.test(s)) invalid('Expected hex colour.')
    return s
  }
  const background=paint(input.background)
  if (!Array.isArray(input.tones) || input.tones.length>24) invalid('Expected up to 24 tones.')
  const cues=Array.from(input.tones,t=>{
    checkFields(t,['frame','hz','duration'])
    const frame=integer(t.frame,0,frames-1)
    return {frame,hz:integer(t.hz,80,1200),duration:integer(t.duration,1,Math.min(frames-frame,fps))}
  })
  const layers=array(input.layers,96).map((l,i)=>{
    try {
      checkFields(l,['kind','in','out','color','size','text','value','tracks'])
      if (!kinds.includes(l.kind)) invalid('Unknown shape.')
      const start=integer(l.in,0,frames-1),end=integer(l.out,start+1,frames)
      const layer={kind:l.kind,start,end,color:paint(l.color),size:number(l.size,1,1500),tracks:{}}
      if (l.kind==='caption') layer.text=label(l.text)
      else if ('text' in l) invalid('Text requires caption.')
      if (l.kind==='counter') layer.value=integer(l.value,-999999999,999999999)
      else if ('value' in l) invalid('Value requires counter.')
      checkFields(l.tracks,Object.keys(ranges))
      for (const [k,keys] of Object.entries(l.tracks)) layer.tracks[k]=track(keys,end-start,ranges[k])
      return layer
    } catch (e) { invalid('Layer '+(i+1)+': '+e.message) }
  })
  function frame(index,reduced=false) {
    const f=reduced?poster:integer(index,0,frames-1)
    const visible=layers.filter(l=>l.start<=f && f<l.end).map(l=>{
      const v={...defaults}
      for(const [k,keys] of Object.entries(l.tracks)) v[k]=sample(keys,f-l.start)
      return '<g fill="'+l.color+'" color="'+l.color+'" opacity="'+fmt(v.alpha)+'" transform="translate('+
        fmt(v.x)+' '+fmt(v.y)+') rotate('+fmt(v.turn)+') scale('+fmt(v.scale)+')">'+primitive(l,v.reveal)+'</g>'
    })
    return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675" role="img" aria-label="'+
      xml(title)+'"><rect width="1200" height="675" fill="'+background+'"/>'+visible.join('')+'</svg>'
  }
  return Object.freeze({title,frames,fps,poster,frame,cues:Object.freeze(cues.map(Object.freeze))})
}

// Perspective projection of a bipyramid. Rotate in 3D, cull back faces and
// shade from an upper-left key light. The camera sits at z = 4 in model units.
function crystal(s,t) {
  const tau=2*Math.PI, spin=t*tau, tilt=.38*Math.sin(spin)
  const point=(x,y,z)=>[x,y*Math.cos(tilt)-z*Math.sin(tilt),y*Math.sin(tilt)+z*Math.cos(tilt)]
  const ring=Array.from({length:7},(_,i)=>point(.76*Math.cos(spin+tau*i/7),0,.76*Math.sin(spin+tau*i/7)))
  const project=([x,y,z])=>fmt(s*x*4/(4-z))+' '+fmt(s*y*4/(4-z))
  const faces=[]
  for(const sign of [-1,1]) for(let i=0;i<ring.length;i++) {
    const a=point(0,sign,0), b=ring[i], c=ring[(i+1)%ring.length]
    const u=b.map((n,j)=>n-a[j]),v=c.map((n,j)=>n-a[j])
    const nx=-sign*(u[1]*v[2]-u[2]*v[1]),ny=-sign*(u[2]*v[0]-u[0]*v[2]),nz=-sign*(u[0]*v[1]-u[1]*v[0])
    if(nz*(4-a[2])-ny*a[1]<=0) continue
    const light=.26+.74*Math.max(0,(-nx*.48-ny*.64+nz*.6)/Math.hypot(nx,ny,nz))
    faces.push('<path opacity="'+fmt(light)+'" d="M'+[a,b,c].map(project).join('L')+'Z"/>')
  }
  return faces.join('')
}

function primitive(layer,r) {
  const {kind,size:s}=layer
  const many=(count,draw)=>Array.from({length:count},(_,i)=>draw(i)).join('')
  switch (kind) {
    case 'crystal': return crystal(s,r)
    case 'plume': return many(46,i=>{
      // A small ballistic fountain. Offset ages keep particles in different phases.
      const t=(i*.618034+r)%1,x=s*t*Math.sin(i*2.4)*.96,y=s*(.8-6.5*t*(1-t))
      return '<circle opacity="'+fmt(Math.sin(Math.PI*t))+'" cx="'+fmt(x)+'" cy="'+fmt(y)+
        '" r="'+fmt(2+i%7)+'"/>'
    })
    case 'isobars': return many(13,i=>{
      const f=s*(i+2)/15
      const path=many(48,j=>{
        const a=j*Math.PI/24, d=f*(.78+.11*Math.cos(3*a+6*r)+.08*Math.sin(5*a-i*.22))
        return (j?'L':'M')+fmt(d*Math.cos(a))+' '+fmt(d*Math.sin(a))
      })
      return '<path fill="none" stroke="currentColor" stroke-width="2.5" d="'+path+'Z"/>'
    })
    case 'matte': return '<rect width="1200" height="675"/>'
    case 'caption':
    case 'counter': {
      const value=kind==='caption'?layer.text:String(Math.round(layer.value*r))
      const size=Math.min(s,585/Math.max(1,Array.from(value).length*.74))
      return '<text font-family="DejaVu Sans, sans-serif" font-size="'+fmt(size)+'" font-weight="'+
        (kind==='caption'?'400':'700')+'">'+xml(value)+'</text>'
    }
    case 'rule': return '<rect width="'+fmt(s*r)+'" height="3"/>'
    case 'sun': return '<circle r="'+fmt(s*r)+'"/>'
    case 'ridges':
      return '<path d="M-200 290 Q60 155 172 206 T484 116 Q543 82 630 112 C767 164 856 -84 1030 15 S1240 60 1460 -8 V950 H-200Z"/>'
    case 'ripples': return many(14,i=>'<ellipse fill="none" stroke="currentColor" stroke-width="2" rx="'+
      fmt((s-3)*r*(i+1)/14+3)+'" ry="'+fmt(s*.34*(i+1)/14)+'" transform="rotate('+fmt(i*4)+')"/>')
    case 'fan': return many(21,i=>'<path d="M0 0 L'+fmt(s*r)+' -6 L'+fmt(s*r)+' 5 Z" transform="rotate('+fmt(i*7.8-90)+')"/>')
    case 'columns': return many(15,i=>'<rect x="'+i*28+'" y="'+fmt(-s*r*(.3+.7*Math.sin(i*.28)**2))+
      '" width="16" height="'+fmt(s*r*(.3+.7*Math.sin(i*.28)**2))+'"/>')
    case 'orbit': return many(27,i=>{
      const a=(i/27)*Math.PI*2
      return '<circle cx="'+fmt(s*r*Math.cos(a))+'" cy="'+fmt(s*r*Math.sin(a))+'" r="'+fmt(3+i*.48)+'"/>'
    })
    case 'fold': return many(8,i=>'<path opacity="'+fmt(.24+i*.085)+'" d="M0 0 L'+fmt(s*r)+' -120 L'+
      fmt(.74*s*r)+' 36 Z" transform="rotate('+i*45+')"/>')
  }
}

export const compositions=[
  ['Mist','ridges','#f2efdf','#162f31','#bc4229','#779489','Layered depth','Wide titles'],
  ['Echo','ripples','#142c3b','#f6efd9','#ff986b','#71cfc6','Fine contours','Large screens'],
  ['Arc','fan','#ebe1cb','#362334','#b73528','#936348','Radial contrast','Short captions'],
  ['Pulse','columns','#172a28','#ffefcf','#d4e867','#6caca1','Stepped rhythm','Editorial counts'],
  ['Orbit','orbit','#201f37','#faf0dc','#ffad72','#91abef','Circular motion','Sparse figures'],
  ['Fold','fold','#ecebdf','#132c4c','#c6402b','#52728c','Cut paper','Bold titles']
]

// A generator, separate from the renderer. User-visible metric values never use visual interpolation.
export function storyboard(items,variant=0,heading='FIELD NOTES',fps=30) {
  const [name,shape,bg,ink,accent,wash]=compositions[integer(variant,0,5)]
  label(heading)
  if (!Array.isArray(items)||!items.length||items.length>6) invalid('Choose 1–6 metrics.')
  if (![24,25,30,60].includes(fps)) invalid('Unknown frame rate.')
  const span=fps*2,frames=span*items.length,layers=[],tones=[]
  const fixed=v=>[[0,v,'linear']]
  const animate=(a,b,t,curve='land')=>[[0,a,'linear'],[t,b,curve]]
  const layer=(kind,color,size,x,y,tracks={},extra={})=>layers.push({
    kind,color,size,in:0,out:frames,tracks:{x:fixed(x),y:fixed(y),...tracks},...extra})
  layer('sun',accent,shape==='ridges'?123:63,888,250,{y:animate(388,240,frames-1,'soft')})
  if (shape==='ridges') {
    for(let j=0;j<3;j++) layer('ridges',j===2?ink:wash,1,0,297+j*80,{
      alpha:fixed([.4,.68,1][j]),x:animate(-100+j*24,72-j*49,frames-1,'soft')})
  } else {
    layer(shape,wash,[0,245,230,274,205,192][variant],shape==='columns'?685:892,shape==='columns'?500:320,{
      reveal:animate(.35,1,fps),turn:animate(shape==='columns'?0:-18,shape==='columns'?0:27,frames-1,'soft')})
  }
  layer('caption',ink,23,76,87,{}, {text:heading})
  layer('rule',ink,490,76,118,{reveal:animate(.06,1,Math.round(fps*.6))})
  layer('caption',ink,18,1065,87,{}, {text:name.toUpperCase()})
  for (let i=0;i<items.length;i++) {
    const item=items[i],start=i*span,end=start+span
    const fade=[[0,i===0?1:0,'linear'],[6,1,'soft'],[span-7,1,'linear'],[span-1,i+1===items.length?1:0,'soft']]
    const slot={in:start,out:end}
    layer('caption',ink,43,76,222,{alpha:fade,y:animate(247,222,Math.round(fps*.55))},{...slot,text:label(item.label)})
    layer('counter',ink,150,66,391,{alpha:fade,x:animate(39,66,Math.round(fps*.65))},
      {...slot,value:integer(item.value,-999999999,999999999)})
    layer('rule',accent,175,77,437,{alpha:fade,reveal:animate(.08,1,fps)},slot)
    layer('caption',ink,20,278,445,{alpha:fade},{...slot,text:'0'+(i+1)+'  /  0'+items.length})
    tones.push({frame:start,hz:[330,440,494,660,554,392][i],duration:Math.floor(fps*.48)})
  }
  return {schema:1,title:heading,fps,frames,poster:fps,background:bg,layers,tones}
}

export const studyCompositions=[
  ['Contour','isobars','Nested contours','Large displays • fine lines'],
  ['Rain','plume','Ballistic particles','Short bursts • inspect motion'],
  ['Facet','crystal','Lit rotating solid','Product studies • simulated light'],
  ['Tide','ripples','Overlapping ellipses','Editorial pauses • fine lines'],
  ['Sweep','fan','Asymmetric rays','Opening titles • strong direction'],
  ['Paper','fold','Translucent planes','Layer studies • check overlap']
]

// Take only numeric estimates and validated colour roles. External reports
// cannot supply captions, markup, tracks, layer kinds or file locations.
export function studyboard(items,variant,heading,fps,report) {
  if(report?.schema!==1) invalid('Unknown study version.')
  const {background,ink,wash,accent}=report.design
  const {edgeCenter,motion,quietFraction}=report.estimated
  const [cx,cy]=edgeCenter===null?[.5,.5]:edgeCenter
  const x=914+60*(number(cx,0,1)-.5),y=362+72*(number(cy,0,1)-.5)
  const dx=motion===null?0:5*number(motion.dx,-6,6)
  const dy=motion===null?0:6*number(motion.dy,-4,4)
  const size=Math.round(208-50*number(quietFraction,0,1))
  const [name,kind]=studyCompositions[integer(variant,0,5)]
  const scene=storyboard(items,variant,heading,fps),end=scene.frames-1
  scene.background=background
  const text=scene.layers.filter(l=>['caption','counter','rule'].includes(l.kind))
  text[2].text=name.toUpperCase()
  for(const l of text) l.color=l.kind==='rule'?accent:ink
  const track=(from,to)=>[[0,from,'linear'],[end,to,'soft']]
  const art=(kind,color,size,x,y,tracks)=>({kind,color,size,in:0,out:scene.frames,
    tracks:{x:track(x-dx,x+dx),y:track(y-dy,y+dy),...tracks}})
  const dynamic=['isobars','plume','crystal'].includes(kind)
  const direction=dx<0?-1:1
  scene.layers=[
    art('sun',wash,Math.round(size*.58),x+78,y-66,{alpha:[[0,.22,'linear']]}),
    art(kind,accent,size,x,y,{
      reveal:dynamic?[[0,direction>0?0:1,'linear'],[end,direction>0?1:0,'linear']]:track(.45,1),
      turn:dynamic?[[0,0,'linear']]:track(-16*direction,26*direction)}),
    ...text]
  compileScene(scene)
  return scene
}

// Standalone studies exclude every label, metric and audio cue. A single integer
// controls layout variations. Materialize tracks once so seeking never mutates them.
export function artboard(variant,fps,report,seed=1) {
  const [name,kind]=studyCompositions[integer(variant,0,5)]
  integer(seed,1,999999)
  if(![24,25,30,60].includes(fps)) invalid('Unknown frame rate.')
  if(report!=null && report.schema!==1) invalid('Unknown study version.')
  const [,,base,ink,seal,tint]=compositions[variant]
  const {background,accent,wash}=report==null?{background:base,accent:seal,wash:tint}:report.design
  const {edgeCenter,quietFraction,motion}=report==null?{edgeCenter:null,quietFraction:.55,motion:null}:report.estimated
  // Fractional rotations at distinct irrational steps avoid global pseudo-random state.
  const fraction=k=>(seed*Math.sqrt(k)+variant*.31)%1
  const [cx,cy]=edgeCenter===null?[fraction(2),fraction(3)]:edgeCenter
  const x=600+300*(number(cx,0,1)-.5)+100*(fraction(5)-.5)
  const y=337+32*(number(cy,0,1)-.5)
  const radius=(kind==='fold'?222:258)-40*number(quietFraction,0,1)
  const dx=motion===null?0:8*number(motion.dx,-6,6)
  const dy=motion===null?0:6*number(motion.dy,-4,4)
  const frames=fps*2,end=frames-1,layers=[]
  const keys=(a,b=a,curve='soft')=>[[0,a,'linear'],[end,b,curve]]
  const direction=x>600?-1:1
  function shape(kind,color,size,left,top,alpha,turn,reveal) {
    layers.push({kind,color,size,in:0,out:frames,
      tracks:{x:keys(left-dx,left+dx),y:keys(top-dy,top+dy),alpha:keys(alpha),turn,reveal}})
  }
  const tilt=(fraction(7)-.5)*36
  const orbit=keys(tilt-12,tilt+12)
  const unit=keys(0,1,'linear')
  const satellite=x+direction*(235+fraction(11)*110)
  const high=125+fraction(13)*100
  const outline=report==null?ink:report.design.ink
  if(kind==='plume') {
    shape('sun',wash,126,satellite,high+70,.25,keys(0),keys(1))
    shape('ripples',outline,200,x,500,.32,keys(-18),keys(.64,1))
    for(let i=0;i<3;i++) shape('plume',i===1?outline:accent,radius-i*25,x+(i-1)*72,320+i*24,.9,
      keys((i-1)*15+tilt*.35),unit)
  } else if(kind==='crystal') {
    shape('sun',wash,radius*.88,x+direction*105,y-42,.3,keys(0),keys(1))
    shape('orbit',outline,radius+19,x,y,.45,keys(tilt,tilt+45),keys(1))
    shape('crystal',accent,radius,x,y,1,keys(tilt),unit)
  } else {
    shape('sun',accent,45+fraction(17)*70,satellite,high,.94,keys(0),keys(1))
    const echo=kind==='fan'?'fold':kind==='fold'?'fan':kind
    shape(echo,wash,radius*.7,satellite-direction*95,420,.42,keys(15-tilt,-20-tilt),keys(.95,.5))
    shape(kind,outline,radius,x,y,.96,orbit,kind==='isobars'?unit:keys(.56,1))
    if(kind==='ripples') shape(kind,accent,radius*.85,x-55,y+24,.8,keys(-26,12),keys(.92,.55))
  }
  const scene={schema:1,title:name+' / '+seed,fps,frames,poster:fps,background,layers,tones:[]}
  compileScene(scene)
  return scene
}

// Join complete editable shots on one clock. Each background covers the previous shot.
export function sequence(shots) {
  const parts=array(shots,6)
  const layers=[],tones=[]
  let frames=0
  for (const shot of parts) {
    const clip=compileScene(shot)
    if (clip.fps!==parts[0].fps) invalid('Use one frame rate across shots.')
    const end=frames+clip.frames
    layers.push({kind:'matte',in:frames,out:end,size:1,color:shot.background,tracks:{}})
    for (const layer of shot.layers) layers.push({...structuredClone(layer),in:layer.in+frames,out:layer.out+frames})
    for (const cue of clip.cues) tones.push({...cue,frame:cue.frame+frames})
    frames=end
  }
  const result={schema:1,title:parts[0].title,fps:parts[0].fps,frames,poster:parts[0].poster,
    background:parts[0].background,layers,tones}
  compileScene(result)
  return result
}

export function contactSheet(scene) {
  const count=Math.min(scene.frames,6)
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="450" viewBox="0 0 3600 1350">'+
    Array.from({length:count},(_,i)=>'<g transform="translate('+(1200*(i%3))+' '+675*Math.floor(i/3)+')">'+
      scene.frame(Math.round((scene.frames-1)*i/(count-1)))+'</g>').join('')+'</svg>'
}
