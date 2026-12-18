import {createSelection,concepts} from './visual-assets.mjs'
const by=id=>document.getElementById(id)
const root=by('visual-asset-studio')
if(root){
 const state=createSelection(),gallery=by('asset-gallery'),status=by('asset-status'),source=by('asset-source'),approve=by('asset-approve'),copy=by('asset-copy'),context=by('asset-context')
 const recipe=by('asset-recipe'),metrics=by('asset-metrics')
 let selected=null,batch,selection
 const guidance=[
  'Balanced outlines suit mixed toolbars. Check fine detail at 16 px.',
  'Soft joins suit touch controls. Check interior spacing.',
  'Faceted edges emphasize direction. Check sharp joins at small sizes.',
  'A tighter footprint preserves adjacent whitespace. Check perceived weight.',
  'Broken contours reduce ink. Check whether the gaps obscure meaning.',
  'Filled mass emphasizes active states. Supply a separate state cue.'
 ]
 for(const name of concepts){const opt=document.createElement('option');opt.value=name;opt.textContent=name;by('asset-concept').append(opt)}
 function preview(item,size){
  if(item.style){const doc=new DOMParser().parseFromString(item.svg,'image/svg+xml');const svg=document.importNode(doc.documentElement,true);svg.setAttribute('width',String(size));svg.setAttribute('height',String(size));return svg}
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path')
  for(const [k,v] of Object.entries({viewBox:'0 0 24 24',width:size,height:size,fill:item.solid?'currentColor':'none',stroke:item.solid?'none':'currentColor','stroke-width':item.weight,'stroke-linecap':item.stroke,'stroke-linejoin':item.stroke==='square'?'miter':'round','aria-hidden':'true'}))svg.setAttribute(k,String(v))
  path.setAttribute('d',item.path);svg.append(path);return svg
 }
 function reset(){state.clear();metrics.textContent='';recipe.disabled=true;selection=null;gallery.replaceChildren();context.replaceChildren();source.value='';selected=null;approve.disabled=copy.disabled=true;status.textContent='Generate candidates to begin.'}
 function choose(item,button){
  selected=state.select(item.id);for(const b of gallery.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===button))
  context.replaceChildren()
  for(const theme of ['light','dark']){
   const row=document.createElement('div')
   row.className='asset-strip '+theme
   for(const size of [16,20,24,32,48])row.append(preview(item,size))
   context.append(row)
  }
  recipe.disabled=true
  const index=Array.from(gallery.children).indexOf(button)
  selection={...batch,index}
  const description=item.style
   ? batch.plans[index].map(shape=>shape.type).join(' + ')+'. Check gaps and silhouette against the intended function.'
   : guidance[index]
  metrics.textContent=item.concept+' · '+item.id+' · '+new TextEncoder().encode(item.svg).length+' bytes · '+description+' Decorative SVG. Label the parent action and verify contrast in both themes.'
  source.value=item.svg;approve.disabled=false;copy.disabled=true;status.textContent=item.family+' selected. Approval required for export.'
 }
 by('asset-generate').addEventListener('click',()=>{
  reset()
  try{
   const custom=by('asset-plan-mode').checked
   const weight=Number(by('asset-weight').value)
   batch={schema:1,standalone:by('asset-standalone').checked,revision:crypto.randomUUID(),concept:by(custom?'asset-label':'asset-concept').value}
   if(custom){
    batch.plans=JSON.parse(by('asset-plans').value)
    batch.style={technique:by('asset-technique').value,color:by('asset-color').value,corner:by('asset-corner').value,opticalSize:by('asset-optical').value,palette:by('asset-palette').value,stroke:weight}
   }else batch.options={count:Number(by('asset-count').value),weight}
   const items=custom?state.generatePlans(batch.concept,batch.plans,batch.style):state.generate(batch.concept,batch.options)
   for(const item of items){const b=document.createElement('button');b.type='button';b.className='asset-option';b.setAttribute('aria-pressed','false');b.append(preview(item,48),document.createTextNode(item.family));b.addEventListener('click',()=>choose(item,b));gallery.append(b)}
   status.textContent=items.length+' original procedural candidates. Select one to compare.'
  }catch(e){status.textContent='Generation rejected: '+String(e.message).slice(0,180)}
 })
 for(const id of ['asset-standalone','asset-concept','asset-count','asset-weight','asset-plan-mode','asset-label','asset-plans','asset-technique','asset-color','asset-corner','asset-optical','asset-palette'])by(id).addEventListener('change',reset)
 approve.addEventListener('click',()=>{if(!selected)return;state.approve(selected.id);approve.disabled=true;recipe.disabled=copy.disabled=false;status.textContent='Approved for export only. No project files changed.'})
 recipe.addEventListener('click',async()=>{
  try{
   state.export()
   await navigator.clipboard.writeText(JSON.stringify(selection))
   status.textContent='Recipe copied. Review the project file and approve separately in the local project tool.'
  }catch{status.textContent='Cannot copy recipe. Check permission and approval.'}
 })
 copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(state.export());status.textContent='Approved SVG copied. No project files changed.'}catch{status.textContent='Clipboard unavailable. Review and copy the source manually.'}})
 for(const id of ['asset-weight','asset-label','asset-plans'])by(id).addEventListener('input',reset)
 reset()
}
