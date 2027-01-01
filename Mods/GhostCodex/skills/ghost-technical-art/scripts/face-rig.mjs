// Ghost's procedural toy puppet. Right-handed, +Z toward the viewer, +Y up.
// There is no texture, external asset, network access or identity model.
export const controls = ['Smile', 'JawOpen', 'Blink', 'Furrow', 'Sad']
export const designs = [
  // name, horizontal / vertical radii, shell colour, silhouette, intended use, trade-off
  ['Sprout', .87, .91, '28796e', 'leaf crest', 'garden guide', 'requires headroom'],
  ['Luna', .97, .81, '475b95', 'wide ear cups', 'listening companion', 'wide framing'],
  ['Pip', .78, 1, 'be5040', 'single beacon', 'status assistant', 'tall profile'],
  ['Mochi', .97, .86, '8e5579', 'paired tufts', 'playful tutor', 'fine tips'],
  ['Tide', .84, .94, '216b91', 'side fins', 'navigation guide', 'fins overlap in profile'],
  ['Pebble', .93, .85, '916038', 'round crown', 'small dialogue badge', 'subtle silhouette']
]
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi))

// Each pane contains left/right pupil, left/right lip corner, top/bottom lip and chin.
// Align in eye-space before comparing shapes. Raw points never enter the exported file.
export function measureSheet(panes) {
  if (!Array.isArray(panes) || panes.length !== 3) throw Error('Use neutral, smile and open panes.')
  const [rest, grin, open] = panes.map(points => {
    if (!Array.isArray(points) || points.length !== 7 || !points.every(p =>
      Array.isArray(p) && p.length === 2 && p.every(v => Number.isFinite(v) && v >= 0 && v <= 1)))
      throw Error('Mark seven points per pane inside the image.')
    const [[x,y],[u,v],l,r,top,bottom,chin] = points
    const d = Math.hypot(u-x,v-y)
    if (u-x < .16 || d > .76 || Math.abs(v-y) > d*.12) throw Error('Check pupil spacing and roll.')
    const project = ([a,b]) => [((a-x)*(u-x)+(b-y)*(v-y))/d**2-.5, ((b-y)*(u-x)-(a-x)*(v-y))/d**2]
    const [a,b,t,s,c] = [l,r,top,bottom,chin].map(project)
    if (!(a[0]<-.08 && b[0]>.08 && b[0]-a[0]<1.55 && Math.abs(a[1]-b[1])<.2 &&
      Math.min(t[1],a[1],b[1])>.2 && s[1]>=t[1] && c[1]>Math.max(s[1],a[1],b[1]) && c[1]<2.5 &&
      [t,s,c].every(q=>Math.abs(q[0])<.23))) throw Error('Check lip and chin landmarks.')
    return {d, x:(u+x)/2, y:(v+y)/2, width:b[0]-a[0], curl:(t[1]+s[1]-a[1]-b[1])/2,
      gap:s[1]-t[1], chin:c[1]}
  })
  if ([grin,open].some(p => Math.abs(p.d/rest.d-1)>.14 || Math.hypot(p.x-rest.x,p.y-rest.y)>.08))
    throw Error('Match pose, crop and scale before fitting.')
  if (rest.gap>.15 || grin.curl-rest.curl<.035 || open.gap-rest.gap<.12 || open.chin<rest.chin-.04)
    throw Error('Check expression order and visible corner lift / jaw opening.')
  return {width:clamp(rest.width/.7,.72,1.2), lift:clamp((grin.curl-rest.curl)/.16,.5,1.25),
    opening:clamp((open.gap-rest.gap)/.44,.5,1.2), drop:clamp((open.chin-rest.chin)/.24,.4,1.2)}
}

