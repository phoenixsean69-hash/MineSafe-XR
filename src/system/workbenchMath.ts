import type { ReplayTrack } from './replayAnalysis'
export function cursorAt(time:number,elapsed:number){return Math.max(0,Math.min(elapsed,time))}
export function summarizeTrack(track:ReplayTrack|undefined,time:number){
  if(!track?.available)return null
  const stop=cursorAt(time,track.elapsed)
  let distance=0,stationary=0,peakSpeed=0
  for(const s of track.spans){const ms=s.end-s.start,active=Math.min(s.end,stop)-s.start;if(ms<=0||active<=0)continue;const length=Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1]);distance+=length*active/ms;if(length<1e-10)stationary+=active;peakSpeed=Math.max(peakSpeed,length*1000/ms)}
  return {distance,stationary,peakSpeed}
}
