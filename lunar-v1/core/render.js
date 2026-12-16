import * as T from '../../vendor/three.js';

// Preserve depth clears and the order of overlapping passes across dissolves.
export function createSceneRenderer({renderer,scene,guide,tunnel,cam,blend,u,passage,fly,ocean,motion,flow,reduced,recording}){
  const epilogue=document.querySelector('#epilogue');
  return function renderScenes(progress,previous,dt,now,plain,playing){
    let actors;
    // Hold the ripple in view as the glass corridor takes over.
    const flightP=Math.min(progress,.82);
    blend.value=T.MathUtils.smoothstep(progress,.704,.843);
    const phase=.22+.144*T.MathUtils.clamp((progress-.704)/.976,0,1);
    const depth=progress-1.4;
    document.body.classList.toggle('in-gallery',progress>5.04&&progress<7.7);
    if(ocean&&progress<=3.93)epilogue.style.opacity=0;
    if(ocean)document.body.classList.toggle('diving',progress>.84);
    if(!ocean||depth<0){
      passage.update(progress>.63?phase:0,dt,now,(progress-previous)*.148/Math.max(dt,.001),false,motion);
      if(blend.value<1){
        const guideActor=fly(cam,flightP,u.t.value,reduced.matches,plain,motion);
        motion.frame(cam,1-T.MathUtils.smoothstep(progress,.08,.46)+T.MathUtils.smoothstep(progress,.52,.71));
        if(guideActor)guideActor.getWorldPosition(u.amber.value);
        u.travel.value=flightP;
        renderer.render(scene,cam);
        if(progress>0&&!plain){
          renderer.autoClear=false;
          if(progress>.57)renderer.clearDepth();
          renderer.render(guide,cam);
          if(guideActor){
            actors=[guideActor.position.clone().project(cam)];
            passage.contact.set(actors[0].x,actors[0].y);
          }
          renderer.autoClear=true;
        }
      }
      if(blend.value>0){
        renderer.autoClear=blend.value===1;
        renderer.render(tunnel,cam);
        renderer.autoClear=true;
      }
    }
    if(ocean&&depth>-.18){
      const single=depth>=0&&depth<=2.53&&!reduced.matches&&!plain;
      const target=single?flow.destination?.():null;
      actors=ocean(depth,u.t.value,dt,cam.aspect,reduced.matches,motion,target);
    }
    flow(progress,u.t.value,dt,playing||recording,actors,reduced.matches||plain,motion.drift);
    const stagePan=actors?.length?(actors[0].x+(actors[1]?.downstream?actors[1].x:actors[0].x))*.5:0;
    return stagePan;
  };
}
