export function createQuality(renderer,cam,u,exporting){
  const canvas=renderer.domElement;
  // Adapt the live pixel budget only after sustained slow frames. Keep film frames fixed.
  let tier=0,elapsed=0,frames=0,fast=0,cooldown=0,worst=0;
  function size(){
    cam.aspect=u.aspect.value=innerWidth/innerHeight;
    cam.updateProjectionMatrix();
    const budget=[1650000,1170000,835000,620000][tier];
    const pixelRatio=exporting?Math.min(devicePixelRatio,2,2400/innerWidth):
    Math.min(devicePixelRatio,1.75,1920/innerWidth,Math.sqrt(budget/(innerWidth*innerHeight)));
    if(canvas.width!==Math.floor(innerWidth*pixelRatio)||canvas.height!==Math.floor(innerHeight*pixelRatio))renderer.setDrawingBufferSize(innerWidth,innerHeight,pixelRatio);
    canvas.style.width=innerWidth+'px';canvas.style.height=innerHeight+'px';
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
  addEventListener('resize',()=>{
    if(!resizeFrame)resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;size()});
  });
  size();
  return adapt;
}
