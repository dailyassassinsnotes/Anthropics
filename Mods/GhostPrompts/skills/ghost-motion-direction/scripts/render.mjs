import {constants,copyFileSync,readFileSync,writeFileSync,mkdtempSync,rmSync,lstatSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {artboard,studyboard,studyCompositions,sequence,storyboard,compileScene,contactSheet} from './timeline.mjs'

function audio(scene) {
  // Samples are indexed directly from the frame clock. Soft attack and release avoid cuts.
  const rate=48000,perFrame=rate/scene.fps
  const samples=new Float32Array(scene.frames*perFrame)
  for (const tone of scene.cues) {
    const length=perFrame*tone.duration
    for (let i=0;i<length;i++) {
      const t=i/rate,phase=2*Math.PI*t*tone.hz
      samples[tone.frame*perFrame+i]+=.16*Math.sin(Math.PI*i/(length-1))**2*
        (Math.sin(phase)+.18*Math.sin(phase*2))*Math.exp(-3*t)
    }
  }
  const bytes=Buffer.alloc(samples.length*2)
  samples.forEach((s,i)=>bytes.writeInt16LE(Math.round(32767*Math.tanh(s)),i*2))
  return bytes
}
function video(scene,path,sound) {
  const dir=mkdtempSync(join(tmpdir(),'ghost-frames-'))
  try {
    let bytes=0
    for (let i=0;i<scene.frames;i++) {
      const svg=scene.frame(i)
      bytes+=Buffer.byteLength(svg)
      if (bytes>64*1024*1024) throw Error('Render exceeds the 64 MiB intermediate budget.')
      writeFileSync(join(dir,'frame-'+i+'.svg'),svg,{flag:'wx'})
    }
    const args=['-hide_banner','-loglevel','error','-nostdin','-n','-framerate',String(scene.fps),
      '-f','image2','-c:v','librsvg','-i','frame-%d.svg']
    if (sound) {
      writeFileSync(join(dir,'score.pcm'),audio(scene),{flag:'wx'})
      args.push('-f','s16le','-ar','48000','-ac','1','-i','score.pcm','-c:a','aac','-b:a','128k')
    }
    args.push('-vf','scale=1280:720:flags=lanczos,setsar=1','-c:v','libx264','-threads','3',
      '-pix_fmt','yuv420p','-crf','17','-movflags','+faststart','result.mp4')
    const proc=spawnSync('ffmpeg',args,{cwd:dir,timeout:180000,killSignal:'SIGKILL',maxBuffer:65536})
    if (proc.status!==0) throw Error('Render failed. Check FFmpeg with librsvg and libx264, space and time budget.')
    const check=spawnSync('ffprobe',['-v','error','-show_entries','stream=codec_type,nb_frames,width,height,duration',
      '-of','json','result.mp4'],{cwd:dir,timeout:15000,encoding:'utf8'})
    if (check.status!==0) throw Error('Could not verify output with ffprobe.')
    const streams=JSON.parse(check.stdout).streams
    const v=streams.find(s=>s.codec_type==='video'),a=streams.find(s=>s.codec_type==='audio')
    if (Number(v?.nb_frames)!==scene.frames || v.width!==1280 || v.height!==720 ||
      !(Math.abs(Number(v.duration)-scene.frames/scene.fps)<.002) || !!a!==sound ||
      (sound && !(Math.abs(Number(a.duration)-Number(v.duration))<.04))) throw Error('Unexpected encoded streams.')
    copyFileSync(join(dir,'result.mp4'),path,constants.COPYFILE_EXCL)
  } finally {rmSync(dir,{recursive:true,force:true})}
}

try {
  const [command,file,out,option,...extra]=process.argv.slice(2)
  const valid=(command==='demo'||command==='check')?!out:
    command==='art'?out?.endsWith('.json') && /^[1-9][0-9]{0,5}$/.test(option):
    command==='study'?out?.endsWith('.json') && option===undefined:
    command==='video'?out?.endsWith('.mp4') && [undefined,'--sound'].includes(option):
    ['still','sheet'].includes(command) && out?.endsWith('.svg') && (option===undefined || (command==='still' && /^\d+$/.test(option)))
  if (extra.length || !file || !valid) throw Error('Check the command and file extensions.')
  if (command==='demo') {
    if(!file.endsWith('.json')) throw Error('Use a new .json file.')
    const demo=storyboard([{label:'Valley light',value:128},{label:'Rising mist',value:246},{label:'Nightfall',value:384}])
    writeFileSync(file,JSON.stringify(demo,null,2)+'\n',{flag:'wx'})
  } else {
    const stat=lstatSync(file)
    if (!stat.isFile() || stat.size>262144) throw Error('Choose a regular JSON file up to 256 KiB.')
    let input
    try {input=JSON.parse(readFileSync(file,'utf8'))} catch {throw Error('Invalid scene JSON.')}
    if(command==='art') {
      const report=input
      input=sequence(studyCompositions.map((_,i)=>artboard(i,30,report,Number(option))))
      writeFileSync(out,JSON.stringify(input,null,2)+'\n',{flag:'wx'})
    }
    if(command==='study') {
      const report=input
      input=sequence(studyCompositions.map(([name],i)=>{
        const shot=studyboard([{label:name,value:i+1}],i,'FORM STUDIES',30,report)
        shot.layers.at(-1).text='0'+(i+1)+'  /  06'
        return shot
      }))
      writeFileSync(out,JSON.stringify(input,null,2)+'\n',{flag:'wx'})
    }
    const scene=compileScene(input)
    if (command==='video') video(scene,out,option==='--sound')
    if (command==='still') writeFileSync(out,scene.frame(option===undefined?scene.poster:Number(option)),{flag:'wx'})
    if (command==='sheet') writeFileSync(out,contactSheet(scene),{flag:'wx'})
    console.log(JSON.stringify({command,fps:scene.fps,frames:scene.frames,poster:scene.poster,sound:option==='--sound'}))
  }
} catch(error) {
  console.error(error.code?'Check input and output paths. Existing files are preserved.':error.message)
  process.exitCode=1
}
