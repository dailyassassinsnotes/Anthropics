import {gifPlan,encodeGIF} from './gif.mjs'
import {decode,maxBytes,openSnapshot,fingerprint} from './snapshot.mjs'
import {measureMedia} from './study-media.mjs'
import {artboard,studyboard,studyCompositions,storyboard,sequence,compileScene,compositions,contactSheet} from './timeline.mjs'

const el=key=>document.getElementById('reel-'+key)
const root=el('studio'),gallery=el('gallery'),status=el('status'),time=el('time'),json=el('json')
const sample=[{label:'Valley light',value:128},{label:'Rising mist',value:246},{label:'Nightfall',value:384}]
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let source,rows=sample,offset=0,loadTicket=0,revision=0,scene,selection,approval,animation
let cursors=[undefined]
const svgNode=svg=>document.importNode(new DOMParser().parseFromString(svg,'image/svg+xml').documentElement,true)

function pause() {
  cancelAnimationFrame(animation)
  animation=undefined
  el('play').textContent='Play'
}
function invalidate() {
  pause()
  revision++
  approval=null
  el('gif-stop').hidden=true
  el('gif').disabled=el('sheet').disabled=el('export').disabled=true
}
function show(frame) {
  time.value=String(frame)
  el('stage').replaceChildren(svgNode(scene.frame(frame)))
  el('timecode').value=frame+' / '+(scene.frames-1)+' · '+(frame/scene.fps).toFixed(2)+' s'
}
function playbackControls() {
  el('play').disabled=!scene || reduce.matches
  time.disabled=el('approve').disabled=!scene
}
function invalidateScene() {
  invalidate()
  scene=null
  gifInfo()
  el('stage').replaceChildren()
  el('timecode').value=''
  el('note').textContent=''
  playbackControls()
  status.textContent='Check the edited scene before approval.'
}
function validate() {
  invalidateScene()
  try {
    const raw=decode(new TextEncoder().encode(json.value),262144)
    scene=compileScene(raw)
    gifInfo()
    show(scene.poster)
    playbackControls()
    el('note').textContent=scene.title+' · '+scene.frames+' frames · '+scene.fps+' fps · '+raw.layers.length+
      ' layers · '+(reduce.matches?'Reduced motion. Scrub manually.':'Playback on request.')+
      ' Check caption fit and contrast on the destination device.'
    status.textContent='Review this revision, then approve the scene and contact sheet.'
  } catch(e) { status.textContent=e.message }
}
function generate() {
  invalidateScene()
  el('editor').hidden=true
  gallery.replaceChildren()
  json.value=''
  const art=el('style').value==='art'
  el('variation').hidden=!art
  el('heading').parentElement.hidden=art
  el('data').hidden=art
  el('prev').hidden=art || !source || offset===0
  el('next').hidden=art || !source || !cursors[offset+1]
  if(!art && !rows) {status.textContent='Review the mapping and load a snapshot or clear to use the sample.';return}
  try {
    const designs=(art || activeStudy)?studyCompositions:compositions
    const build=(data,index,title,fps)=>activeStudy?studyboard(data,index,title,fps,activeStudy):storyboard(data,index,title,fps)
    const count=Number(el('count').value)
    const heading=el('heading').value,rate=Number(el('rate').value)
    if(art && (!el('seed').value || !el('seed').validity.valid)) throw Error('Choose a whole variation number from 1 to 999999.')
    for(let i=0;i<count;i++) {
      const [name]=designs[i], [strength,usage]=designs[i].slice(-2)
      let recipe
      if(art) recipe=artboard(i,rate,activeStudy,el('seed').valueAsNumber)
      else if(el('style').value==='series') {
        recipe=sequence(rows.map((row,k)=>{
          const shot=build([row],(i+k)%designs.length,heading,rate)
          shot.layers.at(-1).text='0'+(k+1)+'  /  0'+rows.length
          shot.tones[0].hz=[330,440,494,660,554,392][k]
          return shot
        }))
      } else recipe=build(rows,i,heading,rate)
      const model=compileScene(recipe),button=document.createElement('button'),note=document.createElement('small')
      const cover=svgNode(model.frame(model.poster))
      cover.setAttribute('aria-hidden','true')
      note.textContent=strength+' · '+usage
      if(art) {
        button.dataset.candidate=model.title
        note.textContent+=' · '+recipe.layers.length+' layers'
      }
      button.setAttribute('aria-pressed','false')
      button.append(cover,name,note)
      button.addEventListener('click',()=>{
        for(const b of gallery.children) b.setAttribute('aria-pressed',String(b===button))
        selection=name
        el('editor').hidden=false
        json.value=JSON.stringify(recipe,null,2)
        validate()
      })
      gallery.append(button)
    }
    status.textContent=art?'Original simulation. Variation '+el('seed').value+' · captions, metrics and audio excluded. Select to review.':'Select a composition to review its timing and layers.'
  } catch(e) {gallery.replaceChildren();status.textContent=e.message}
}
function resetSource(useSample=false) {
  loadTicket++
  source=null
  offset=0
  cursors=[undefined]
  rows=useSample?sample:null
  el('data').textContent=useSample?'Synthetic sample · 3 metrics':'No snapshot loaded.'
  if(useSample) {
    el('file').value=''
    el('map').value=el('map').defaultValue
  }
  generate()
}
function page(index) {
  const data=source.page({limit:6,cursor:cursors[index]})
  offset=index
  cursors[index+1]=data.nextCursor
  rows=data.items
  el('data').textContent='Snapshot '+data.revision.slice(0,12)+' · rows '+(6*index+1)+'–'+(6*index+rows.length)+' of '+data.total
  generate()
}
el('prev').onclick=()=>page(offset-1)
el('next').onclick=()=>page(offset+1)
el('map').oninput=el('file').onchange=()=>resetSource()
el('clear').onclick=()=>resetSource(true)
el('load').onclick=async()=>{
  resetSource()
  const ticket=loadTicket
  try {
    const file=el('file').files[0]
    if(!file || file.size>maxBytes) throw Error('Select a local JSON export up to 1 MiB.')
    const mapping=decode(new TextEncoder().encode(el('map').value),4096)
    const data=decode(new Uint8Array(await file.arrayBuffer()))
    const opened=await openSnapshot(mapping,data,'preview')
    if(ticket!==loadTicket) return
    source=opened
    page(0)
  } catch(e) {
    if(ticket===loadTicket) status.textContent=e instanceof DOMException?'File read failed.':e.message
  }
}
for(const key of ['heading','count','rate','style','seed']) el(key).oninput=generate
json.oninput=invalidateScene
el('validate').onclick=validate
time.oninput=()=>{pause();if(scene) show(time.valueAsNumber)}
el('play').onclick=()=>{
  if(animation!==undefined) return pause()
  if(!scene || reduce.matches || !root.open) return
  const start=time.valueAsNumber===scene.frames-1?0:time.valueAsNumber, epoch=performance.now()
  el('play').textContent='Pause'
  function tick(t) {
    const f=Math.min(scene.frames-1,start+Math.floor(Math.max(0,t-epoch)*scene.fps/1000))
    if(f!==time.valueAsNumber) show(f)
    if(f===scene.frames-1) return pause()
    animation=requestAnimationFrame(tick)
  }
  animation=requestAnimationFrame(tick)
}
reduce.addEventListener('change',()=>{if(scene) validate()})
document.addEventListener('visibilitychange',()=>{if(document.hidden) pause()})
root.addEventListener('toggle',()=>{
  if(!root.open) pause()
  else if(rows===sample && !gallery.childElementCount) resetSource(true)
})

