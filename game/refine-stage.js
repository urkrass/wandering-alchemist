import * as T from 'three';
import {buildIron} from './refine-iron.js';
import {buildCrystals} from './refine-crystals.js';
import {buildPlants} from './refine-plants.js';
import {createSoftware} from './refine-software.js';

// Geometry lives only for the selected specimen. Keep one rendering context when
// changing samples and never tick a closed journal or a page behind Contents.
function clearRig(group){
  const resources=new Set();
  group.traverse(obj=>{
    if(obj.isInstancedMesh)resources.add(obj);
    if(obj.geometry)resources.add(obj.geometry);
    for(const mat of [].concat(obj.material||[])){
      resources.add(mat);
      if(mat.map)resources.add(mat.map);
    }
  });
  resources.forEach(resource=>resource.dispose());
  group.clear();
}

export function mountStage(host,onFinish){
  const canvas=host.querySelector('canvas');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const scene=new T.Scene(),group=new T.Group(),camera=new T.OrthographicCamera(-3,3,2,-2,.1,26);
  const clock=()=>performance.now();
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  const gpu=gl?new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true}):null;
  const software=gpu?null:createSoftware(canvas);
  const sun=new T.DirectionalLight(0xffefd4,2.12);
  sun.position.set(-3.7,7,4);
  const bounce=new T.DirectionalLight(0xffe2b5,1.05);
  bounce.position.set(1,3,-4);
  scene.add(group,sun,bounce,new T.HemisphereLight(0xfff9f0,0xb9a898,1.65));
  const ground=new T.Mesh(new T.PlaneGeometry(26,22),new T.ShadowMaterial({opacity:.23,color:0x371e0e}));
  ground.rotation.x=-Math.PI/2;
  ground.position.y=-.012;
  if(gpu){
    gpu.setClearColor(0x000000,0);
    gpu.shadowMap.enabled=true;gpu.shadowMap.type=T.PCFSoftShadowMap;
    sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.2,far:16});
    sun.shadow.mapSize.set(512,512);sun.shadow.normalBias=.024;sun.shadow.bias=-.0005;
    ground.receiveShadow=true;scene.add(ground);
  }
  let update=null,id,frame=0,last=0,paused=false,destroyed=false,dirty=true;
  let progress=0,outcome='idle',choice=-1,running=false,elapsed=0,playingSince=0;
  let angle=0,tilt=0,grab=null;
  const events=new AbortController(),opts={signal:events.signal};
  function active(){return !paused&&!destroyed&&!document.hidden;}
  function queue(){
    if(active()&&update&&!frame)frame=requestAnimationFrame(draw);
  }
  function resize(){
    const width=host.clientWidth,height=host.clientHeight;
    if(!width||!height)return;
    const scale=gpu?Math.min(devicePixelRatio,1.8,950/Math.max(width,height)):Math.min(1.25,500/Math.max(width,height));
    const w=Math.round(width*scale),h=Math.round(height*scale);
    if(gpu)gpu.setSize(w,h,false);
    else{canvas.width=w;canvas.height=h;}
    const aspect=width/height;
    const span=Math.max(6.55,4.55*aspect);
    camera.left=-span/2;camera.right=span/2;
    camera.top=span/(2*aspect);camera.bottom=-camera.top;
    camera.updateProjectionMatrix();
    dirty=true;queue();
  }
  function draw(){
    frame=0;
    if(!active()||!update)return;
    const now=clock(),moving=!reduced.matches;
    const interval=running?(gpu?1000/45:1000/16):(gpu?1000/24:1000/10);
    if(!dirty&&now-last<interval-1){queue();return;}
    last=now;dirty=false;
    if(running){
      progress=moving?Math.min(1,(elapsed+now-playingSince)/4800):1;
      host.style.setProperty('--fraction',progress);
    }
    const seconds=moving?now/1000:0;
    const swing=moving&&running?Math.sin(progress*Math.PI):0;
    const yaw=.454+angle-.14*swing;
    const distance=7.25,center=id==='iron'?1.28:1.12;
    camera.position.set(Math.sin(yaw)*distance,center+2.5+tilt+.46*swing,Math.cos(yaw)*distance);
    camera.lookAt(0,center,0);camera.updateMatrixWorld();
    const zoom=1+swing*.045;
    if(camera.zoom!==zoom){camera.zoom=zoom;camera.updateProjectionMatrix();}
    update(progress,outcome,choice,seconds);
    if(gpu)gpu.render(scene,camera);
    else software.render(group,camera);
    if(running&&progress>=1){
      running=false;onFinish();
    }
    if(running||(moving&&outcome==='idle'))queue();
  }
  function setPaused(value){
    if(value===paused)return;
    if(running&&value)elapsed+=clock()-playingSince;
    if(!value)playingSince=clock();
    paused=value;
    if(value){cancelAnimationFrame(frame);frame=0;}
    else{dirty=true;queue();}
  }
  function show(key){
    if(id!==key){
      clearRig(group);group.rotation.set(0,0,0);group.position.set(0,0,0);group.scale.setScalar(1);
      id=key;
      update=id==='iron'?buildIron(group):['chalk','salt'].includes(id)?buildCrystals(group,id):buildPlants(group,id);
      group.traverse(o=>{
        if(!o.isMesh||o.material?.transparent)return;
        o.castShadow=true;o.receiveShadow=true;
      });
      angle=tilt=0;
    }
    outcome='idle';choice=-1;running=false;progress=0;dirty=true;
    host.style.setProperty('--fraction',0);queue();
  }
  function play(result,index){
    outcome=result;choice=index;playingSince=clock();elapsed=0;progress=0;
    running=true;dirty=true;queue();
  }
  function rotate(x,y){
    angle=T.MathUtils.clamp(x,-1.02,.95);tilt=T.MathUtils.clamp(y,-.95,2.3);
    dirty=true;queue();
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    grab={x:e.clientX,y:e.clientY,angle,tilt};canvas.style.cursor='grabbing';
  });
  canvas.addEventListener('pointermove',e=>{
    if(grab&&canvas.hasPointerCapture(e.pointerId))rotate(grab.angle-(e.clientX-grab.x)*.008,grab.tilt+(e.clientY-grab.y)*.016);
  });
  canvas.addEventListener('lostpointercapture',()=>{grab=null;canvas.style.cursor='';});
  canvas.addEventListener('keydown',e=>{
    if(e.key==='Home')rotate(0,0);
    else if(e.key==='ArrowRight'||e.key==='ArrowLeft')rotate(angle+(e.key==='ArrowRight'?.15:-.15),tilt);
    else if(e.key==='ArrowUp'||e.key==='ArrowDown')rotate(angle,tilt+(e.key==='ArrowUp'?.3:-.3));
    else return;
    e.preventDefault();
  });
  host.querySelector('[data-center]').onclick=()=>rotate(0,0);
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  reduced.addEventListener('change',()=>{dirty=true;queue();},opts);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)queue();},opts);
  return {show,play,setPaused,skip(){if(running){elapsed=4800;dirty=true;queue();}},
    dispose(){
      destroyed=true;cancelAnimationFrame(frame);observer.disconnect();events.abort();
      clearRig(group);ground.geometry.dispose();ground.material.dispose();sun.shadow.dispose();
      software?.dispose();gpu?.dispose();gpu?.forceContextLoss();
    }};
}
