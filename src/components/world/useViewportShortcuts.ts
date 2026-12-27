import { useEffect, useRef } from 'react'
import { isOrtho, isAxisView, type MineView } from './viewMath'
import { viewportAction, oppositePreset, type CameraCommand } from './viewportKeys'

type Options={view:MineView;onView:(v:MineView)=>void;onFrameAll:()=>void;onFrameSelected:()=>void;onMaximize:()=>void;onEditorKey?:(event:KeyboardEvent)=>boolean}
export const CAMERA_COMMAND='minesafe:camera-command'
export const FREE_ORBIT='minesafe:free-orbit'

/** Only the hovered/focused 3D viewport consumes commands, not forms, modals or the plan editor. */
export function useViewportShortcuts(options:Options){
  const stage=useRef<HTMLDivElement>(null),latest=useRef(options)
  latest.current=options
  useEffect(()=>{
    let pointer:EventTarget|null=null
    const track=(e:PointerEvent)=>{pointer=e.target}
    const clear=()=>{pointer=null}
    const send=(command:CameraCommand)=>stage.current?.dispatchEvent(new CustomEvent(CAMERA_COMMAND,{detail:command}))
    const preserve=(next:MineView)=>{send({type:'capture',view:next});latest.current.onView(next)}
    const key=(e:KeyboardEvent)=>{
      const el=stage.current
      if(!el||!el.isConnected||e.defaultPrevented||e.isComposing||document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]'))return
      const target=e.target
      if((target instanceof Element&&target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]')) || document.activeElement?.matches('input, textarea, select, [contenteditable]:not([contenteditable="false"])'))return
      const hovering=pointer instanceof Node&&pointer.isConnected&&el.contains(pointer)
      if(!hovering&&!el.contains(document.activeElement))return
      if(latest.current.onEditorKey?.(e)){e.preventDefault();e.stopImmediatePropagation();return}
      const action=viewportAction(e);if(!action)return
      e.preventDefault();e.stopImmediatePropagation()
      if(e.repeat && ['preset','projection','opposite','frameAll','frameSelected','maximize'].includes(action.type))return
      const o=latest.current
      switch(action.type){
        case 'preset':o.onView(action.view);break
        case 'frameAll':o.onFrameAll();break
        case 'frameSelected':o.onFrameSelected();break
        case 'maximize':o.onMaximize();break
        case 'projection':if(o.view==='firstPerson')o.onView('perspective');else preserve(isOrtho(o.view)?'perspective':'orthographic');break
        case 'opposite':{if(o.view==='firstPerson')break;const next=oppositePreset(o.view);if(next)o.onView(next);else{send({type:'orbit',x:12,y:0});if(isAxisView(o.view))preserve('orthographic')}break}
        case 'orbit':if(o.view!=='firstPerson'){send(action);if(isAxisView(o.view))preserve('orthographic')}break
        case 'pan':case 'zoom':if(o.view!=='firstPerson')send(action);break
      }
    }
    // Track actual pointer location instead of stealing focus from text inputs.
    window.addEventListener('pointermove',track,true);window.addEventListener('pointerover',track,true);window.addEventListener('pointerdown',track,true)
    window.addEventListener('blur',clear);window.addEventListener('keydown',key,true)
    return()=>{window.removeEventListener('pointermove',track,true);window.removeEventListener('pointerover',track,true);window.removeEventListener('pointerdown',track,true);window.removeEventListener('blur',clear);window.removeEventListener('keydown',key,true)}
  },[])
  // A mouse orbit from an axis view changes it to free orthographic without resetting the pose.
  useEffect(()=>{const el=stage.current;if(!el)return;const free=()=>latest.current.onView('orthographic');el.addEventListener(FREE_ORBIT,free);return()=>el.removeEventListener(FREE_ORBIT,free)})
  return stage
}
