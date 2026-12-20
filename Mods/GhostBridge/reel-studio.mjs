import {decode,maxBytes,openSnapshot,fingerprint} from './snapshot.mjs'
import {storyboard,sequence,compileScene,compositions,contactSheet} from './timeline.mjs'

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
  el('sheet').disabled=el('export').disabled=true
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
  el('prev').hidden=!source || offset===0
  el('next').hidden=!source || !cursors[offset+1]
  if(!rows) {status.textContent='Review the mapping and load a snapshot or clear to use the sample.';return}
  try {
    const count=Number(el('count').value)
    for(let i=0;i<count;i++) {
      const [name,,,,,,strength,usage]=compositions[i]
      const heading=el('heading').value,rate=Number(el('rate').value)
      const recipe=el('style').value==='series'?sequence(rows.map((row,k)=>{
        const shot=storyboard([row],(i+k)%compositions.length,heading,rate)
        shot.layers.at(-1).text='0'+(k+1)+'  /  0'+rows.length
        shot.tones[0].hz=[330,440,494,660,554,392][k]
        return shot
      })):storyboard(rows,i,heading,rate)
      const model=compileScene(recipe),button=document.createElement('button'),note=document.createElement('small')
      const cover=svgNode(model.frame(model.poster))
      cover.setAttribute('aria-hidden','true')
      note.textContent=strength+' · '+usage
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
    status.textContent='Select a composition to review its timing and layers.'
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
for(const key of ['heading','count','rate','style']) el(key).oninput=generate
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
  const ticket=revision,contents=json.value
  try {
    const hash=await fingerprint([source?.revision??'sample',offset,selection,contents])
    if(ticket!==revision) return
    approval={ticket,contents,basename:'ghost-'+selection.toLowerCase()+'-'+hash.slice(0,12)}
    el('sheet').disabled=el('export').disabled=false
    status.textContent='Approved '+approval.basename+' for local downloads. No project changes.'
  } catch {if(ticket===revision) status.textContent='Could not verify revision.'}
}
function download(sheet) {
  if(!scene || !approval || approval.ticket!==revision || approval.contents!==json.value) return
  const a=document.createElement('a')
  a.download=approval.basename+(sheet?'.svg':'.json')
  a.href=URL.createObjectURL(new Blob([sheet?contactSheet(scene):approval.contents],{type:sheet?'image/svg+xml':'application/json'}))
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
el('export').onclick=()=>download(false)
el('sheet').onclick=()=>download(true)
