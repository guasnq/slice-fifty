// 碎块共享同一张食物纹理，在食物坐标系里用刀线裁出两块凸多边形。
function half(vertices, distance, sign) {
  const result = []
  let a = vertices.at(-1), da = distance(a) * sign
  for (const b of vertices) {
    const db = distance(b) * sign
    if ((da < 0) !== (db < 0)) {
      const u = da / (da - db)
      result.push([a[0] + (b[0]-a[0])*u, a[1] + (b[1]-a[1])*u])
    }
    if (db >= 0) result.push(b)
    a = b
    da = db
  }
  return result
}

export function whole({data,width,height}) {
  // 用稀疏采样判断刀线是否切到实体，排除透明边缘和空洞。
  const samples = []
  for(let y=4;y<height;y+=8) for(let x=4;x<width;x+=8) {
    if(data[(y*width+x)*4+3]>115) samples.push([x,y])
  }
  return {samples, corners:[[0,0],[width,0],[width,height],[0,height]],x:0,y:0,vx:0,vy:0}
}

export function chop(pieces, x, y, angle) {
  const nx = -Math.sin(angle), ny = Math.cos(angle)
  const offset = nx*x + ny*y
  const result = []
  for(const part of pieces) {
    const distance = ([u,v]) => nx*(u+part.x) + ny*(v+part.y) - offset
    const groups = [[],[]]
    for(const p of part.samples) groups[Number(distance(p)>=0)].push(p)
    if (groups.some(g=>g.length<5)) { result.push(part); continue }
    for(const [i,samples] of groups.entries()) {
      const sign = i ? 1 : -1
      const force = sign * Math.min(230,110*Math.sqrt(part.samples.length/samples.length))
      result.push({samples,corners:half(part.corners,distance,sign),
        x:part.x+sign*nx*6,y:part.y+sign*ny*6,
        vx:part.vx+nx*force,vy:part.vy+ny*force})
    }
  }
  return result
}

export function aim(parts,x,y,angle) {
  const cut = chop(parts,x,y,angle)
  if(cut.length>parts.length) return {parts:cut,x,y,angle}
  // 手指从盘边划过时，刀锋自动吸附到最大一块的中间。
  const big=parts.reduce((a,b)=>a.samples.length>b.samples.length?a:b)
  const sum=big.samples.reduce(([x,y],[a,b])=>[x+a,y+b],[0,0])
  x=big.x+sum[0]/big.samples.length
  y=big.y+sum[1]/big.samples.length
  return {parts:chop(parts,x,y,angle),x,y,angle}
}
