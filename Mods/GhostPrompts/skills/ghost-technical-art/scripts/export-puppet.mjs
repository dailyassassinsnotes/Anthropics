// Run explicitly with Node, never when merely rewriting a prompt.
import { writeFileSync } from 'node:fs'
import { buildRig, designs, glb } from './face-rig.mjs'

const [dest, design='Sprout', ...args]=process.argv.slice(2)
if (!dest?.endsWith('.glb') || args.some(v=>!v.trim()) || (args.length && args.length!==5))
  throw Error('Expected new.glb [design [Smile JawOpen Blink Furrow Sad]]')
const rig=buildRig(designs.findIndex(([name])=>name===design))
writeFileSync(dest,glb(rig,args.length?args.map(Number):[0,0,0,0,0]),{flag:'wx'})
