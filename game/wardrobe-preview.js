import * as T from 'three';
import {newActor} from './presentation.js';
import {characterFrame} from './wardrobe-raster.js';
import {gaits} from './gait.js';

const pitch=.18,span=2.07,focus=.91;
function clothingPart(mesh){
  for(let obj=mesh;obj;obj=obj.parent){
    if(obj.userData.wardrobePart)return obj.userData.wardrobePart;
    if(/head/i.test(obj.name))return 'hat';
  }
  return /leg/i.test(mesh.name)?'character':'coat';
}
function prepareLights(scene){
  scene.add(new T.HemisphereLight(0xfffbef,0x9daea0,1.58));
  const key=new T.DirectionalLight(0xfff2da,2.22);key.position.set(-3.6,4,4.8);scene.add(key);
  const bounce=new T.DirectionalLight(0xd7ebee,.90);bounce.position.set(2.3,2,-3);scene.add(bounce);
}
export function createPreview(mount,{onError,onReady}){
  const canvas=document.createElement('canvas');canvas.className='w-figure';canvas.setAttribute('aria-hidden','true');mount.append(canvas);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-span/2,span/2,span/2,-span/2,.1,12);
  camera.position.set(0,focus+5*Math.sin(pitch),5*Math.cos(pitch));camera.lookAt(0,focus,0);camera.updateMatrixWorld(true);
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power',failIfMajorPerformanceCaveat:true});
  const renderer=context?new T.WebGLRenderer({canvas,context,alpha:true,antialias:true}):null;
  const brush=renderer?null:canvas.getContext('2d');
  if(renderer){renderer.setClearColor(0x000000,0);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;prepareLights(scene);}
  const ray=new T.Raycaster(),mouse=new T.Vector2();
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let actor=null,ticket=0,raf=0,disposed=false,dragging=false,angle=.34,target=.34,last=0,walk=false,dirty=true;
  function render(t){
    if(disposed)return;raf=requestAnimationFrame(render);
    const interval=renderer?1000/40:1000/18;
    if(!actor||t-last<interval||document.hidden)return;
    if(reduced&&!walk&&!dirty&&Math.abs(angle-target)<.003)return;
    const dt=Math.min(.12,(t-last)*.001);last=t;
    angle=dragging||reduced?target:angle+(target-angle)*(1-Math.exp(-14*dt));
    actor.root.rotation.y=-angle;actor.update(reduced&&!walk?0:dt,walk?'walk':'idle',walk?dt*gaits.walk.stride:0);
    const limit=renderer?1130:680,size=Math.max(128,Math.min(limit,Math.round(canvas.getBoundingClientRect().width*Math.min(devicePixelRatio||1,1.6))));
    if(renderer){
      if(canvas.width!==size)renderer.setSize(size,size,false);
      renderer.render(scene,camera);
    }else{
      if(canvas.width!==size)canvas.width=canvas.height=size;
      brush.clearRect(0,0,size,size);brush.drawImage(characterFrame(actor.root,{size,angle,pitch,span,center:focus}),0,0);
    }
    dirty=false;mount.dataset.angle=angle.toFixed(3);
  }
  raf=requestAnimationFrame(render);
  function hit(x,y){
    if(!actor)return null;
    const r=canvas.getBoundingClientRect();
    if(x<r.left||x>r.right||y<r.top||y>r.bottom)return null;
    mouse.set(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height);
    actor.root.updateMatrixWorld(true);ray.setFromCamera(mouse,camera);
    const match=ray.intersectObject(actor.root,true).find(h=>h.object.isMesh&&h.object.visible);
    return match?clothingPart(match.object):null;
  }
  return {
    async set(value){
      const req=++ticket;mount.setAttribute('aria-busy','true');
      try{
        const next=await newActor('traveller',0,value);
        if(disposed||req!==ticket){next.dispose();return;}
        if(actor){scene.remove(actor.root);actor.dispose();}
        actor=next;actor.root.rotation.y=-angle;scene.add(actor.root);dirty=true;
        mount.dataset.ready='true';mount.parentElement.dataset.ready='true';mount.removeAttribute('aria-busy');onReady(value);
      }catch{if(!disposed&&req===ticket){mount.removeAttribute('aria-busy');onError();}}
    },
    hit,near(x,y){
      return hit(x,y)||[[-13,0],[13,0],[0,-13],[0,13]].some(([dx,dy])=>!!hit(x+dx,y+dy));
    },
    turn(radians){target+=radians;dirty=true;},
    grip(value){dragging=value;dirty=true;},
    stride(){walk=!walk;dirty=true;return walk;},
    dispose(){disposed=true;ticket++;cancelAnimationFrame(raf);actor?.dispose();renderer?.dispose();renderer?.forceContextLoss();scene.clear();},
  };
}
