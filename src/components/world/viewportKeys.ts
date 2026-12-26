import type { MineView } from './viewMath'

export type CameraCommand = {type:'capture';view:MineView} | {type:'orbit'|'pan';x:number;y:number} | {type:'zoom';factor:number}
export type ViewportAction = Exclude<CameraCommand,{type:'capture'}> | {type:'preset';view:MineView} | {type:'projection'|'opposite'|'frameAll'|'frameSelected'|'maximize'}
export type KeyInput = Pick<KeyboardEvent,'code'|'key'|'ctrlKey'|'altKey'|'shiftKey'|'metaKey'>

/** Numpad physical codes work even with Num Lock off. Alt+digit is a laptop alternative. */
export function viewportAction(e:KeyInput):ViewportAction|null {
  if(e.metaKey || e.shiftKey) return null
  if(e.ctrlKey && !e.altKey && e.code==='Space') return {type:'maximize'}
  if(!e.ctrlKey && !e.altKey && e.code==='Home') return {type:'frameAll'}
  let code=e.code
  if(e.altKey){
    if(/^Digit[1-9]$/.test(code)) code='Numpad'+code.slice(-1)
    else if(code==='Period') code='NumpadDecimal'
    else if(code==='Equal') code='NumpadAdd'
    else if(code==='Minus') code='NumpadSubtract'
    else return null
  }
  if(code==='Numpad1')return {type:'preset',view:e.ctrlKey?'back':'front'}
  if(code==='Numpad3')return {type:'preset',view:e.ctrlKey?'left':'side'}
  if(code==='Numpad7')return {type:'preset',view:e.ctrlKey?'bottom':'top'}
  const step=code==='Numpad2'?[0,-1]:code==='Numpad4'?[-1,0]:code==='Numpad6'?[1,0]:code==='Numpad8'?[0,1]:null
  if(step)return {type:e.ctrlKey?'pan':'orbit',x:step[0],y:step[1]}
  if(e.ctrlKey)return null
  if(code==='Numpad5')return {type:'projection'}
  if(code==='Numpad9')return {type:'opposite'}
  if(code==='NumpadAdd')return {type:'zoom',factor:1.2}
  if(code==='NumpadSubtract')return {type:'zoom',factor:1/1.2}
  if(code==='NumpadDecimal')return {type:'frameSelected'}
  return null
}
export function oppositePreset(view:MineView):MineView|null {
  switch(view){case 'front':return 'back';case 'back':return 'front';case 'side':return 'left';case 'left':return 'side';case 'top':return 'bottom';case 'bottom':return 'top';default:return null}
}
