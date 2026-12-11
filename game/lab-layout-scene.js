import * as T from 'three';
import {bakeLab,bakeLabPreview,CELL,labMaterials} from './lab-layout-art.js';
import {newActor} from './presentation.js';
import {readOutfit} from './wardrobe-state.js';
import {characterFrame} from './wardrobe-raster.js';
import {LAB_ENTRY} from '../shared/lab-layout.js';

const polar=(r,a,p)=>new T.Vector3(Math.sin(a)*Math.cos(p)*r,Math.sin(p)*r,Math.cos(a)*Math.cos(p)*r);
const ease=(from,to,dt)=>from+(to-from)*(1-Math.exp(-dt*10));
const palette=[new T.Color(0xeff0d9),new T.Color(0x94a291),new T.Color(0xe4be8a)];
const sun=new T.Vector3(-.52,.85,.32).normalize();
function triangleList(model) {
  const list=[];
  for(const mesh of model.children){
    const g=mesh.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),col=g.getAttribute('color');
    const pos=new Float32Array(p.array),idx=g.index.array, paint=[];
    for(let i=0;i<idx.length;i+=3){
      const ia=idx[i],ib=idx[i+1],ic=idx[i+2];
      const incident=Math.max(0,n.getX(ia)*sun.x+n.getY(ia)*sun.y+n.getZ(ia)*sun.z);
      const c=(mesh.material.userData.preview ? mesh.material.color.clone() : new T.Color(col.getX(ia),col.getY(ia),col.getZ(ia))).multiplyScalar(.73+incident*.38);
      const alpha=mesh.material.transparent ? mesh.material.opacity : 1;
      c.convertLinearToSRGB();
      paint.push({ia,ib,ic,r:Math.round(c.r*255),g:Math.round(c.g*255),b:Math.round(c.b*255),alpha});
    }
    list.push({pos,paint});
  }
  return list;
}
// Project the same mesh in compatibility mode. Per-pixel depth keeps a countable
// set of thin planks, panes and shelf contents visible in the right order.
function renderCanvas(ctx,geometry,camera,w,h) {
  const pixels=ctx.createImageData(w,h),depth=new Float32Array(w*h).fill(Infinity),rgba=pixels.data;
  for(let i=0;i<rgba.length;i+=4){rgba[i]=220;rgba[i+1]=225;rgba[i+2]=201;rgba[i+3]=255;}
  const matrix=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const v=new T.Vector3();
  for(const batch of geometry){
    const q=new Float32Array(batch.pos.length);
    for(let i=0;i<q.length;i+=3){
      v.set(batch.pos[i],batch.pos[i+1],batch.pos[i+2]).applyMatrix4(matrix);
      q[i]=(v.x+1)*w/2;q[i+1]=(1-v.y)*h/2;q[i+2]=v.z;
    }
    for(const t of batch.paint){
      const a=t.ia*3,b=t.ib*3,c=t.ic*3,ax=q[a],ay=q[a+1],az=q[a+2];
      const ux=q[b]-ax,uy=q[b+1]-ay,vx=q[c]-ax,vy=q[c+1]-ay;
      const area=ux*vy-vx*uy;
      if(area>=-.00001)continue;
      const xmin=Math.max(0,Math.floor(Math.min(ax,q[b],q[c]))),xmax=Math.min(w-1,Math.ceil(Math.max(ax,q[b],q[c])));
      const ymin=Math.max(0,Math.floor(Math.min(ay,q[b+1],q[c+1]))),ymax=Math.min(h-1,Math.ceil(Math.max(ay,q[b+1],q[c+1])));
      const uz=q[b+2]-az,vz=q[c+2]-az,inv=1/area;
      for(let y=ymin;y<=ymax;y++){
        const dy=y+.5-ay;
        for(let x=xmin;x<=xmax;x++){
          const dx=x+.5-ax,s=(dx*vy-dy*vx)*inv,f=(dy*ux-dx*uy)*inv;
          if(s<0||f<0||s+f>1)continue;
          const z=az+uz*s+vz*f,k=y*w+x,idx=k*4;
          if(z>=depth[k])continue;
          if(t.alpha===1){
            depth[k]=z;rgba[idx]=t.r;rgba[idx+1]=t.g;rgba[idx+2]=t.b;
          }else{
            rgba[idx]+=t.alpha*(t.r-rgba[idx]);rgba[idx+1]+=t.alpha*(t.g-rgba[idx+1]);rgba[idx+2]+=t.alpha*(t.b-rgba[idx+2]);
          }
        }
      }
    }
  }
  ctx.putImageData(pixels,0,0);
}
let preferCanvas=false;
export function createLabScene({host,appearance,onProject,onArrive,onFrame}) {
  let canvas=document.createElement('canvas'),renderer=null;
  if(!preferCanvas){
    let context;
    try{
      context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power',failIfMajorPerformanceCaveat:true});
      if(context){
        const info=context.getExtension('WEBGL_debug_renderer_info');
        preferCanvas=Boolean(info && /SwiftShader|llvmpipe|software rasterizer/i.test(context.getParameter(info.UNMASKED_RENDERER_WEBGL)));
        if(!preferCanvas)renderer=new T.WebGLRenderer({canvas,context,antialias:true});
      }
    }catch{}
    if(context&&!renderer){
      context.getExtension('WEBGL_lose_context')?.loseContext();
      canvas=document.createElement('canvas');
    }
  }
  canvas.className='lab-layout-canvas';canvas.dataset.pipeline=renderer?'webgl':'canvas';canvas.setAttribute('aria-hidden','true');host.prepend(canvas);
  const brush=renderer?null:canvas.getContext('2d'),backing=renderer?null:document.createElement('canvas');
  const scene=new T.Scene();scene.background=new T.Color(0xdce1c9);
  const camera=new T.OrthographicCamera(-10,10,10,-10,.05,120);
  const hemi=new T.HemisphereLight(palette[0],palette[1],1.9),key=new T.DirectionalLight(0xffebc6,2.15);
  key.position.set(-7,15,8);scene.add(hemi,key);
  if(renderer){
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.45));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
    key.castShadow=true;Object.assign(key.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.1,far:48});
    key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0004;key.shadow.normalBias=.02;
    key.target.position.set(4,0,3);scene.add(key.target);
  }
  const materials=labMaterials();
  const ghostMaterial=new T.MeshBasicMaterial({color:0x779d7b,transparent:true,opacity:.52,depthWrite:false});ghostMaterial.userData.preview=true;
  const ghostMats={matte:ghostMaterial,glass:ghostMaterial,metal:ghostMaterial};
  let ghost=null,ghostKey='',ghostSoftware=[];
  let model=null,software=[],lab=null,avatar=null,visible=true,mode='plan',angle=.64,pitch=1.13,zoom=1,panX=0,panY=0,roof=false;
  let targetAngle=angle,targetPitch=pitch,targetZoom=zoom,dirty=true,backgroundDirty=true,lastCut=-1;
  let width=1,height=1,raf=0,last=0,disposed=false,path=[],dest=null,facing=0,lastSprite=0,sprite=null;
  let current={x:LAB_ENTRY.x,y:LAB_ENTRY.y},fit=10;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const projected=new T.Vector3();
  function project(x,y,z=0){
    projected.set(x*CELL,z,y*CELL).project(camera);
    return {x:(projected.x+1)*width/2,y:(1-projected.y)*height/2};
  }
  function dropModel(){
    if(!model)return;
    scene.remove(model);for(const mesh of model.children)mesh.geometry.dispose();model=null;
  }
  function rebuild(){
    dropModel();if(!lab)return;
    model=bakeLab(scene,materials,lab,angle,roof&&mode==='plan');
    if(!renderer)software=triangleList(model);
    if(renderer)renderer.shadowMap.needsUpdate=true;
    backgroundDirty=dirty=true;
  }
  function updateCamera(){
    if(!lab)return;
    const center=new T.Vector3((lab.width-1)*CELL*.5,.90,(lab.height-1)*CELL*.5);
    const aspect=width/height,co=Math.abs(Math.cos(angle)),si=Math.abs(Math.sin(angle));
    // Fit all four corners at this angle. Reserve a small margin for eaves.
    const boardWidth=lab.width*CELL*co+lab.height*CELL*si;
    const boardHeight=(lab.width*CELL*si+lab.height*CELL*co)*Math.sin(pitch)+2.5*Math.cos(pitch);
    fit=Math.max(boardWidth/Math.max(.05,aspect),boardHeight)*1.08/zoom;
    camera.left=-fit*aspect/2;camera.right=fit*aspect/2;camera.top=fit/2;camera.bottom=-fit/2;
    const worldPerPixel=fit/height;
    center.x-=panX*worldPerPixel*Math.cos(angle)+panY*worldPerPixel*Math.sin(angle)/Math.sin(pitch);
    center.z+=panX*worldPerPixel*Math.sin(angle)-panY*worldPerPixel*Math.cos(angle)/Math.sin(pitch);
    camera.position.copy(center).add(polar(34,angle,pitch));camera.lookAt(center);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    onProject(project);backgroundDirty=dirty=true;
  }
  function resize(){
    const where=host.getBoundingClientRect();
    width=Math.max(1,Math.round(where.width));height=Math.max(1,Math.round(where.height));
    if(renderer)renderer.setSize(width,height,false);
    else{
      const ratio=Math.min(devicePixelRatio||1,1.35);
      canvas.width=backing.width=Math.round(width*ratio);canvas.height=backing.height=Math.round(height*ratio);
    }
    updateCamera();
  }
  const resizer=new ResizeObserver(resize);resizer.observe(host);
  function draw(t){
    if(renderer){renderer.render(scene,camera);return;}
    if(!brush)return;
    const w=canvas.width,h=canvas.height,scale=w/width;
    if(backgroundDirty) renderCanvas(backing.getContext('2d'),ghost?[...software,...ghostSoftware]:software,camera,w,h);
    brush.drawImage(backing,0,0);
    if(mode==='walk'){
      const top=project(current.x,current.y,1.1),foot=project(current.x,current.y,.14),size=height*2.35/fit;
      const shadeWidth=size*.18;
      brush.save();brush.scale(scale,scale);brush.fillStyle='#40524442';brush.beginPath();brush.ellipse(foot.x,foot.y,shadeWidth,shadeWidth*Math.sin(pitch),0,0,Math.PI*2);brush.fill();
      if(avatar){
        if(!sprite||t-lastSprite>90||backgroundDirty){
          const spriteSize=Math.max(64,Math.min(140,Math.ceil(size*scale)));
          sprite=characterFrame(avatar.root,{size:spriteSize,angle:angle-facing,pitch,span:2.35,center:.96});lastSprite=t;
        }
        brush.drawImage(sprite,top.x-size*.5,top.y-size*.5,size,size);
      }else{brush.fillStyle='#315e59';brush.beginPath();brush.arc(top.x,top.y,shadeWidth*.80,0,Math.PI*2);brush.fill();}
      brush.restore();
    }
  }
  function loop(t){
    if(disposed)return;
    raf=requestAnimationFrame(loop);
    if(!lab||!visible||document.hidden){last=t;return;}
    const dt=Math.min(.075,Math.max(0,(t-last)*.001));last=t;
    const changing=Math.abs(targetAngle-angle)+Math.abs(targetPitch-pitch)+Math.abs(targetZoom-zoom)>.002;
    if(changing){
      if(reduced||!renderer){angle=targetAngle;pitch=targetPitch;zoom=targetZoom;}
      else{angle=ease(angle,targetAngle,dt);pitch=ease(pitch,targetPitch,dt);zoom=ease(zoom,targetZoom,dt);}
      const cut=Math.round(angle/(Math.PI*.5));
      if(cut!==lastCut){lastCut=cut;rebuild();}updateCamera();
    }
    let distance=0;
    if(mode==='walk'&&path.length){
      const step=path[0],dx=step.x-current.x,dy=step.y-current.y,len=Math.hypot(dx,dy);
      const move=Math.min(len,dt*2.2/CELL);distance=move*CELL;
      if(len>0){current={x:current.x+dx*move/len,y:current.y+dy*move/len};facing=Math.atan2(dx,dy);}
      if(len<=move+.0001){current={x:step.x,y:step.y};path.shift();if(!path.length){const reached=dest;dest=null;onArrive(reached);}}
      dirty=true;
    }
    if(avatar){
      avatar.root.visible=mode==='walk';
      if(avatar.root.visible&&dirty){
        avatar.root.position.set(current.x*CELL,.15,current.y*CELL);avatar.root.rotation.y=facing;
        avatar.update(dt,distance?'walk':'idle',distance);
      }
    }
    if(!dirty)return;
    if(renderer && distance)renderer.shadowMap.needsUpdate=true;
    draw(t);onFrame?.(current);dirty=backgroundDirty=false;
  }
  newActor('traveller',0,appearance||readOutfit()).then(next=>{
    if(disposed){next.dispose();return;}
    avatar=next;scene.add(avatar.root);dirty=true;
  }).catch(()=>{});
  raf=requestAnimationFrame(loop);
  return {
    setPreview(piece,valid=true){
      const key=piece ? [piece.kind,piece.x,piece.y,piece.rotation,valid].join(':') : '';
      if(key===ghostKey)return;ghostKey=key;
      if(ghost){scene.remove(ghost);for(const obj of ghost.children)obj.geometry.dispose();ghost=null;ghostSoftware=[];}
      if(piece){
        ghostMaterial.color.set(valid?0x78a589:0xa26451);
        ghost=bakeLabPreview(scene,ghostMats,piece.kind,piece.x,piece.y,piece.rotation||0,lab.roof);
        if(!renderer)ghostSoftware=triangleList(ghost);
      }
      dirty=backgroundDirty=true;
    },
    setLab(value){lab=value;rebuild();resize();},
    setMode(value){mode=value;targetPitch=value==='plan'?1.13:value==='interior'?.66:.57;targetZoom=value==='plan'?1:1.02;
      if(value!=='walk'){path=[];dest=null;}
      rebuild();updateCamera();},
    center(){panX=panY=0;targetZoom=mode==='plan'?1:1.02;updateCamera();},
    pan(x,y){panX=Math.max(-width*.35,Math.min(width*.35,panX+x));panY=Math.max(-height*.35,Math.min(height*.35,panY+y));updateCamera();},
    rotate(v){targetAngle+=Math.PI/2*v;},
    zoom(v){targetZoom=Math.max(.68,Math.min(2.7,targetZoom*v));},
    setRoof(v){roof=v;rebuild();},
    fixtureUnder(clientX,clientY){
      if(!lab)return null;
      const r=canvas.getBoundingClientRect(),ray=new T.Raycaster(),hit=new T.Vector3();
      ray.setFromCamera(new T.Vector2((clientX-r.left)/r.width*2-1,1-(clientY-r.top)/r.height*2),camera);
      const heights={bench:1.27,vent:2.43,safety:1.48,sink:1.26,waste:.80,cabinet:1.42,balance:1.39,
        shelf:1.42,garden:.86,glasshouse:1.12};
      let nearest=null,distance=Infinity;
      for(const p of lab.objects){
        const x=p.x*CELL,z=p.y*CELL,half=p.kind==='safety'?.34:.61;
        const box=new T.Box3(new T.Vector3(x-half,.13,z-half*.8),new T.Vector3(x+half,.13+(heights[p.kind]||1.15),z+half*.8));
        if(!ray.ray.intersectBox(box,hit))continue;
        const d=hit.distanceToSquared(ray.ray.origin);
        if(d<distance){nearest=p;distance=d;}
      }
      return nearest;
    },
    gridStep(dx,dy){
      const a=Math.round(angle/(Math.PI/2))*Math.PI/2,s=Math.round(Math.sin(a)),c=Math.round(Math.cos(a));
      return [c*dx+s*dy,-s*dx+c*dy];
    },
    current(){return {x:Math.round(current.x),y:Math.round(current.y)};},
    walk(route,goal=null){if(!route?.length)return;dest=goal;path=route.map(p=>({...p}));if(route.length===1&&Math.hypot(route[0].x-current.x,route[0].y-current.y)<.01){path=[];dest=null;onArrive(goal);}dirty=true;},
    resetWalk(){current={...LAB_ENTRY};path=[];dest=null;dirty=true;},
    pause(value){visible=!value;dirty=true;},
    dispose(){disposed=true;cancelAnimationFrame(raf);resizer.disconnect();dropModel();if(ghost)for(const obj of ghost.children)obj.geometry.dispose();ghostMaterial.dispose();avatar?.dispose();Object.values(materials).forEach(m=>m.dispose());key.shadow.map?.dispose();renderer?.dispose();renderer?.forceContextLoss();canvas.remove();}
  };
}
