import type { Boundary, PlanXY } from './compiler'
import type { Vec3 } from './project'

export type WallQuality = 'performance' | 'detail'
export type WallBand = 'base' | 'upper'
type Rails = Vec3[][]
type WallRails = Record<WallBand, Rails>
export type JoinedWallMeshData = {
  positions: Float32Array; normals: Float32Array; uvs: Float32Array
  base: Uint32Array; upper: Uint32Array; cutCap: Uint32Array; topCap: Uint32Array
  rails: WallRails[]; chains: number; stations: number; endCaps: number
}
const EPS = 1e-6
const CUT = .38
const BOTTOM = -.68
const clamp = (n:number,a:number,b:number) => Math.min(b,Math.max(a,n))
const smooth = (n:number) => { const t=clamp(n,0,1); return t*t*(3-2*t) }
const lerp = (a:number,b:number,t:number) => a+(b-a)*t
const key = (p:PlanXY) => `${Math.round(p[0]*1e5)},${Math.round(p[1]*1e5)}`
const length = (e:Boundary) => Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1])
const outward = (e:Boundary):PlanXY => {const l=length(e);return [(e.b[1]-e.a[1])/l,-(e.b[0]-e.a[0])/l]}
const crown = (e:Boundary) => Math.max(.48,e.height*.90)

