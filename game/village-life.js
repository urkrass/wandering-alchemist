import {Vector3,Group,Texture,Sprite,SpriteMaterial,SRGBColorSpace,LinearFilter} from 'three';
import {advanceGait} from './gait.js';
import {newActor} from './presentation.js';
import {villagers,villageAt} from './village-routines.js';
import {villagerWork} from './villager-work.js';
import {squareBirds} from './art/square-birds.js';
import './village-life.css';

const turn=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));

// Keep the tail anchored to its speaker. Read actual control rectangles only
// while a line is active, so resized, folded or moved controls reserve the
// space they use, regardless of the screen orientation.
function conversation(hud,world){
  const bubble=document.createElement('div');
  bubble.className='village-speech';
  bubble.hidden=true;
  const words=document.createElement('span');
  bubble.append(words);
  hud.prepend(bubble);
  const point=new Vector3();
  let prior='';
  return {
    show(speaker){
      if(!speaker){bubble.hidden=true;return;}
      const {line,name,x,y,root}=speaker;
      if(prior!==line){
        prior=line;
        words.textContent=line;
        bubble.setAttribute('aria-label',name+' says “'+line+'”');
        bubble.dataset.speaker=name;
      }
      bubble.hidden=false;
      const view=hud.getBoundingClientRect(),{width,height}=view;
      const half=bubble.offsetWidth/2,h=bubble.offsetHeight;
      const reserved=[];
      for(const child of hud.children){
        if(child===bubble||child.hidden)continue;
        const r=child.getBoundingClientRect();
        if(r.width&&r.height)reserved.push({left:r.left-view.left,right:r.right-view.left,
          top:r.top-view.top,bottom:r.bottom-view.top});
      }
      // Reserve heads and hats as well as the HUD. The hero, other players
      // and the quest cast use the same orthographic camera as residents.
      const camera=world.camera;
      point.copy(root.position).project(camera);
      const feet=(1-point.y)*height/2;
      const radius=width*camera.zoom*.51/(camera.right-camera.left);
      for(const actor of world.scene.children){
        if(actor===root||!actor.visible||!actor.userData.role)continue;
        point.copy(actor.position);point.y+=1.42;point.project(camera);
        const cx=(1+point.x)*width/2,cy=(1-point.y)*height/2;
        point.copy(actor.position).project(camera);
        reserved.push({left:cx-radius,right:cx+radius,top:cy-radius,bottom:Math.max(cy+radius,(1-point.y)*height/2)});
      }
      // Prefer the hat. On a crowded, short screen the open paving below
      // the speaker may be the only free space. Keep the tail on the speaker.
      for(const offset of [-7,-16,-25,9,18]){
        const below=offset>0;
        const top=Math.round(below?feet+offset:y+offset-h),bottom=top+h;
        if(top<8||bottom>height-8||y<0||feet>height)continue;
        let lo=Math.max(half+10,x-half+18),hi=Math.min(width-half-10,x+half-18);
        for(const r of reserved){
          if(r.top>=bottom+4||r.bottom<=top-4)continue;
          if(r.right<x)lo=Math.max(lo,r.right+half+5);
          else hi=Math.min(hi,r.left-half-5);
        }
        if(lo>hi)continue;
        const center=Math.round(Math.min(hi,Math.max(lo,x)));
        bubble.toggleAttribute('data-below',below);
        bubble.style.visibility='';
        bubble.style.setProperty('--tip',Math.round(x-center)+'px');
        bubble.style.transform='translate('+center+'px,'+(bottom+7)+'px)';
        return;
      }
      bubble.style.visibility='hidden';
    },
    dispose(){bubble.remove();}
  };
}

async function liveResident(person){
  const actor=await newActor('traveller',person.slot,person.appearance);
  const work=villagerWork(actor,person.job);
  return {
    root:actor.root,
    pose(dt,action,time,distance){
      work.restore();
      actor.update(dt,distance?'walk':'idle',distance);
      work.pose(action,time);
    },
    dispose(){work.dispose();actor.dispose();}
  };
}

