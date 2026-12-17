import {createSelection,concepts} from './visual-assets.mjs'
const by=id=>document.getElementById(id)
const root=by('visual-asset-studio')
if(root){
 const state=createSelection(),gallery=by('asset-gallery'),status=by('asset-status'),source=by('asset-source'),approve=by('asset-approve'),copy=by('asset-copy'),context=by('asset-context')
 let selected=null
 for(const name of concepts){const opt=document.createElement('option');opt.value=name;opt.textContent=name;by('asset-concept').append(opt)}
 function preview(item,size){
  if(item.style){const doc=new DOMParser().parseFromString(item.svg,'image/svg+xml');const svg=document.importNode(doc.documentElement,true);svg.setAttribute('width',String(size));svg.setAttribute('height',String(size));return svg}
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path')
  for(const [k,v] of Object.entries({viewBox:'0 0 24 24',width:size,height:size,fill:item.solid?'currentColor':'none',stroke:item.solid?'none':'currentColor','stroke-width':item.weight,'stroke-linecap':item.stroke,'stroke-linejoin':item.stroke==='square'?'miter':'round','aria-hidden':'true'}))svg.setAttribute(k,String(v))
  path.setAttribute('d',item.path);svg.append(path);return svg
 }
 function reset(){state.clear();gallery.replaceChildren();context.replaceChildren();source.value='';selected=null;approve.disabled=copy.disabled=true;status.textContent='Generate candidates to begin.'}
 function choose(item,button){
  selected=state.select(item.id);for(const b of gallery.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===button))
  context.replaceChildren(preview(item,20),document.createTextNode(' '+item.concept+' navigation'),preview(item,48))
  source.value=item.svg;approve.disabled=false;copy.disabled=true;status.textContent=item.family+' selected. Approval required for export.'
 }
 by('asset-generate').addEventListener('click',()=>{
  reset()
  try{
   const custom=by('asset-plan-mode').checked
   const items=custom?state.generatePlans(by('asset-label').value,JSON.parse(by('asset-plans').value),{technique:by('asset-technique').value,color:by('asset-color').value,corner:by('asset-corner').value,opticalSize:by('asset-optical').value,palette:by('asset-palette').value,stroke:Number(by('asset-weight').value)}):state.generate(by('asset-concept').value,{count:Number(by('asset-count').value),weight:Number(by('asset-weight').value)})
   for(const item of items){const b=document.createElement('button');b.type='button';b.className='asset-option';b.setAttribute('aria-pressed','false');b.append(preview(item,48),document.createTextNode(item.family));b.addEventListener('click',()=>choose(item,b));gallery.append(b)}
   status.textContent=items.length+' original procedural candidates. Select one to compare.'
  }catch(e){status.textContent='Generation rejected: '+String(e.message).slice(0,180)}
 })
 for(const id of ['asset-concept','asset-count','asset-weight','asset-plan-mode','asset-label','asset-plans','asset-technique','asset-color','asset-corner','asset-optical','asset-palette'])by(id).addEventListener('change',reset)
 approve.addEventListener('click',()=>{if(!selected)return;state.approve(selected.id);approve.disabled=true;copy.disabled=false;status.textContent='Approved for export only. No project files changed.'})
 copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(state.export());status.textContent='Approved SVG copied. No project files changed.'}catch{status.textContent='Clipboard unavailable. Review and copy the source manually.'}})
 for(const id of ['asset-weight','asset-label','asset-plans'])by(id).addEventListener('input',reset)
 reset()
}
