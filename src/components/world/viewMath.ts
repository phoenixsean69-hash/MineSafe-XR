export type MineView = 'perspective' | 'isometric' | 'top' | 'front' | 'side' | 'firstPerson'
export const VIEW_OPTIONS: readonly {value:MineView;label:string}[] = [
  {value:'perspective',label:'Perspective'}, {value:'isometric',label:'Isometric'}, {value:'top',label:'Top'}, {value:'front',label:'Front'}, {value:'side',label:'Side'}, {value:'firstPerson',label:'First person'},
]
export const isOrtho=(view:MineView)=>view==='isometric'||view==='top'||view==='front'||view==='side'
export function viewDirection(view:MineView):[number,number,number] {
  if(view==='top')return [0,1,.00001]
  if(view==='front')return [0,0,1]
  if(view==='side')return [1,0,0]
  if(view==='isometric')return [-1,1,1]
  return [-11,10.3,13.6]
}
export function orthoZoom(corners: readonly (readonly [number,number,number])[], width:number,height:number,margin=1.2) {
  const x=Math.max(.01,...corners.map(p=>Math.abs(p[0]))), y=Math.max(.01,...corners.map(p=>Math.abs(p[1])))
  return Math.max(.001,Math.min(Math.max(1,width)/(2*x*margin),Math.max(1,height)/(2*y*margin)))
}
