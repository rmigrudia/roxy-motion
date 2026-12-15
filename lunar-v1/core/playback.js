import * as T from '../../vendor/three.js';
import {duration,sample,seek,galleryStart,galleryStep,galleryEnd,storyEnd} from '../movie.js';

// The playhead owns both scroll and autoplay. Only the export path supplies absolute seconds.
export function createPlayback({ocean,recording,motion,music,play,getView,preset}){
  let progress=ocean?({'#memory':1.47,'#whale':1.81,'#up':2.13,'#air':2.48,'#drop':2.903,'#skim':3.635,'#mirror':4.066,'#duet':4.783,'#burst':4.927,'#kiss':4.829,'#blue':3.286,'#heart':4.99,'#gallery':galleryStart,'#spiral':7.45,'#end':storyEnd}[location.hash]||0):location.hash==='#memory'?3400/2400:0,goal=progress;
  let playing=false,seconds=0;
  function rewind(){
    clearTimeout(snapTimer);
    goal=0;
  }
  function reset(){
    motion.reset();
    seconds=progress=0;
    rewind();
    music?.resume(true);
    play.textContent='▶ 自动播放';
  }
  let snapTimer;
  function scrub(delta){
    clearTimeout(snapTimer);
    if(document.querySelector('.reel-detail[open]'))return;
    if(getView()!==0)preset(0);
    goal=T.MathUtils.clamp(goal+delta/2400,0,ocean?storyEnd:1.68);
    if(ocean&&goal>=galleryStart&&goal<=galleryEnd){
      const slot=(goal-galleryStart)/galleryStep;
      const nearest=Math.round(slot);
      snapTimer=setTimeout(()=>{
        if(goal<galleryStart||goal>galleryEnd)return;
        const index=Math.abs(slot-nearest)>.11?(delta>0?Math.ceil(slot):Math.floor(slot)):nearest;
        goal=galleryStart+galleryStep*index;
      },220);
    }
  }
  function pauseMovie(event){
    if(event)music?.resume();
    if(!playing)return;
    if(!event)music?.pause();
    playing=false;
    play.textContent=seconds>=duration?'↻ 重播':'▶ 继续播放';
    play.setAttribute('aria-pressed','false');
  }
  function toggleMovie(restart=false){
    if(!ocean||document.querySelector('.reel-detail[open]'))return;
    if(playing&&!restart)return pauseMovie();
    clearTimeout(snapTimer);
    if(restart||progress>=storyEnd-.0001)seconds=0;
    else if(Math.abs(sample(seconds)-progress)>.00001)seconds=seek(progress);
    if(getView()!==0)preset(0);
    motion.reset();goal=progress=sample(seconds);
    music?.resume(seconds===0);
    playing=true;
    play.textContent='Ⅱ 暂停';
    play.setAttribute('aria-pressed','true');
  }

  function advance(dt,k,reduced){
    const previous=progress;
    if(playing||recording){
      if(!recording)seconds=Math.min(duration,seconds+dt);
      progress=goal=sample(seconds);
      if(seconds>=duration)pauseMovie();
    }
    const change=(goal-progress)*k;
    if(!playing&&!recording){
      if(ocean&&!reduced&&getView()===0)progress=motion.advance(progress,goal,dt);
      else progress+=change;
    }
    if(Math.abs(progress-goal)<.0001)progress=goal;
    if(ocean&&!playing&&!recording){
      const text=progress>=storyEnd-.0001?'↻ 重播':progress===0&&seconds===0?'▶ 自动播放':'▶ 继续播放';
      if(play.textContent!==text)play.textContent=text;
    }
    return previous;
  }
  return {
    reset,rewind,scrub,advance,pauseMovie,toggleMovie,
    get progress(){return progress},
    get playing(){return playing},
    get seconds(){return seconds},
    setExportTime(t){if(recording)seconds=t}
  };
}
