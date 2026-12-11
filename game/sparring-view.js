import * as T from 'three';
import {yard,attackSpec,sentries} from '../shared/combat.js';
import {sparringBell,prizeCache,trainingSentry,releaseModel} from './art/sparring-objects.js';
import {characterFrame} from './wardrobe-raster.js';
import {createHitEffects} from './sparring-impacts.js';
import {createYardParticles} from './yard-particles.js';

const tau=Math.PI*2,clay=0xaf5637,glint=0xffd198;
const impactLife=330;
const hurtTint=new T.Color(0xffbb7f);
const recoilStrength={blade:.84,staff:1,maul:1.36};
const palette={ground:0xbb9b70,edge:0xddd0a4,line:0x9a825c};
const viewYaw=Math.atan2(10.8,15.9),viewPitch=Math.atan2(22.8,Math.hypot(10.8,15.9));
const borderStones=Array.from({length:26},(_,i)=>{
  const angle=i*tau/28+.24,r=yard.radius+.018*Math.sin(i*9.3);
  return {x:yard.x+Math.sin(angle)*r,z:yard.z+Math.cos(angle)*r,angle};
});
const toward=(from,to,step)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*step;
const clamp=(v,low=0,high=1)=>Math.max(low,Math.min(high,v));

function sector(arc,inner,color,opacity){
  const vertices=[],indices=[],steps=Math.max(12,Math.ceil(arc*15));
  for(let i=0;i<=steps;i++){
    const a=-arc+2*arc*i/steps;
    for(const r of [inner,1])vertices.push(Math.sin(a)*r,0,Math.cos(a)*r);
    if(i){const n=i*2;indices.push(n-2,n-1,n+1,n-2,n+1,n);}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);
  const material=new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
  return new T.Mesh(geo,material);
}
function disk(parent,r,y,inner,color,alpha){
  const ring=sector(Math.PI,inner,color,alpha);
  ring.position.set(yard.x,y,yard.z);ring.scale.set(r,1,r);parent.add(ring);return ring;
}
function curb(){
  const rocks=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({color:0xffffff,roughness:.89}),borderStones.length);
  const shape=new T.Object3D(),color=new T.Color();
  borderStones.forEach(({x,z,angle},index)=>{
    shape.position.set(x,.035,z);shape.rotation.y=angle+.27*Math.sin(index*8.7);
    shape.scale.set(.175+.024*Math.sin(index*7.1),.047,.105);
    shape.updateMatrix();rocks.setMatrixAt(index,shape.matrix);
    rocks.setColorAt(index,color.set(index%3===0?0xada98b:0xc2b99a));
  });
  rocks.receiveShadow=true;
  return rocks;
}
function disposeWashes(root){
  root.traverse(item=>{item.geometry?.dispose();item.material?.dispose();});
}
function healthBanner(height){
  const board=document.createElement('canvas');board.width=96;board.height=16;
  const pen=board.getContext('2d'),map=new T.CanvasTexture(board);map.colorSpace=T.SRGBColorSpace;
  const sprite=new T.Sprite(new T.SpriteMaterial({map,depthTest:true,depthWrite:false,transparent:true}));
  sprite.position.y=height+.18;sprite.scale.set(.74,.123,1);
  let last=-1;
  return {sprite,show(hp,total){
    if(last===hp)return;
    last=hp;pen.clearRect(0,0,96,16);pen.fillStyle='#213c36';pen.beginPath();pen.roundRect(0,0,96,16,5);pen.fill();
    const w=88/total;
    for(let i=0;i<total;i++){
      pen.fillStyle=i<hp?'#f2ca8e':'#61594a';pen.fillRect(4+i*w,4,w-2.5,8);
    }
    map.needsUpdate=true;
  },dispose(){map.dispose();sprite.material.dispose();}};
}
function flyer(model,span,center){
  const views=new Map();
  return yaw=>{
    const key=Math.round((viewYaw-yaw)*4/Math.PI);
    const bucket=(key%8+8)%8;
    if(!views.has(bucket)){
      const source=characterFrame(model,{angle:bucket*Math.PI/4,pitch:viewPitch,size:96,span,center,key:String(bucket)});
      const picture=document.createElement('canvas');picture.width=source.width;picture.height=source.height;
      picture.getContext('2d').drawImage(source,0,0);views.set(bucket,picture);
    }
    return views.get(bucket);
  };
}
function isolateSentryColors(body){
  const colors=new Map();
  body.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const source=mesh.material;
    if(!colors.has(source))colors.set(source,{material:source.clone(),base:source.color});
    mesh.material=colors.get(source).material;
  });
  return [...colors.values()];
}
function reactToHit(view,enemy,impacts,age,reduced){
  if(view.hitAt!==enemy.hurtAt){
    const hit=impacts?.findLast(impact=>impact.target===enemy.id&&impact.at===enemy.hurtAt);
    view.hitAt=enemy.hurtAt;
    view.hitFacing=hit?.facing??enemy.facing+Math.PI;
    view.hitWeight=recoilStrength[hit?.weapon]??1;
  }
  const flash=enemy.hurtAt&&age>=0?(1-clamp(age/125))**2:0;
  if(flash!==view.flash){
    view.flash=flash;
    for(const {material,base} of view.colors)material.color.lerpColors(base,hurtTint,flash*(reduced?.24:.52));
  }
  const push=!reduced&&enemy.hurtAt&&age>=0?(1-clamp(age/195))**2*view.hitWeight:0;
  view.recoilX=push?Math.sin(view.hitFacing)*push*.13:0;
  view.recoilZ=push?Math.cos(view.hitFacing)*push*.13:0;
  // The Canvas flyer caches its source pose by bearing. Recoil the drawn
  // sprite there so the cached costume never catches the impact pose.
  if(view.image)return;
  const facing=view.hitFacing-view.root.rotation.y;
  const side=push?Math.sin(facing)*push:0,forward=push?Math.cos(facing)*push:0;
  view.body.position.x=side*.13;view.body.position.z=forward*.13;
  view.body.rotation.x=forward*.20;view.body.rotation.z=-side*.20;
}

