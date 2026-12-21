// Local regular file only. No network or nested file protocols in the decoder.
import {openSync,closeSync,fstatSync,lstatSync,readSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {width,height,maxSamples,study} from './visual-study.mjs'

function analyze(file) {
  if(!file || !lstatSync(file).isFile()) throw Error('Expected one local PNG, JPEG or MP4 file.')
  const fd=openSync(file,'r')
  try {
    const info=fstatSync(fd)
    if(!info.isFile() || info.size>33554432) throw Error('Use a regular file up to 32 MiB.')
    const head=Buffer.alloc(12)
    readSync(fd,head,0,12,0)
    const format=head.toString('ascii',4,8)==='ftyp'?'mov':
      head.toString('hex',0,8)==='89504e470d0a1a0a'?'png_pipe':
      head.toString('hex',0,3)==='ffd8ff'?'jpeg_pipe':null
    if(!format) throw Error('Unsupported media header.')
    const video=format==='mov', bytes=width*height*4
    const result=spawnSync('ffmpeg',['-nostdin','-v','error','-xerror','-max_alloc','134217728',
      '-threads','2','-max_pixels','16777216','-protocol_whitelist','fd','-f',format,'-fd','3','-i','fd:',
      '-map','0:v:0','-an','-sn','-dn','-vf',(video?'fps=2:start_time=0,':'')+'scale='+width+':'+height+':flags=area',
      '-frames:v',String(video?maxSamples:1),'-pix_fmt','rgba','-f','rawvideo','pipe:1'],
      {stdio:['ignore','pipe','pipe',fd],timeout:15000,killSignal:'SIGKILL',maxBuffer:bytes*maxSamples+4096})
    const data=result.stdout
    if(result.status!==0 || !data?.length || data.length%bytes || (video && data.length<2*bytes))
      throw Error('Decode failed. Check FFmpeg fd support and use a still or a video of at least one second.')
    const report=study(Array.from({length:data.length/bytes},(_,i)=>data.subarray(i*bytes,(i+1)*bytes)))
    report.observed.sampleRateHz=video?2:null
    return report
  } finally {closeSync(fd)}
}
try {
  if(process.argv.length!==4 || process.argv[2]!=='--authorized') throw Error('Usage: node analyze-media.mjs --authorized LOCAL_FILE')
  console.log(JSON.stringify(analyze(process.argv[3]),null,2))
} catch(e) {
  console.error(e.code?'Could not open local media.':e.message)
  process.exitCode=1
}
