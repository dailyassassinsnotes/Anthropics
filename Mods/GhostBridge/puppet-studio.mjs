import {controls,designs,measureSheet,buildRig,pose,glb,inspectPuppet} from './face-rig.mjs'
import {raster} from './puppet-preview.mjs'

const el=id=>document.getElementById('puppet-'+id)
const status=el('status'),list=el('list'),view=el('view'),save=el('save')
let fit,active,revision=0,approved,pendingFrame

function invalidate() {
  revision++
  approved=null
  save.disabled=true
  status.textContent=active?'Preview changed. Review before approving a GLB export.':'Choose a design to edit.'
}

function paint(canvas,rig,weights,yaw) {
  const pixels=raster(rig,pose(rig,weights),yaw,canvas.width)
  canvas.getContext('2d').putImageData(new ImageData(pixels,canvas.width,canvas.height),0,0)
}

const sliders=[...controls,'View'].map((name,i)=>{
  const label=document.createElement('label'),input=document.createElement('input'),output=document.createElement('output')
  input.type='range'
  input.min=i===5?'-180':'0'
  input.max=i===5?'180':'100'
  input.id='puppet-'+name
  input.value='0'
  output.htmlFor.add(input.id)
  input.addEventListener('input',()=>{
    if(i<5) invalidate()
    render()
  })
  label.htmlFor=input.id
  label.append(name,input,output)
  el('controls').append(label)
  return {input,output}
})

const weights=()=>sliders.slice(0,5).map(s=>s.input.valueAsNumber/100)
function render() {
  sliders.forEach(({input,output},i)=>{output.value=input.value+(i===5?'°':'%')})
  cancelAnimationFrame(pendingFrame)
  pendingFrame=requestAnimationFrame(()=>{
    if(!active) return
    const yaw=sliders[5].input.valueAsNumber
    paint(view,active,weights(),yaw)
    view.setAttribute('aria-label',active.name+' at '+yaw+' degrees, '+controls.map((k,i)=>k+' '+sliders[i].output.value).join(', '))
  })
}

function reset() {
  for(const {input} of sliders) input.value='0'
  invalidate()
  render()
}

function gallery() {
  active=null
  invalidate()
  el('selected').hidden=true
  list.replaceChildren()
  if(!el('studio').open || editing) return
  designs.slice(0,Number(el('count').value)).forEach(([name,,,,shape,use,limit],index)=>{
    const candidate=buildRig(index,fit),thumb=document.createElement('canvas'),button=document.createElement('button')
    thumb.width=thumb.height=160
    thumb.setAttribute('aria-hidden','true')
    paint(thumb,candidate,[.64,0,0,0,0],8)
    button.setAttribute('aria-pressed','false')
    button.setAttribute('aria-label',name+' — '+shape+', '+use+', '+limit)
    button.append(thumb,name)
    button.addEventListener('click',()=>{
      active=candidate
      for(const b of list.children) b.setAttribute('aria-pressed',String(b===button))
      el('info').textContent=name+' · '+shape+' for a '+use+' · '+limit+'. '+candidate.faces.length/3+
        ' triangles. Manual pose, no autoplay. Supply alt text in context. '+(fit?'Fitted proportions.':'Default proportions.')
      el('selected').hidden=false
      reset()
    })
    list.append(button)
  })
}
el('studio').addEventListener('toggle',()=>{if(el('studio').open && !list.childElementCount) gallery()})
el('count').addEventListener('change',gallery)
el('neutral').addEventListener('click',reset)
el('approve').addEventListener('click',async()=>{
  if(!active) return
  invalidate()
  const ticket=revision
  try {
    const values=weights(),bytes=glb(active,values)
    inspectPuppet(bytes,{rig:active,weights:values})
    const digest=await crypto.subtle.digest('SHA-256',bytes)
    if(ticket!==revision) return
    const hash=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')
    approved={ticket,values,bytes,file:'ghost-'+active.name+'-'+hash.slice(0,12)+'.glb'}
    status.textContent='Approved '+approved.file+' · '+bytes.length+' bytes verified · five shape keys · 32 pose checks.'
    save.disabled=false
  } catch {
    if(ticket===revision) status.textContent='Unable to validate this export. Your preview is unchanged.'
  }
})
save.addEventListener('click',()=>{
  if(!approved || approved.ticket!==revision || weights().some((v,i)=>v!==approved.values[i])) return
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([approved.bytes],{type:'model/gltf-binary'}))
  link.download=approved.file
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
})

