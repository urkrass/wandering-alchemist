import {CatmullRomCurve3,Vector3} from 'three';
import {createWorld} from './world.js';
import {newActor} from './presentation.js';
import {villageLife} from './village-life.js';

// A closed walking circuit between the market and fountain on the village plan.
const circuit=new CatmullRomCurve3([
  [7.7,7.9],[7.5,6.6],[5.8,6.6],[4.7,4.95],[3.6,2.2],[2.35,.40],[2.90,-.12],
  [4.1,.9],[5.2,2.1],[5.1,4],[5.0,6.7],[5.75,8.8],[6.65,9.5]
].map(([x,z])=>new Vector3(x,0,z)),true);
const circuitLength=circuit.getLength();
const frameInterval=1000/30-1;
const pixelBudget=620_000;

async function preparePreview(canvas,world,{signal,completed=false,outfit}={}){
  const {camera,renderer,scene}=world;
  const position=new Vector3(),direction=new Vector3();
  const chapter={complete:completed,tide:completed?'open':'closed'};
  let actor,residents,observer,disposed=false,paused=true,frame=0,lastTime=null,elapsed=0;
  let width=0,height=0;
  let rejectAbort;
  const interruption=signal&&new Promise((_,reject)=>{rejectAbort=reject;});

  function stop(){
    cancelAnimationFrame(frame);
    frame=0;
    lastTime=null;
  }

  function dispose(){
    if(disposed)return;
    disposed=true;
    stop();
    observer?.disconnect();
    document.removeEventListener('visibilitychange',synchronize);
    signal?.removeEventListener('abort',abort);
    // Actor models share geometry and textures with the playable village.
    residents?.dispose();
    actor?.root.removeFromParent();
    actor?.dispose();
    world.dispose();
    renderer.forceContextLoss?.();
  }

  function abort(){
    dispose();
    rejectAbort(signal.reason);
  }
  signal?.addEventListener('abort',abort,{once:true});

  function paint(dt){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    if(w!==width||h!==height){
      width=w;height=h;
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,world.software?.82:1,Math.sqrt(pixelBudget/(w*h))));
    }
    const progress=(elapsed*1.36%circuitLength)/circuitLength;
    circuit.getPointAt(progress,position);
    circuit.getTangentAt(progress,direction);
    const distance=actor.root.position.distanceTo(position);
    actor.root.position.copy(position);
    actor.root.rotation.y=Math.atan2(direction.x,direction.z);
    actor.update(dt,'walk',dt?distance:0);
    world.update(dt,elapsed,{x:-1.8,z:4.6},chapter);
    // Reframe the same orthographic view around the square on a narrow display.
    // Translating parallel cameras also keeps the Canvas terrain plates aligned.
    const portrait=Math.max(0,Math.min(1,(1.26-w/h)/.73));
    camera.position.x+=portrait*4.2+.28*Math.sin(elapsed*.21);
    camera.position.z-=portrait*.60+.22*Math.sin(elapsed*.16);
    camera.updateMatrixWorld();
    if(!paused){
      residents??=villageLife(world);
      residents.update(dt,elapsed,position,true,false);
    }
    world.render();
  }

  function tick(time){
    frame=0;
    if(disposed||paused||document.hidden)return;
    if(lastTime===null||time-lastTime>=frameInterval){
      const dt=lastTime===null?0:Math.min((time-lastTime)/1000,.12);
      lastTime=time;
      elapsed+=dt;
      paint(dt);
    }
    frame=requestAnimationFrame(tick);
  }

  function synchronize(){
    if(disposed||paused||document.hidden)stop();
    else if(!frame)frame=requestAnimationFrame(tick);
  }

  try{
    const ready=Promise.all([world.ready,newActor('traveller',0,outfit).then(next=>{
      if(disposed)next.dispose();
      else actor=next;
    })]);
    await (interruption?Promise.race([ready,interruption]):ready);
    signal?.throwIfAborted();
    scene.add(actor.root);
    paint(0);
    observer=new ResizeObserver(()=>{if(!disposed&&paused&&!document.hidden)paint(0);});
    observer.observe(canvas);
    document.addEventListener('visibilitychange',synchronize);
    return {
      renderer:world.compatibility?'canvas':'webgl',
      setPaused(value){paused=Boolean(value);synchronize();},
      dispose
    };
  }catch(error){
    dispose();
    throw error;
  }
}

export async function createTitlePreview(canvas,options={}){
  options.signal?.throwIfAborted();
  try{
    return await preparePreview(canvas,createWorld(canvas,{low:true}),options);
  }catch{
    options.signal?.throwIfAborted();
    const {createCompatibilityWorld}=await import('./compatibility.js');
    options.signal?.throwIfAborted();
    // A canvas with a WebGL context cannot also provide a 2D context.
    const replacement=canvas.cloneNode(false);
    canvas.replaceWith(replacement);
    return preparePreview(replacement,createCompatibilityWorld(replacement),options);
  }
}
