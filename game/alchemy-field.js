// Village-facing identifiers are namespaced because the original chapter
// has a different garden, market and perfumer interaction nearby.
import {ALCHEMY_SITES} from '../shared/alchemy-sites.js';
const pages={lab:'lab',garden:'expedition',market:'shop',glass:'shop',perfumer:'commission',library:'shop',cache:'expedition',ferry:'expedition'};
export const alchemyStops=Object.values(ALCHEMY_SITES).map((site,index)=>({
  ...site,id:'alchemy-'+site.id,site:site.id,page:site.gather?'gather':pages[site.id],label:site.name,
  number:String.fromCharCode(65+index),point:{x:site.x,z:site.propZ},height:site.gather?site.height:site.id==='lab'?1.70:site.id==='garden'||site.id==='cache'||site.id==='ferry'?.78:1.2
}));
export const alchemyStop=id=>alchemyStops.find(s=>s.id===id);
export function nearbyAlchemy(player,chapterSite,pack){
  let best=chapterSite,range=chapterSite?Math.hypot(player.x-best.x,player.z-best.z):2.15;
  for(const site of alchemyStops){
    if(site.site==='cache'&&!(pack?.reward||pack?.weapons?.includes('maul')))continue;
    const distance=Math.hypot(player.x-site.x,player.z-site.z);
    if(distance<range){best=site;range=distance;}
  }
  return best;
}