// Local-only landmark editor. A file change invalidates any previous fit, even on decode failure.
const pane=el('pane'),sheet=el('sheet'),mark=el('mark')
const steps=['left pupil','right pupil','left lip corner','right lip corner','upper lip centre','lower lip centre','chin']
let editing=false,image,points=[],cursor=[.5,.5],sequence=0
const smileFirst=()=>el('order').value==='smile'
el('order').addEventListener('change',()=>{
  if(!image) return
  points=[]
  cursor=[.5,.5]
  showPane()
})
const panes=()=>(smileFirst()?[7,0,14]:[0,7,14]).map(i=>points.slice(i,i+7))
function erase() {
  sequence++
  image?.close()
  image=null
  pane.hidden=true
  pane.width=420
  points=[]
  cursor=[.5,.5]
  sheet.value=''
  mark.textContent=''
  editing=false
  el('back').disabled=el('use').disabled=true
}

function showPane() {
  const ctx=pane.getContext('2d'),i=Math.min(2,Math.floor(points.length/7))
  ctx.drawImage(image,i*image.height,0,image.height,image.height,0,0,420,420)
  const dot=([x,y],color)=>{
    ctx.beginPath()
    ctx.arc(x*420,y*420,4,0,2*Math.PI)
    ctx.lineWidth=2
    ctx.strokeStyle='#151624'
    ctx.stroke()
    ctx.fillStyle=color
    ctx.fill()
  }
  points.slice(i*7).forEach(p=>dot(p,'#79fbd4'))
  el('back').disabled=!points.length
  el('use').disabled=true
  if(points.length===21) {
    try {
      const m=measureSheet(panes())
      mark.textContent=Object.entries(m).map(([key,v])=>key+' × '+v.toFixed(2)).join(' · ')+'. Review before fitting.'
      el('use').disabled=false
    } catch(error) { mark.textContent=error.message+' Undo points to correct.' }
    return
  }
  dot(cursor,'#ffe563')
  mark.textContent=(smileFirst()?['Smile','Neutral','Open']:['Neutral','Smile','Open'])[i]+' · mark '+steps[points.length%7]+' ('+(points.length+1)+'/21).'
}

sheet.addEventListener('change',async()=>{
  const file=sheet.files[0]
  erase()
  fit=undefined
  editing=!!file
  gallery()
  if(!file) return
  const ticket=sequence
  status.textContent='Finish the measurements or clear the sheet to return to the designs.'
  try {
    if(!['image/png','image/jpeg'].includes(file.type) || file.size>5*1024*1024) throw Error()
    const bitmap=await createImageBitmap(file)
    if(ticket!==sequence) {bitmap.close();return}
    if(bitmap.height<96 || bitmap.height>2048 || bitmap.width!==bitmap.height*3) {
      bitmap.close()
      throw Error()
    }
    image=bitmap
    pane.hidden=false
    showPane()
    pane.focus()
  } catch {
    if(ticket===sequence) {
      erase()
      mark.textContent='Select a 3:1 PNG or JPEG with 96–2048 px height, up to 5 MiB.'
      gallery()
    }
  }
})
function addPoint(p) {
  if(!image || points.length>=21) return
  points.push(p)
  cursor=points.length%7?p:[.5,.5]
  showPane()
}
pane.addEventListener('click',event=>{
  const r=pane.getBoundingClientRect()
  addPoint([(event.clientX-r.left)/r.width,(event.clientY-r.top)/r.height])
})
pane.addEventListener('keydown',event=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key]
  if(event.key==='Enter') {
    event.preventDefault()
    if(!event.repeat) addPoint(cursor)
  } else if(delta) {
    event.preventDefault()
    cursor=cursor.map((v,i)=>Math.max(0,Math.min(1,v+delta[i]*(event.shiftKey ? .05 : .005))))
    showPane()
  }
})
el('back').addEventListener('click',()=>{cursor=points.pop();showPane()})
el('clear').addEventListener('click',()=>{erase();fit=undefined;gallery()})
el('use').addEventListener('click',()=>{
  fit=measureSheet(panes())
  erase()
  mark.textContent='Measurements applied. Local sheet and points cleared.'
  gallery()
})
