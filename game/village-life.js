import {Vector3,Group,Texture,Sprite,SpriteMaterial,SRGBColorSpace,LinearFilter} from 'three';
import {advanceGait} from './gait.js';
import {newActor} from './presentation.js';
import {villagers,villageAt} from './village-routines.js';
import {villagerWork} from './villager-work.js';
import {squareBirds} from './art/square-birds.js';
import {canWalk} from '../shared/terrain.js';
import './village-life.css';

const turn=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
const retreat=.74;

// Let a traveller through without giving the background cast collision bodies.
// Stay in walkable space if someone stops right alongside a counter.
function makeRoom(person,p,player,dt){
  const dx=p.x-player.x,dz=p.z-player.z,dist=Math.hypot(dx,dz);
  if(dist>=retreat&&Math.abs(person.dx)+Math.abs(person.dz)<.002)return;
  let sx=0,sz=0;
  if(dist<retreat){
    const gap=retreat-dist;
    const yaw=dist>.04?Math.atan2(dx,dz):p.heading+Math.PI/2;
    for(const offset of [0,1.1,-1.1,Math.PI]){
      const x=Math.sin(yaw+offset)*gap,z=Math.cos(yaw+offset)*gap;
      if(canWalk(p.x+x,p.z+z)){sx=x;sz=z;break;}
    }
  }
  const u=1-Math.exp(-dt*11);
  person.dx+=(sx-person.dx)*u;person.dz+=(sz-person.dz)*u;
  if(canWalk(p.x+person.dx,p.z+person.dz)){p.x+=person.dx;p.z+=person.dz;}
}

// The bubble is local to the current exchange. It never takes keyboard focus
// or receives taps that belong to the ground, map or interaction control.
function conversation(hud){
  const bubble=document.createElement('div');
  bubble.className='village-speech';
  bubble.hidden=true;
  const words=document.createElement('span');
  bubble.append(words);
  hud.prepend(bubble);
  let prior='',w=0,h=0;
  return {
    show(speaker){
      if(!speaker){bubble.hidden=true;prior='';return;}
      const {line,name,x,y,width,height}=speaker;
      if(prior!==line||width!==w||height!==h){
        prior=line;w=width;h=height;
        words.textContent=line;
        bubble.setAttribute('aria-label',name+' says “'+line+'”');
        bubble.dataset.speaker=name;
      }
      const limit=Math.min(width/2,119);
      const center=Math.min(width-limit,Math.max(limit,x));
      bubble.style.setProperty('--tip',Math.round(x-center)+'px');
      bubble.style.transform='translate('+Math.round(center)+'px,'+Math.round(y)+'px)';
      bubble.hidden=false;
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
  const chat=hud?conversation(hud):null;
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
      world.scene.add(root);
    }catch(error){
      console.warn('Unable to load '+person.name,error);
    }
  }
  return {
    update(dt,time,player,quiet,reduced){
      birds?.update(dt,time,player,reduced);
      const state=villageAt(time),camera=world.camera;
      let speaker=null;
      for(const person of people){
        const p=state[person.job];
        makeRoom(person,p,player,dt);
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
        const stride=moving&&p.action==='walk';
        a.pose(dt,p.action,time,stride?distance:0);
        if(!chat||quiet||!p.line||Math.hypot(p.x-player.x,p.z-player.z)>8.4)continue;
        projected.set(p.x,2.25,p.z).project(camera);
        const width=hud.clientWidth,height=hud.clientHeight,x=(1+projected.x)*width/2,y=(1-projected.y)*height/2;
        const compact=width<=650;
        if(x>20&&x<width-20&&y>(compact?102:120)&&y<height-48&&
          !(x>width-(compact?160:310)&&y>height-(compact?138:252))&&
          !(x<(compact?150:240)&&y<(compact?132:180))){
          speaker={line:p.line,name:person.name,x,y,width,height};
        }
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
