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
