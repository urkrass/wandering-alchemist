import './touch-joystick.css';

// Convert thumb travel to screen-relative input. A short dead zone absorbs
// resting finger drift and the remaining travel covers the full speed range.
const deadZone=.13;

export function createTouchJoystick(hud,{onStart,isBlocked}={}){
  const pad=document.createElement('div');
  pad.className='touch-joystick';
  pad.hidden=true;
  pad.setAttribute('aria-hidden','true');
  pad.innerHTML='<div class="touch-stick-knob"></div>';
  hud.appendChild(pad);

  let pointer=null,x=0,y=0;

  function paint(dx,dy){
    pad.style.setProperty('--stick-x',`${dx}px`);
    pad.style.setProperty('--stick-y',`${dy}px`);
  }

  function reset(){
    if(pointer===null)return;
    const id=pointer;
    pointer=null;
    x=0;
    y=0;
    pad.removeAttribute('data-active');
    paint(0,0);
    if(pad.hasPointerCapture(id))pad.releasePointerCapture(id);
  }

  function track(event){
    const bounds=pad.getBoundingClientRect();
    const radius=bounds.width*.31;
    if(!radius){reset();return;}
    const dx=event.clientX-(bounds.left+bounds.width/2);
    const dy=event.clientY-(bounds.top+bounds.height/2);
    const length=Math.hypot(dx,dy);
    const travelled=Math.min(length/radius,1);
    const strength=Math.max(0,(travelled-deadZone)/(1-deadZone));
    const unitX=length?dx/length:0,unitY=length?dy/length:0;
    x=unitX*strength;
    y=unitY*strength;
    paint(unitX*travelled*radius,unitY*travelled*radius);
  }

  function start(event){
    if(event.pointerType==='mouse'||event.button!==0)return;
    event.preventDefault();
    event.stopPropagation();
    if(pointer!==null||isBlocked?.())return;
    pointer=event.pointerId;
    pad.setPointerCapture(pointer);
    pad.setAttribute('data-active','');
    onStart?.();
    track(event);
  }

  function move(event){
    if(event.pointerId!==pointer)return;
    if(isBlocked?.()){reset();return;}
    event.preventDefault();
    event.stopPropagation();
    track(event);
  }

  function finish(event){
    if(event.pointerId===pointer)reset();
  }

  pad.addEventListener('pointerdown',start);
  pad.addEventListener('pointermove',move);
  pad.addEventListener('pointerup',finish);
  pad.addEventListener('pointercancel',finish);
  pad.addEventListener('lostpointercapture',finish);
  window.addEventListener('blur',reset);
  window.addEventListener('resize',reset);
  document.addEventListener('visibilitychange',reset);

  return {
    get x(){return x;},
    get y(){return y;},
    setVisible(visible){
      if(!visible)reset();
      pad.hidden=!visible;
    },
    reset,
    dispose(){
      reset();
      window.removeEventListener('blur',reset);
      window.removeEventListener('resize',reset);
      document.removeEventListener('visibilitychange',reset);
      pad.remove();
    }
  };
}
