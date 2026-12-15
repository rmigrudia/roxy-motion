import {duration} from '../movie.js';
export function installCapture(canvas,clock,draw){
  document.body.classList.add('clean');
  const output=document.createElement('canvas'),ctx=output.getContext('2d');
  output.width=canvas.width;output.height=canvas.height;
  window.movieDuration=duration;
  window.renderFrame=t=>{
    clock.setExportTime(t);draw(t*1000);
    const label=document.querySelector('#epilogue'),alpha=Number(label.style.opacity);
    if(!alpha)return canvas.toDataURL('image/jpeg',.96);
    ctx.drawImage(canvas,0,0);
    ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle='#fff0dd';ctx.textAlign='center';
    const style=getComputedStyle(label);
    ctx.font=style.fontSize+' serif';ctx.letterSpacing=style.letterSpacing;
    ctx.shadowBlur=15;ctx.shadowColor='#ffb8cf';
    ctx.fillText(label.textContent,canvas.width/2,canvas.height*.75+parseFloat(style.fontSize));
    ctx.restore();return output.toDataURL('image/jpeg',.96);
  };
}
