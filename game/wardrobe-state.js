import {normalizeAppearance} from '../shared/appearance.js';
const key='first-ferry:wardrobe:v1';
let memory;
export function readOutfit(){
  try{return normalizeAppearance(memory||JSON.parse(localStorage.getItem(key)));}catch{return normalizeAppearance(memory);}
}
export function wearOutfit(outfit){
  memory=normalizeAppearance(outfit);
  try{localStorage.setItem(key,JSON.stringify(memory));}catch{}
  window.dispatchEvent(new CustomEvent('alchemist:outfit',{detail:{...memory}}));
  return {...memory};
}
export const outfitKey=a=>[a?.character,a?.coat,a?.hat,a?.kit].join('/');
