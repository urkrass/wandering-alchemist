import scriptUrl from './art/effekseer/vendor/effekseer.min.js?url';
import wasmUrl from './art/effekseer/vendor/effekseer.wasm?url';
import staffUrl from './art/effekseer/staff-hit.efkefc?url';
import bladeUrl from './art/effekseer/blade-hit.efkefc?url';
import maulUrl from './art/effekseer/maul-hit.efkefc?url';
import rewardUrl from './art/effekseer/reward.efkefc?url';
import glintUrl from './art/effekseer/glint.png?url';
import dustUrl from './art/effekseer/dust.png?url';

const sources={staff:staffUrl,blade:bladeUrl,maul:maulUrl,reward:rewardUrl};
const textures={'glint.png':glintUrl,'dust.png':dustUrl};
let runtimePromise;

function loadRuntime(){
  runtimePromise??=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=scriptUrl;
    script.onload=()=>{
      script.remove();
      const runtime=window.effekseer;
      if(!runtime){reject(new Error('Effekseer script did not initialize.'));return;}
      runtime.initRuntime(wasmUrl,()=>resolve(runtime),()=>reject(new Error('Effekseer WebAssembly could not load.')));
    };
    script.onerror=()=>{script.remove();reject(new Error('Effekseer script could not load.'));};
    document.head.append(script);
  }).catch(error=>{runtimePromise=null;throw error;});
  return runtimePromise;
}

async function fetchEffect(url){
  const response=await fetch(url);
  if(!response.ok)throw new Error('Effekseer asset could not load.');
  return response.arrayBuffer();
}

function loadEffect(context,data){
  return new Promise((resolve,reject)=>{
    const effect=context.loadEffect(data,1,()=>queueMicrotask(()=>resolve(effect)),reject,
      path=>textures[path.split(/[\\/]/).at(-1)]??path);
    if(!effect.nativeptr)reject(new Error('Effekseer asset could not be read.'));
  });
}

export function createYardParticles(world){
  const mode=new URLSearchParams(location.search).get('effects');
  if(world.compatibility||mode==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const {renderer,camera}=world,gl=renderer.getContext();
  const projection=new Float32Array(16),view=new Float32Array(16);
  const active=[],limit=world.software?5:8;
  const effects={};
  const stats=mode==='debug'?{ready:false,weapon:0,reward:0,draws:0,active:0,cpuMs:0}:null;
  if(stats)window.alchemistParticleStats=stats;
  let runtime,context,preparing=false,ready=false,disposed=false;

  function release(){
    if(!context)return;
    if(active.length){context.stopAll();context.update(1);}
    for(const effect of Object.values(effects))context.releaseEffect(effect);
    runtime.releaseContext(context);
    context=null;
    active.length=0;
    renderer.resetState();
  }

  async function prepare(){
    if(preparing||disposed)return;
    preparing=true;
    try{
      const [library,...assets]=await Promise.all([loadRuntime(),...Object.values(sources).map(fetchEffect)]);
      if(disposed||gl.isContextLost())return;
      runtime=library;context=runtime.createContext();
      context.init(gl,{instanceMaxCount:512,squareMaxCount:512});
      context.setRestorationOfStatesFlag(false);
      const results=await Promise.allSettled(assets.map(data=>loadEffect(context,data)));
      Object.keys(sources).forEach((name,i)=>{
        if(results[i].status==='fulfilled')effects[name]=results[i].value;
      });
      if(results.some(result=>result.status==='rejected'))throw new Error('Effekseer effects could not load.');
      if(disposed)release();
      else{
        renderer.resetState();
        ready=true;
        if(stats)stats.ready=true;
      }
    }catch{
      release();
    }
  }

  function play(name,x,y,z,{facing=0,scale=1,maxAge=700}={}){
    if(!ready||gl.isContextLost()||active.length>=limit)return false;
    const handle=context.play(effects[name],x,y,z);
    if(!handle)return false;
    if(facing)handle.setRotation(0,facing,0);
    if(scale!==1)handle.setScale(scale,scale,scale);
    active.push({handle,expires:performance.now()+maxAge});
    if(stats){stats[name==='reward'?'reward':'weapon']++;stats.active=active.length;}
    return true;
  }

  function draw(dt){
    if(!active.length||gl.isContextLost())return;
    const now=performance.now();
    for(let i=active.length-1;i>=0;i--){
      const {handle,expires}=active[i];
      if(handle.exists&&now<expires)continue;
      if(handle.exists)handle.stop();
      active.splice(i,1);
    }
    if(stats)stats.active=active.length;
    if(active.length){
      context.update(Math.min(dt*60,4));
      projection.set(camera.projectionMatrix.elements);view.set(camera.matrixWorldInverse.elements);
      context.setProjectionMatrix(projection);context.setCameraMatrix(view);
      context.draw();
      renderer.resetState();
      if(stats){stats.draws++;stats.cpuMs+=performance.now()-now;}
    }else{
      // The native manager applies the final stop on its next update.
      context.update(1);
    }
  }

  return {prepare,play,draw,dispose(){
    disposed=true;
    if(ready)release();
    if(stats&&window.alchemistParticleStats===stats)delete window.alchemistParticleStats;
  }};
}