// Directed union boundaries have the walkable floor on their left. Only connect
// unambiguous one-in/one-out junctions: point-touching islands stay separate.
function boundaryChains(walls:readonly Boundary[]) {
  const incoming=new Map<string,number[]>(),outgoing=new Map<string,number[]>()
  const add=(map:Map<string,number[]>,k:string,i:number)=>{const v=map.get(k);if(v)v.push(i);else map.set(k,[i])}
  for(let i=0;i<walls.length;i++){const e=walls[i];if(length(e)>EPS){add(outgoing,key(e.a),i);add(incoming,key(e.b),i)}}
  const next=walls.map(e=>{const k=key(e.b),a=incoming.get(k),b=outgoing.get(k);return a?.length===1&&b?.length===1?b[0]:-1})
  const prev=walls.map(e=>{const k=key(e.a),a=incoming.get(k),b=outgoing.get(k);return a?.length===1&&b?.length===1?a[0]:-1})
  const seen=new Set<number>(),chains:{edges:number[];closed:boolean}[]=[]
  const walk=(start:number)=>{if(seen.has(start)||length(walls[start])<=EPS)return;const edges:number[]=[];let i=start;while(i>=0&&!seen.has(i)){seen.add(i);edges.push(i);i=next[i]}chains.push({edges,closed:i===start})}
  walls.forEach((_,i)=>{if(prev[i]<0)walk(i)})
  walls.forEach((_,i)=>walk(i))
  return chains
}
function miter(a:PlanXY,b:PlanXY):PlanXY {
  const dot=a[0]*b[0]+a[1]*b[1],d=1+dot
  if(d<.05)return b
  const x=(a[0]+b[0])/d,z=(a[1]+b[1])/d,m=Math.hypot(x,z)
  const k=Math.min(1,1.8/Math.max(EPS,m))
  return [x*k,z*k]
}
// One world-space field, rather than restarting the noise at every curved segment.
function hash(x:number,z:number,y:number) {const v=Math.sin(x*127.1+z*311.7+y*74.7)*43758.5453;return v-Math.floor(v)}
function field(x:number,z:number,y:number) {
  const a=Math.floor(x),b=Math.floor(z),c=Math.floor(y),u=smooth(x-a),v=smooth(z-b),w=smooth(y-c)
  const layer=(k:number)=>lerp(lerp(hash(a,b,k),hash(a+1,b,k),u),lerp(hash(a,b+1,k),hash(a+1,b+1,k),u),v)
  return lerp(layer(c),layer(c+1),w)
}
// M09B: low-resolution geometry sample of the supplied Rock Face 03 height map.
// Averaged from the original 16-bit map; periodic bilinear lookup, no network or GPU readback.
const rockHeightAlphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
const rockHeightGrid = "acrsnihjdcgaWZbkpnkonqreYVZcmoopbeejggaUWbXZbaYUgqmieLGGFMKCAAJZgZhkhiiggkhbbcXblmlmpstmZaYYdgehffhkiceiikhgecbbjnjebMHELPOINLOefacdcjmklpmaaXLNWbhjlppiXUVadbbcffjnoowxqruttrhaXcldbMJMNOLMKIKedXacYhpponjZWOFDGFPUXZaSUWababdfghmqtvz-xvz_xujaXcjfYLIMHLLQJJDMUXWXZcmppngYWQLHCFOMNOMMVZbdggghoqtttwy___--xvoghebYSIHDEIMTTPNJHYidbgkgsvmdSSUOHLVKNPOQVWceklmquuttv_______zwlqmkbVOHGACJMMMTPNHSljilhTcplfUKOQNPRJPTRVYVZdnoouxvuz_________ynsnmbVLHEEBHNWQMMLSbqlimmhZigfYTQNSVWSUUSYWVabdqswxvv______----zpnimdTKHDFDFPYYSQKbnqqpqqqjjjfdbXVVXVVWWUYYYbdbhu_-yx-_____z-zyzukgedUNFCDEDJZfcYVhptzysrgjkjirhdaebVYZaaXXZccgfn-___________zzz-pkcbaZICBDEDQehcfksu__wwneggn_rfiicaflhfbWWbehmnsz______________uphgecRB89BDHbddipwwy_xwwjghnzrkoobZcfjnjfbcglspnu______________-viigccZ8228IWVYcmwzxwyuoifikuqnnkbXZchnkjgcenvwurwx____________-trjmehgJ014C1ERdgqw-tuvrkkpnrroohaWZcggfggednw___vsyz__________vqporeibC002B00DYafowyxvpkoqorquwngcfjadceggcjry___zvx__________vqruunjgS000B006QXcptvxsrmqstrswztpsz_rfehfehosx_____xz_____zz__uutqnqjgU4006006NVdnrrqvxqpqmkqtzzvy___vrokijxsu-____-xz-zzyy-__qostpoljU7000008GTVfnmorosmichot___z____yrjhmyxqwy___zxzyuttv___uquuuqkhX70000698LUdfhlknnmYYfpv________slpqruvutwz_xrrwvqmorv___vrorpfZWG410099AIVagmmkiklkcjty___y____pmsssruxtvzzullprojhkt__zrmkliYVWH330088AANYhlmlnlosnpt-_ril___zqxusrpuwvrtunghjmnkjfqvwtmjhhbKGC100009A86JZjkoqsssusou_xhgh-_yutxyzstxxxspniecejjfdfonpniiggbG7101000DB8AEVjqrx-zwvyuwyffffxxvsry__vvy__voieaZXadbYgqolheeeebR9003000D7DAFYhqsvx-z___tjbbchuxrrr-__y____ukcbXVSRWWXbhkhcbcbcaXK202000B68JFbptwvwz____-eXXZgrsops-__-____lgbXWSRORVYXadccaaaZWSK500003E43BIhsvxz_____-ugWWVaqnosx--y____xedZXTRNLLQUSUXVXXWUUQNIE90003B60LPmstxyyuopricXQNXtnltzy-ysu___mZVVVOMKJKJMPTUUWYWRONMLE90000579PUbedkieZTSQQSROJb_sjrtrvrimsuxaTVUUOHHHHIINRWZYYVSOMMME4000047NMWYeZbcaOKMMNORRNi_vqqolsphjkoqRNNQQFCBEDEIMPXYUQOOONLKJ300000ALXVfcSOMGDEQYRORTVnyvuvnmqojjlniRQUQPLG6BDGJMOQTUQMLMMJFB3002402NRQWMLGD96BMRPOTUemusrqqmrrkklmbXUSONKQHCEFJNNNLOPMKKJGD70000000GPOPMGCCBBGOQPOQSjnqqooolvpmnmlZZYRLIINOGGHMMLLJKLKLLJED50000000HLNQPG88CGOPOOOPSfmnoqqolsqooogVWWTNIGIHFHIMLLMMLKLMLIFB3000000CJIOPOMGCDEKLKLOPTalqospqqtzupsfWXWSMGEDBHFIKLNMMKJJJOLHD5000000BJIKPRVPLJKMKLONNOWkrwvsvwx_qhcVVRUSMFB88JLEHLNMLJJJILMJF9000000BIHKNVYWQNPQTVQNKLUlu__u_socNRVWWQPSMFA96EJCDILNNLIHIJIJF40000008HIHMSUUSNPSaYROIIcot__ulaTROQVVVYPOPKE78DFGCCEIJMJIHHFEC40000006HFFIMPRURSVaYWSNLaqutplfWSQPORVTNLRUOG76ACFI879AFIFFECB900000003FFDEKNRXbUQXYXQPQSbehfebUMLMMMPRMGMTRMF99AFGFCEFEFGEDA9B00000000E89FLNQVaWNRUROPRUUVVXZVSMKLNLPPLHNROOPHD9EFFC9BAAB8A97C00000000A55GLMINSWIMMJLOSUVUTVWTSSJJONPMKILMLLLJHFEHGFA789A4697G00000002A12BMNJFKQLKLJKMPVUSVYXTTSONOPSPLGHHKJHGHFEIJHE868512339000028036238LOKJKOMSQPPMLPRSTVdcXWVOPQTROFBEKJGGFFGHJJHF76112004300005262BGJQNLONQXieSPLJKKMRUbgeeeWPQQPPNIFFHFEFHMOOIMTD8100102000000066UPVYRQPTQXigQNGHJJLOVcgfgfcQMMONOMQJFHGHJOUTLQTQD52125000000007KZPQONMQXTPTOHILFIOOMZhhfdeaKKNNOPOQTJJIIIJPQMSVSKA4240010050208VbVKSYZOWWNNSUNDHKSVTXeaddZTKGLLNQQTWTOJHIILONVXRLL772011100000AZYWUTXYXSaTRWZaLGQTXZdgVWVVUPGDFPTRRPPRQGILLOQSSRONF102430340005QPdbVQPRTTRQTQSVQRTUWfaOXUacaUOFMQGJIFGMOIKLMONPPMKI90001103100ANVmmhWOQQNNQVPOQOLROMLLQWafgeaUMMTHHOFBAIMKLGKJMRQMNM4013230005HPVkntZWRQPSRWWRSOOPGADLQVVZcbZYWROEDHHFAFGFMKHJMTNMOPB00111222BLPReoylZXaZYTSVVUUWTQPHIKPUTYaZZXRLD9HOLKMJEDFJFJIHGJND00032766EIKSbfkijlkZZSRUUVUWZVOHJDAIPPPMTTNKD7CPNPROIBBIHEEDCCD5000364BDENGUWUSbhlgXUMMPVWXVZddWRYXXUGB9XbXPGCAHLPUSKDEJJMMHC700006A86849GJRUPJPbjfYWPJMTVXYcinmabehiSOJITQSUTKJIKQSJFIOOMMI900039C99979AAFbWPHNZjmcOPMMQVZahnnkjhjqojYYZMGLUZTQKIOMKGMVOKLJC0067BC889879BJeaNHJRfieWKOPSXWahookmoptrmfaWSRPTehbcWXSQRKIIGFGGHB97ACDB766ADThcNHIRdgeZVPQTWWYdmqnlnrsrmicYYYaeejhifWSVZWQGHJKKJG777DGB9469HZgfQCHVikefdXSVVUWYhponknqpkhdffcfgikkkhdYZaYXVTQOLKK8CCFD6E9EHIPOVLFGXjhhjgcVVSTYWZlmljikhgfiljjjikklmjggdYXaZYUQLJIAEFBC3AADNUORLHJRbggkiggbRSVWUTaffgfeehmospnkknloomouneddbaZTPKGCEIIE17IALZXQShZghghhgllcPTZaYRUaabbbbkljllmkloiffkrtuojdabWVUOOKMOIA70CBDTWRYmkjhflkqplbTXdjmhWbbfaXbihihggbffVQKQZknjfcbbTWYYfWJIKH85CB7JVUbmqplmnhkjdWWbjomjfgnpbWWbfkmnfNSdgZaUSUaYXXWUQYnhidNMLKHBBH6AR"
function rockHeight(u:number,v:number) {
  const x=(u-Math.floor(u))*64,y=(v-Math.floor(v))*64
  const a=Math.floor(x),b=Math.floor(y),s=x-a,t=y-b
  const at=(i:number,j:number)=>rockHeightAlphabet.indexOf(rockHeightGrid[((j+64)%64)*64+(i+64)%64])/63
  return lerp(lerp(at(a,b),at(a+1,b),s),lerp(at(a,b+1),at(a+1,b+1),s),t)
}
type Station = {x:number;z:number;dx:number;dz:number;top:number;u:number}