export function assembleSparringYard(world){
  const group=new T.Group(),marks=new T.Group(),models=new T.Group();
  group.add(marks,models);world.scene.add(group);
  const field=disk(marks,yard.radius,.018,0,palette.ground,.32);
  const rim=disk(marks,yard.radius,.024,.978,palette.edge,.80);
  const line=disk(marks,yard.radius-.14,.023,.991,palette.line,.53);
  const stones=world.compatibility?null:curb();
  if(stones)group.add(stones);
  const {root:bell,bell:bellCup}=sparringBell(),cache=prizeCache();
  bell.position.set(yard.bell.x,0,yard.bell.z);bell.rotation.y=viewYaw-.13;
  cache.position.set(yard.cache.x,0,yard.cache.z);cache.rotation.y=viewYaw-.28;
  models.add(bell,cache);cache.visible=false;
  const bellImage=world.compatibility?flyer(bell,1.96,.65):null;
  const cacheImage=world.compatibility?flyer(cache,1.00,.26):null;
  const actors=new Map(),trails=new Map(),impacts=new Map();
  let time=0,phase='idle',ringTime=-Infinity;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const particles=createYardParticles(world);
  const hitEffects=createHitEffects(world,marks,particles);
  let preload=true;

  function addEnemy(enemy){
    const model=trainingSentry(enemy.kind),spec=sentries[enemy.kind];
    const mark=sector(spec.arc,.925,clay,.78),wash=sector(spec.arc,0,clay,.30);
    const foot=new T.Group();foot.add(mark,wash);marks.add(foot);
    const banner=world.compatibility?null:healthBanner(model.height);
    if(banner)model.root.add(banner.sprite);
    const shadow=sector(Math.PI,0,0x333e2c,.20);
    shadow.scale.set(model.size*.46,1,model.size*.36);marks.add(shadow);
    model.root.position.set(enemy.x,0,enemy.z);model.root.rotation.y=enemy.facing;
    const image=world.compatibility?flyer(model.root,2.50,.88):null;
    models.add(model.root);
    const colors=world.compatibility?[]:isolateSentryColors(model.body);
    const view={...model,banner,foot,mark,wash,image,shadow,colors,step:0,level:0,enemy,
      hitAt:0,hitFacing:0,hitWeight:1,flash:0,recoilX:0,recoilZ:0};
    actors.set(enemy.id,view);return view;
  }
  function removeEnemy(id,view){
    models.remove(view.root);marks.remove(view.foot,view.shadow);releaseModel(view.root);disposeWashes(view.foot);disposeWashes(view.shadow);
    for(const {material} of view.colors)material.dispose();
    view.banner?.dispose();actors.delete(id);
  }
  function addTrail(id,strike){
    const {reach,arc}=attackSpec(strike.weapon,strike.step);
    const stroke=sector(arc,.84,glint,.83);
    const trail={stroke,weapon:strike.weapon,step:strike.step,reach,arc};
    marks.add(stroke);trails.set(id,trail);return trail;
  }
  function removeTrail(id){
    const item=trails.get(id);
    if(!item)return;
    item.stroke.removeFromParent();disposeWashes(item.stroke);trails.delete(id);
  }
  function showImpact(key,impact,now){
    let ring=impacts.get(key);
    const age=impact?now-impact.at:-1;
    if(age<0||age>=impactLife){if(ring)ring.visible=false;return;}
    if(!ring){
      ring=sector(Math.PI,.86,glint,0);
      marks.add(ring);impacts.set(key,ring);
    }
    const t=age/impactLife;
    const radius=impact.radius*(reduce.matches?1:1-.58*(1-t)*(1-t));
    ring.visible=true;
    ring.position.set(impact.x,world.groundAt(impact.x,impact.z)+.064,impact.z);
    ring.scale.set(radius,1,radius);ring.material.opacity=.64*(1-t);
  }
  function drawStatic(ctx,screen,ppm){
    if(!group.visible)return;
    const at=screen(yard.x,0,yard.z),radius=yard.radius*ppm;
    if(at.x<-radius||at.y<-radius||at.x>ctx.canvas.width+radius||at.y>ctx.canvas.height+radius)return;
    function shape(center,radius,arc,facing,fill,outline){
      ctx.beginPath();
      if(arc<Math.PI)ctx.moveTo(center.x,center.y);
      for(let i=0;i<=36;i++){
        const a=facing-arc+2*arc*i/36,point=screen(center.wx+Math.sin(a)*radius,.024,center.wz+Math.cos(a)*radius);
        if(i===0&&arc===Math.PI)ctx.moveTo(point.x,point.y);else ctx.lineTo(point.x,point.y);
      }
      ctx.closePath();
      if(fill){ctx.fillStyle=fill;ctx.fill();}
      if(outline){ctx.strokeStyle=outline;ctx.lineWidth=Math.max(1,ppm*.041);ctx.stroke();}
    }
    const anchor=(x,z)=>({...screen(x,0,z),wx:x,wz:z});
    shape(anchor(yard.x,yard.z),yard.radius,Math.PI,0,'rgba(170,138,91,.29)','#d5c697ad');
    ctx.fillStyle='#c2b99a';
    for(const {x,z,angle} of borderStones){
      const point=screen(x,.05,z),along=screen(x+.1*Math.cos(angle),.05,z-.1*Math.sin(angle));
      ctx.beginPath();ctx.ellipse(point.x,point.y,ppm*.17,ppm*.072,Math.atan2(along.y-point.y,along.x-point.x),0,tau);ctx.fill();
    }
    for(const view of actors.values()){
      if(!view.foot.visible)continue;
      const {enemy,level}=view,spec=sentries[enemy.kind],origin=anchor(enemy.x,enemy.z);
      shape(origin,spec.reach,spec.arc,enemy.facing,'rgba(159,78,47,.10)','#a55338c4');
      shape(origin,spec.reach*(.22+.78*level),spec.arc,enemy.facing,'rgba(172,77,43,.24)',null);
    }
    for(const {stroke,reach,arc} of trails.values()){
      ctx.globalAlpha=stroke.material.opacity;
      shape(anchor(stroke.position.x,stroke.position.z),reach,arc,stroke.rotation.y,null,'#ffe0a5');
    }
    for(const ring of impacts.values()){
      if(!ring.visible)continue;
      ctx.globalAlpha=ring.material.opacity;
      shape(anchor(ring.position.x,ring.position.z),ring.scale.x,Math.PI,0,null,'#ffe0a5');
    }
    ctx.globalAlpha=1;
    function paint(root,image,span,center,angle,withShadow=true,dx=0,dz=0){
      const pos=root.position,sketch=screen(pos.x+dx,center,pos.z+dz),size=span*ppm;
      if(withShadow){
        const ground=screen(pos.x,.015,pos.z);
        ctx.fillStyle='#3c403336';ctx.beginPath();ctx.ellipse(ground.x,ground.y,.35*ppm,.16*ppm,0,0,tau);ctx.fill();
      }
      ctx.drawImage(image(angle),sketch.x-size*.5,sketch.y-size*.5,size,size);
    }
    paint(bell,bellImage,1.96,.65,bell.rotation.y,false);
    if(cache.visible)paint(cache,cacheImage,1,.26,cache.rotation.y,false);
    for(const view of actors.values()){
      if(!view.root.visible)continue;
      ctx.globalAlpha=view.enemy.hp?1:clamp(1-(time-view.enemy.hurtAt)/240);
      paint(view.root,view.image,2.50,.88+Math.abs(Math.sin(view.step))*.039,view.root.rotation.y,true,view.recoilX,view.recoilZ);
      ctx.globalAlpha=1;
      if(!view.enemy.hp)continue;
      const at=screen(view.root.position.x+view.recoilX,view.height+.16,view.root.position.z+view.recoilZ),width=ppm*.78;
      ctx.fillStyle='#273d35';ctx.fillRect(at.x-width*.5,at.y,width,4);
      ctx.fillStyle='#f0c685';ctx.fillRect(at.x-width*.5+1,at.y+1,(width-2)*view.enemy.hp/sentries[view.enemy.kind].health,2);
    }
    hitEffects.draw(ctx,screen,ppm);
  }
  if(world.compatibility)world.setSparringLayer(drawStatic);

  function update(state,id,player,roomPlayers,now,seconds){
    const distance=Math.hypot(player.x-yard.x,player.z-yard.z);
    time=now;group.visible=distance<19;
    if(state.phase==='fighting'&&phase!=='fighting')ringTime=now;
    phase=state.phase;
    if(!group.visible)return;
    if(preload&&distance<5.5){preload=false;particles?.prepare();}
    hitEffects.update(state,now,id);
    if(!reduce.matches){const elapsed=(now-ringTime)*.001;bellCup.rotation.z=elapsed<1.35?.34*Math.sin(elapsed*24)*(1-elapsed/1.35):0;}
    cache.visible=Boolean(state.fighters[id]?.pack.reward);
    const heard=state.phase==='fighting'||state.phase==='between';
    field.material.opacity=heard?.36:.27;rim.material.opacity=heard?.89:.64;line.material.opacity=heard?.57:.35;
    const seen=new Set();
    for(const enemy of state.enemies){
      const view=actors.get(enemy.id)||addEnemy(enemy),spec=sentries[enemy.kind];seen.add(enemy.id);
      view.enemy=enemy;
      const delta=1-Math.exp(-Math.min(seconds,.14)*16);
      const travel=Math.hypot(view.root.position.x-enemy.x,view.root.position.z-enemy.z)*delta;
      view.step=(view.step+travel/view.size*10)%tau;
      view.root.position.x=T.MathUtils.lerp(view.root.position.x,enemy.x,delta);
      view.root.position.z=T.MathUtils.lerp(view.root.position.z,enemy.z,delta);
      view.root.rotation.y=toward(view.root.rotation.y,enemy.facing,delta);
      const down=enemy.hp===0,age=now-enemy.hurtAt;
      view.root.visible=!down||age<240;
      view.shadow.visible=view.root.visible;
      view.shadow.position.set(view.root.position.x+.07,.030,view.root.position.z+.025);
      view.foot.visible=enemy.mode==='tell'&&!down;
      const level=view.foot.visible?clamp(1-(enemy.until-now)/spec.windup):0;
      view.level=level;
      view.foot.position.set(enemy.x,.036,enemy.z);view.foot.rotation.y=enemy.facing;
      view.mark.scale.set(spec.reach,1,spec.reach);view.wash.scale.set(spec.reach*(.22+.78*level),1,spec.reach*(.22+.78*level));
      view.wash.material.opacity=.21+level*.32;
      const wind=view.foot.visible;
      reactToHit(view,enemy,state.impacts,age,reduce.matches);
      if(view.banner){
        view.banner.sprite.visible=!down;view.banner.show(enemy.hp,spec.health);
        view.banner.sprite.position.x=view.body.position.x;view.banner.sprite.position.z=view.body.position.z;
      }
      const stepping=enemy.mode==='approach'&&!reduce.matches&&travel>.001?Math.sin(view.step)*.062:0;
      view.body.position.y=Math.abs(stepping)*.45;
      view.feet.forEach((foot,i)=>{foot.position.y=.168+Math.max(0,stepping*(i===0?1:-1));});
      const anticipating=wind?.11+level*.18:0;
      if(view.image)view.body.rotation.x=-anticipating;
      else view.body.rotation.x-=anticipating;
      view.body.scale.setScalar(view.size*(down?Math.max(.06,1-age/250):1));
      view.left.rotation.z=wind?-.19-level*.72:stepping;
      view.right.rotation.z=wind?.19+level*.72:-stepping;
    }
    for(const [key,view] of actors)if(!seen.has(key))removeEnemy(key,view);
    for(const [key,fighter] of Object.entries(state.fighters)){
      const strike=fighter.strike,source=key===id?player:roomPlayers?.[key];
      const elapsed=strike?now-strike.hitAt:-100;
      showImpact(key,strike?.impact,now);
      if(!source||fighter.hp<=0||!fighter.joined||!strike?.resolved||strike.impact||elapsed<0||elapsed>215){removeTrail(key);continue;}
      const previous=trails.get(key);
      if(previous&&(previous.weapon!==strike.weapon||previous.step!==strike.step))removeTrail(key);
      const {stroke,reach}=trails.get(key)||addTrail(key,strike);
      stroke.position.set(source.x,.063,source.z);stroke.rotation.y=strike.facing;
      stroke.scale.set(reach,1,reach);stroke.material.opacity=.65*(1-elapsed/215);
    }
    for(const key of trails.keys())if(!state.fighters[key])removeTrail(key);
    for(const [key,ring] of impacts)if(!state.fighters[key]){
      ring.removeFromParent();disposeWashes(ring);impacts.delete(key);
    }
  }
  return {update,drawParticles:dt=>particles?.draw(dt),collectPrize(){
    if(!particles)return;
    const {x,z}=yard.cache;
    const camera=world.camera.matrixWorld.elements,depth=.78;
    // Pull the burst forward in depth so a traveller at the latch does not cover it.
    particles.play('reward',x+camera[8]*depth,world.groundAt(x,z)+.86+camera[9]*depth,
      z+camera[10]*depth,{scale:1.28,maxAge:1000});
  },dispose(){
    if(world.compatibility)world.setSparringLayer(null);
    for(const [key,view] of actors)removeEnemy(key,view);
    for(const key of trails.keys())removeTrail(key);
    hitEffects.dispose();
    particles?.dispose();
    disposeWashes(marks);releaseModel(models);if(stones)disposeWashes(stones);group.removeFromParent();
  }};
}
