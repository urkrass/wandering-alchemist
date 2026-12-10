import {Vector3} from 'three';
import {RIVER} from '../../shared/terrain.js';
import {riverHalfWidth,riverLength,riverLevel} from './river.js';
import {riverField,riverStones} from './river-field.js';

const tau=2*Math.PI;
const maxFrames=24,pixelsPerMetre=11,travelPerCycle=3.2,tileWidth=8*pixelsPerMetre,maxLayerBytes=3.5*1024*1024;
const channels=[59,126,119],pools=[35,89,93],shoals=[131,165,139],foam=[220,230,205];
const segments=[];
let start=0;
for(let i=1;i<RIVER.length;i++){
  const [x,z]=RIVER[i-1], [endX,endZ]=RIVER[i];
  const dx=endX-x,dz=endZ-z,length=Math.hypot(dx,dz);
  segments.push({x,z,dx,dz,length,start});
  start+=length;
}

const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const mix=(a,b,t)=>a+(b-a)*t;
function smooth(lo,hi,v){
  const t=clamp((v-lo)/(hi-lo));
  return t*t*(3-2*t);
}

function surfaceCoordinates(x,z,out){
  let nearest=Infinity;
  for(const s of segments){
    const px=x-s.x,pz=z-s.z;
    const fraction=clamp((px*s.dx+pz*s.dz)/(s.length*s.length));
    const dx=px-s.dx*fraction,dz=pz-s.dz*fraction;
    const distance=dx*dx+dz*dz;
    if(distance>=nearest)continue;
    nearest=distance;
    out.along=s.start+s.length*fraction;
    out.across=(dx*-s.dz+dz*s.dx)/s.length;
  }
  return nearest;
}

// Integrate travel time along several lanes so a phase speeds up smoothly as it
// reaches a riffle. Multiplying world distance by local speed would shear it.
function travelSampler(){
  const rows=9, step=.28, columns=Math.ceil(riverLength/step)+1;
  const times=new Float32Array(rows*columns), sample={};
  for(let y=0;y<rows;y++){
    const across=mix(-riverHalfWidth,riverHalfWidth,y/(rows-1));
    let travel=0;
    for(let x=1;x<columns;x++){
      riverField(Math.min(riverLength,(x-.5)*step),across,sample);
      travel+=step/Math.max(.25,sample.speed);
      times[y*columns+x]=travel;
    }
  }
  return (s,across)=>{
    const row=clamp((across/riverHalfWidth+1)*.5)*(rows-1), y=Math.min(rows-2,Math.floor(row));
    const col=s/step, x=Math.min(columns-2,Math.floor(col));
    const i=y*columns+x;
    return mix(mix(times[i],times[i+1],col-x),mix(times[i+columns],times[i+columns+1],col-x),row-y);
  };
}

function makeLayer(width,height,reading=false){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  return {canvas,ctx:canvas.getContext('2d',reading?{willReadFrequently:true}:undefined)};
}

function planeProjection(camera){
  const direction=camera.getWorldDirection(new Vector3());
  const p=new Vector3();
  return (u,v)=>{
    p.set(u*2-1,1-v*2,0).unproject(camera);
    p.addScaledVector(direction,(riverLevel+.006-p.y)/direction.y);
    const {x,z}=p;
    return {x,z,depth:(p.project(camera).z+1)*.5};
  };
}