// On the fixed-camera software renderers, use the same rig's baked poses.
// Only the gait phase and frame change. The portrait, player and party members
// still use their custom meshes and outfits.
async function illustratedResident(person,canvas){
  const {villageSprite}=await import('./village-sprites.js');
  const sheet=await villageSprite(person);
  const {image,span,center,tile}=sheet;
  const root=new Group();
  root.userData.role='resident';
  let map,card,gait={phase:0};
  if(canvas){
    root.userData.sheet=sheet;
  }else{
    map=new Texture(image);
    map.colorSpace=SRGBColorSpace;map.generateMipmaps=false;
    map.minFilter=map.magFilter=LinearFilter;map.needsUpdate=true;
    map.repeat.set(tile/image.width,tile/image.height);
    card=new Sprite(new SpriteMaterial({map,alphaTest:.35,transparent:false,toneMapped:false}));
    card.position.y=center;card.scale.setScalar(span);root.add(card);
  }
  return {root,
    pose(dt,action,time,distance){
      if(distance)gait=advanceGait(gait,'walk',distance);
      const frame=sheet.frame(action,root.rotation.y,time,gait.phase);
      if(canvas)root.userData.frame=frame;
      else map.offset.set(frame.sx/image.width,1-(frame.sy+tile)/image.height);
    },
    dispose(){card?.material.dispose();map?.dispose();}
  };
}

export function villageLife(world,hud){
  const projected=new Vector3(),birds=squareBirds(world);
  const chat=hud?conversation(hud,world):null;
  const people=villagers.map((v,i)=>({...v,slot:i+11,dx:0,dz:0,actor:null}));
  let disposed=false;
  async function arrive(person){
    person.loading=true;
    try{
      const actor=world.software||world.compatibility||!hud?
        await illustratedResident(person,world.compatibility).catch(()=>liveResident(person)):
        await liveResident(person);
      if(disposed){actor.dispose();return;}
      person.actor=actor;
      const {root}=actor;
      root.visible=false;
      root.name=person.name+' · '+person.job;
      root.userData.resident=true;
      world.scene.add(root);
    }catch(error){
      console.warn('Unable to load '+person.name,error);
    }
  }
  return {
    update(dt,time,player,quiet,reduced){
      birds?.update(dt,time,player,reduced);
      const visitors=[];
      for(const actor of world.scene.children){
        if(actor.visible&&actor.userData.role&&!actor.userData.resident)visitors.push(actor.position);
      }
      const state=villageAt(time,people,visitors,dt),camera=world.camera;
      let speaker=null;
      for(const person of people){
        const p=state[person.job];
        const a=person.actor;
        projected.set(p.x,1,p.z).project(camera);
        if(Math.abs(projected.x)>1.27||Math.abs(projected.y)>1.2){
          if(a)a.root.visible=false;
          continue;
        }
        if(!a){if(!person.loading)arrive(person);continue;}
        const root=a.root,first=!root.visible;
        root.visible=true;
        const distance=Math.hypot(root.position.x-p.x,root.position.z-p.z);
        const moving=!first&&distance>.0001&&distance<.8;
        root.position.set(p.x,world.groundAt(p.x,p.z),p.z);
        root.rotation.y=first?p.heading:root.rotation.y+turn(root.rotation.y,p.heading)*(1-Math.exp(-dt*9));
        const stride=moving&&(p.action==='walk'||distance>dt*.3);
        a.pose(dt,stride?'walk':p.action,time,stride?distance:0);
        if(!chat||quiet||!p.line||Math.hypot(p.x-player.x,p.z-player.z)>8.4)continue;
        projected.copy(root.position);projected.y+=2.25;projected.project(camera);
        if(Math.abs(projected.x)>1||Math.abs(projected.y)>1)continue;
        speaker={line:p.line,name:person.name,root,
          x:(1+projected.x)*hud.clientWidth/2,y:(1-projected.y)*hud.clientHeight/2};
      }
      chat?.show(speaker);
    },
    dispose(){
      disposed=true;birds?.dispose();chat?.dispose();
      for(const {actor} of people){
        actor?.root.removeFromParent();
        actor?.dispose();
      }
    }
  };
}
