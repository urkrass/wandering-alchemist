import takes from './voices/lines.json';

const speakers={market:'supplier',glass:'glassblower',library:'bookseller',perfumer:'perfumer'};
const noises={gather:'discovery',prepare:'glass',buy:'glass',sell:'glass',study:'paper',practice:'paper',discover:'discovery',identify:'discovery',layout:'wood',inspect:'latch',run:'pour',characterize:'glass',deliver:'discovery',haul:'paper'};

export function guildSound(sound){
  const heard=new Set();
  let caption=null,timeout=null;
  function stop(){
    clearTimeout(timeout);
    if(caption){
      caption.remove();caption=null;
      sound.hush?.();
    }
  }
  function read(id){
    const take=takes[id],dialog=document.querySelector('dialog.alchemy-desk[open]');
    if(!take||!dialog||heard.has(id))return;
    stop();heard.add(id);
    caption=document.createElement('aside');caption.className='al-guild-voice';
    caption.setAttribute('aria-label','Spoken dialogue');
    const who=document.createElement('b');who.textContent=take.speaker;
    const words=document.createElement('span');words.textContent=take.text;
    caption.append(who,words);dialog.querySelector('.al-shell').append(caption);
    sound.voice(id);
    timeout=setTimeout(()=>{caption?.remove();caption=null;},Math.max(3200,take.seconds*1000+280));
  }
  return {visit(site,page){
    if((page==='shop'||page==='commission')&&speakers[site])read('guild_'+speakers[site]);
  },effect(type){sound.effect(noises[type]||type);},
  manuscript(){read('guild_leaf');},stop};
}
