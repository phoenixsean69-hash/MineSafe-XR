// M10: deterministic indexed lofts. A section lies in the Y/Z plane at X.
export type Ring = { x:number; points:readonly (readonly [number,number])[] }
export function loftData(rings:readonly Ring[], caps=true) {
  if(rings.length<2)throw Error('A loft needs at least two sections')
  const n=rings[0].points.length
  if(n<3||rings.some((r,i)=>!Number.isFinite(r.x)||r.points.length!==n||i>0&&r.x<=rings[i-1].x||r.points.some(p=>!p.every(Number.isFinite))))throw Error('Invalid loft sections')
  const positions:number[]=[],uvs:number[]=[],indices:number[]=[]
  const vertex=(x:number,y:number,z:number,u:number,v:number)=>{const i=positions.length/3;positions.push(x,y,z);uvs.push(u,v);return i}
  for(let j=0;j<rings.length;j++){
    const r=rings[j];for(let i=0;i<=n;i++){const [y,z]=r.points[i%n];vertex(r.x,y,z,i/n,(r.x-rings[0].x)/(rings[rings.length-1].x-rings[0].x))}
  }
  // Points CCW in Y/Z: outward on sides, -X/+X end normals.
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=b+n+1,d=a+n+1;indices.push(a,b,c,a,c,d)}
  if(caps)for(const end of [0,rings.length-1]){
    const r=rings[end],cy=r.points.reduce((s,p)=>s+p[0],0)/n,cz=r.points.reduce((s,p)=>s+p[1],0)/n
    const center=vertex(r.x,cy,cz,.5,.5),first=positions.length/3
    const extent=Math.max(...r.points.map(p=>Math.max(Math.abs(p[0]-cy),Math.abs(p[1]-cz))),1e-6)*2
    for(const [y,z] of r.points)vertex(r.x,y,z,.5+(y-cy)/extent,.5+(z-cz)/extent)
    for(let i=0;i<n;i++){const a=first+i,b=first+(i+1)%n;indices.push(center,...(end?[a,b]:[b,a]))}
  }
  return {positions,uvs,indices,seams:rings.map((_,j)=>[j*(n+1),j*(n+1)+n] as const)}
}
export function chamferRing(x:number,low:number,high:number,half:number,bevel:number):Ring {
  const b=Math.min(bevel,(high-low)/3,half/2)
  if(!(b>0))throw Error('Invalid profile dimensions')
  return {x,points:[[low,-half+b],[low+b,-half],[high-b,-half],[high,-half+b],[high,half-b],[high-b,half],[low+b,half],[low,half-b]]}
}
export function airfoilRing(x:number,chord:number,thickness:number,twist:number,offset:number):Ring {
  const c=Math.cos(twist),s=Math.sin(twist)
  return {x,points:Array.from({length:12},(_,i)=>{const a=i*Math.PI/6,u=Math.cos(a)*chord/2,v=Math.sin(a)*thickness/2;return [offset+u*c-v*s,u*s+v*c] as const})}
}
