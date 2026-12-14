import {specimens} from './field-samples.js';
// The coordinates mark the visitor's side of the counter. Static furniture
// stands just behind it; both navigation and rendering use these footprints.
export const ALCHEMY_SITES = Object.fromEntries([
  ['lab', 'The workshop plot', -13, 7.4, 1.42, .64],
  ['garden', 'Elise’s field satchel', 6.3, -12.6, .62, .46],
  ['market', 'Ione’s reagent stall', 3.9, 6.8, 1.68, .76],
  ['glass', 'Ada’s glass cart', 12.7, 4.8, 1.78, .79],
  ['perfumer', 'Mara’s order desk', -2.5, 10, 1.42, .75],
  ['library', 'The old reading stand', -1.7, -13.6, 1.24, .73],
  ['cache', 'Wicker-yard prize chest', -5.25, 16.68, 0, 0],
  ['ferry', 'Neri’s shipping crate', -5.5, -8.8, .88, .58]
].map(([id,name,x,z,width,depth]) => [id, {id,name,x,z,width,depth,propZ:depth ? z-.91 : z}]));

for(const [id,{site:name,x,z,height}] of Object.entries(specimens)){
  ALCHEMY_SITES[id]={id,name,x,z,propZ:z-.91,height,gather:true};
}

export const villageFurnishings = Object.values(ALCHEMY_SITES).filter(site => site.depth > 0);

export function villageFurnitureAt(x,z){
  return villageFurnishings.find(site=>Math.abs(x-site.x)<site.width*.5+.12 && Math.abs(z-site.propZ)<site.depth*.5+.12);
}
