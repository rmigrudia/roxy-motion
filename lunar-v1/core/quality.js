export function createQuality(renderer,cam,u,exporting){
  const canvas=renderer.domElement;
  // Adapt the live pixel budget only after sustained slow frames. Keep film frames fixed.
  let tier=0,elapsed=0,frames=0,fast=0,cooldown=0,worst=0;
  const viewport=exporting?null:window.visualViewport;
  function size(){
    const root=document.documentElement;
    // A mobile browser can expose a larger layout than its visible window.
    const mobile=!exporting&&(navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches);
    let width=window.innerWidth,height=window.innerHeight;
    if(mobile){
      const w=Math.min(root.clientWidth,viewport?.width||root.clientWidth);
      const h=Math.min(root.clientHeight,viewport?.height||root.clientHeight);
      if(!w||!h)return;
      // Keep controls usable in a narrow, initially magnified webview.
      const scale=Math.min(1,w/Math.min(360,root.clientWidth));
      width=Math.round(w/scale);
      height=Math.round(h/scale);
      Object.assign(document.body.style,{
        position:'fixed',left:'0',top:'0',width:width+'px',height:height+'px',
        transformOrigin:'0 0',
        transform:'translate('+(viewport?.offsetLeft||0)+'px,'+(viewport?.offsetTop||0)+'px) scale('+scale+')'
      });
    }
    cam.aspect=u.aspect.value=width/height;
    cam.updateProjectionMatrix();
    const budget=[1650000,1170000,835000,620000][tier];
    const pixelRatio=exporting?Math.min(devicePixelRatio,2,2400/width):
    Math.min(devicePixelRatio,1.75,1920/width,Math.sqrt(budget/(width*height)));
    if(canvas.width!==Math.floor(width*pixelRatio)||canvas.height!==Math.floor(height*pixelRatio))renderer.setDrawingBufferSize(width,height,pixelRatio);
    canvas.style.width=width+'px';canvas.style.height=height+'px';
  }
  function adapt(dt){
    if(exporting||document.hidden||dt<=0)return;
    if(cooldown>0){cooldown-=dt;return}
    elapsed+=dt;frames++;worst=Math.max(worst,dt);
    if(elapsed<.85)return;
    // A single compilation stall should not trigger a framebuffer rebuild.
    const avg=(elapsed-worst)/Math.max(1,frames-1);
    elapsed=frames=worst=0;
    fast=avg<.018?fast+1:0;
    const next=avg>.024?Math.min(3,tier+1):fast>=7?Math.max(0,tier-1):tier;
    if(next!==tier){tier=next;fast=0;cooldown=1.4;size()}
  }
  let resizeFrame=0;
  function scheduleSize(){
    if(!resizeFrame)resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;size()});
  }
  addEventListener('resize',scheduleSize);
  viewport?.addEventListener('resize',scheduleSize);
  viewport?.addEventListener('scroll',scheduleSize);
  addEventListener('pageshow',scheduleSize);
  size();
  return adapt;
}