el('approve').onclick=async()=>{
  if(!scene) return
  invalidate()
  const ticket=revision,contents=json.value,width=Number(el('width').value)
  try {
    const hash=await fingerprint([source?.revision??'sample',offset,selection,activeStudy,contents,width])
    if(ticket!==revision) return
    approval={ticket,contents,width,basename:'ghost-'+selection.toLowerCase()+'-'+hash.slice(0,12)}
    el('gif').disabled=el('sheet').disabled=el('export').disabled=false
    status.textContent='Approved '+approval.basename+' for local downloads. No project changes.'
  } catch {if(ticket===revision) status.textContent='Could not verify revision.'}
}
function download(sheet) {
  if(!scene || !approval || approval.ticket!==revision || approval.contents!==json.value) return
  saveBlob(new Blob([sheet?contactSheet(scene):approval.contents],{type:sheet?'image/svg+xml':'application/json'}),
    approval.basename+(sheet?'.svg':'.json'))
}
function saveBlob(blob,name) {
  const a=document.createElement('a')
  a.download=name
  a.href=URL.createObjectURL(blob)
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
el('export').onclick=()=>download(false)
el('sheet').onclick=()=>download(true)

// Local media is kept separate from prompt attachments and provider routing.
let pendingStudy,activeStudy,reader
const file=el('reference'),rights=el('rights'),measure=el('measure'),apply=el('apply')
const result=el('observations')
function discardStudy(clearFile=false) {
  reader?.abort()
  reader=pendingStudy=null
  if(clearFile) file.value=''
  rights.checked=false
  apply.disabled=measure.disabled=true
  result.textContent=''
  el('palette').replaceChildren()
  if(activeStudy) {
    activeStudy=null
    generate()
  } else invalidate()
}
file.onchange=()=>discardStudy()
el('forget').onclick=()=>discardStudy(true)
rights.onchange=()=>{
  if(!rights.checked) discardStudy()
  else measure.disabled=!file.files.length
}
measure.onclick=async()=>{
  if(!rights.checked || !file.files.length || reader) return
  invalidate()
  const task=reader=new AbortController()
  measure.disabled=apply.disabled=true
  result.textContent='Sampling locally…'
  el('palette').replaceChildren()
  try {
    const report=await measureMedia(file.files[0],task.signal)
    if(task.signal.aborted) return
    const {observed,estimated,design}=report
    const {edgeCenter,motion,quietFraction,discontinuities}=estimated
    const percent=n=>Math.round(100*n)+'%'
    const drift=motion?'Grid shift '+motion.dx+', '+motion.dy+' cells per sample':'No reliable global shift'
    result.textContent='Observed '+observed.samples+' sample(s) at 64 × 40. Estimated edge balance '+
      (edgeCenter?edgeCenter.map(percent).join(', '):'unknown')+' from top left · '+percent(quietFraction)+' low detail. '+
      (observed.samples>1?drift+' · '+discontinuities.length+' possible tonal breaks at 2 samples/s. ':'')+
      'Proposed text contrast '+design.textContrast.toFixed(1)+':1 on solid background. Preview uses original simulated motion.'
    for(const role of ['background','ink','accent','wash']) {
      const chip=document.createElement('span')
      chip.append(svgNode('<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 60 12"><rect width="60" height="12" fill="'+design[role]+'"/></svg>'),role+' '+design[role])
      el('palette').append(chip)
    }
    pendingStudy=report
    apply.disabled=false
  } catch(e) {
    if(!task.signal.aborted) result.textContent=e instanceof DOMException?'Could not read this media.':e.message
  } finally {
    if(reader===task) {
      reader=null
      measure.disabled=false
    }
  }
}
apply.onclick=()=>{
  if(!rights.checked || !pendingStudy || reader) return
  activeStudy=pendingStudy
  measure.disabled=apply.disabled=true
  generate()
  result.textContent+=' Study applied. Clear to restore standard designs.'
}

function gifInfo() {
  el('gif-info').textContent=''
  if(!scene) return
  const plan=gifPlan(scene,Number(el('width').value))
  el('gif-info').textContent=plan.width+' × '+plan.height+' · '+plan.samples.length+' samples from '+scene.frames+
    ' frames · '+(plan.durationCs/100).toFixed(2)+' s. Silent, plays once. Use the SVG sheet for stills.'
}
el('width').oninput=()=>{
  invalidate()
  gifInfo()
  status.textContent='Size changed. Review and approve the new export.'
}
el('gif-stop').onclick=()=>{
  invalidate()
  status.textContent='GIF cancelled. Review before exporting again.'
}
el('gif').onclick=async()=>{
  const permit=approval,model=scene
  const valid=()=>permit && permit===approval && permit.ticket===revision && permit.contents===json.value &&
    model===scene && permit.width===Number(el('width').value)
  if(!model || !valid() || el('gif').disabled) return
  pause()
  el('gif').disabled=true
  el('gif-stop').hidden=false
  try {
    const {width,height,samples}=gifPlan(model,permit.width)
    const canvas=document.createElement('canvas')
    canvas.width=width
    canvas.height=height
    const ctx=canvas.getContext('2d',{willReadFrequently:true,alpha:false})
    const frames=[]
    for(const [n,sample] of samples.entries()) {
      if(!valid()) return
      if(n%5===0) {
        status.textContent='Preparing GIF · '+(n+1)+' / '+samples.length
        await new Promise(resolve=>setTimeout(resolve,0))
        if(!valid()) return
      }
      // Only the bounded, internally generated scene can reach the rasterizer.
      const url=URL.createObjectURL(new Blob([model.frame(sample.index)],{type:'image/svg+xml'}))
      try {
        const img=new Image()
        img.src=url
        await img.decode()
        if(!valid()) return
        ctx.drawImage(img,0,0,width,height)
        const rgba=ctx.getImageData(0,0,width,height).data
        const rgb=new Uint8Array(width*height*3)
        for(let p=0,i=0;p<rgba.length;p+=4) {
          rgb[i++]=rgba[p]
          rgb[i++]=rgba[p+1]
          rgb[i++]=rgba[p+2]
        }
        frames.push(rgb)
      } finally {URL.revokeObjectURL(url)}
    }
    const {bytes,images,colors}=encodeGIF(model,width,frames)
    if(!valid()) return
    saveBlob(new Blob([bytes],{type:'image/gif'}),permit.basename+'.gif')
    status.textContent='GIF prepared locally · '+images+' images · '+colors+' colors · '+bytes.length+' bytes.'
  } catch(e) {
    if(valid()) status.textContent=e instanceof DOMException?'Cannot render this GIF. Try the local scene CLI.':e.message
  } finally {
    if(valid()) {
      el('gif-stop').hidden=true
      el('gif').disabled=false
    }
  }
}
