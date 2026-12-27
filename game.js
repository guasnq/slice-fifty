import {areas,score,deal,periods,flow,foods,textures} from './rules.js?v=3'
import {effects,enableSound,soundOf} from './effects.js'
import {board} from './board.js'

const el=id=>document.getElementById(id)
const main=document.querySelector('main')
const plate=el('plate'), action=el('action'), sound=el('sound'), guide=el('guide')
const [a,b]=[...el('food').querySelectorAll('canvas')].map(canvas=>{
  canvas.width=canvas.height=800
  return canvas.getContext('2d',{willReadFrequently:true})
})
const cuts=board(a.canvas), fx=effects(el('fx'))
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const atlas=new Image()
const store={
  get(key){try{return localStorage.getItem('slice-fifty:'+key)}catch{return null}},
  set(key,value){try{localStorage.setItem('slice-fifty:'+key,value)}catch{}}
}
let free=true, phase='loading', current, queue, round, total, cut, sums, start, frame, amplitude
let combo, hits, charge, fever, last, angle, mark, pointer, hold, next, expire, clearText
let best=Number(store.get('record'))||0
let longest=Number(store.get('combo'))||0
let enabled=store.get('audio')!=='false'
sound.setAttribute('aria-pressed',enabled)
sound.onclick=()=>{
  enabled=!enabled
  sound.setAttribute('aria-pressed',enabled)
  store.set('audio',enabled)
  enableSound(enabled)
  if(enabled) soundOf('tap')
}
function label(text) {
  action.querySelector('span').textContent=text
  plate.setAttribute('aria-label',free?'滑动或点击切开食物':text)
}
function pulse(item,frames,duration){
  if(reduce)return
  item.getAnimations().filter(a=>!a.effect.pseudoElement).forEach(a=>a.cancel())
  item.animate(frames,{duration,easing:'ease-out'})
}
function feedback(line,words,streak,bonus,finish){
  const material=textures[current[5]]
  if(enabled) soundOf(material[0],streak,bonus)
  fx.burst(line,material,bonus,finish)
  if(line.cross) fx.burst(line.cross,material,true,false,true)
  if(!reduce) navigator.vibrate?.(bonus?[18,26,12]:10)
  pulse(plate,[{transform:'translateY(0)'},{transform:'translateY(1.1%)'},{transform:'translateY(-.7%)'},{transform:'none'}],135)
  const praise=el('praise')
  clearTimeout(clearText)
  praise.className=''
  void praise.offsetHeight
  praise.textContent=words
  praise.className=bonus?'shout gold':'shout'
  clearText=setTimeout(()=>praise.textContent='',530)
}
function meter() {
  main.classList.toggle('fever',free&&fever>0)
  const n=free?(fever?flow.fever:flow.charge):periods.length
  const on=free?(fever||charge):(round+1)
  el('round').textContent=free?(fever?'双刀时刻':'爆汁能量'):'第 '+(round+1)+' / '+n+' 刀'
  el('dots').replaceChildren(...Array.from({length:n},(_,i)=>{
    const dot=document.createElement('i')
    if(i<on)dot.className='lit'
    return dot
  }))
}
function showFood() {
  cuts.stop()
  if(free){
    if(!queue.length){
      const rest=foods.filter(f=>f!==current)
      while(rest.length)queue.push(rest.splice(Math.floor(Math.random()*rest.length),1)[0])
    }
    current=queue.shift()
  }else current=queue[round]
  const [x,y,w,h,scale,name]=current
  const factor=800*scale/Math.max(w,h)
  el('food').classList.remove('split')
  a.clearRect(0,0,800,800)
  b.clearRect(0,0,800,800)
  a.save()
  a.translate(400,400)
  if(free?total:round)a.rotate((Math.random()-.5)*(free?.48:1.35))
  a.drawImage(atlas,x,y,w,h,-w*factor/2,-h*factor/2,w*factor,h*factor)
  a.restore()
  const pixels=a.getImageData(0,0,800,800)
  el('left').hidden=el('right').hidden=true
  action.classList.remove('waiting')
  pulse(el('food'),[{transform:'scale(.68)'},{transform:'scale(1.055)',offset:.68},{transform:'none'}],165)
  meter()
  phase='moving'
  if(free){
    cuts.start(pixels)
    hits=0
    guide.setAttribute('hidden','')
    if(!total)el('hint').textContent='在盘子上划一刀，试试手感'
    label('按住连切')
  }else{
    sums=areas(pixels)
    amplitude=800*scale*.39
    guide.removeAttribute('hidden')
    el('hint').textContent=round?'把'+name+'分成两半 · 已得 '+total+' 分':'看准中间，把它分成两半'
    label('切一刀')
    start=performance.now()
    swing(start)
  }
}
function swing(now) {
  const radians=(now-start)*2*Math.PI/periods[round]
  cut=Math.round(400-amplitude*Math.cos(radians))
  guide.style.left=(100*cut/800)+'%'
  guide.style.transform='translateX(-50%)'
  frame=requestAnimationFrame(swing)
}
function precision() {
  cancelAnimationFrame(frame)
  phase='result'
  guide.setAttribute('hidden','')
  b.drawImage(a.canvas,cut,0,800-cut,800,cut,0,800-cut,800)
  a.clearRect(cut,0,800-cut,800)
  el('food').classList.add('split')
  const {left,right,points}=score(sums,cut)
  el('left').textContent=left
  el('right').textContent=right
  el('left').hidden=el('right').hidden=false
  total+=points
  const final=round===periods.length-1
  const record=total>best
  if(final&&record){
    best=total
    el('best').textContent=best
    store.set('record',best)
  }
  combo=points>=90?combo+1:0
  const praise=left===right?'完美平分！':points>=98?'神之一刀！':combo>=2?combo+' 连准！':points>=90?'漂亮！':'+'+points+' 分'
  feedback({x:cut,y:400,angle:Math.PI/2},praise,combo,points>=95,final)
  el('hint').textContent=final?(record?'新纪录！':'本局结束')+' '+total+' / 500 分':'本刀 +'+points+' 分 · 累计 '+total+' 分'
  action.classList.add('waiting')
  label(final?'再来一局':'下一盘…')
  next=setTimeout(()=>{
    if(final){
      phase='over'
      action.classList.remove('waiting')
    }else{
      round++
      showFood()
    }
  },final?420:930)
}
function rapid(x=400,y=400,direction){
  const now=performance.now()
  if(phase!=='moving'||now-last<78)return
  combo=now-last<flow.comboWindow?combo+1:1
  last=now
  if(combo>longest){
    longest=combo
    store.set('combo',longest)
    el('best').textContent=longest
    pulse(el('best'),[{transform:'scale(1.3)'},{transform:'scale(1)'}],185)
  }
  const bonus=fever>0
  if(bonus) fever--
  else if(++charge===flow.charge){fever=flow.fever;charge=0}
  const finish=++hits===flow.cutsPerDish
  total++
  angle=direction??(angle+Math.PI*.47+(Math.random()-.5)*.64)
  const line=cuts.strike(x,y,angle,finish,bonus)
  const words=fever===flow.fever?'双刀开启！':finish?combo+' 连切！':combo>1?'× '+combo:({juice:'爆汁！',soft:'噗叽！',crisp:'咔嚓！'})[textures[current[5]][0]]
  feedback(line,words,combo,bonus||fever===flow.fever,finish)
  meter()
  el('hint').textContent='已切 '+total+' 刀 · '+(fever?'双刀剩 '+fever+' 刀':combo+' 连击')
  clearTimeout(expire)
  expire=setTimeout(()=>{el('hint').textContent='已切 '+total+' 刀 · '+(fever?'双刀已就绪！':'划动或按住连切')},flow.comboWindow)
  if(finish){
    phase='serving'
    next=setTimeout(showFood,225)
  }
}
function release(){
  pointer=null
  clearTimeout(hold)
  action.classList.remove('held')
}
function reset(isFree){
  release()
  clearTimeout(next);clearTimeout(expire);clearTimeout(clearText)
  cancelAnimationFrame(frame)
  fx.clear()
  cuts.stop()
  el('praise').textContent=''
  free=isFree
  main.classList.toggle('free',free)
  el('free').setAttribute('aria-pressed',free)
  el('timed').setAttribute('aria-pressed',!free)
  el('recordName').textContent=free?'最高连击':'最佳'
  el('best').textContent=free?longest:best
  total=round=combo=hits=charge=fever=angle=0
  last=-Infinity
  queue=free?[foods[0]]:deal()
  showFood()
}
function tap(){
  if(phase==='error'){location.reload();return}
  if(phase==='over'){reset(false);return}
  if(phase!=='moving')return
  if(free)rapid()
  else precision()
}
function repeat(){
  if(phase==='moving')rapid()
  hold=setTimeout(repeat,phase==='serving'?285:flow.holdInterval)
}
function position(e){
  const r=plate.getBoundingClientRect()
  return {x:(e.clientX-r.left)*800/r.width,y:(e.clientY-r.top)*800/r.height}
}
for(const target of [action,plate]){
  target.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||pointer!=null)return
    if(!free||phase==='error'){tap();return}
    pointer=e.pointerId
    target.setPointerCapture(pointer)
    if(target===action){
      action.classList.add('held')
      repeat()
    }else mark={...position(e),moved:false}
  }
  target.onpointerup=e=>{
    if(e.pointerId!==pointer)return
    if(target===plate&&!mark.moved)rapid(mark.x,mark.y)
    release()
  }
  target.onlostpointercapture=target.onpointercancel=e=>{if(e.pointerId===pointer)release()}
  target.onclick=e=>{if(!e.detail)tap()}
}
plate.onpointermove=e=>{
  if(e.pointerId!==pointer||!free||!plate.hasPointerCapture(pointer))return
  const p=position(e),dx=p.x-mark.x,dy=p.y-mark.y
  if(Math.hypot(dx,dy)<(mark.moved?175:52))return
  if(performance.now()-last<105)return
  rapid((mark.x+p.x)/2,(mark.y+p.y)/2,Math.atan2(dy,dx))
  mark={...p,moved:true}
}
window.addEventListener('blur',release)
document.addEventListener('visibilitychange',()=>{if(document.hidden)release()})
window.addEventListener('keydown',e=>{
  if(e.code!=='Space'||[sound,el('free'),el('timed')].includes(e.target))return
  e.preventDefault()
  if(e.repeat||pointer!=null)return
  if(free&&phase!=='error'){pointer='key';repeat()}
  else tap()
})
window.addEventListener('keyup',e=>{if(e.code==='Space'&&pointer==='key')release()})
atlas.onload=()=>{
  reset(true)
  action.disabled=plate.disabled=false
  el('free').onclick=()=>{if(!free)reset(true)}
  el('timed').onclick=()=>{if(free)reset(false)}
}
atlas.onerror=()=>{
  phase='error'
  el('hint').textContent='图片加载失败，请重试'
  label('重试')
  action.disabled=false
}
atlas.src='picnic.webp'