/** Visual-only rock shell. Floor footprints, navigation and dimensions are unchanged.
 *  Every connected boundary is a shared indexed strip. Portal ends alone get end caps.
 *  Base/upper surfaces share normals; the inspection cut has its own planar cap.
 */
export function buildJoinedWallMesh(walls:readonly Boundary[],elevation:number,quality:WallQuality='performance'):JoinedWallMeshData {
  const chains=boundaryChains(walls)
  const positions:number[]=[],uvs:number[]=[],base:number[]=[],upper:number[]=[],cutCap:number[]=[],topCap:number[]=[]
  const rails:WallRails[]=walls.map(()=>({base:[],upper:[]}))
  const seamPairs:[number,number][]=[]
  const baseRows=quality==='detail'?6:4,upperRows=quality==='detail'?26:15,rows=baseRows+upperRows
  const totalLength=walls.reduce((sum,e)=>sum+length(e),0)
  // Bound the visual sampling density for large plans without losing corners.
  const step=Math.max(quality==='detail'?.12:.24,totalLength/(quality==='detail'?4400:1900))
  let stations=0,endCaps=0
  const vertex=(p:Vec3,u:number,v:number)=>{const i=positions.length/3;positions.push(...p);uvs.push(u,v);return i}
  const point=(i:number):Vec3=>[positions[3*i],positions[3*i+1],positions[3*i+2]]
  const face=(dest:number[],a:number,b:number,c:number)=>{dest.push(a,b,c)}
  const quad=(dest:number[],a:number,b:number,c:number,d:number,reverse=false)=>{
    if(reverse){face(dest,a,c,b);face(dest,a,d,c)}else{face(dest,a,b,c);face(dest,a,c,d)}
  }
  // A ring stores inner and outer vertices for both vertical bands. Caps copy
  // their vertices to preserve hard cut edges while the rock faces stay smooth.
  for(const chain of chains){
    const edges=chain.edges.map(i=>walls[i]),ls=edges.map(length),ns=edges.map(outward)
    const total=ls.reduce((s,l)=>s+l,0),tileCount=chain.closed?Math.max(1,Math.round(total/2)):total/2
    const ss:Station[]=[],spans:{edge:number;start:number;count:number}[]=[]
    let travelled=0
    for(let k=0;k<edges.length;k++){
      const e=edges[k],l=ls[k],n=ns[k],steps=Math.max(1,Math.ceil(l/step)),start=ss.length?ss.length-1:0
      const previous=k>0?k-1:chain.closed?edges.length-1:-1,following=k+1<edges.length?k+1:chain.closed?0:-1
      const topA=previous<0?crown(e):(crown(edges[previous])+crown(e))/2
      const topB=following<0?crown(e):(crown(edges[following])+crown(e))/2
      for(let j=ss.length?1:0;j<=steps;j++){
        const t=j/steps,p:PlanXY=[lerp(e.a[0],e.b[0],t),lerp(e.a[1],e.b[1],t)]
        const d=j===0&&previous>=0?miter(ns[previous],n):j===steps&&following>=0?miter(n,ns[following]):n
        const blend=Math.min(1,l/2),top=crown(e)+(topA-crown(e))*(1-smooth(t*l/blend))+(topB-crown(e))*(1-smooth((1-t)*l/blend))
        ss.push({x:p[0],z:p[1],dx:d[0],dz:d[1],top,u:(travelled+l*t)/total*tileCount})
      }
      spans.push({edge:chain.edges[k],start,count:steps});travelled+=l
    }
    if(chain.closed){const first=ss[0],last=ss[ss.length-1];ss[ss.length-1]={...first,u:last.u}}
    stations+=ss.length
    const ring=(s:Station,outer:boolean)=>Array.from({length:rows+1},(_,j)=>{
      const frac=j<=baseRows?0:(j-baseRows)/upperRows
      const h=j<baseRows?lerp(BOTTOM,0,j/(baseRows-1)):j===baseRows?CUT:lerp(CUT,s.top,frac)
      // Low frequencies form ledges; the height map and ridged noise break up the faces.
      const broad=field(s.x*.85,s.z*.85,h*.92),medium=field(s.x*2.0,s.z*2.0,h*2.35)
      const fine=field(s.x*4.0,s.z*4.0,h*4.2)
      const ridge=1-Math.abs(2*medium-1)
      const ax=Math.abs(s.dx),az=Math.abs(s.dz),blend=ax/(ax+az||1)
      const tex=lerp(rockHeight(s.x/2,-(h+elevation)/2),rockHeight(s.z/2,-(h+elevation)/2),blend)
      const mask=smooth(Math.abs(h)/.3)*smooth((h-BOTTOM)/.28)
      // Recess into the surrounding rock only: keep the designed floor envelope clear.
      const relief=(.012+.50*(.42*broad*broad+.28*tex*tex+.22*ridge*ridge+.08*fine))*mask
      const thickness=.28+.06*broad
      const lateral=outer?thickness+relief:relief
      const y=elevation+h+frac*frac*.07*(field(s.x*2,s.z*2,h)-.5)
      return vertex([s.x+s.dx*lateral,y,s.z+s.dz*lateral],outer?-s.u:s.u,(y-elevation)/2)
    })
    const inner=ss.map(s=>ring(s,false)),outer=ss.map(s=>ring(s,true))
    const capRail=(rings:number[][],row:number)=>rings.map(r=>{const p=point(r[row]);return vertex(p,p[0]/2,-p[2]/2)})
    const cap=(dest:number[],row:number,reverse:boolean)=>{
      const a=capRail(inner,row),b=capRail(outer,row)
      for(let i=1;i<a.length;i++)quad(dest,a[i-1],b[i-1],b[i],a[i],reverse)
    }
    cap(base,0,false);cap(cutCap,baseRows,true);cap(topCap,rows,true)
    for(let i=1;i<ss.length;i++)for(let j=0;j<rows;j++){
      const dest=j<baseRows?base:upper
      quad(dest,inner[i-1][j],inner[i][j],inner[i][j+1],inner[i-1][j+1])
      quad(dest,outer[i-1][j],outer[i][j],outer[i][j+1],outer[i-1][j+1],true)
    }
    if(chain.closed){for(let j=0;j<=rows;j++){seamPairs.push([inner[0][j],inner[inner.length-1][j]],[outer[0][j],outer[outer.length-1][j]])}}
    else for(const i of [0,ss.length-1]){
      endCaps++
      const r=inner[i].map((v,j)=>{const p=point(v),q=point(outer[i][j]);return [vertex(p,0,(p[1]-elevation)/2),vertex(q,Math.hypot(q[0]-p[0],q[2]-p[2])/2,(q[1]-elevation)/2)]})
      for(let j=0;j<rows;j++)quad(j<baseRows?base:upper,r[j][0],r[j][1],r[j+1][1],r[j+1][0],i===0)
    }
    for(const {edge,start,count} of spans){
      const take=(r:number[][],row:number)=>r.slice(start,start+count+1).map(v=>point(v[row]))
      rails[edge]={base:[take(inner,0),take(outer,0),take(inner,baseRows),take(outer,baseRows)],upper:[take(inner,baseRows),take(outer,baseRows),take(inner,rows),take(outer,rows)]}
    }
  }
  // Area-weighted vertex normals. Both bands contribute to the same normals;
  // closed loops duplicate only the UV seam and share its averaged normal.
  const sums=new Float64Array(positions.length)
  for(const indices of [base,upper,cutCap,topCap])for(let i=0;i<indices.length;i+=3){
    const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2]
    const ux=positions[b]-positions[a],uy=positions[b+1]-positions[a+1],uz=positions[b+2]-positions[a+2]
    const vx=positions[c]-positions[a],vy=positions[c+1]-positions[a+1],vz=positions[c+2]-positions[a+2]
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
    for(const k of [a,b,c]){sums[k]+=x;sums[k+1]+=y;sums[k+2]+=z}
  }
  for(const [a,b] of seamPairs)for(let d=0;d<3;d++){const v=sums[3*a+d]+sums[3*b+d];sums[3*a+d]=v;sums[3*b+d]=v}
  const normals=new Float32Array(positions.length)
  for(let i=0;i<sums.length;i+=3){const m=Math.hypot(sums[i],sums[i+1],sums[i+2]);if(m>EPS){normals[i]=sums[i]/m;normals[i+1]=sums[i+1]/m;normals[i+2]=sums[i+2]/m}else normals[i+1]=1}
  return {positions:new Float32Array(positions),normals,uvs:new Float32Array(uvs),base:new Uint32Array(base),upper:new Uint32Array(upper),cutCap:new Uint32Array(cutCap),topCap:new Uint32Array(topCap),rails,chains:chains.length,stations,endCaps}
}