function sculpt(index, fit, [smile,jaw,blink,furrow,sad], topology) {
  const [,w,h,shell] = designs[index], p = [], color = [], faces = []
  const ink = '241d32', gold = 'ffbf53', ivory = 'fff3d8'
  // Closed, consistently wound latitude rings with disjoint poles.
  function part(hex, point, n=16, rings=10) {
    const base = p.length/3
    const rgb = hex.match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
    for (let i=0; i<=rings; i++) {
      const a = Math.PI*i/rings, r = Math.sin(a)
      for (let j=0; j<(i && i<rings?n:1); j++) {
        const b = 2*Math.PI*j/n
        p.push(...point(r*Math.cos(b),Math.cos(a),r*Math.sin(b)))
        if (topology) color.push(...rgb)
      }
    }
    if (!topology) return
    const at = (i,j)=>base+1+n*i+j%n
    for (let j=0; j<n; j++) {
      faces.push(base,at(0,j+1),at(0,j))
      for (let i=0; i<rings-2; i++) {
        const a=at(i,j),b=at(i,j+1),c=at(i+1,j),d=at(i+1,j+1)
        faces.push(a,b,c,c,b,d)
      }
      faces.push(p.length/3-1,at(rings-2,j),at(rings-2,j+1))
    }
  }
  const oval = (hex,X,Y,Z,a,b,c,tilt=0)=>part(hex,(x,y,z)=>[X+a*x+tilt*y,Y+b*y,Z+c*z])
  const drop = .082*jaw*fit.drop
  const front = (x,y)=>.74*Math.sqrt(Math.max(.04,1-(x/w)**2-(y/h)**2))
  part(shell,(x,y,z)=>[x*(w+.075),y*(h+.07)-drop*Math.max(0,-y),z*.81-.115],48,32)
  part(ivory,(x,y,z)=>[w*x,h*y-drop*Math.max(0,-y),.74*z],48,32)
  if (index===0) {
    oval(shell,-.12,.995,0,.145,.17,.1,-.13)
    oval('9fc953',.14,1.025,.015,.14,.205,.095,.15)
  }
  if (index===2) {
    oval(ink,0,1.09,0,.035,.14,.035)
    oval(gold,0,1.225,0,.105,.105,.105)
  }
  for (const side of [-1,1]) {
    const x=side*w*.395
    if (index===3) part(shell,(a,b,c)=>[side*(.61+b*.136)+a*.248*(1-.6*b),.745+b*.35,c*.21])
    if (index===4) oval(shell,side*.91,.16,-.04,.13,.46,.2,side*.12)
    const size=index===1?.23:.14
    oval(shell,side*(w+.01),-.012,0,size,.28,.28)
    oval(gold,side*(w+size*.56),-.02,.137,size*.59,.172,.157)
    oval('fa927c',x*1.32,-.137+.043*smile,front(x*1.32,-.14),.119,.056,.058)
    const eyeY=.112+.022*smile, aperture=1-.90*blink
    oval(ink,x,eyeY,front(x,.11)+.015,.074,aperture*.112,.062)
    oval('ffffff',x-.015,eyeY+.039*aperture,front(x,.11)+.072-.04*blink,.021,.021*aperture,.012)
    part(ink,(a,b,c)=>[x+.117*a,.34+.024*b+.024*(1-a*a)-.074*furrow+
      side*a*(.066*furrow-.061*sad)+.045*sad,front(x+.117*a,.353)+.029*c+.036-.032*sad+.022*furrow])
  }
  oval('efa765',0,-.063,.73,.058,.041,.047)
  // A curved, modeled mouth patch. Vary height and tangent without scaling through zero.
  part('522137',(a,b,c)=>{
    const x=a*.242*fit.width*(1+.18*smile-.09*jaw)
    const y=-.29-.061*jaw+b*(.026+.114*jaw*fit.opening)+a*a*(.151*smile*fit.lift-.114*sad)
    return [x,y,front(x,y)+.025+.04*c]
  },32,16)
  return {p,color,faces}
}

export function buildRig(index=0, fit={width:1,lift:1,opening:1,drop:1}) {
  if (!Number.isInteger(index) || !designs[index]) throw Error('Unknown design.')
  for (const [key,min,max] of [['width',.72,1.2],['lift',.5,1.25],['opening',.5,1.2],['drop',.4,1.2]]) {
    if (!Number.isFinite(fit?.[key]) || fit[key]<min || fit[key]>max) throw Error('Invalid proportions.')
  }
  const rest=sculpt(index,fit,[0,0,0,0,0],true)
  const deltas=controls.map((_,i)=>sculpt(index,fit,controls.map((_,j)=>+(i===j)),false).p.map((v,k)=>v-rest.p[k]))
  return {...rest,deltas,name:designs[index][0]}
}

