import {compilePlans} from './style-contract.mjs'
/* Original procedural symbols; no upstream geometry or network access. */
export const concepts=Object.freeze(['dashboard','search','settings','shield','analytics','folder'])
export const families=Object.freeze(['Precision','Rounded','Angular','Compact','Open','Solid'])
const paths={
 dashboard:['M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z','M4 4h16v16H4z M4 10h16 M10 10v10','M4 4h16v5H4z M4 13h9v7H4z M17 13h3v7h-3z','M5 5h14v14H5z M12 5v14 M5 12h14','M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5 M9 9h6v6H9z','M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z'],
 search:['M15 15l5 5 M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0','M15 15l5 5 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0','M6 4h8l4 4v6l-4 4H8l-4-4V8z M17 17l4 4','M14 14l5 5 M15 10a5 5 0 1 1-10 0 5 5 0 0 1 10 0','M16 14a7 7 0 1 0-2 2 M16 16l5 5','M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M16 15l5 5-2 2-5-5z'],
 settings:['M4 6h16 M4 12h16 M4 18h16 M8 4v4 M16 10v4 M11 16v4','M4 6h6m4 0h6 M4 12h10m4 0h2 M4 18h3m4 0h9 M10 4v4h4V4z M14 10v4h4v-4z M7 16v4h4v-4z','M4 5h16 M4 12h16 M4 19h16 M9 3l2 2-2 2-2-2z M15 10l2 2-2 2-2-2z M9 17l2 2-2 2-2-2z','M6 5h12 M6 12h12 M6 19h12 M10 3v4 M14 10v4 M9 17v4','M5 4v16 M12 4v16 M19 4v16 M3 8h4 M10 15h4 M17 10h4','M4 5h16v3H4z M4 11h16v3H4z M4 17h16v3H4z'],
 shield:['M12 3l8 4v5q0 5-8 9-8-4-8-9V7z M8 12l3 3 5-6','M12 3q4 3 8 4v5q0 6-8 9-8-3-8-9V7q4-1 8-4z M8 12l3 3 5-6','M12 2l8 5v7l-8 8-8-8V7z M8 12l3 3 5-6','M12 4l7 3v6l-7 7-7-7V7z M9 12l2 2 4-4','M12 3l8 4v5 M20 14q-1 4-8 7-8-4-8-9V7l4-2 M8 12l3 3 5-6','M12 3l8 4v5q0 5-8 9-8-4-8-9V7z'],
 analytics:['M4 4v16h16 M7 16l4-5 4 2 5-7','M4 4v16h16 M7 15q3-5 6-3t7-6','M4 20h16 M7 16v-4 M12 16V8 M17 16V4','M5 19h14 M8 15v-3 M12 15V9 M16 15V5','M4 19h16 M5 15l5-4 4 2 6-8 M17 5h3v3','M4 12h4v8H4z M10 8h4v12h-4z M16 4h4v16h-4z'],
 folder:['M3 7h7l2 3h9v10H3z','M3 8q0-2 2-2h5l2 3h7q2 0 2 2v7q0 2-2 2H5q-2 0-2-2z','M3 6h8l3 3h7v11H3z','M5 7h6l2 3h6v9H5z','M3 8V6h7l3 3h8v3 M3 11v8h18v-4','M3 6h8l3 3h7v11H3z']
}
export function generate(concept,{count=6,weight=1.6}={}){
 if(!concepts.includes(concept)||!Number.isInteger(count)||count<2||count>6||!Number.isFinite(weight)||weight<1||weight>2.5)throw new TypeError('Invalid asset parameters')
 return Object.freeze(families.slice(0,count).map((family,i)=>{
  const path=paths[concept][i],solid=i===5,stroke=i===1?'round':i===2?'square':'round'
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="'+(solid?'currentColor':'none')+'" stroke="'+(solid?'none':'currentColor')+'" stroke-width="'+weight+'" stroke-linecap="'+stroke+'" stroke-linejoin="'+(i===2?'miter':'round')+'" aria-hidden="true"><path d="'+path+'"/></svg>'
  return Object.freeze({id:concept+':'+i+':'+weight,concept,family,path,solid,stroke,weight,svg})
 }))
}
export function createSelection(){
 let candidates=[],selected=null,approved=null,revision=0
 function stage(next){revision++;candidates=Object.freeze(next.map(x=>Object.freeze({...x,id:revision+':'+x.id})));selected=approved=null;return candidates}
 return Object.freeze({
  generate(concept,options){return stage(generate(concept,options))},
  generatePlans(concept,plans,style){return stage(compilePlans(concept,plans,style))},
  select(id){const item=candidates.find(x=>x.id===id);if(!item)throw Error('Unknown candidate');selected=item;approved=null;return item},
  approve(id){if(!selected||selected.id!==id)throw Error('Select exact candidate first');approved=selected;return approved},
  export(){if(!approved||approved!==selected)throw Error('Approval required');return approved.svg},
  clear(){candidates=[];selected=approved=null}
 })
}
