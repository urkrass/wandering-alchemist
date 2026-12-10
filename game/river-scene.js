import * as T from 'three';
import {makeLandingDiorama} from './art/landing-diorama.js';

const settle=(from,to,rate,dt)=>T.MathUtils.damp(from,to,rate,dt);

function contactShadows(scene){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d'),fade=ctx.createRadialGradient(32,32,0,32,32,32);
  fade.addColorStop(0,'#00000092');fade.addColorStop(.42,'#00000061');fade.addColorStop(1,'#0000');
  ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
  const map=new T.CanvasTexture(canvas);
  const material=new T.MeshBasicMaterial({color:0x3a281a,map,transparent:true,depthWrite:false});
  for(const [x,z,width,length] of [[-3.57,.06,2.48,1.66],[-2.67,-.32,1.21,.78],[3.56,.25,2.73,1.70]]){
    const shade=new T.Mesh(new T.PlaneGeometry(width,length),material);
    shade.rotation.x=-Math.PI/2;shade.position.set(x,.008,z);scene.add(shade);
  }
}

export function openRiverScene(viewport,{quietMotion,lidOpenAngle,latchOpenAngle,onLost}){
  const stage=viewport.parentElement,canvas=document.createElement('canvas');
  canvas.className='wa-river-canvas';canvas.setAttribute('aria-hidden','true');
  let renderer;
  try{
    renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
  }catch{
    return null;
  }
  const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info');
  const software=info&&/SwiftShader|llvmpipe|software rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  renderer.setPixelRatio(Math.min(software?.90:1.5,window.devicePixelRatio||1));
  renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=.85;
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.shadowMap.enabled=!software;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  const scene=new T.Scene();scene.background=new T.Color(0xa2b093);
  const key=new T.DirectionalLight(0xffefd9,2.20);key.position.set(-3.8,8.5,4.7);
  key.castShadow=!software;key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-7.6,right:7.6,top:5.7,bottom:-5.7,far:20});
  key.shadow.normalBias=.014;key.shadow.bias=-.00022;
  const fill=new T.DirectionalLight(0xd7ecee,.84);fill.position.set(5.0,4.9,-8.2);
  scene.add(key,fill,new T.HemisphereLight(0xf0f4e9,0x9b8d79,1.75));
  contactShadows(scene);
  const art=makeLandingDiorama(scene);
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,48),focus=new T.Vector3(),sample=new T.Vector3();
  const viewOffset=new T.Vector3(1.82,5.25,12.65);
  let width=0,height=0,waiting=0,dirty=true,dragWheel=0,dragLatch=0,aim=0,turn=0,tension=0;
  let lid=0,hasp=0,latchTurn=0,pose='closed',site='',state='',aimDirection=1;
  let clock=0,lastTime=0,lastPaint=-Infinity,alive=true;

  function layout(){
    const rect=stage.getBoundingClientRect();
    const w=Math.round(rect.width),h=Math.round(rect.height);
    if(w<1||h<1)return;
    if(w!==width||h!==height){width=w;height=h;renderer.setSize(w,h,false);}
    const aspect=w/h,close=w<650&&aspect<1.45;
    const atChest=site==='sluice'||state==='open';
    const span=close?Math.max(4.05,3.52/aspect):Math.max(3.72,10.65/aspect);
    focus.set(close?(atChest?3.45:-3.48):.06,close?1.29:1.37,close?.24:.05);
    camera.top=span*.5;camera.bottom=-camera.top;camera.right=camera.top*aspect;camera.left=-camera.right;
    camera.position.copy(focus).add(viewOffset);camera.lookAt(focus);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    dirty=true;
  }
  function screen(object){
    object.getWorldPosition(sample).project(camera);
    return [(sample.x+1)*width*.5,(1-sample.y)*height*.5];
  }
  function setHit(selector,anchor,marker,w,h){
    const button=viewport.querySelector(selector);
    if(!button)return;
    const [left,top]=screen(anchor),[pointX,pointY]=marker?screen(marker):[left,top];
    button.style.setProperty('--river-hit-x',`${left.toFixed(1)}px`);
    button.style.setProperty('--river-hit-y',`${top.toFixed(1)}px`);
    button.style.setProperty('--river-hit-width',`${w.toFixed(1)}px`);
    button.style.setProperty('--river-hit-height',`${h.toFixed(1)}px`);
    button.style.setProperty('--river-marker-x',`calc(50% + ${(pointX-left).toFixed(1)}px)`);
    button.style.setProperty('--river-marker-y',`calc(50% + ${(pointY-top).toFixed(1)}px)`);
  }
  function syncHits(){
    const scale=width/(camera.right-camera.left);
    setHit('.wa-river-wheel-hit',art.wheel,art.handle,scale*2.60,scale*2.50);
    setHit('.wa-river-latch-hit',art.latchPin,null,scale*.92,scale*.87);
    setHit('.wa-river-parcel-hit',art.parcelPin,null,scale*.96,scale*.69);
  }
  function setPose(swing,flap){
    lid=swing;hasp=flap;dirty=true;
  }
  function update(rig){
    const nextSite=rig.dataset.riverSite,nextState=rig.dataset.riverState;
    const nextPose=rig.querySelector('.wa-river-lid').dataset.lidPose;
    if(!site){
      turn=nextState==='slack'?0:-2.22;
      tension=nextState==='slack'?0:1;
      art.setRope(tension);
    }
    const reframe=nextSite!==site||(state==='open')!==(nextState==='open');
    if(nextState==='slack'&&state!==nextState)aimDirection=1;
    site=nextSite;state=nextState;aim=state==='slack'?0:-2.22*aimDirection;
    if(nextPose!==pose){
      if(nextPose==='closed')setPose(0,0);
      if(nextPose==='open')setPose(lidOpenAngle,latchOpenAngle);
      pose=nextPose;
    }
    if(reframe)layout();
    dirty=true;
  }
  function drag({degrees=0,lift=0}={}){
    if(Math.abs(degrees)>8)aimDirection=Math.sign(degrees);
    if(!degrees&&dragWheel){
      const released=turn+dragWheel-aim;
      turn=aim+Math.atan2(Math.sin(released),Math.cos(released));
    }
    dragWheel=-T.MathUtils.degToRad(degrees);dragLatch=-lift*.027;
    dirty=true;
  }
  function paint(now){
    if(!width||!height)return;
    const dt=lastTime?Math.min(.065,(now-lastTime)*.001):.016;
    lastTime=now;
    const quiet=quietMotion.matches;
    const target=state==='slack'?0:1,previousTension=tension;
    const turning=Math.abs(turn-aim)>.003,winding=Math.abs(tension-target)>.003;
    const latchTarget=Math.max(hasp,dragLatch),movingLatch=Math.abs(latchTurn-latchTarget)>.003;
    if(!dirty&&!turning&&!winding&&!movingLatch&&(quiet||now-lastPaint<(software?38:30)))return;
    turn=quiet||!turning?aim:settle(turn,aim,10,dt);
    tension=quiet||!winding?target:settle(tension,target,11,dt);
    if(previousTension!==tension)art.setRope(tension);
    if(dirty||turning||winding||movingLatch){
      art.wheel.rotation.z=turn+dragWheel;
      art.drum.rotation.x=-(turn+dragWheel)*1.45;
      art.pawl.rotation.z=-.32*(1-tension);
      art.lid.rotation.x=-lid;
      latchTurn=quiet||dragLatch>0||latchTarget>=latchTurn||!movingLatch?latchTarget:settle(latchTurn,latchTarget,17,dt);
      art.latch.rotation.x=-latchTurn;
      syncHits();renderer.shadowMap.needsUpdate=true;
    }
    if(!quiet)clock+=Math.min(.095,(now-lastPaint)*.001);
    art.waterTime.value=clock;
    renderer.render(scene,camera);
    dirty=false;lastPaint=now;
  }
  function frame(now){
    if(!alive)return;
    waiting=requestAnimationFrame(frame);
    if(!document.hidden)paint(now);
  }
  function dispose(){
    if(!alive)return;
    alive=false;cancelAnimationFrame(waiting);resize.disconnect();
    canvas.removeEventListener('webglcontextlost',lost);
    const materials=new Set(),geometry=new Set();
    scene.traverse(object=>{
      if(object.material)materials.add(object.material);
      if(object.geometry)geometry.add(object.geometry);
    });
    for(const geo of geometry)geo.dispose();
    for(const material of materials){material.map?.dispose();material.dispose();}
    key.shadow.dispose();renderer.dispose();renderer.forceContextLoss();
    canvas.remove();delete viewport.dataset.riverRenderer;
    for(const button of viewport.querySelectorAll('.wa-river-hit')){
      for(const key of ['hit-x','hit-y','hit-width','hit-height','marker-x','marker-y'])button.style.removeProperty(`--river-${key}`);
    }
  }
  function lost(){dispose();onLost();}
  canvas.addEventListener('webglcontextlost',lost,{once:true});
  const resize=new ResizeObserver(layout);resize.observe(stage);
  try{
    update(viewport.closest('.wa-river-rig'));
    paint(performance.now());
  }catch{
    dispose();return null;
  }
  viewport.prepend(canvas);viewport.dataset.riverRenderer='3d';
  waiting=requestAnimationFrame(frame);
  return {update,setPose,drag,dispose,
    wheelCenter(){const [x,y]=screen(art.wheel),rect=canvas.getBoundingClientRect();return {x:x+rect.left,y:y+rect.top};}
  };
}
