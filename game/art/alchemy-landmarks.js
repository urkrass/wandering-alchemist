import * as T from 'three';
import atlasUrl from './guild-stalls.webp?url';
import {Atelier} from './atelier.js';
import {guildFurnishings} from './alchemy-furniture.js';
import {newActor} from '../presentation.js';
import {guildCast} from '../guild-cast.js';
import {ALCHEMY_SITES,villageFurnishings} from '../../shared/alchemy-sites.js';

const tile=176,span=3.05,center=.84,columns=4,rows=2;
const yaw=Math.atan2(10.8,15.9),pitch=Math.atan2(22.8,Math.hypot(10.8,15.9));
const byDepth=(a,b)=>(a.x-b.x)*Math.sin(yaw)+(a.propZ-b.propZ)*Math.cos(yaw);

function canvasStalls(world){
  const sheet=new Image();sheet.src=atlasUrl;
  const ordered=villageFurnishings.map((site,i)=>({...site,i})).sort(byDepth);
  world.setAlchemyLayer((ctx,screen,ppm,visible)=>{
    if(!sheet.complete||!sheet.naturalWidth)return;
    const width=span*ppm;
    for(const seat of ordered){
      if(!visible(seat.x,center,seat.propZ))continue;
      const p=screen(seat.x,center,seat.propZ);
      ctx.drawImage(sheet,(seat.i%columns)*tile,Math.floor(seat.i/columns)*tile,tile,tile,p.x-width/2,p.y-width/2,width,width);
    }
  });
  return {dispose(){world.setAlchemyLayer(null);}};
}

// All the counters and merchants occupy one textured draw on the plate renderer.
// The village camera has a fixed bearing and tilt. The cards retain scene depth.
function softwareStalls(world){
  const right=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const up=new T.Vector3(-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch));
  const pos=[],uv=[],indices=[];
  for(const [i,site] of villageFurnishings.entries()){
    const col=i%columns,row=Math.floor(i/columns);
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const corner=new T.Vector3(site.x,center,site.propZ).addScaledVector(right,(u-.5)*span).addScaledVector(up,(v-.5)*span);
      pos.push(corner.x,corner.y,corner.z);uv.push((col+u)/columns,1-(row+1-v)/rows);
    }
    const n=i*4;indices.push(n,n+1,n+2,n,n+2,n+3);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);
  const texture=new T.TextureLoader().load(atlasUrl);texture.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshBasicMaterial({map:texture,alphaTest:.36,toneMapped:false});
  const mesh=new T.Mesh(geo,mat);world.scene.add(mesh);
  return {dispose(){mesh.removeFromParent();geo.dispose();mat.dispose();texture.dispose();}};
}

export function attachAlchemyLandmarks(world){
  if(world.compatibility)return canvasStalls(world);
  if(world.software)return softwareStalls(world);
  const matte=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide});
  const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.40,metalness:.25,side:T.DoubleSide});
  const art=new Atelier({matte,metal});
  for(const site of villageFurnishings)art.frameAt(site.x,0,site.propZ,0,()=>guildFurnishings[site.id](art));
  const furniture=art.bake(world.scene);
  world.renderer.shadowMap.needsUpdate=true;
  const people=guildCast.map(spec=>({...spec,site:ALCHEMY_SITES[spec.site],actor:null,loading:false}));
  let retired=false;
  async function invite(person){
    person.loading=true;
    try{
      const actor=await newActor('traveller',7+people.indexOf(person),person.appearance);
      if(retired){actor.dispose();return;}
      person.actor=actor;actor.root.visible=false;
      actor.root.position.set(person.site.x+(person.x||0),0,person.site.propZ-.65);
      actor.root.rotation.y=person.facing;world.scene.add(actor.root);
    }catch{person.loading=false;person.failed=true;}
  }
  return {update(dt,player){
    for(const person of people){
      const dx=player.x-person.site.x,dz=player.z-person.site.propZ;
      const nearby=dx*dx+dz*dz<17*17;
      if(!person.actor){if(nearby&&!person.loading&&!person.failed)invite(person);continue;}
      person.actor.root.visible=nearby;
      if(nearby){
        // Look up from the counter when a customer approaches from the lane.
        const serving=dz>.1&&dx*dx+dz*dz<7;
        const yaw=serving?Math.atan2(dx-(person.x||0),dz+.65):person.facing;
        person.actor.root.rotation.y+=(yaw-person.actor.root.rotation.y)*(1-Math.exp(-5*dt));
        person.actor.update(dt,serving&&!person.greeted?'interact':'idle',0);
        person.greeting=serving?(person.greeting||0)+dt:0;
        person.greeted=person.greeting>=1.1;
      }
    }
  },dispose(){
    retired=true;furniture.removeFromParent();furniture.traverse(m=>m.geometry?.dispose());matte.dispose();metal.dispose();
    for(const {actor} of people){actor?.root.removeFromParent();actor?.dispose();}
  }};
}
