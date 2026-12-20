// Small CPU z-buffer for a deterministic, offline preview, including headless browsers.
// The same displaced triangles feed the GLB writer. Lighting here is illustrative.
export function raster({faces,color},points,yaw,size) {
  const sin=Math.sin(yaw*Math.PI/180),cos=Math.cos(yaw*Math.PI/180)
  const p=new Float32Array(points.length), depth=new Float32Array(size*size).fill(-Infinity)
  const pixels=new Uint8ClampedArray(size*size*4), scale=size/2.86
  for(let i=0;i<points.length;i+=3) {
    p[i]=size/2+scale*(cos*points[i]-sin*points[i+2])
    p[i+1]=size/2-scale*(points[i+1]-.08)
    p[i+2]=sin*points[i]+cos*points[i+2]
  }
  const srgb=c=>255*(c<=.0031308?12.92*c:1.055*Math.pow(c,1/2.4)-.055)
  for(let k=0;k<faces.length;k+=3) {
    const a=faces[k]*3,b=faces[k+1]*3,c=faces[k+2]*3
    const x=p[a],y=p[a+1],z=p[a+2]
    const u=p[b]-x,v=p[b+1]-y,w=p[b+2]-z,r=p[c]-x,s=p[c+1]-y,t=p[c+2]-z
    const det=u*s-v*r
    if(det>=-1e-7) continue
    const nx=(v*t-w*s)*scale,ny=(w*r-u*t)*scale
    const brightness=.32+.77*Math.max(0,(.38*nx+.58*ny-.72*det)/Math.hypot(nx,ny,det))
    const red=srgb(brightness*color[a]),green=srgb(brightness*color[a+1]),blue=srgb(brightness*color[a+2])
    const x0=Math.max(0,Math.floor(Math.min(x,p[b],p[c]))),x1=Math.min(size-1,Math.ceil(Math.max(x,p[b],p[c])))
    const y0=Math.max(0,Math.floor(Math.min(y,p[b+1],p[c+1]))),y1=Math.min(size-1,Math.ceil(Math.max(y,p[b+1],p[c+1])))
    for(let j=y0;j<=y1;j++) for(let i=x0;i<=x1;i++) {
      const h=((i+.5-x)*s-(j+.5-y)*r)/det,l=((j+.5-y)*u-(i+.5-x)*v)/det
      if(h<0 || l<0 || h+l>1) continue
      const d=z+h*w+l*t,at=j*size+i
      if(d<=depth[at]) continue
      depth[at]=d
      pixels[at*4]=red
      pixels[at*4+1]=green
      pixels[at*4+2]=blue
      pixels[at*4+3]=255
    }
  }
  return pixels
}