// Exposed rock faces stay sharp at gameplay zoom. Keep their tiny static crops
// out of the softer, low-resolution phase frames.
function bakeStones(plate,depthAt){
  const width=plate.halfWidth*8*pixelsPerMetre,height=plate.halfHeight*8*pixelsPerMetre;
  const rocks=[];
  const point=new Vector3();
  const project=(x,y,z)=>{
    point.set(x,y,z).project(plate.camera);
    const u=(point.x+1)*.5,v=(1-point.y)*.5;
    return {u,v,x:u*width,y:v*height,depth:(point.z+1)*.5};
  };
  for(const stone of riverStones){
    const top=stone.y+stone.ry, level=riverLevel+.006;
    const crown=project(stone.x,top,stone.z);
    if(top<=level||depthAt(plate,crown.u,crown.v)<crown.depth-.0016)continue;
    const rim=[];
    const cos=Math.cos(stone.yaw),sin=Math.sin(stone.yaw);
    for(let i=0;i<7;i++){
      const angle=i*tau/7, rough=.90+.10*Math.sin(i*12.46);
      const x=stone.rx*Math.cos(angle)*rough,z=stone.rz*Math.sin(angle)*rough;
      rim.push(project(stone.x+x*cos-z*sin,level,stone.z+x*sin+z*cos));
    }
    const topEdge=rim.map((edge,i)=>({
      x:mix(edge.x,crown.x,.38+.09*Math.sin(i*4.7)),
      y:mix(edge.y,crown.y,.56+.10*Math.cos(i*7.1))
    }));
    const points=[...rim,...topEdge,crown];
    const x=Math.floor(Math.min(...points.map(p=>p.x)))-2,y=Math.floor(Math.min(...points.map(p=>p.y)))-2;
    const w=Math.ceil(Math.max(...points.map(p=>p.x)))-x+2,h=Math.ceil(Math.max(...points.map(p=>p.y)))-y+2;
    const {canvas,ctx}=makeLayer(w,h);
    ctx.translate(-x,-y);
    const face=(vertices,colour)=>{
      ctx.fillStyle=colour;ctx.beginPath();ctx.moveTo(vertices[0].x,vertices[0].y);
      for(const p of vertices.slice(1))ctx.lineTo(p.x,p.y);
      ctx.closePath();ctx.fill();
    };
    face(rim,'#4a6b64');
    for(let i=0;i<rim.length;i++){
      const j=(i+1)%rim.length;
      const light=.5+.5*Math.cos(i*tau/7+stone.yaw+.68);
      face([rim[i],rim[j],topEdge[j],topEdge[i]],light>.55?'#839581':'#657d71');
      face([topEdge[i],topEdge[j],crown],light>.68?'#aab49a':light>.4?'#9ba88d':'#8b9d87');
    }
    rocks.push({canvas,u:x/width,v:y/height,uw:w/width,vh:h/height,depth:crown.depth});
  }
  return rocks.sort((a,b)=>b.depth-a.depth);
}

function shade(pixel,phase,data){
  const {along,side,travel,depth,turbulence,shelter,bow,wake,eddy,light}=pixel;
  const drift=.13*Math.sin(travel*.79+phase+side*.81)+.049*Math.sin(travel*2.8+phase*3-side*4.7);
  const streamSide=side+drift+eddy*.07*Math.sin(along*1.6+phase*2);
  const broad=Math.sin(travel*.83+phase+side*2.1);
  const ripples=Math.sin(streamSide*9.6+Math.sin(along*1.2)*1.3);
  const fine=Math.sin(travel*4.2+phase*5+streamSide*24.0);
  const reflection=smooth(.45,.98,Math.sin(travel*2.59+phase*3+streamSide*6.8));
  const ribbon=smooth(.78,.99,ripples)*reflection;
  const bright=.14*ribbon*(1-.54*shelter)+.042*broad+.025*ripples+.016*fine;

  const flowPatch=smooth(.31,.92,Math.sin(travel*1.1+phase*2+side*1.7));
  const moving=ribbon*flowPatch*(.07+.35*turbulence);
  const edgeDistance=Math.abs(Math.abs(side)-1.61-.052*Math.sin(along*1.3));
  const bankBraid=(1-smooth(.018,.095,edgeDistance))*(.45+.55*reflection);
  const foamOnBank=bankBraid*depth*flowPatch*(.11+.13*turbulence);
  const rockFoam=bow*(.21+.13*broad)+wake*ribbon*(.20+.2*flowPatch);
  const air=clamp(moving+foamOnBank+rockFoam,0,.67);
  const base=clamp(.45+.25*broad+.37*turbulence-.32*shelter);
  const caustic=depth*.07*smooth(.82,.99,Math.sin(travel*2.6+phase*2+side*15.4)*Math.sin(along*1.3+side*16.4));
  const colourScale=light*(1+bright+caustic);
  for(let i=0;i<3;i++)data[pixel.offset+i]=mix(mix(mix(pools[i],channels[i],base),shoals[i],depth*.83)*colourScale,foam[i]*light,air);
  data[pixel.offset+3]=pixel.alpha;
}

