// 刀风、切面脆响和汁液气泡在本地合成，不依赖网络音频。
let audio, bus, noise
export function enableSound(enabled) {
  if(bus) bus.gain.value=enabled ? .65 : 0
}
export function soundOf(kind,combo=0,bonus=false) {
  try {
    if(!audio){
      const ac=new (window.AudioContext||window.webkitAudioContext)()
      bus=ac.createGain()
      bus.gain.value=.65
      bus.connect(ac.destination)
      noise=ac.createBuffer(1,Math.ceil(ac.sampleRate*.4),ac.sampleRate)
      const d=noise.getChannelData(0)
      for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1
      audio=ac
    }
    if(audio.state==='suspended') audio.resume().catch(()=>{})
    const t=audio.currentTime
    function shape(src, delay, duration, volume, attack=.004){
      const env=audio.createGain()
      env.gain.setValueAtTime(0,t+delay)
      env.gain.linearRampToValueAtTime(volume,t+delay+attack)
      env.gain.exponentialRampToValueAtTime(.0001,t+delay+duration)
      src.connect(env).connect(bus)
    }
    function pop(low,high,delay,duration,volume){
      const o=audio.createOscillator()
      o.frequency.setValueAtTime(low,t+delay)
      o.frequency.exponentialRampToValueAtTime(high,t+delay+duration*.55)
      shape(o,delay,duration,volume)
      o.start(t+delay);o.stop(t+delay+duration)
    }
    function hiss(freq,delay,duration,volume,attack){
      const src=audio.createBufferSource(), filter=audio.createBiquadFilter()
      src.buffer=noise
      filter.type='bandpass'
      filter.frequency.setValueAtTime(freq,t+delay)
      filter.frequency.exponentialRampToValueAtTime(freq*.38,t+delay+duration)
      src.connect(filter)
      shape(filter,delay,duration,volume,attack)
      src.start(t+delay,Math.random()*.10,duration)
    }
    if(kind==='tap'){pop(380,690,0,.11,.17);return}
    hiss(3500,0,.118,.36,.018)
    pop(185,55,.023,.16,.45)
    const crisp=kind==='crisp'
    hiss(crisp?5600:1800,.025,.16,crisp?.6:.27,.002)
    for(let i=0;i<(crisp?10:5);i++){
      const delay=.036+Math.random()*.13
      if(crisp) hiss(2700+Math.random()*4500,delay,.038,.3,.001)
      else {
        const hz=(kind==='soft'?140:330)+Math.random()*360
        pop(hz,hz*1.85,delay,.039+Math.random()*.055,.12)
      }
    }
    if(bonus || combo>=2) {
      const f=640+Math.min(10,combo)*48
      pop(f,f*1.025,.07,.25,.10)
      if(bonus) pop(f*2.01,f*2,.073,.36,.065)
    }
  } catch { /* 浏览器禁用音频时仍能切分 */ }
}

const rand=(a,b)=>a+Math.random()*(b-a)
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
function star(ctx,r){
  ctx.beginPath()
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4, len=j%2?r*.36:r
    ctx.lineTo(len*Math.cos(a),len*Math.sin(a))
  }
  ctx.closePath()
}

export function effects(canvas){
  const ctx=canvas.getContext('2d')
  const drops=[],strokes=[]
  let raf=0
  function draw(t){
    ctx.clearRect(0,0,800,800)
    for(let i=drops.length-1;i>=0;i--){
      const d=drops[i], age=Math.max(0,t-d.start)/1000
      if(age>d.life){drops.splice(i,1);continue}
      const u=age/d.life
      const s=1-Math.pow(1-u,3)
      ctx.save()
      ctx.translate(d.x+d.dx*s,d.y+d.dy*s+age*age*640)
      ctx.rotate(d.tilt+age*d.spin)
      ctx.globalAlpha=Math.min(1,(1-u)*3)
      const r=d.r*(1-u*.52)
      ctx.fillStyle=d.color
      if(d.star){
        star(ctx,r*1.6)
        ctx.lineWidth=3; ctx.strokeStyle='#9b410b';ctx.stroke();ctx.fill()
      }else if(d.crumb){
        ctx.beginPath();ctx.roundRect(-r,-r*.55,r*2,r*1.1,4);ctx.fill()
      }else{
        ctx.beginPath();ctx.ellipse(0,0,r*(1.65-s*.6),r*.84,0,0,Math.PI*2);ctx.fill()
        ctx.beginPath();ctx.ellipse(-r*.35,-r*.32,r*.35,r*.16,0,0,Math.PI*2)
        ctx.fillStyle='#fffc';ctx.fill()
      }
      ctx.restore()
    }
    for(let i=strokes.length-1;i>=0;i--){
      const s=strokes[i],u=Math.max(0,(t-s.time)/195)
      if(u>=1){strokes.splice(i,1);continue}
      ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.angle)
      ctx.globalAlpha=1-u
      ctx.scale(1,1-u)
      ctx.beginPath()
      ctx.moveTo(-550+u*640,0);ctx.quadraticCurveTo(0,-28,570,0);ctx.quadraticCurveTo(60,21,-550+u*640,0)
      ctx.fillStyle='#fff';ctx.strokeStyle=s.bonus?'#ffcb00':'#ff9852';ctx.lineWidth=9
      ctx.stroke();ctx.fill();ctx.restore()
    }
    raf=(drops.length||strokes.length)?requestAnimationFrame(draw):0
  }
  return {
    clear(){drops.length=strokes.length=0;ctx.clearRect(0,0,800,800)},
    burst({x,y,angle},[kind,...colors],bonus,finish,extra=false){
      const time=performance.now()
      strokes.push({x,y,time,angle,bonus})
      const n=extra?0:reduced?4:(finish?48:23)+(bonus?19:0)
      for(let i=0;i<n;i++){
        const a=rand(0,Math.PI*2)
        const dist=(reduced?60:rand(145,finish?500:390))
        const spark=(bonus||finish)&&i%4===1
        const along=rand(-128,128)
        drops.push({
          x:x+along*Math.cos(angle),y:y+along*Math.sin(angle),
          dx:Math.cos(a)*dist,dy:Math.sin(a)*dist-125,tilt:a,spin:rand(-8,8),
          r:rand(7,21),color:spark?'#ffdc14':colors[i%colors.length],star:spark,
          start:time+rand(0,38),life:rand(.32,.76),crumb:kind==='crisp'
        })
      }
      if(!raf) raf=requestAnimationFrame(draw)
    }
  }
}
