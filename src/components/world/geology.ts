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
  const positions: number[] = [], shades: number[] = []
  const count = Math.max(1, Math.ceil((span.end - span.start) / 0.75))
  // The seam is common to both bands, and all rock stays outside the clear floor.
  const levels = band === 'base' ? [-0.68, -0.30, 0.12, 0.38] : [0.38, height * 0.37, height * 0.67, height * 0.90]
  type P = [number, number, number]
  const point = (i: number, row: number, outer: boolean): P => {
    const s = span.start + (span.end - span.start) * i / count
    const level = levels[row]
    const n = noise(s, level, span.side)
    const y = level === 0.38 ? level : level + (level < 0 ? 0 : (n - 0.5) * 0.17)
    const lateral = span.side * (halfWidth + (outer ? 0.48 + n * 0.32 : 0.035 + n * 0.14))
    return along === 'x' ? [s, y, lateral] : [lateral, y, s]
  }
  const tri = (a: P,b: P,c: P,k: number) => { positions.push(...a,...b,...c); shades.push(k) }
  const quad = (a: P,b: P,c: P,d: P,k: number) => { tri(a,b,c,k); tri(a,c,d,Math.min(1.18,k + 0.035)) }
  for (let i=0;i<count;i++) {
    for (let j=0;j<levels.length-1;j++) {
      const k = 0.78 + noise(i,j,span.start+span.side) * 0.36
      for (const outer of [false,true]) quad(point(i,j,outer),point(i+1,j,outer),point(i+1,j+1,outer),point(i,j+1,outer),k)
    }
    const top = levels.length - 1
    quad(point(i,top,false),point(i+1,top,false),point(i+1,top,true),point(i,top,true),1.04)
    quad(point(i,0,false),point(i+1,0,false),point(i+1,0,true),point(i,0,true),0.82)
  }
  for (const i of [0,count]) for (let j=0;j<levels.length-1;j++) {
    quad(point(i,j,false),point(i,j,true),point(i,j+1,true),point(i,j+1,false),0.88)
  }
  const top=levels.length-1
  const selectionRails = [
    Array.from({length:count+1},(_,i)=>point(i,0,false)),
    Array.from({length:count+1},(_,i)=>point(i,0,true)),
    Array.from({length:count+1},(_,i)=>point(i,top,false)),
    Array.from({length:count+1},(_,i)=>point(i,top,true)),
  ]
  return { positions, shades, selectionRails }
}

// Only reveal the far wall; top-down inspection reveals the entire floor.
export function showUpperWall(side: -1 | 1, lateral: number, vertical: number, horizontal: number): boolean {
  if (vertical > Math.max(0.1, horizontal) * 2.2) return false
  return side * lateral < 0
}
