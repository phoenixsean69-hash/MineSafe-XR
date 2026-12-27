export type MineView = 'perspective' | 'isometric' | 'top' | 'front' | 'side' | 'back' | 'left' | 'bottom' | 'orthographic' | 'firstPerson'
export const VIEW_OPTIONS: readonly {value:MineView;label:string}[] = [
  {value:'perspective',label:'Perspective'}, {value:'isometric',label:'Isometric'}, {value:'top',label:'Top'}, {value:'front',label:'Front'}, {value:'side',label:'Right'}, {value:'back',label:'Back'}, {value:'left',label:'Left'}, {value:'bottom',label:'Bottom'}, {value:'orthographic',label:'Orthographic'}, {value:'firstPerson',label:'First person'},
]
export const isAxisView=(view:MineView)=>view==='isometric'||view==='top'||view==='front'||view==='side'||view==='back'||view==='left'||view==='bottom'
export const isOrtho=(view:MineView)=>isAxisView(view)||view==='orthographic'
export function viewDirection(view:MineView):[number,number,number] {
  if(view==='top')return [0,1,.00001]
  if(view==='bottom')return [0,-1,.00001]
  if(view==='back')return [0,0,-1]
  if(view==='left')return [-1,0,0]
  if(view==='front')return [0,0,1]
  if(view==='side')return [1,0,0]
  if(view==='isometric')return [-1,1,1]
  return [-11,10.3,13.6]
}
export function orthoZoom(corners: readonly (readonly [number,number,number])[], width:number,height:number,margin=1.2,minZoom=.001,maxZoom=Infinity) {
  const x=Math.max(.01,...corners.map(p=>Math.abs(p[0]))), y=Math.max(.01,...corners.map(p=>Math.abs(p[1])))
  return Math.max(minZoom,Math.min(maxZoom,Math.max(1,width)/(2*x*margin),Math.max(1,height)/(2*y*margin)))
}
