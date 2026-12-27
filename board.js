import {whole, aim} from './chop.js'

export function board(canvas) {
  const context=canvas.getContext('2d')
  const original=document.createElement('canvas')
  original.width=original.height=canvas.width
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  let parts=[], id, previous, lastHit, flying
  function paint(now) {
    const delta=Math.max(0,Math.min(.04,(now-previous)/1000))
    const age=now-lastHit
    previous=now
    context.clearRect(0,0,800,800)
    for(const p of parts){
      if(flying){
        p.vy+=delta*2450
        p.rotation+=p.spin*delta
      } else {
        const drag=Math.exp(-9*delta)
        p.vx*=drag
        p.vy*=drag
      }
      p.x+=p.vx*delta
      p.y+=p.vy*delta
      context.save()
      context.translate(p.x,p.y)
      if(flying){
        context.globalAlpha=Math.max(0,1-(age/265)**2)
        context.translate(p.cx,p.cy)
        context.rotate(p.rotation)
        context.translate(-p.cx,-p.cy)
      }
      context.beginPath()
      for(const [x,y] of p.corners) context.lineTo(x,y)
      context.closePath()
      context.clip()
      context.drawImage(original,0,0)
      context.globalCompositeOperation='source-atop'
      context.lineWidth=9
      context.strokeStyle='#fff8cdba'
      context.stroke()
      context.restore()
    }
    if(age<(flying?270:415)) id=requestAnimationFrame(paint)
  }
  return {
    stop(){cancelAnimationFrame(id)},
    start(pixels){
      this.stop()
      original.getContext('2d').putImageData(pixels,0,0)
      parts=[whole(pixels)]
    },
    strike(x,y,angle,finish,bonus){
      this.stop()
      const result=aim(parts,x,y,angle)
      parts=result.parts
      if(bonus && parts.length<30){
        const cross=aim(parts,result.x,result.y,angle+Math.PI/2)
        parts=cross.parts
        result.cross=cross
      }
      flying=finish&&!reduce
      if(flying) for(const p of parts){
        const center=p.samples.reduce(([u,v],[a,b])=>[u+a,v+b],[0,0])
        p.cx=center[0]/p.samples.length
        p.cy=center[1]/p.samples.length
        p.vx+=(p.cx-400)*3.4
        p.vy+=(p.cy-400)*3.4-360
        p.rotation=0
        p.spin=(Math.random()-.5)*9
      }
      previous=lastHit=performance.now()
      paint(lastHit)
      return result
    }
  }
}