export function pose(rig, weights) {
  if (!Array.isArray(weights) || weights.length!==controls.length ||
    !Array.from(weights).every(v=>Number.isFinite(v) && v>=0 && v<=1)) throw Error('Use five weights in [0,1].')
  const p = rig.p.slice()
  weights.forEach((v,i)=>{ if (v) for (let k=0;k<p.length;k++) p[k]+=v*rig.deltas[i][k] })
  return p
}

export function normal(p,a,b,c) {
  const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2]
  const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2]
  return [y*w-z*v,z*u-x*w,x*v-y*u]
}

export function validateRig(rig) {
  const {p,faces,color,deltas}=rig
  if (!p.length || p.length%3 || p.length>3*65535 || !faces.length || faces.length%3 ||
    !faces.every(i=>Number.isInteger(i)&&i>=0&&i<p.length/3) || deltas.length!==5 ||
    ![color,...deltas].every(a=>a.length===p.length && a.every(Number.isFinite)) ||
    !color.every(v=>v>=0&&v<=1) || !p.every(Number.isFinite)) throw Error('Invalid mesh.')
  const rest=[]
  for (let mask=0;mask<32;mask++) {
    const q=pose(rig,controls.map((_,i)=>(mask>>i)&1))
    for (let k=0;k<faces.length;k+=3) {
      const n=normal(q,faces[k]*3,faces[k+1]*3,faces[k+2]*3)
      if (!mask) rest[k]=n
      const m=rest[k]
      if (!(n[0]*m[0]+n[1]*m[1]+n[2]*m[2]>1e-18)) throw Error('Collapsed or reversed face '+k/3+' in mix '+mask)
    }
  }
  return {vertices:p.length/3,triangles:faces.length/3,mixes:32}
}

// glTF 2.0 single-buffer writer. Bind the displayed expression as editable default weights.
export function glb(rig,weights) {
  validateRig(rig)
  pose(rig,weights)
  const accessors=[],bufferViews=[],chunks=[]
  let bytes=0
  function add(values, indices=false, scale=1) {
    const n=indices?1:3, data=indices?new Uint16Array(values):new Float32Array(values.map(x=>x*scale))
    const min=Array(n).fill(Infinity),max=Array(n).fill(-Infinity)
    data.forEach((v,i)=>{min[i%n]=Math.min(min[i%n],v);max[i%n]=Math.max(max[i%n],v)})
    chunks.push([new Uint8Array(data.buffer),bytes])
    bufferViews.push({buffer:0,byteOffset:bytes,byteLength:data.byteLength,target:indices?34963:34962})
    bytes=(bytes+data.byteLength+3)&~3
    return accessors.push({bufferView:accessors.length,componentType:indices?5123:5126,
      count:data.length/n,type:indices?'SCALAR':'VEC3',min,max})-1
  }
  const primitive={attributes:{POSITION:add(rig.p,false,.1),COLOR_0:add(rig.color)},indices:add(rig.faces,true),
    material:0,targets:rig.deltas.map(d=>({POSITION:add(d,false,.1)}))}
  const json=new TextEncoder().encode(JSON.stringify({asset:{version:'2.0',generator:'Ghost Puppet'},
    scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name:rig.name}],meshes:[{primitives:[primitive],weights,
    extras:{targetNames:controls}}],materials:[{pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.68}}],
    accessors,bufferViews,buffers:[{byteLength:bytes}]}))
  const size=(json.length+3)&~3, out=new Uint8Array(28+size+bytes),view=new DataView(out.buffer)
  const word=(i,v)=>view.setUint32(i,v,true)
  ;[0x46546c67,2,out.length,size,0x4e4f534a].forEach((v,i)=>word(4*i,v))
  out.fill(32,20,20+size)
  out.set(json,20)
  word(20+size,bytes)
  word(24+size,0x004e4942)
  for (const [data,offset] of chunks) out.set(data,28+size+offset)
  return out
}