// Draw the water on top of the existing offline scenery with its exact
// shoreline, bridge cutouts and cast shadows. Bake the short periodic motion
// once, then show neighboring frames rather than simulating elements at runtime.
export function bakeCanvasRiver(plate,scenery,depthAt){
  const width=Math.round(plate.halfWidth*2*pixelsPerMetre),height=Math.round(plate.halfHeight*2*pixelsPerMetre);
  const {ctx:source}=makeLayer(width,height,true);
  source.drawImage(scenery,0,0,width,height);
  const picture=source.getImageData(0,0,width,height).data;
  const planeAt=planeProjection(plate.camera), origin=planeAt(0,0), right=planeAt(1,0), down=planeAt(0,1);
  const travelAt=travelSampler(),pixel={},flow={},strips=[];
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const k=(y*width+x)*4;
    const a=picture[k+3];
    // The green/blue colour criterion preserves moved ropes and timber in the
    // scene overlay, including the winch basket beyond the static depth plate.
    if(a<35||picture[k+1]<picture[k]+8||picture[k+2]<picture[k]+3)continue;
    const u=(x+.5)/width,v=(y+.5)/height;
    const depth=origin.depth+(right.depth-origin.depth)*u+(down.depth-origin.depth)*v;
    if(depthAt(plate,u,v)<depth-.0013)continue;
    const worldX=origin.x+(right.x-origin.x)*u+(down.x-origin.x)*v;
    const worldZ=origin.z+(right.z-origin.z)*u+(down.z-origin.z)*v;
    if(surfaceCoordinates(worldX,worldZ,pixel)>riverHalfWidth*riverHalfWidth)continue;
    const column=Math.floor(x/tileWidth);
    const strip=strips[column]||(strips[column]={x:column*tileWidth,minY:y,maxY:y,water:[]});
    strip.minY=Math.min(strip.minY,y);strip.maxY=Math.max(strip.maxY,y);
    const {along,across}=pixel;
    riverField(along,across,flow);
    const oldLight=(picture[k+1]+picture[k+2])*.5;
    const light=clamp(.57+.43*oldLight/128,.63,1.17);
    strip.water.push({x,y,along,side:across+flow.deflect,travel:travelAt(along,across),depth:flow.shallow,
      turbulence:flow.turbulence,shelter:flow.shelter,bow:flow.bow,wake:flow.wake,eddy:flow.eddy,light,
      alpha:Math.round(a*mix(.65,1,smooth(0,1.6,1.85-Math.abs(across))))});
  }
  // Thin, separately culled strips avoid allocating frames for the dry gap
  // between bends. Keep the two baked plates under a combined 7 MiB of RGBA.
  const boxes=strips.filter(Boolean).map(({x,minY,maxY,water})=>{
    const y=Math.max(0,minY-5);
    return {x,y,width:Math.min(width-x,tileWidth),height:Math.min(height,maxY+6)-y,water};
  });
  if(!boxes.length)return {tiles:[],rocks:[]};
  const bytes=boxes.reduce((sum,box)=>sum+box.width*box.height*4,0);
  const frames=Math.min(maxFrames,Math.max(2,Math.floor(maxLayerBytes/bytes)));
  const tiles=boxes.map(box=>{
    const {x,y,water}=box;
    for(const pixel of water)pixel.offset=((pixel.y-y)*box.width+pixel.x-x)*4;
    const loop=[];
    for(let frame=0;frame<frames;frame++){
      const {canvas,ctx}=makeLayer(box.width,box.height);
      const pixels=ctx.createImageData(box.width,box.height),phase=tau*frame/frames;
      for(const pixel of water)shade(pixel,phase,pixels.data);
      ctx.putImageData(pixels,0,0);
      loop.push(canvas);
    }
    return {loop,u:x/width,v:y/height,uw:box.width/width,vh:box.height/height};
  });
  return {tiles,rocks:bakeStones(plate,depthAt)};
}

export function drawCanvasRiver(ctx,river,rect,travel,width,height){
  if(!river?.tiles.length)return;
  const {tiles,rocks}=river;
  const count=tiles[0].loop.length,time=travel/travelPerCycle,phase=(time-Math.floor(time))*count;
  const frame=Math.floor(phase),next=(frame+1)%count,blend=phase-frame,alpha=ctx.globalAlpha;
  for(const {loop,u,v,uw,vh} of tiles){
    const x=rect.x+u*rect.w,y=rect.y+v*rect.h,w=uw*rect.w,h=vh*rect.h;
    if(x+w<0||y+h<0||x>width||y>height)continue;
    ctx.globalAlpha=alpha;ctx.drawImage(loop[frame],x,y,w,h);
    ctx.globalAlpha=alpha*blend;ctx.drawImage(loop[next],x,y,w,h);
  }
  ctx.globalAlpha=alpha;
  for(const {canvas,u,v,uw,vh} of rocks){
    const x=rect.x+u*rect.w,y=rect.y+v*rect.h,w=uw*rect.w,h=vh*rect.h;
    if(x+w>=0&&y+h>=0&&x<=width&&y<=height)ctx.drawImage(canvas,x,y,w,h);
  }
}
