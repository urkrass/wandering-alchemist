// Fixed-camera edition for a browser without WebGL. Every plate and sprite is
// rendered from the chapter's original geometry and animation clips.
import * as T from 'three';
import {groundAt} from '../shared/ground.js';
import {groundPlate,inPerfumery,reveal} from './art/view-clearance.js';
import {characterFrame} from './wardrobe-raster.js';
import {canvasContactShadow} from './art/contact-shadows.js';
import {bakeCanvasRiver,drawCanvasRiver} from './art/river-canvas.js';
import {fountainCenter,fountainImpacts,fountainStreams,streamPoint} from './art/fountain.js';
import {projectedHighlight} from './art/projected-highlight.js';
import {highlightTint} from './art/interaction-highlight.js';

const assets=import.meta.glob(['./art/cast-atlas/*.webp','!./art/cast-atlas/traveller*.webp'],{eager:true,query:'?url',import:'default'});
const offset=new T.Vector3(10.8,22.8,15.9);
const heading=offset.clone().normalize();
const captureDistance=65;
const span=2.4, tile=88;
const states=['idle','walk','run','interact'];
const periods=[32/30,32/30,.8,1.3];
const maps={
  village:{x:0,z:0,halfWidth:52,halfHeight:40,
    image:new URL('./art/plates/village-image.webp',import.meta.url).href,
    depth:new URL('./art/plates/village-depth.webp',import.meta.url).href},
  workshop:{x:-9.2,z:-1.8,halfWidth:22,halfHeight:15,
    image:new URL('./art/plates/workshop-image.webp',import.meta.url).href,
    depth:new URL('./art/plates/workshop-depth.webp',import.meta.url).href}
};
function loadImage(url){
  const im=new Image();
  return new Promise((resolve,reject)=>{im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Could not load the illustrated village.'));im.src=url;});
}
async function loadPlate(spec){
  const [image,depth]=await Promise.all([loadImage(spec.image),loadImage(spec.depth)]);
  const staging=document.createElement('canvas');staging.width=depth.width;staging.height=depth.height;
  const ctx=staging.getContext('2d',{willReadFrequently:true});ctx.drawImage(depth,0,0);
  const data=ctx.getImageData(0,0,depth.width,depth.height).data;
  const camera=new T.OrthographicCamera(-spec.halfWidth,spec.halfWidth,spec.halfHeight,-spec.halfHeight,.1,170);
  const center=new T.Vector3(spec.x,.28,spec.z);
  camera.position.copy(center).add(offset).addScaledVector(heading,captureDistance);
  camera.lookAt(center);camera.updateMatrixWorld();
  return {...spec,camera,image,data,width:depth.width,height:depth.height};
}
function depthAt(plate,u,v){
  const x=Math.min(plate.width-1,Math.max(0,Math.floor(u*plate.width)));
  const y=Math.min(plate.height-1,Math.max(0,Math.floor(v*plate.height)));
  const i=(y*plate.width+x)*4;
  return (plate.data[i]*256+plate.data[i+1])/65535;
}
export function createCompatibilityWorld(canvas){
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw Error('A standard canvas is required to display this edition.');
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-18,18,10,-10,.1,170);
  const point=new T.Vector3(),pointB=new T.Vector3(),forward=new T.Vector3(),up=new T.Vector3(),center=new T.Vector3();
  const ground=new T.Plane(new T.Vector3(0,1,0),0),ray=new T.Raycaster(),mouse=new T.Vector2();
  const plates={},images={},rivers={};
  const ready=Promise.all([
    loadImage(groundPlate).then(im=>{images.walk=im;}),
    ...Object.entries(maps).map(async ([key,spec])=>{plates[key]=await loadPlate(spec);}),
    ...Object.entries(assets).map(async ([path,url])=>{const name=path.split('/').at(-1).slice(0,-5);images[name]=await loadImage(url);})
  ]).then(()=>{
    // The animated overlays were captured with a 35 m half-height. Align
    // them with the taller expedition plate before depth testing the river.
    for(const name of ['scenery-fresh','scenery-open','scenery-festival']){
      const im=images[name],aligned=document.createElement('canvas');
      aligned.width=im.width;aligned.height=Math.round(im.height*plates.village.halfHeight/35);
      aligned.getContext('2d').drawImage(im,0,(aligned.height-im.height)/2);
      images[name]=aligned;
    }
    rivers.village=bakeCanvasRiver(plates.village,images['scenery-fresh'],depthAt);
    rivers.workshop=bakeCanvasRiver(plates.workshop,images['scenery-workshop'],depthAt);
  });
  let ratio=Math.min(window.devicePixelRatio||1,1.5),w=0,h=0,inside=false,elapsed=0,riverTravel=0,initialized=false;
  let chapter={},hero=null;
  const renderer={getPixelRatio:()=>ratio,setPixelRatio(value){ratio=value;resize();}};
  const scratch=document.createElement('canvas');scratch.width=tile;scratch.height=tile;const pixels=scratch.getContext('2d');
  const phases=new WeakMap(),propHighlights=new WeakMap();
  const drawShadow=canvasContactShadow(ctx);
  let interaction=null,lightStrength=0,sparringLayer=null,alchemyLayer=null;
  const sortByDepth=(a,b)=>b.distance-a.distance;
  function resize(){
    const cw=Math.max(1,Math.round((canvas.clientWidth||innerWidth)*ratio));
    const ch=Math.max(1,Math.round((canvas.clientHeight||innerHeight)*ratio));
    if(cw===w&&ch===h)return;
    w=canvas.width=cw;h=canvas.height=ch;
    const height=w<h?19.1:16.9;
    camera.top=height/2;camera.bottom=-height/2;camera.right=height*.5*w/h;camera.left=-camera.right;camera.updateProjectionMatrix();
  }
  function update(dt,time,focus={x:0,z:9},state={}){
    resize();
    point.set(focus.x,.28,focus.z);
    if(!initialized){center.copy(point);initialized=true;}else center.lerp(point,1-Math.exp(-Math.min(dt,.2)*5));
    camera.position.copy(center).add(offset);camera.lookAt(center);camera.updateMatrixWorld();
    up.setFromMatrixColumn(camera.matrixWorld,1);camera.getWorldDirection(forward);
    inside=inPerfumery(focus.x,focus.z,inside);
    elapsed=time;chapter=state?.chapter||state||{};riverTravel+=dt*(chapter.tide==='open'?.63:.39);hero=scene.children.find(o=>o.userData.isLocal)||scene.children[0];
  }
  function screen(x,y,z){
    point.set(x,y,z).project(camera);
    return {x:(point.x+1)*.5*w,y:(1-point.y)*.5*h};
  }
  // Only the small region around the traveller needs a second surface.
  // Its reusable mask samples the static depth data, never the screen.
  const patch=document.createElement('canvas');
  const cols=patch.width=76,rows=patch.height=86;
  const halfWidth=reveal.width*1.22,halfHeight=(reveal.above+reveal.below)/2;
  const offsetY=reveal.above-halfHeight;
  const brush=patch.getContext('2d'),mask=brush.createImageData(cols,rows);
  const feather=new Uint8Array(cols*rows);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const rise=reveal.above-(j+.5)*2*halfHeight/rows;
    const dy=rise/(rise>0?reveal.above:reveal.below);
    const r=Math.hypot(((i+.5)*2/cols-1)*1.22/(1+.22*dy),dy);
    const t=T.MathUtils.clamp((1-r)/(1-reveal.inner),0,1);
    feather[j*cols+i]=Math.round(255*t*t*(3-2*t));
  }
  function maskPath(plate,x,y,z){
    const uv=pointB.set(x,y+1,z).project(plate.camera);
    const midU=.5+.5*uv.x,midV=.5-.5*uv.y,midZ=.5+.5*uv.z;
    const du=halfWidth/plate.halfWidth,dv=halfHeight/plate.halfHeight;
    const range=plate.camera.far-plate.camera.near;
    let hidden=false;
    for(let j=0;j<rows;j++){
      const row=(j+.5)/rows-.5-offsetY/(2*halfHeight);
      const rise=-row*2*halfHeight;
      const lineDepth=T.MathUtils.clamp(rise/up.y,-1,1)*heading.y-Math.min(0,rise+up.y)*up.y/heading.y;
      const v=midV+row*dv;
      for(let i=0;i<cols;i++){
        const k=j*cols+i;
        if(!feather[k])continue;
        const z=depthAt(plate,midU+((i+.5)/cols-.5)*du,v);
        const front=(midZ-z)*range-lineDepth;
        const t=T.MathUtils.clamp((front-.36)/.4,0,1);
        mask.data[k*4+3]=feather[k]*t*t*(3-2*t);
        if(t>0)hidden=true;
      }
    }
    if(!hidden)return;
    const village=plates.village,ground=images.walk;
    const anchor=pointB.set(x,y+1,z).project(village.camera);
    const sw=ground.width*halfWidth/village.halfWidth,sh=ground.height*halfHeight/village.halfHeight;
    brush.putImageData(mask,0,0);
    brush.globalCompositeOperation='source-in';
    brush.drawImage(ground,((1+anchor.x)*ground.width-sw)/2,((1-anchor.y-offsetY/village.halfHeight)*ground.height-sh)/2,sw,sh,0,0,cols,rows);
    // The lane beneath a foreground roof should stay in shade.
    brush.globalCompositeOperation='source-atop';
    brush.fillStyle='rgba(19,51,57,.20)';
    brush.fillRect(0,0,cols,rows);
    brush.globalCompositeOperation='source-over';
    return true;
  }
  const lastFoot=new T.Vector3();
  let lastPlate,visiblePatch=false;
  function revealPath(plate,pxPerMetre){
    if(!hero?.visible)return;
    const {x,y,z}=hero.position;
    if(lastPlate!==plate||!lastFoot.equals(hero.position)){
      lastFoot.copy(hero.position);
      lastPlate=plate;
      visiblePatch=maskPath(plate,x,y,z);
    }
    if(!visiblePatch)return;
    const center=screen(x,y+1,z);
    const rx=halfWidth*pxPerMetre,ry=halfHeight*pxPerMetre;
    ctx.drawImage(patch,center.x-rx,center.y-ry-offsetY*pxPerMetre,2*rx,2*ry);
  }
  function drawActor(entry,plate,rect,pxPerMetre){
    const a=entry.obj,{role,slot=0,sheet}=a.userData;
    let atlas=sheet?.image||images[role==='traveller'&&slot%4?'traveller-'+(slot%4):role];
    if(!atlas&&!a.userData.appearance)return;
    const pose=a.userData.weaponPose??a.userData.fieldTool,actorSpan=sheet?.span??(pose?3.25:span),actorCenter=sheet?.center??(pose?1.15:1.05);
    const pos=a.position,foot=screen(pos.x,pos.y,pos.z),size=actorSpan*pxPerMetre;
    const left=foot.x-size*.5,top=foot.y-(actorSpan*.5+actorCenter*up.y)*pxPerMetre;
    if(left>w||left+size<0||top>h||top+size<0)return;
    const motion=Math.max(0,states.indexOf(a.userData.animation));
    let phase=phases.get(a);
    if(!phase||phase.motion!==motion){
      phase={motion,start:elapsed-(motion===0?slot*.143:0)};
      phases.set(a,phase);
    }
    const animatesByDistance=motion===1||motion===2;
    const samples=a.userData.appearance?16:8;
    const frame=animatesByDistance?Math.floor((a.userData.gaitPhase||0)*samples):
      Math.floor((elapsed-phase.start)/periods[motion]*8)%8;
    const angle=(Math.round(a.rotation.y*4/Math.PI)%8+8)%8;
    let sx=tile*angle,sy=tile*(motion*8+frame),sourceSize=tile;
    if(sheet){
      ({sx,sy}=a.userData.frame);sourceSize=sheet.tile;
    }else if(a.userData.appearance){
      sourceSize=a.userData.fieldTool&&camera.zoom>1.4?190:104;sx=0;sy=0;
      const azimuth=Math.atan2(offset.x,offset.z)-a.rotation.y;
      const headingBucket=Math.round(azimuth*8/Math.PI);
      atlas=characterFrame(a,{size:sourceSize,angle:headingBucket*Math.PI/8,
        pitch:Math.atan2(offset.y,Math.hypot(offset.x,offset.z)),span:actorSpan,center:actorCenter,
        key:[motion,frame,headingBucket,pose?.step,pose?.frame,pose?.duck,pose?.reduced].join('/')});
    }
    const baseZ=(pointB.copy(pos).project(plate.camera).z+1)*.5;
    const heroActor=a===hero;
    // Near scenery occludes remote figures; keep the local traveller visible
    // behind trees so movement can be followed at all times.
    const inFront=(x,y,depth)=>depthAt(plate,(x-rect.x)/rect.w,(y-rect.y)/rect.h)<depth-.003;
    if(heroActor||!inFront(foot.x,foot.y,baseZ))drawShadow(pos,screen);
    if(heroActor){ctx.drawImage(atlas,sx,sy,sourceSize,sourceSize,left,top,size,size);return;}
    pixels.clearRect(0,0,tile,tile);pixels.drawImage(atlas,sx,sy,sourceSize,sourceSize,0,0,tile,tile);
    const cells=22,block=tile/cells;
    for(let y=0;y<cells;y++){
      const cy=top+(y+.5)*size/cells;
      const worldY=Math.max(0,Math.min(2,(foot.y-cy)/(pxPerMetre*up.y)));
      const z=baseZ-worldY*heading.y/(plate.camera.far-plate.camera.near);
      for(let x=0;x<cells;x++){if(inFront(left+(x+.5)*size/cells,cy,z))pixels.clearRect(x*block,y*block,block,block);}
    }
    ctx.drawImage(scratch,left,top,size,size);
    if(interaction?.actor===a){
      pixels.globalCompositeOperation='source-in';
      pixels.fillStyle=highlightTint;
      pixels.fillRect(0,0,tile,tile);
      pixels.globalCompositeOperation='source-over';
      drawGlow(scratch,left,top,size,size);
    }
  }
  function drawGlow(mask,x,y,width,height){
    ctx.save();
    ctx.globalCompositeOperation='screen';
    ctx.globalAlpha=lightStrength;
    ctx.drawImage(mask,x,y,width,height);
    ctx.restore();
  }
  function drawPropGlow(plate,rect){
    const model=interaction?.prop;
    if(!model)return;
    if(!propHighlights.has(model))propHighlights.set(model,new WeakMap());
    const masks=propHighlights.get(model);
    if(!masks.has(plate))masks.set(plate,projectedHighlight(model,plate,depthAt));
    const {mask,u,v,uw,vh}=masks.get(plate);
    drawGlow(mask,rect.x+u*rect.w,rect.y+v*rect.h,uw*rect.w,vh*rect.h);
  }
  const fountainPoint=new T.Vector3();
  function drawFountain(plate,rect,pixelsPerMetre){
    const center=screen(fountainCenter.x,.9,fountainCenter.z);
    const extent=1.8*pixelsPerMetre;
    if(center.x<-extent||center.x>w+extent||center.y<-extent||center.y>h+extent)return;
    function visible(x,y,z){
      const at=screen(x,y,z);
      const depth=(pointB.set(x,y,z).project(plate.camera).z+1)*.5;
      return depthAt(plate,(at.x-rect.x)/rect.w,(at.y-rect.y)/rect.h)<depth-.00035?null:at;
    }
    for(const impact of fountainImpacts){
      for(let i=0;i<2;i++){
        const t=(elapsed*(impact.upper?1.05:.81)+impact.phase+i*.5)%1;
        const radius=.021+t*(impact.upper?.052:.155);
        ctx.strokeStyle='rgba(220,245,232,'+(.57*(1-t)*Math.min(1,t*10))+')';
        ctx.lineWidth=Math.max(.6,pixelsPerMetre*.017);
        let onSurface=false;
        ctx.beginPath();
        for(let j=0;j<=16;j++){
          const angle=j*Math.PI/8;
          const at=visible(impact.x+Math.cos(angle)*radius,impact.y+.012,impact.z+Math.sin(angle)*radius);
          if(!at){onSurface=false;continue;}
          if(onSurface)ctx.lineTo(at.x,at.y);else ctx.moveTo(at.x,at.y);
          onSurface=true;
        }
        ctx.stroke();
      }
    }
    ctx.lineCap='round';
    for(const stream of fountainStreams){
      let at=null;
      for(let i=0;i<=18;i++){
        const t=i/18,p=streamPoint(stream,t,fountainPoint),next=visible(p.x,p.y+.006,p.z);
        if(at&&next){
          const gleam=.5+.5*Math.sin(t*43-elapsed*13+stream.phase*7);
          ctx.strokeStyle='rgba(199,237,225,'+(.62+gleam*.33)+')';
          ctx.lineWidth=Math.max(.75,pixelsPerMetre*stream.radius*(1.4+gleam*.50));
          ctx.beginPath();ctx.moveTo(at.x,at.y);ctx.lineTo(next.x,next.y);ctx.stroke();
        }
        at=next;
      }
    }
    ctx.lineCap='butt';
    for(const impact of fountainImpacts)for(let i=0;i<3;i++){
      const t=(elapsed*(impact.upper?1.60:1.32)+impact.phase+i/3)%1;
      const r=t*(impact.upper?.045:.1),rise=4*t*(1-t)*(impact.upper?.045:.097);
      const s=visible(impact.x+Math.cos(i*2.4)*r,impact.y+.008+rise,impact.z+Math.sin(i*2.4)*r);
      if(!s)continue;
      ctx.fillStyle='rgba(229,247,235,'+(.78*(1-t))+')';
      ctx.beginPath();ctx.arc(s.x,s.y,Math.max(.4,pixelsPerMetre*.017),0,Math.PI*2);ctx.fill();
    }
  }
  function render(){
    const edition=inside?'workshop':'village',plate=plates[edition];if(!plate)return;
    const pxPerMetre=h*camera.zoom/(2*camera.top),at=screen(plate.x,.28,plate.z);
    const rect={x:at.x-plate.halfWidth*pxPerMetre,y:at.y-plate.halfHeight*pxPerMetre,w:2*plate.halfWidth*pxPerMetre,h:2*plate.halfHeight*pxPerMetre};
    ctx.fillStyle='#c5ded9';ctx.fillRect(0,0,w,h);
    ctx.drawImage(plate.image,rect.x,rect.y,rect.w,rect.h);
    revealPath(plate,pxPerMetre);
    const waters=images['scenery-'+(inside?'workshop':chapter.complete?'festival':chapter.tide==='open'?'open':'fresh')];
    if(waters)ctx.drawImage(waters,rect.x,rect.y,rect.w,rect.h);
    drawCanvasRiver(ctx,rivers[edition],rect,riverTravel,w,h);
    drawFountain(plate,rect,pxPerMetre);
    alchemyLayer?.(ctx,screen,pxPerMetre,(x,y,z)=>{
      const p=screen(x,y,z);
      if(p.x< -pxPerMetre||p.y< -pxPerMetre||p.x>w+pxPerMetre||p.y>h+pxPerMetre)return false;
      const nearDepth=depthAt(plate,(p.x-rect.x)/rect.w,(p.y-rect.y)/rect.h);
      return nearDepth+.003>=(pointB.set(x,y,z).project(plate.camera).z+1)*.5;
    });
    sparringLayer?.(ctx,screen,pxPerMetre);
    drawPropGlow(plate,rect);
    const actors=scene.children.filter(a=>a.visible&&a.userData.role).map(obj=>({obj,distance:pointB.copy(obj.position).sub(camera.position).dot(forward)})).sort(sortByDepth);
    for(const actor of actors)drawActor(actor,plate,rect,pxPerMetre);
  }
  function screenToGround(clientX,clientY){
    const r=canvas.getBoundingClientRect();
    mouse.set((clientX-r.left)/r.width*2-1,1-(clientY-r.top)/r.height*2);ray.setFromCamera(mouse,camera);
    return ray.ray.intersectPlane(ground,new T.Vector3());
  }
  return {compatibility:true,scene,camera,renderer,ready,resize,update,render,groundAt,screenToGround,
    setInteractionHighlight(target,strength){interaction=target;lightStrength=strength;},
    setAlchemyLayer(render){alchemyLayer=render;},
    setSparringLayer(render){sparringLayer=render;},
    dispose(){
      scene.clear();
      for(const k of Object.keys(images))delete images[k];
      for(const k of Object.keys(plates))delete plates[k];
      for(const {tiles,rocks} of Object.values(rivers)){
        for(const {loop} of tiles)for(const frame of loop)frame.width=frame.height=0;
        for(const {canvas} of rocks)canvas.width=canvas.height=0;
      }
      patch.width=patch.height=scratch.width=scratch.height=0;
    }
  };
}
