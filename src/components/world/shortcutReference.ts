// The existing viewportKeys parser remains the authority for keyboard dispatch.
export const cameraTips:Record<string,string>={orbit:'Middle mouse drag / Numpad 2, 4, 6, 8',pan:'Shift + middle mouse drag / Ctrl + Numpad 2, 4, 6, 8',zoom:'Scroll wheel / Ctrl + middle mouse drag / Numpad + / -'}
export const shortcutRows:readonly (readonly [string,string,string])[]=[
 ['Front / Back','Numpad 1 / Ctrl + Numpad 1','Alt + 1 / Ctrl + Alt + 1'],
 ['Right / Left','Numpad 3 / Ctrl + Numpad 3','Alt + 3 / Ctrl + Alt + 3'],
 ['Top / Bottom','Numpad 7 / Ctrl + Numpad 7','Alt + 7 / Ctrl + Alt + 7'],
 ['Toggle projection','Numpad 5','Alt + 5'],['Opposite view','Numpad 9','Alt + 9'],
 ['Orbit','Numpad 2, 4, 6, 8','Alt + 2, 4, 6, 8'],['Pan','Ctrl + Numpad 2, 4, 6, 8','Ctrl + Alt + 2, 4, 6, 8'],
 ['Zoom','Numpad + / -','Alt + = / -'],['Frame selected','Numpad decimal','Alt + .'],['Frame all','Home','Home'],['Maximize / restore 3D viewport','Ctrl + Space','Ctrl + Space'],
 ['Undo / redo (2D plan)','Ctrl + Z / Ctrl + Shift + Z','Ctrl + Z / Ctrl + Shift + Z'],['Cancel drawing (2D plan)','Escape','Escape']
]
export function cameraTooltip(id:string,label:string){return label+' ('+(cameraTips[id]??'No shortcut assigned')+')'}
