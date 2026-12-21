// Original local measurements. A normalized sample grid, never paths or media in the report.
export const width=64, height=40, maxSamples=24
const pixels=width*height
const linear=Array.from({length:256},(_,i)=>i<=10?i/3294.6:((i/255+.055)/1.055)**2.4)
const luminance=([r,g,b])=>.2126*linear[r]+.7152*linear[g]+.0722*linear[b]
const hex=rgb=>'#'+rgb.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('')
const ratio=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05)
const round=x=>Math.round(x*1000)/1000
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))

function measure(data,palette) {
  if(!(data instanceof Uint8Array || data instanceof Uint8ClampedArray) || data.length!==pixels*4)
    throw Error('Expected a 64 × 40 RGBA sample.')
  const luma=new Float32Array(pixels), bins=new Float32Array(16)
  let area=0
  for(let j=0;j<pixels;j++) {
    const [r,g,b,a]=data.subarray(4*j,4*j+4)
    if(a<32) continue
    const weight=a/255, key=(r>>5)*64+(g>>5)*8+(b>>5)
    const bin=palette.get(key)??[0,0,0,0]
    bin[0]+=r*weight
    bin[1]+=g*weight
    bin[2]+=b*weight
    bin[3]+=weight
    palette.set(key,bin)
    area+=weight
    luma[j]=luminance([r,g,b])*weight
    bins[Math.min(15,Math.floor(16*luma[j]))]++
  }
  if(area<pixels*.01) throw Error('Insufficient visible content.')
  let mass=0,mx=0,my=0,quiet=0
  const edge=new Float32Array(pixels)
  for(let y=1;y<height-1;y++) for(let x=1;x<width-1;x++) {
    const i=x+y*width
    const w=Math.hypot(luma[i+1]-luma[i-1],luma[i+width]-luma[i-width])
    edge[i]=w
    if(w<.045) {quiet++;continue}
    mass+=w
    mx+=w*x/(width-1)
    my+=w*y/(height-1)
  }
  return {bins,edge,mass,mx,my,quiet:quiet/((width-2)*(height-2))}
}

// Search for one coherent translation. Mask the borders and reject ambiguous, flat
// or discontinuous pairs. Independent subjects and camera motion are not separable.
function shift(a,b) {
  const delta=a.bins.reduce((v,n,k)=>v+Math.abs(n-b.bins[k]),0)/(2*pixels)
  if(delta>.55) return 'discontinuity'
  if(Math.min(a.mass,b.mass)<1) return 'unknown'
  const scores=[]
  for(let dy=-4;dy<=4;dy++) for(let dx=-6;dx<=6;dx++) {
    let weight=0,loss=0
    for(let y=5;y<height-5;y++) for(let x=7;x<width-7;x++) {
      const i=y*width+x,p=a.edge[i],q=b.edge[i+dy*width+dx]
      weight+=p+q
      loss+=Math.abs(p-q)
    }
    scores.push({dx,dy,error:weight<2?1:loss/weight})
  }
  scores.sort((a,b)=>a.error-b.error)
  const best=scores[0]
  if(best.error>.42 || scores[1].error-best.error<.035) return 'unknown'
  return best
}

function roles(bins) {
  const ranked=[...bins.values()].sort((a,b)=>b[3]-a[3]).map(row=>row.slice(0,3).map(n=>Math.round(n/row[3])))
  const background=ranked[0], base=luminance(background)
  const contrast=c=>ratio(luminance(c),base)
  const fallback=base>.179?[0,0,0]:[255,255,255]
  const ink=ranked.find(c=>contrast(c)>=7)??fallback
  const accent=ranked.find(c=>contrast(c)>=3 && distance(c,ink)>64)??ink
  const wash=ranked.find(c=>contrast(c)>=1.6 && distance(c,accent)>48)??accent
  return {background:hex(background),ink:hex(ink),accent:hex(accent),wash:hex(wash),textContrast:round(contrast(ink))}
}

export function study(frames) {
  if(!Array.isArray(frames) || !frames.length || frames.length>maxSamples) throw Error('Choose 1–24 samples.')
  const palette=new Map(), shifts=[], discontinuities=[]
  let mass=0,mx=0,my=0,quiet=0,previous
  for(const [index,data] of frames.entries()) {
    const current=measure(data,palette)
    mass+=current.mass
    mx+=current.mx
    my+=current.my
    quiet+=current.quiet
    if(previous) {
      const result=shift(previous,current)
      if(result==='discontinuity') discontinuities.push(index)
      else if(result!=='unknown') shifts.push(result)
    }
    previous=current
  }
  const median=k=>shifts.map(s=>s[k]).sort((a,b)=>a-b)[Math.floor(shifts.length/2)]
  const dx=median('dx'),dy=median('dy')
  const consistent=shifts.filter(s=>Math.hypot(s.dx-dx,s.dy-dy)<=1).length
  const motion=consistent>0 && consistent>(frames.length-1)*.5
    ? {dx,dy,unit:'grid cells per sample',consistent} : null
  return {schema:1,observed:{samples:frames.length,grid:[width,height]},
    estimated:{edgeCenter:mass?[round(mx/mass),round(my/mass)]:null,quietFraction:round(quiet/frames.length),
      motion,matchedPairs:shifts.length,discontinuities},design:roles(palette)}
}
