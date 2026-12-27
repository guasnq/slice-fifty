import {areas, score, deal, periods} from './rules.js'
const el = id => document.getElementById(id)
const plate = el('plate'), action = el('action'), sound = el('sound'), guide = el('guide')
const [a,b] = [...plate.querySelectorAll('canvas')].map(c => {
  c.width = c.height = 800
  return c.getContext('2d', {willReadFrequently:true})
})
const atlas = new Image()
const size = a.canvas.width
const count = periods.length
const store = {
  get(key){try{return localStorage.getItem('slice-fifty:'+key)} catch {return null}},
  set(key,val){try{localStorage.setItem('slice-fifty:'+key,val)} catch {}}
}
let best = Number(store.get('record')) || 0
el('best').textContent = best
let audio
sound.setAttribute('aria-pressed', store.get('audio') ?? 'true')
function effect(slice=false) {
  if(sound.getAttribute('aria-pressed')!=='true') return
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)()
    if(audio.state==='suspended') audio.resume()
    const osc = audio.createOscillator(), gain = audio.createGain(), t=audio.currentTime
    osc.type = slice?'triangle':'sine'
    osc.frequency.setValueAtTime(slice?1200:390,t)
    osc.frequency.exponentialRampToValueAtTime(slice?80:660,t+.09)
    gain.gain.setValueAtTime(.0001,t)
    gain.gain.exponentialRampToValueAtTime(.14,t+.009)
    gain.gain.exponentialRampToValueAtTime(.0001,t+.18)
    osc.connect(gain).connect(audio.destination)
    osc.start(t); osc.stop(t+.2)
  } catch { /* 无声模式仍可游玩 */ }
}
sound.onclick = () => {
  const enabled = sound.getAttribute('aria-pressed')!=='true'
  sound.setAttribute('aria-pressed',enabled)
  store.set('audio',enabled)
  effect()
}
let queue, round, total, phase='loading', cut, sums, start, frame, amplitude, lockUntil=0
function label(text) {
  action.querySelector('span').textContent = text
  plate.setAttribute('aria-label',text)
}
function swing(now) {
  const radians = (now-start)*2*Math.PI/periods[round]
  cut = Math.round(size/2 - amplitude*Math.cos(radians))
  guide.style.left = (100*cut/size)+'%'
  guide.style.transform = 'translateX(-50%)'
  frame = requestAnimationFrame(swing)
}
function showFood() {
  const [x,y,w,h,scale,name] = queue[round]
  const factor = size*scale/Math.max(w,h)
  el('food').classList.remove('split')
  a.clearRect(0,0,size,size)
  b.clearRect(0,0,size,size)
  a.save()
  a.translate(size/2,size/2)
  if(round) a.rotate((Math.random()-.5)*1.35)
  a.drawImage(atlas,x,y,w,h,-w*factor/2,-h*factor/2,w*factor,h*factor)
  a.restore()
  sums = areas(a.getImageData(0,0,size,size))
  amplitude = size*scale*.39
  guide.removeAttribute('hidden')
  el('left').hidden = el('right').hidden = true
  el('round').textContent = '第 '+(round+1)+' / '+count+' 刀'
  el('dots').replaceChildren(...periods.map((_,i)=>{
    const dot = document.createElement('i')
    if(i<=round) dot.className='lit'
    return dot
  }))
  el('hint').textContent = round ? '把'+name+'分成两半 · 已得 '+total+' 分' : '看准中间，把它分成两半'
  label('切一刀')
  phase='moving'
  start = performance.now()
  swing(start)
}
function slice() {
  cancelAnimationFrame(frame)
  phase='result'
  guide.setAttribute('hidden','')
  // 使用最后绘制的切割位置，落刀与屏幕一致。
  b.drawImage(a.canvas,cut,0,size-cut,size,cut,0,size-cut,size)
  a.clearRect(cut,0,size-cut,size)
  el('food').classList.add('split')
  const {left,right,points} = score(sums,cut)
  el('left').textContent=left
  el('right').textContent=right
  el('left').hidden = el('right').hidden = false
  total += points
  const final = round===count-1
  const record = total>best
  if(final && record){
    best=total
    el('best').textContent=best
    store.set('record',best)
  }
  el('hint').textContent = final ? (record?'新纪录！':'本局结束')+'  '+total+' / '+count*100+' 分' :
    (left===right?'完美平分！':points>=95?'好刀法！':'本刀 +'+points+' 分')+'  ·  累计 '+total+' 分'
  label(final?'再来一局':'下一刀')
}
function restart(){
  queue=deal()
  round=total=0
  showFood()
}
function play(){
  const t=performance.now()
  if(t<lockUntil || phase==='loading') return
  if(phase==='error'){location.reload();return}
  const cutting = phase==='moving'
  lockUntil=t+(cutting?430:210)
  effect(cutting)
  if(cutting) slice()
  else if(round===count-1) restart()
  else {round++;showFood()}
}
for(const target of [action,plate]){
  target.addEventListener('pointerdown',e=>{
    if(e.isPrimary && e.button===0) play()
  })
  target.addEventListener('click',e=>{if(!e.detail) play()})
}
window.addEventListener('keydown',e=>{
  if(e.code==='Space' && e.target!==sound) {
    e.preventDefault()
    if(!e.repeat) play()
  }
})
atlas.onload = ()=>{
  restart()
  action.disabled=plate.disabled=false
}
atlas.onerror = ()=>{
  phase='error'
  el('hint').textContent='图片加载失败，请重试'
  label('重试')
  action.disabled=false
}
atlas.src='picnic.webp'