/** Clip the real wall rails, not the old individual rock segments. */
export function joinedWallSelection(rails:Rails,ranges:readonly [number,number][]):Vec3[][] {
  const result:Vec3[][]=[]
  for(const rail of rails){const n=rail.length-1;if(n<1)continue
    const sample=(t:number):Vec3=>{const v=clamp(t,0,1)*n,i=Math.min(n-1,Math.floor(v)),u=v-i,a=rail[i],b=rail[i+1];return [lerp(a[0],b[0],u),lerp(a[1],b[1],u),lerp(a[2],b[2],u)]}
    for(const [a,b] of ranges){if(b-a<EPS)continue;const points=[sample(a)];for(let j=1;j<n;j++)if(j/n>a&&j/n<b)points.push(rail[j]);points.push(sample(b));result.push(points)}
  }
  return result
}
export function nearestWallPoint(walls:readonly Boundary[],p:PlanXY):PlanXY {
  let result=p,best=Infinity
  for(const e of walls){const x=e.b[0]-e.a[0],z=e.b[1]-e.a[1],d=x*x+z*z;if(d<EPS*EPS)continue;const t=clamp(((p[0]-e.a[0])*x+(p[1]-e.a[1])*z)/d,0,1),q:PlanXY=[e.a[0]+t*x,e.a[1]+t*z],dist=(p[0]-q[0])**2+(p[1]-q[1])**2;if(dist<best){best=dist;result=q}}
  return result
}
