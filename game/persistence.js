import {initialChapter,spawn,ingredientIds} from '../shared/chapter.js';
import {forestBlocked} from '../shared/forest-footprint.js';
import {canWalk,HOUSES,TREES,walkabilityFor} from '../shared/terrain.js';
import {villageFurnitureAt} from '../shared/alchemy-sites.js';
import {normalizePack} from '../shared/combat.js';
import {initialAlchemy, remapAlchemyActor, restoreAlchemy} from '../shared/alchemy.js';
import {pathTo} from './navigation.js';

// Keep the original key: a v1 First Ferry save receives a fresh laboratory
// the first time it is opened. The chapter, pack and position keep their schema.
const key='first-ferry:solo:v1';
const recoveryKey='first-ferry:solo:recovery:v1';
let lastValidRaw=null;
let unsavedRecovery=null;
const soloBookFormat='wandering-alchemist/solo-laboratory';
export const labBookLimit=192*1024;

// Only relocate positions that were legal before the streets were rebuilt.
// The houses retained their rotations and the trees retained their slot and size.
function relocatedPlayer(x,z) {
  const houses={
    lookout:{x:14.6,z:-13.7},northmill:{x:-15.3,z:-15.7},cottage:{x:-19.2,z:2.35},
    inn:{x:4.3,z:20.3},stable:{x:21.2,z:4.1},woodland:{x:3.2,z:-20}
  };
  const trunks={
    1:[-2.6,3.15],2:[4.95,10.9],4:[11.58,-6.6],6:[4.9,-12],8:[13.2,-3.5],9:[-5.7,-6.65],
    10:[-13.7,-6],12:[-16.4,9.8],17:[16,2.6],19:[-2.1,-17.4]
  };
  const previous=walkabilityFor(
    HOUSES.map(h=>({...h,...houses[h.id]})),
    TREES.map((t,i)=>trunks[i]?[...trunks[i],t[2]]:t)
  );
  if(!previous(x,z))return null;
  // Approach the blocked target from the entrance. This avoids stranding the
  // traveller in isolated pockets between a moved wall and the map boundary.
  const near=pathTo(spawn.x,spawn.z,x,z).at(-1);
  return near&&canWalk(near.x,near.z)?near:spawn;
}

function decodeJourney(raw) {
  try {
    const {version,chapter:c,player:p,pack,alchemy}=JSON.parse(raw);
    if((version != null && version!==1 && version!==2)||c?.version!==1||!p||
      !Number.isFinite(p.x)||!Number.isFinite(p.z))return null;
    let {x,z}=p;
    if(!canWalk(x,z)){
      const furnishing=version!==2&&villageFurnitureAt(x,z);
      // The southeast grove adds trunks inside the former village boundary.
      if(furnishing)({x,z}=canWalk(furnishing.x,furnishing.z)?furnishing:spawn);
      else if(x<=18&&z<=18&&forestBlocked(x,z))({x,z}=spawn);
      else {
        const clear=relocatedPlayer(x,z);
        if(!clear)return null;
        ({x,z}=clear);
      }
    }
    const fresh=initialChapter();
    for(const k of Object.keys(fresh)) {
      if(Array.isArray(fresh[k])&&(!Array.isArray(c[k])||c[k].length>64))return null;
      if(typeof fresh[k]==='boolean'&&typeof c[k]!=='boolean')return null;
    }
    if(!c.items.every(i=>ingredientIds.includes(i)))return null;
    const lab=restoreAlchemy(alchemy);
    const recovery=(!lab && (version===2 || alchemy!=null));
    return {recovery,journey:{
      chapter:{...fresh,...c,wheel:null,air:null},player:{...spawn,x,z,facing:Number.isFinite(p.facing)?p.facing:0},
      pack:normalizePack(pack),alchemy:lab||initialAlchemy(),
    }};
  } catch{return null;}
}
// Keep exactly the original text, including version fields this build cannot read.
// Local storage writes are synchronous; a full quota must never destroy the only copy.
function preserveRaw(raw) {
  unsavedRecovery=raw;
  try {
    if(localStorage.getItem(recoveryKey)!==raw)localStorage.setItem(recoveryKey,raw);
    if(localStorage.getItem(recoveryKey)!==raw)return false;
    unsavedRecovery=null;
    return true;
  }catch{return false;}
}
function mayReplace(raw) {
  if(raw===null || raw===lastValidRaw)return true;
  const decoded=decodeJourney(raw);
  if(!decoded || decoded.recovery)return preserveRaw(raw);
  lastValidRaw=raw;
  return true;
}
export function savedJourney() {
  try {
    const raw=localStorage.getItem(key);
    if(raw===null)return null;
    const decoded=decodeJourney(raw);
    if(!decoded || decoded.recovery)preserveRaw(raw);
    else lastValidRaw=raw;
    return decoded?.journey||null;
  }catch{return null;}
}
export function latestRecovery() {
  try {
    const raw=localStorage.getItem(key);
    if(raw!==null && raw!==lastValidRaw) {
      const decoded=decodeJourney(raw);
      if(!decoded || decoded.recovery)return raw;
      lastValidRaw=raw;
    }
    return unsavedRecovery??localStorage.getItem(recoveryKey);
  }catch{return unsavedRecovery;}
}
export function saveJourney(chapter,player,pack,alchemy) {
  try {
    const before=localStorage.getItem(key);
    if(!mayReplace(before))return false;
    const raw=JSON.stringify({version:2,chapter,player:{x:player.x,z:player.z,facing:player.facing},pack,alchemy});
    if(localStorage.getItem(key)!==before)return false;
    localStorage.setItem(key,raw);
    lastValidRaw=raw;
    return true;
  }catch{return false;}
}
export function clearJourney(){
  try {
    const before=localStorage.getItem(key);
    if(!mayReplace(before) || localStorage.getItem(key)!==before)return false;
    localStorage.removeItem(key);
    lastValidRaw=null;
    return true;
  }catch{return false;}
}

export function soloAlchemyCopy(alchemy,actorId='solo') {
  let copy=restoreAlchemy(alchemy);
  if(!copy)return initialAlchemy();
  if(actorId!=='solo')copy=remapAlchemyActor(copy,actorId,'solo');
  copy.players=copy.players.solo?{solo:copy.players.solo}:{};
  copy.grants=[];
  return copy;
}

function checkpoint(session,operation,book){
  if(session.status!=='connected')throw Error('Reconnect to your workshop to use the journal.');
  return session.school.request('/api/laboratory/checkpoint',{
    operation,code:session.code,seat:session.id,token:session.token,...(book?{book}:{})
  });
}
export async function exportLabBook(alchemy,actorId='solo',session=null) {
  if(session)return JSON.stringify((await checkpoint(session,'export')).book);
  return JSON.stringify({format:soloBookFormat,version:1,lab:soloAlchemyCopy(alchemy,actorId)});
}
export async function importLabBook(text,session=null) {
  if(typeof text!=='string'||text.length>labBookLimit)throw Error('Choose a laboratory journal under 192 KiB.');
  let book;
  try{book=JSON.parse(text);}catch{throw Error('This file is not a readable laboratory journal.');}
  if(session){
    if(book?.format===soloBookFormat)throw Error('A shared workshop requires a room journal or a personal pass.');
    await checkpoint(session,'import',book);
    return null;
  }
  if(book?.format!==soloBookFormat||book.version!==1)throw Error('Choose a solo workshop journal for this journey.');
  const lab=restoreAlchemy(book.lab);
  if(!lab)throw Error('This journal contains an invalid or unsupported laboratory.');
  return soloAlchemyCopy(lab);
}
