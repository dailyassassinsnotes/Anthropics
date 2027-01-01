// Shared scene-to-GIF contract. Only opaque, internally rendered RGB rasters.
// Sample absolute times so rounding a frame delay never changes the total runtime.
export function gifPlan({frames,fps},width=480) {
  if(![320,480,640].includes(width) || ![24,25,30,60].includes(fps) ||
    !Number.isInteger(frames) || frames<2 || frames>Math.min(900,30*fps)) throw Error('Unsupported GIF dimensions or clock.')
  const height=width*9/16
  const count=Math.min(Math.ceil(frames*15/fps),Math.floor(32*1024*1024/(width*height*3)))
  const boundary=i=>Math.round(100*frames*i/(fps*count))
  const samples=Array.from({length:count},(_,i)=>({
    index:count===1?0:Math.round(i*(frames-1)/(count-1)),delay:boundary(i+1)-boundary(i)
  }))
  return {width,height,samples,durationCs:boundary(count)}
}

// Collapse near colours into 5-bit cells. Split the box with the largest
// weighted spread along its longest axis, keeping one palette for the clip.
const cell=(r,g,b)=>(r>>3)*1024+(g>>3)*32+(b>>3)
function palette(frames) {
  const bins=new Array(32768)
  for(const rgb of frames) for(let i=0;i<rgb.length;i+=3) {
    const r=rgb[i],g=rgb[i+1],b=rgb[i+2],key=cell(r,g,b)
    const bin=bins[key]??=[0,0,0,0,key]
    bin[0]+=r
    bin[1]+=g
    bin[2]+=b
    bin[3]++
  }
  function box(entries) {
    const lo=[256,256,256],hi=[-1,-1,-1]
    let weight=0
    for(const entry of entries) {
      weight+=entry[3]
      for(let k=0;k<3;k++) {
        const channel=entry[k]/entry[3]
        lo[k]=Math.min(lo[k],channel)
        hi[k]=Math.max(hi[k],channel)
      }
    }
    const ranges=hi.map((v,k)=>v-lo[k]),spread=Math.max(...ranges)
    return {entries,weight,axis:ranges.indexOf(spread),score:spread*Math.sqrt(weight)}
  }
  const boxes=[box(bins.filter(Boolean))]
  while(boxes.length<256) {
    const largest=boxes.reduce((a,b)=>a.score>=b.score?a:b)
    if(!largest.score) break
    const {axis,entries,weight}=largest
    entries.sort((a,b)=>a[axis]/a[3]-b[axis]/b[3])
    let split=1,mass=entries[0][3]
    while(split<entries.length-1 && mass<weight/2) mass+=entries[split++][3]
    boxes.splice(boxes.indexOf(largest),1,box(entries.slice(0,split)),box(entries.slice(split)))
  }
  const lookup=new Uint8Array(32768),table=new Uint8Array(768)
  boxes.forEach(({entries,weight},i)=>{
    const sums=[0,0,0]
    for(const e of entries) {
      lookup[e[4]]=i
      for(let k=0;k<3;k++) sums[k]+=e[k]
    }
    table.set(sums.map(v=>Math.round(v/weight)),i*3)
  })
  return {lookup,table,colors:boxes.length}
}

// GIF89a LZW sub-blocks, least-significant bit first. The reader adds the
// corresponding dictionary entry one code later than the writer.
function compress(plane,stride,left,top,right,bottom,put) {
  const dictionary=new Map(),block=[]
  let buffer=0,bits=0,width=9,next=258
  function flush() {
    put(block.length)
    for(const b of block) put(b)
    block.length=0
  }
  function emit(code) {
    buffer|=code<<bits
    bits+=width
    while(bits>=8) {
      block.push(buffer&255)
      if(block.length===255) flush()
      bits-=8
      buffer>>>=8
    }
    if(next===(1<<width) && width<12) width++
  }
  put(8)
  emit(256)
  let prefix=-1
  for(let y=top;y<=bottom;y++) for(let x=left;x<=right;x++) {
    const value=plane[y*stride+x]
    if(prefix===-1) {prefix=value;continue}
    const pair=prefix*256+value,found=dictionary.get(pair)
    if(found!==undefined) {prefix=found;continue}
    emit(prefix)
    if(next<4096) dictionary.set(pair,next++)
    else {
      emit(256)
      dictionary.clear()
      width=9
      next=258
    }
    prefix=value
  }
  emit(prefix)
  emit(257)
  if(bits) block.push(buffer&255)
  if(block.length) flush()
  put(0)
}

export function encodeGIF(scene,width,frames) {
  const plan=gifPlan(scene,width),height=plan.height,size=plan.width*height
  width=plan.width
  if(!Array.isArray(frames) || frames.length!==plan.samples.length ||
      !Array.from(frames).every(rgb=>rgb instanceof Uint8Array && rgb.length===size*3))
    throw Error('Expected complete sampled RGB frames.')
  const {table,lookup,colors}=palette(frames)
  const bytes=new Uint8Array(16*1024*1024)
  let pos=0,previous,delayAt,images=0
  function put(x) {
    if(pos>=bytes.length) throw Error('GIF exceeds 16 MiB. Reduce width or duration.')
    bytes[pos++]=x
  }
  function word(v) {put(v);put(v>>8)}
  for(const b of new TextEncoder().encode('GIF89a')) put(b)
  word(width)
  word(height)
  put(247)
  put(0)
  put(0)
  for(const b of table) put(b)
  for(const [k,rgb] of frames.entries()) {
    const {delay}=plan.samples[k]
    const plane=new Uint8Array(size)
    let left=width,right=-1,top=height,bottom=-1
    for(let i=0;i<size;i++) {
      plane[i]=lookup[cell(rgb[3*i],rgb[3*i+1],rgb[3*i+2])]
      if(plane[i]===previous?.[i]) continue
      const x=i%width,y=Math.floor(i/width)
      left=Math.min(x,left)
      right=Math.max(x,right)
      top=Math.min(y,top)
      bottom=y
    }
    if(right<0) {
      const total=bytes[delayAt]+256*bytes[delayAt+1]+delay
      bytes[delayAt]=total
      bytes[delayAt+1]=total>>8
      continue
    }
    // Disposal 1 leaves all pixels outside this rectangle intact.
    for(const v of [33,249,4,4]) put(v)
    delayAt=pos
    word(delay)
    put(0)
    put(0)
    put(44)
    word(left)
    word(top)
    word(right-left+1)
    word(bottom-top+1)
    put(0)
    compress(plane,width,left,top,right,bottom,put)
    previous=plane
    images++
  }
  put(59)
  return {bytes:bytes.slice(0,pos),colors,images,width,height,durationCs:plan.durationCs,sampled:frames.length}
}
