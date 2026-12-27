// Deterministic visual geology; not a geotechnical or structural model.
export type RockBand = 'base' | 'upper'
export type WallSpan = { side: -1 | 1; start: number; end: number }
export type Opening = { side: -1 | 1; center: number; width: number }

export function wallSpans(length: number, opening?: Opening): WallSpan[] {
  const result: WallSpan[] = []
  for (const side of [-1, 1] as const) {
    if (opening?.side !== side) { result.push({ side, start: -length / 2, end: length / 2 }); continue }
    const a = Math.max(-length / 2, opening.center - opening.width / 2)
    const b = Math.min(length / 2, opening.center + opening.width / 2)
    if (a > -length / 2) result.push({ side, start: -length / 2, end: a })
    if (b < length / 2) result.push({ side, start: b, end: length / 2 })
  }
  return result
}

export function supportStations(length: number, opening?: Opening): number[] {
  const stations: number[] = []
  for (let s = -length / 2 + 0.8; s <= length / 2 - 0.8; s += 2.2) {
    if (!opening || Math.abs(s - opening.center) > opening.width / 2 + 0.35) stations.push(s)
  }
  return stations
}

function noise(x: number, y: number, seed: number) {
  const n = Math.sin(x * 12.9898 + y * 78.233 + seed * 19.19) * 43758.5453
  return n - Math.floor(n)
}

export function rockBand(span: WallSpan, halfWidth: number, height: number, along: 'x' | 'z', band: RockBand) {
  // G03: coherent, bounded visual rock relief. The walkable footprint is unchanged.
  const positions: number[] = [], shades: number[] = [], normals: number[] = [], uvs: number[] = []
  type P = [number, number, number]
  type UV = [number, number]
  const length = span.end - span.start
  const count = Math.max(1, Math.ceil(length / 0.23))
  const bottom = band === 'base' ? -0.68 : 0.38
  const top = band === 'base' ? 0.38 : Math.max(0.48, height * 0.90)
  const rows = Math.max(2, Math.ceil((top - bottom) / 0.22))
  const smooth = (v: number) => v * v * (3 - 2 * v)
  const lerp = (a: number,b: number,t: number) => a + (b - a) * t
  const field = (x: number,y: number,seed: number) => {
    const ix=Math.floor(x), iy=Math.floor(y), fx=smooth(x-ix), fy=smooth(y-iy)
    return lerp(lerp(noise(ix,iy,seed),noise(ix+1,iy,seed),fx),lerp(noise(ix,iy+1,seed),noise(ix+1,iy+1,seed),fx),fy)
  }
  const point = (i: number, j: number, outer: boolean): P => {
    const s = span.start + length * i / count, level = lerp(bottom,top,j/rows)
    const seed = span.side + (along === 'x' ? 11 : 23)
    // Ease relief to the original edge at segment ends; do not intrude into routes.
    const edge = smooth(Math.min(1,Math.max(0,Math.min(s-span.start,span.end-s)/0.36)))
    const broad = field(s*1.45,level*1.65,seed)
    const medium = field(s*3.3,level*3.7,seed+31)
    const fine = field(s*6.5,level*7.1,seed+67)
    const ridge = Math.pow(1-Math.abs(2*medium-1),3)
    const relief = edge*(0.22*broad+0.13*ridge+0.055*fine)
    const lateral = span.side*(halfWidth+(outer?0.58+relief*0.48:0.035+relief))
    // Shared base/upper seam stays at exactly 0.38 m. Top edge has real relief.
    const verticalMask = smooth(Math.min(1,Math.abs(level-0.38)/0.28))
    const y = level + (level>0.38 ? edge*verticalMask*(field(s*2.1,level*1.1,seed+97)-0.5)*0.18 : 0)
    return along==='x'?[s,y,lateral]:[lateral,y,s]
  }
  const cross = (a:P,b:P,c:P):P => {
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2]
    return [y*w-z*v,z*u-x*w,x*v-y*u]
  }
  const dot=(a:P,b:P)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
  const normalize=(p:P):P=>{const m=Math.hypot(...p)||1;return [p[0]/m,p[1]/m,p[2]/m]}
  // Each patch shares vertices for normal calculation, but preserves hard cap edges.
  // Explicit winding gives correct interior/exterior normals in both orientations.
  const patch=(grid:P[][], outward:P, uvFor:(p:P)=>UV)=>{
    const width=grid[0].length, vertices=grid.flat(), sums=vertices.map(()=>[0,0,0] as P), faces:number[][]=[]
    const tri=(a:number,b:number,c:number)=>{
      let n=cross(vertices[a],vertices[b],vertices[c])
      if(dot(n,outward)<0){[b,c]=[c,b];n=cross(vertices[a],vertices[b],vertices[c])}
      faces.push([a,b,c]);for(const k of [a,b,c])for(let d=0;d<3;d++)sums[k][d]+=n[d]
    }
    for(let j=0;j<grid.length-1;j++)for(let i=0;i<width-1;i++){
      const a=j*width+i,b=a+1,c=a+width+1,d=a+width
      if((i+j)%2===0){tri(a,b,c);tri(a,c,d)}else{tri(a,b,d);tri(b,c,d)}
    }
    const ns=sums.map(normalize)
    for(const face of faces){
      for(const k of face){positions.push(...vertices[k]);normals.push(...ns[k]);uvs.push(...uvFor(vertices[k]))}
      const p=vertices[face[0]];shades.push(0.91+0.16*field(p[0]*0.8+p[2]*0.8,p[1]*0.8,43))
    }
  }
  const lateralDir=(sign:number):P=>along==='x'?[0,0,sign]:[sign,0,0]
  const longitudinalDir=(sign:number):P=>along==='x'?[sign,0,0]:[0,0,sign]
  const sideUV=(p:P):UV=>[(along==='x'?p[0]:p[2])/2,p[1]/2]
  const capUV=(p:P):UV=>[p[0]/2,-p[2]/2]
  const endUV=(p:P):UV=>[(along==='x'?p[2]:p[0])/2,p[1]/2]
  const rail=(j:number,outer:boolean)=>Array.from({length:count+1},(_,i)=>point(i,j,outer))
  const surface=(outer:boolean)=>Array.from({length:rows+1},(_,j)=>rail(j,outer))
  patch(surface(false),lateralDir(-span.side),sideUV)
  patch(surface(true),lateralDir(span.side),sideUV)
  patch([rail(rows,false),rail(rows,true)],[0,1,0],capUV)
  patch([rail(0,false),rail(0,true)],[0,-1,0],capUV)
  for(const i of [0,count])patch(Array.from({length:rows+1},(_,j)=>[point(i,j,false),point(i,j,true)]),longitudinalDir(i===0?-1:1),endUV)
  const selectionRails=[rail(0,false),rail(0,true),rail(rows,false),rail(rows,true)]
  return { positions, shades, selectionRails, normals, uvs }
}


// Only reveal the far wall; top-down inspection reveals the entire floor.
export function showUpperWall(side: -1 | 1, lateral: number, vertical: number, horizontal: number): boolean {
  if (vertical > Math.max(0.1, horizontal) * 2.2) return false
  return side * lateral < 0
}
