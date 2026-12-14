import {newActor} from './presentation.js';
import {readOutfit} from './wardrobe-state.js';
import {characterFrame} from './wardrobe-raster.js';
import {createToolView} from './field-tools.js';

// Use the wardrobe's skinned mesh renderer, keeping the village's WebGL
// context intact when the inventory is opened and closed repeatedly.
export function mountPackAvatar(container){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.style.cssText='display:block;width:100%;height:100%;pointer-events:none';
  canvas.setAttribute('aria-hidden','true');
  container.append(canvas);
  const hand=createToolView({portrait:true}),motion=matchMedia('(prefers-reduced-motion: reduce)');
  const events=new AbortController(),options={signal:events.signal};
  const rest=-.30;
  let actor=null,tool=null,visible=true,disposed=false;
  let angle=rest,target=rest,raf=0,last=0,dirty=true;

  function wake(){
    if(!disposed&&visible&&actor&&!raf&&!document.hidden)raf=requestAnimationFrame(draw);
  }
  function invalidate(){dirty=true;wake();}
  function draw(time){
    raf=0;
    if(!visible||disposed||document.hidden)return;
    const turning=Math.abs(target-angle)>.002;
    if(!dirty&&time-last<(turning?40:95)){wake();return;}
    const dt=motion.matches?0:Math.min(.18,(time-last)*.001);
    angle=motion.matches?rest:angle+(target-angle)*(1-Math.exp(-13*dt));
    last=time;dirty=false;
    actor.update(dt,'idle',0);
    hand.update(actor,tool,null);

    const w=canvas.width,h=canvas.height,size=Math.min(h,Math.round(w*1.28));
    const frame=characterFrame(actor.root,{size,angle,pitch:.14,span:2.12,center:.9});
    ctx.clearRect(0,0,w,h);
    ctx.save();
    ctx.translate(w/2,h/2+size*.418);
    ctx.scale(size*.29,size*.057);
    const shade=ctx.createRadialGradient(0,0,0,0,0,1);
    shade.addColorStop(0,'rgba(35,42,31,.38)');shade.addColorStop(1,'rgba(35,42,31,0)');
    ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);
    ctx.restore();
    ctx.drawImage(frame,Math.round((w-size)/2),Math.round((h-size)/2));
    if(!motion.matches)wake();
  }
  const resize=new ResizeObserver(([{contentRect:{width,height}}])=>{
    if(!width||!height||disposed)return;
    const scale=Math.min(2,380/Math.max(width,height));
    canvas.width=Math.round(width*scale);
    canvas.height=Math.round(height*scale);
    invalidate();
  });
  resize.observe(container);
  // A small turn follows the item under the pointer without hiding the tool.
  const panel=container.closest('dialog')||container;
  panel.addEventListener('pointermove',event=>{
    if(!visible||motion.matches||event.pointerType==='touch')return;
    const rect=canvas.getBoundingClientRect();
    const offset=(event.clientX-rect.left)/Math.max(1,rect.width)-.5;
    target=rest-.21*Math.tanh(offset);
  },options);
  panel.addEventListener('pointerleave',()=>{target=rest;},options);
  motion.addEventListener('change',invalidate,options);
  document.addEventListener('visibilitychange',wake,options);
  newActor('traveller',0,readOutfit()).then(next=>{
    if(disposed){next.dispose();return;}
    actor=next;invalidate();
  }).catch(()=>{canvas.hidden=true;});
  return {
    setTool(id){if(id!==tool){tool=id;invalidate();}},
    setVisible(value){
      visible=value;
      if(visible)invalidate();
      else{cancelAnimationFrame(raf);raf=0;}
    },
    dispose(){
      disposed=true;cancelAnimationFrame(raf);
      events.abort();resize.disconnect();hand.dispose();actor?.dispose();canvas.remove();
    }
  };
}
