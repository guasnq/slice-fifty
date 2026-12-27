// 图片坐标、显示宽度、食物名称。每局从西瓜开始，其余随机不重复。
export const foods = [
  [1,108,422,282,.78,'西瓜'], [432,0,394,418,.65,'草莓'], [845,0,409,418,.67,'芒果'],
  [0,422,412,418,.70,'甜甜圈'], [426,422,385,422,.68,'梨'], [820,422,434,420,.73,'煎蛋'],
  [0,850,403,404,.68,'蜜桃'], [405,892,419,350,.74,'橙子'], [825,887,429,315,.76,'牛角包']
]
export const periods = [3300,2950,2630,2310,2010]
export function deal(random = Math.random) {
  const choices = foods.slice(1)
  return [foods[0], ...periods.slice(1).map(() => choices.splice(Math.floor(random()*choices.length),1)[0])]
}

// 按每一列实际覆盖的像素面积累加，透明区域（例如甜甜圈中心）不计入。
export function areas({data,width}) {
  const sums = new Float64Array(width+1)
  for(let i=3; i<data.length; i+=4) sums[1+((i-3)/4)%width] += data[i]
  for(let i=1; i<=width; i++) sums[i] += sums[i-1]
  if(!sums[width]) throw Error('素材为空')
  return sums
}
export function score(sums,cut) {
  const l = Math.round(1000*sums[cut]/sums.at(-1))
  return {left:(l/10).toFixed(1)+'%', right:((1000-l)/10).toFixed(1)+'%', points:Math.round(100-Math.abs(500-l)/5)}
}

export const textures = {
  '西瓜':['juice','#ff3836','#ff7870','#fa393d','#ffb4ac','#60210d'],
  '草莓':['juice','#ed1340','#ff6677','#ffcb32'],
  '芒果':['juice','#ffb400','#ff7623','#ffcd32'],
  '甜甜圈':['crisp','#f679ac','#5cd2bf','#fff0a1','#9a4223'],
  '梨':['crisp','#a4cd03','#edfb6c','#82b216'],
  '煎蛋':['soft','#ffad00','#fff','#ffcf07'],
  '蜜桃':['juice','#ff98a6','#fa5573','#ffd0ab'],
  '橙子':['juice','#ff9f0e','#ffbf1a','#ff7231'],
  '牛角包':['crisp','#c86a18','#ffb632','#ffd579']
}
export const flow = {cutsPerDish:4,holdInterval:240,comboWindow:1900,charge:12,fever:8}
