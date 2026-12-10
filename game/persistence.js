import {initialChapter,spawn,ingredientIds} from '../shared/chapter.js';
import {canWalk} from '../shared/terrain.js';
import {villageFurnitureAt} from '../shared/alchemy-sites.js';
import {normalizePack} from '../shared/combat.js';
import {initialAlchemy, remapAlchemyActor, restoreAlchemy} from '../shared/alchemy.js';

// Keep the original key: a v1 First Ferry save receives a fresh laboratory
// the first time it is opened. The chapter, pack and position keep their schema.
const key='first-ferry:solo:v1';
const soloBookFormat='wandering-alchemist/solo-laboratory';
export const labBookLimit=192*1024;

export function savedJourney() {
  try {
    const {version,chapter:c,player:p,pack,alchemy}=JSON.parse(localStorage.getItem(key));
    if((version != null && version!==1 && version!==2)||c?.version!==1||!p||
      !Number.isFinite(p.x)||!Number.isFinite(p.z))return null;
    let {x,z}=p;
    if(!canWalk(x,z)){
      const furnishing=version!==2&&villageFurnitureAt(x,z);
      if(!furnishing)return null;
      ({x,z}=canWalk(furnishing.x,furnishing.z)?furnishing:spawn);
    }
    const fresh=initialChapter();
    for(const k of Object.keys(fresh)) {
      if(Array.isArray(fresh[k])&&(!Array.isArray(c[k])||c[k].length>64))return null;
      if(typeof fresh[k]==='boolean'&&typeof c[k]!=='boolean')return null;
    }
    if(!c.items.every(i=>ingredientIds.includes(i)))return null;
    return {
      chapter:{...fresh,...c,wheel:null,air:null},player:{...spawn,x,z,facing:Number.isFinite(p.facing)?p.facing:0},
      pack:normalizePack(pack),alchemy:restoreAlchemy(alchemy)||initialAlchemy(),
    };
  } catch{return null;}
}
export function saveJourney(chapter,player,pack,alchemy) {
  try {
    localStorage.setItem(key,JSON.stringify({version:2,chapter,player:{x:player.x,z:player.z,facing:player.facing},pack,alchemy}));
    return true;
  } catch{return false;}
}
export function clearJourney(){try{localStorage.removeItem(key);}catch{}}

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
