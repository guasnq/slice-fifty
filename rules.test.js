import {test} from 'node:test'
import assert from 'node:assert/strict'
import {score,areas,deal,periods} from './rules.js'
test('透明空洞和半透明边缘按面积计算',()=>{
  const sums=areas({width:5,data:[255,128,0,128,255,255,0,0,0,255].flatMap(a=>[0,0,0,a])})
  assert.deepEqual([...sums],[0,510,638,638,766,1276])
  assert.deepEqual(score(sums,2),{left:'50.0%',right:'50.0%',points:100})
  assert.equal(score(sums,3).points,100)
})
test('任意刀位两边百分比之和为100，越靠近对半得分越高',()=>{
  const sums=Array.from({length:360},(_,i)=>i)
  for(let i=0;i<sums.length;i++){
    const s=score(sums,i)
    assert.equal(parseFloat(s.left)+parseFloat(s.right),100)
    assert.equal(s.points,score(sums,359-i).points)
    if(i>0 && i<=179) assert.ok(s.points>=score(sums,i-1).points)
  }
})
test('每局五刀不重复，西瓜开局',()=>{
  for(let i=0;i<1000;i++){
    const entries=deal()
    assert.equal(entries.length,periods.length)
    assert.equal(new Set(entries).size,5)
    assert.equal(entries[0].at(-1),'西瓜')
  }
})

import {whole,chop,aim} from './chop.js'
const square=whole({width:800,height:800,data:new Uint8ClampedArray(800*800*4).fill(255)})
function area(p){
  return Math.abs(p.corners.reduce((sum,[x,y],i)=>{
    const [u,v]=p.corners[(i+1)%p.corners.length]
    return sum+x*v-y*u
  },0))/2
}
test('连续横切、竖切、斜切后各块拼回原面积',()=>{
  let parts=[square]
  for(const angle of [0,Math.PI/2,Math.PI/4,Math.PI*.75]){
    const first=parts.length
    parts=chop(parts,400,400,angle)
    assert.ok(parts.length>first)
    assert.ok(Math.abs(parts.reduce((s,p)=>s+area(p),0)-640000)<.01)
    assert.equal(parts.reduce((s,p)=>s+p.samples.length,0),square.samples.length)
  }
})
test('盘边空刀自动吸附到食物',()=>{
  assert.equal(aim([square],1000,1000,0).parts.length,2)
})
