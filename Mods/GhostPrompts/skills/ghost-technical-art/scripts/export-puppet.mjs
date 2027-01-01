// Run explicitly with Node, never when merely rewriting a prompt.
import {writeFileSync,readFileSync,lstatSync} from 'node:fs'
import {buildRig,designs,glb,inspectPuppet} from './face-rig.mjs'

const [dest, design, ...args]=process.argv.slice(2)
if(dest==='--check') {
  if(!design?.endsWith('.glb') || args.length) throw Error('Expected --check puppet.glb')
  const info=lstatSync(design)
  if(!info.isFile() || info.size>2097152) throw Error('Expected a local Ghost puppet up to 2 MiB.')
  console.log(JSON.stringify(inspectPuppet(readFileSync(design))))
} else {
  if (!dest?.endsWith('.glb') || args.some(v=>!v.trim()) || (args.length && args.length!==5))
    throw Error('Expected new.glb [design [Smile JawOpen Blink Furrow Sad]]')
  const rig=buildRig(designs.findIndex(([name])=>name===(design??'Sprout')))
  const weights=args.length?args.map(Number):[0,0,0,0,0]
  const bytes=glb(rig,weights)
  inspectPuppet(bytes,{rig,weights})
  writeFileSync(dest,bytes,{flag:'wx'})
  console.log(JSON.stringify(inspectPuppet(readFileSync(dest),{rig,weights})))
}
