import {createCinematicSelection,examplePlans,renderFrame} from './cinematic-plans.mjs'
const by=id=>document.getElementById(id)
if(by('cinematic-plan-studio')){
 const state=createCinematicSelection(),input=by('cinematic-plans'),gallery=by('cinematic-gallery'),status=by('cinematic-status'),range=by('cinematic-time'),reduced=by('cinematic-reduced'),approve=by('cinematic-approve'),copy=by('cinematic-copy'),play=by('cinematic-play'),pause=by('cinematic-pause'),step=by('cinematic-step'),time=by('cinematic-time-label'),system=matchMedia('(prefers-reduced-motion: reduce)')
 let items=[],selected=null,raf=0,elapsed=0,duration=0
 function stop(){cancelAnimationFrame(raf);raf=0;pause.disabled=true;play.disabled=!items.length||system.matches||reduced.checked}
 function draw(){
  range.value=String(elapsed);time.textContent=Math.round(elapsed)+' / '+duration+' ms'
  for(const item of items){
   const t=Math.min(elapsed,item.c.plan.duration),xml=new DOMParser().parseFromString(renderFrame(item.c.plan,t,{reducedMotion:system.matches||reduced.checked}),'image/svg+xml')
   item.preview.replaceChildren(document.importNode(xml.documentElement,true))
  }
 }
 function clear(){stop();state.clear();items=[];selected=null;elapsed=duration=0;gallery.replaceChildren();range.value='0';range.disabled=play.disabled=step.disabled=approve.disabled=copy.disabled=true;time.textContent='0 ms';status.textContent='Load or author independent motion plans.'}
 function choose(item){selected=state.select(item.c.id);for(const i of items)i.button.setAttribute('aria-pressed',String(i===item));approve.disabled=false;copy.disabled=true;status.textContent='Selected '+item.c.plan.label+'. Approval is for plan export only.'}
 by('cinematic-example').addEventListener('click',()=>{clear();input.value=JSON.stringify(examplePlans,null,2)})
 by('cinematic-stage').addEventListener('click',()=>{
  clear()
  try{
   if(input.value.length>50000)throw Error('Plan input exceeds local budget')
   const candidates=state.stage(JSON.parse(input.value))
   duration=Math.max(...candidates.map(c=>c.plan.duration));range.max=String(duration);range.disabled=step.disabled=false
   items=candidates.map(c=>{
    const tile=document.createElement('div'),preview=document.createElement('div'),button=document.createElement('button')
    tile.className='cinematic-tile';preview.className='cinematic-frame';button.type='button';button.textContent=c.plan.label;button.setAttribute('aria-pressed','false')
    const item={c,preview,button};button.addEventListener('click',()=>choose(item));tile.append(preview,button);gallery.append(tile);return item
   })
   draw();stop();status.textContent='Independent plan previews ready. No reference fidelity or target-site validation claimed.'
  }catch(e){clear();status.textContent='Plan rejected: '+String(e.message).slice(0,160)}
 })
 input.addEventListener('input',clear)
 range.addEventListener('input',()=>{stop();elapsed=Number(range.value);draw()})
 step.addEventListener('click',()=>{stop();elapsed=Math.min(duration,elapsed+1000/60);draw()})
 play.addEventListener('click',()=>{
  if(raf||!items.length||system.matches||reduced.checked)return
  if(elapsed>=duration)elapsed=0
  const start=performance.now()-elapsed;play.disabled=true;pause.disabled=false
  function tick(now){elapsed=Math.min(duration,now-start);draw();if(elapsed<duration&&!document.hidden&&!system.matches&&!reduced.checked)raf=requestAnimationFrame(tick);else stop()}
  raf=requestAnimationFrame(tick)
 })
 pause.addEventListener('click',stop)
 function motionChange(){stop();if(items.length)draw()}
 reduced.addEventListener('change',motionChange);system.addEventListener('change',motionChange)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 approve.addEventListener('click',()=>{if(selected){state.approve(selected.id);approve.disabled=true;copy.disabled=false;status.textContent='Approved plan revision for export only.'}})
 copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(state.export());status.textContent='Approved motion plan copied; no project files changed.'}catch{status.textContent='Clipboard unavailable or approval invalid.'}})
 clear()
}
