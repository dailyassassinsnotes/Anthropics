/* Independent bounded vector construction. No upstream geometry or executable markup. */
export const renderSupport=Object.freeze({
 technique:Object.freeze(['line','filled']),
 color:Object.freeze(['mono','duo','multi']),
 corner:Object.freeze(['round','sharp']),
 opticalSize:Object.freeze(['small','medium','large']),
 palette:Object.freeze(['studio','ink-seal','celadon'])
})
function keys(o,allowed){
 if(!o||typeof o!=='object'||Array.isArray(o)||Object.getPrototypeOf(o)!==Object.prototype||Object.keys(o).some(k=>!allowed.includes(k)))throw Error('Unexpected geometry or contract field')
}
function num(n,min,max){
 if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max)throw Error('Number outside geometry bounds')
 return n
}
export function normalizeStyle(input={}){
 keys(input,['technique','color','corner','opticalSize','stroke','palette'])
 const s={technique:'line',color:'mono',corner:'round',opticalSize:'medium',stroke:1.6,palette:'studio',...input}
 for(const [k,v] of Object.entries(renderSupport))if(!v.includes(s[k]))throw Error('Unsupported render dimension: '+k)
 num(s.stroke,1,10)
 const cap={small:2.5,medium:4,large:10}[s.opticalSize]
 if(s.stroke>cap)throw Error('Stroke exceeds selected optical-size budget')
 return Object.freeze(s)
}
/* Color roles per layer. ink-seal: sumi ink, vermilion seal, indigo. celadon: ink, celadon glaze, restrained gold. Each accent keeps at least 3:1 contrast on light paper. */
const palettes=Object.freeze({studio:['currentColor','#397b83','#b67a42'],'ink-seal':['currentColor','#b3352a','#3d5a73'],celadon:['currentColor','#4f7f6c','#8f6f2a']})
function renderShape(o,s){
 keys(o,['type','cx','cy','r','rx','ry','x','y','width','height','points','layer'])
 const layer=o.layer??0
 if(!Number.isInteger(layer)||layer<0||layer>2)throw Error('Invalid layer')
 if((s.color==='mono'&&layer!==0)||(s.color==='duo'&&layer>1))throw Error('Layer incompatible with color mode')
 const margin=1+s.stroke/2, high=24-margin
 const coord=n=>num(n,margin,high)
 let tag,attrs
 if(o.type==='circle'){
  keys(o,['type','cx','cy','r','layer'])
  const x=coord(o.cx),y=coord(o.cy),r=num(o.r,.5,12)
  if(x-r<margin||x+r>high||y-r<margin||y+r>high)throw Error('Circle exceeds safe area')
  tag='circle';attrs='cx="'+x+'" cy="'+y+'" r="'+r+'"'
 }else if(o.type==='ellipse'){
  keys(o,['type','cx','cy','rx','ry','layer'])
  const x=coord(o.cx),y=coord(o.cy),rx=num(o.rx,.5,12),ry=num(o.ry,.5,12)
  coord(x-rx);coord(x+rx);coord(y-ry);coord(y+ry)
  if(rx===ry){tag='circle';attrs='cx="'+x+'" cy="'+y+'" r="'+rx+'"'}
  else{tag='ellipse';attrs='cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'"'}
 }else if(o.type==='cubic'){
  keys(o,['type','points','layer'])
  // The convex hull bounds the full curve including both control handles.
  if(!Array.isArray(o.points)||o.points.length!==4)throw Error('Expected four curve points')
  const points=o.points.map(p=>{
   if(!Array.isArray(p)||p.length!==2)throw Error('Invalid curve point')
   return coord(p[0])+','+coord(p[1])
  })
  if(new Set(points).size<3)throw Error('Degenerate curve')
  tag='path';attrs='d="M'+points[0]+' C'+points.slice(1).join(' ')+'"'
 }else if(o.type==='rect'){
  keys(o,['type','x','y','width','height','layer'])
  const x=coord(o.x),y=coord(o.y),w=num(o.width,.5,24),h=num(o.height,.5,24)
  if(x+w>high||y+h>high)throw Error('Rectangle exceeds safe area')
  tag='rect';attrs='x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(s.corner==='round'?Math.min(w,h,2)/2:0)+'"'
 }else if(o.type==='polygon'||o.type==='polyline'){
  keys(o,['type','points','layer'])
  if(!Array.isArray(o.points)||o.points.length<(o.type==='polygon'?3:2)||o.points.length>24)throw Error('Invalid point count')
  const points=o.points.map(p=>{if(!Array.isArray(p)||p.length!==2)throw Error('Invalid point');return coord(p[0])+','+coord(p[1])})
  if(new Set(points).size<(o.type==='polygon'?3:2))throw Error('Degenerate point list')
  tag=o.type;attrs='points="'+points.join(' ')+'"'
 }else throw Error('Unsupported primitive')
 const color=palettes[s.palette][layer]
 const fill=s.technique==='filled'&&tag!=='polyline'&&tag!=='path'?color:'none'
 const stroke=s.technique==='filled'&&tag!=='polyline'&&tag!=='path'?'none':color
 return {markup:'<'+tag+' '+attrs+' fill="'+fill+'" stroke="'+stroke+'"/>',geometry:tag+' '+attrs}
}
export function compilePlans(concept,plans,input={}){
 if(typeof concept!=='string'||!concept.trim()||concept.length>120||/[<>\u0000-\u001f]/.test(concept))throw Error('Invalid semantic label')
 const style=normalizeStyle(input)
 if(!Array.isArray(plans)||plans.length<2||plans.length>6)throw Error('Supply 2–6 independent geometry plans')
 const rendered=plans.map((plan,i)=>{
  if(!Array.isArray(plan)||plan.length<1||plan.length>(style.opticalSize==='small'?8:16))throw Error('Primitive budget exceeded')
  const shapes=plan.map(o=>renderShape(o,style)),body=shapes.map(x=>x.markup).join('')
  const px={small:16,medium:32,large:64}[style.opticalSize]
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="'+px+'" height="'+px+'" stroke-width="'+style.stroke+'" stroke-linecap="'+(style.corner==='round'?'round':'butt')+'" stroke-linejoin="'+(style.corner==='round'?'round':'bevel')+'" aria-hidden="true">'+body+'</svg>'
  return Object.freeze({id:'plan:'+i,concept:concept.trim(),family:'Original plan '+(i+1),svg,style,geometryKey:JSON.stringify(shapes.map(x=>x.geometry).sort())})
 })
 if(new Set(rendered.map(x=>x.geometryKey)).size!==rendered.length)throw Error('Plans must differ in geometry, not only color or shape ordering')
 return Object.freeze(rendered)
}
