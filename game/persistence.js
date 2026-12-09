import {initialChapter,spawn,ingredientIds} from '../shared/chapter.js';
import {canWalk} from '../shared/terrain.js';

const key='first-ferry:solo:v1';
export function savedJourney() {
  try {
    const {chapter:c,player:p}=JSON.parse(localStorage.getItem(key));
    if(c?.version!==1||!p||!canWalk(p.x,p.z)) return null;
    const fresh=initialChapter();
    for(const k of Object.keys(fresh)) {
      if(Array.isArray(fresh[k])&&(!Array.isArray(c[k])||c[k].length>64)) return null;
      if(typeof fresh[k]==='boolean' && typeof c[k]!=='boolean')return null;
    }
    if(!c.items.every(i=>ingredientIds.includes(i)))return null;
    return {chapter:{...fresh,...c,wheel:null,air:null},player:{...spawn,x:p.x,z:p.z,facing:Number(p.facing)||0}};
  } catch{return null;}
}
export function saveJourney(chapter,player) {
  try{localStorage.setItem(key,JSON.stringify({chapter,player:{x:player.x,z:player.z,facing:player.facing}}));}catch{}
}
export function clearJourney(){try{localStorage.removeItem(key);}catch{}}
