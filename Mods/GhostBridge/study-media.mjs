import {width,height,maxSamples,study} from './visual-study.mjs'

function waitFor(video,event,signal,action) {
  return new Promise((resolve,reject)=>{
    const finish=error=>{
      clearTimeout(timer)
      signal.removeEventListener('abort',fail)
      video.removeEventListener(event,ready)
      video.removeEventListener('error',fail)
      if(error) reject(error)
      else resolve()
    }
    const ready=()=>finish()
    const fail=()=>finish(Error('Video unavailable or unsupported. Choose stills instead.'))
    const timer=setTimeout(fail,5000)
    signal.addEventListener('abort',fail)
    video.addEventListener(event,ready)
    video.addEventListener('error',fail)
    try {signal.throwIfAborted();action()} catch {fail()}
  })
}

export async function measureMedia(file,signal) {
  if(!file || !file.size || file.size>32*1024*1024) throw Error('Choose one local file up to 32 MiB.')
  const head=new Uint8Array(await file.slice(0,12).arrayBuffer())
  signal.throwIfAborted()
  const starts=(bytes,start=0)=>bytes.every((n,i)=>head[start+i]===n)
  const image=starts([137,80,78,71,13,10,26,10]) || starts([255,216,255])
  const movie=starts([102,116,121,112],4) || starts([26,69,223,163])
  if(!image && !movie) throw Error('Use a PNG, JPEG, MP4 or WebM file.')
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  const frames=[]
  const sample=node=>{
    signal.throwIfAborted()
    ctx.clearRect(0,0,width,height)
    ctx.drawImage(node,0,0,width,height)
    frames.push(ctx.getImageData(0,0,width,height).data)
  }
  if(image) {
    const bitmap=await createImageBitmap(file,{resizeWidth:width,resizeHeight:height,resizeQuality:'high'})
    try {sample(bitmap)} finally {bitmap.close()}
  } else {
    const video=document.createElement('video')
    video.muted=true
    video.preload='auto'
    const url=URL.createObjectURL(file)
    try {
      await waitFor(video,'loadeddata',signal,()=>{video.src=url})
      if(!(video.videoWidth*video.videoHeight>0 && video.videoWidth*video.videoHeight<=16777216 &&
        Number.isFinite(video.duration) && video.duration>=1)) throw Error('Choose video of at least 1 s and up to 16 MP per frame.')
      const count=Math.min(maxSamples,Math.floor(video.duration*2))
      for(let i=0;i<count;i++) {
        await waitFor(video,'seeked',signal,()=>{video.currentTime=(i+.5)/2})
        sample(video)
      }
    } finally {
      video.removeAttribute('src')
      video.load()
      URL.revokeObjectURL(url)
    }
  }
  return study(frames)
}