// Read the artifact back independently of the writer. Only the bounded Ghost
// puppet profile is supported. This is not a general glTF importer.
export function inspectPuppet(bytes,expected) {
  const require=ok=>{if(!ok) throw Error('Invalid or mismatched Ghost puppet delivery.')}
  require(bytes instanceof Uint8Array && bytes.length>=32 && bytes.length<=2*1024*1024)
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const word=i=>view.getUint32(i,true)
  const end=20+word(12)
  require(word(0)===0x46546c67 && word(4)===2 && word(8)===bytes.length && word(16)===0x4e4f534a)
  require(end%4===0 && end+8<bytes.length && word(end+4)===0x004e4942 && word(end)===bytes.length-end-8)
  const doc=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(20,end)))
  const one=list=>{require(Array.isArray(list) && list.length===1);return list[0]}
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  require(doc.asset.version==='2.0' && doc.asset.generator==='Ghost Puppet' && doc.scene===0)
  require(eq(one(doc.scenes).nodes,[0]) && eq(one(doc.buffers),{byteLength:word(end)}))
  require(!['images','textures','extensions','skins','animations'].some(k=>k in doc))
  const node=one(doc.nodes),mesh=one(doc.meshes),primitive=one(mesh.primitives)
  require(designs.some(([name])=>name===node.name) && eq(node,{mesh:0,name:node.name}))
  require(eq(mesh.extras.targetNames,controls) && primitive.targets.length===controls.length)
  require(doc.accessors.length===8 && doc.bufferViews.length===8 && primitive.material===0)
  const visited=new Set()
  let offset=0
  function data(id,indices=false) {
    require(Number.isInteger(id) && !visited.has(id))
    visited.add(id)
    const accessor=doc.accessors[id],part=doc.bufferViews[accessor.bufferView]
    const stride=indices?1:3,unit=indices?2:4
    require(accessor.type===(indices?'SCALAR':'VEC3') && accessor.componentType===(indices?5123:5126))
    require(!('sparse' in accessor || 'byteOffset' in accessor || 'normalized' in accessor))
    require(Number.isInteger(accessor.count) && accessor.count>0 && accessor.count<=(indices?36000:65535))
    const count=accessor.count*stride
    require(part.buffer===0 && part.byteOffset===offset && part.byteLength===count*unit && !('byteStride' in part))
    require(offset+part.byteLength<=word(end))
    const lo=Array(stride).fill(Infinity),hi=Array(stride).fill(-Infinity)
    const values=Array.from({length:count},(_,i)=>{
      const pos=end+8+offset+i*unit
      const n=indices?view.getUint16(pos,true):view.getFloat32(pos,true)
      lo[i%stride]=Math.min(lo[i%stride],n)
      hi[i%stride]=Math.max(hi[i%stride],n)
      return n
    })
    require(eq(accessor.min,lo) && eq(accessor.max,hi))
    offset=(offset+part.byteLength+3)&~3
    return values
  }
  const p=data(primitive.attributes.POSITION),color=data(primitive.attributes.COLOR_0)
  const faces=data(primitive.indices,true),deltas=primitive.targets.map(t=>data(t.POSITION))
  require(offset===word(end))
  const rig={p:p.map(v=>v*10),faces,color,deltas:deltas.map(d=>d.map(v=>v*10))}
  const stats=validateRig(rig)
  pose(rig,mesh.weights)
  if(expected) {
    const src=expected.rig
    require(node.name===src.name && eq(mesh.weights,expected.weights) && eq(faces,src.faces))
    const same=(a,b,factor)=>a.length===b.length && a.every((n,i)=>n===Math.fround(b[i]*factor))
    require(same(p,src.p,.1) && same(color,src.color,1) && deltas.every((d,i)=>same(d,src.deltas[i],.1)))
  }
  return {...stats,design:node.name,weights:mesh.weights,morphTargets:deltas.length,bytes:bytes.length}
}
