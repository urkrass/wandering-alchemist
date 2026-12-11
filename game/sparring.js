import {yard,attackSpec,attackPlan,attackCombo,attackWindup,attackFollowThrough,healthLimit,armorLimit,dodgeDuration,newCombat,combatAction,advanceCombat,playerInBout,combatOpportunity,underThreat} from '../shared/combat.js';
import {assembleSparringYard} from './sparring-view.js';
import {sparringControls,mountInventory} from './sparring-ui.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const heading=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z);

export function createSparring({world,player,play,hud,status,session,restore,clock,send,blocked,walkTo,direction,stopRoute,notify,save,effect}){
  const id=session?.id||'solo';
  let state=session?.state?.combat||newCombat(restore,id),party=session?.state?.players;
  const actor={connected:true,x:player.x,z:player.z},soloParty={[id]:actor};
  const view=assembleSparringYard(world);
  const controls=sparringControls(hud,type=>perform(type),()=>walkTo(yard.cache.x,yard.cache.z));
  const inventoryButton=document.querySelector('#inventory-btn');inventoryButton.hidden=false;
  const pending=new Set();
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let nextTick=0,previousTick=0,menu=null,disposed=false;
  let dash=null,preview=null,pastPhase=state.phase,wasEngaged=false,lastHurt=0,lastStrike=null;

  const mine=()=>state.fighters[id];
  const engaged=()=>playerInBout(state,id);
  function opportunity(){return combatOpportunity(state,id,player);}
  const rewardNearby=()=>Boolean(mine()?.pack.reward)&&distance(player,yard)<yard.radius+2;
  function aim(target){
    if(!target){
      let nearest=3.25;
      for(const enemy of state.enemies){
        const range=distance(player,enemy);
        if(enemy.hp&&range<nearest){target=enemy;nearest=range;}
      }
    }
    return target?heading(player,target):Math.atan2(Math.sin(player.facing),Math.cos(player.facing));
  }
  function dodge(now){
    let {dx,dz}=direction();
    if(Math.hypot(dx,dz)<.001){const face=aim();dx=-Math.sin(face);dz=-Math.cos(face);}
    const length=Math.hypot(dx,dz);
    dash={x:dx/length,z:dz/length,until:now+290};
  }
  async function perform(type,{weapon,target}={}){
    if(disposed||pending.has(type)||(type!=='equip'&&blocked())||!mine())return;
    const now=clock(),fighter=mine();
    const inBout=engaged()&&fighter.hp>0;
    const plan=type==='strike'&&inBout&&state.phase==='fighting'&&attackPlan(fighter,now);
    const dodgeReady=inBout&&now>=fighter.evadeReady&&!(fighter.strike?.hitAt>now);
    if(type==='strike'&&!plan||type==='dodge'&&!dodgeReady||type==='salve'&&(!inBout||fighter.hp===healthLimit||!fighter.pack.salves))return;
    const action={type,...(weapon?{weapon}:{})};
    if(type==='strike'){
      action.facing=aim(target);stopRoute();
      if(plan.start<=now&&(!plan.step||fighter.strike.resolved)){
        const equipped=fighter.pack.weapon,{step,fast}=plan;
        player.facing=action.facing;
        preview={weapon:equipped,step,facing:action.facing,at:now,hitAt:now+attackWindup(equipped,step,fast)};
      }
    }else if(type==='dodge'){
      stopRoute();dodge(now);
    }else if(type==='ring'||type==='loot'){
      stopRoute();
    }
    pending.add(type);
    refreshPack();
    let result;
    try{
      if(session)result=await send(action);
      else{
        Object.assign(actor,{x:player.x,z:player.z});
        result=combatAction(state,id,actor,action,now);
      }
    }catch{
      result={ok:false,reason:'The yard did not receive that action.'};
    }finally{pending.delete(type);}
    if(disposed)return;
    if(!result?.ok){
      if(!result?.quiet&&result?.reason)notify(result.reason);
      if(type==='dodge')dash=null;
      if(type==='strike')preview=null;
    }else{
      if(!session)save();
      if(result.notice)notify(result.notice);
      if(type==='salve')effect('glass');
      if(type==='ring'){effect('latch');notify('Strike again as the blow lands to link up to four hits. Dodge out of the clay mark.');}
      if(type==='loot'){effect('discovery');view.collectPrize();}
    }
    refreshPack();
  }

  function refreshPack(){
    if(menu?.root.isConnected&&mine())menu.update(mine().pack,pending.has('equip'));
  }
  function showPack(parent,onWalk){
    menu=mountInventory(parent,{onEquip:weapon=>perform('equip',{weapon}),onWalk});
    refreshPack();
  }
  function updateSnapshot(snapshot){
    if(snapshot.combat?.version!==1)return;
    state=snapshot.combat;party=snapshot.players;
    refreshPack();
  }
  function showTransitions(fighter){
    const inBout=engaged();
    if(state.phase!==pastPhase&&(inBout||wasEngaged)){
      if(state.phase==='won'&&fighter.pack.reward){effect('discovery');notify('Yard cleared. Your prize is in the chest.');save();}
      if(state.phase==='rest')notify('Ring the bell to try another bout.');
    }
    if(fighter.hurtAt!==lastHurt){
      if(fighter.hurtAt>lastHurt)effect('wood');
      lastHurt=fighter.hurtAt;
    }
    pastPhase=state.phase;wasEngaged=inBout;
    const mode=inBout?'active':'';
    if(play.dataset.sparring!==mode)play.dataset.sparring=mode;
  }
  function tick(seconds){
    const now=clock(),fighter=mine();
    if(!fighter)return;
    if(!session&&engaged()&&now>=nextTick){
      Object.assign(actor,{x:player.x,z:player.z});
      advanceCombat(state,soloParty,now,previousTick?(now-previousTick)/1000:.05);
      nextTick=now+50;previousTick=now;
    }
    if(!engaged())previousTick=0;
    if(fighter.strike&&preview&&fighter.strike.at>=preview.at-90)preview=null;
    if(preview&&now>preview.at+attackSpec(preview.weapon,preview.step).recovery)preview=null;
    if(dash&&(now>=dash.until||!fighter.hp||!engaged()))dash=null;
    if(fighter.strike&&fighter.strike.at!==lastStrike){
      lastStrike=fighter.strike.at;
      player.facing=fighter.strike.facing;
      effect('grass');
    }
    showTransitions(fighter);
    const reward=rewardNearby();
    const inBout=engaged();
    const fighting=inBout&&fighter.hp>0&&state.phase==='fighting';
    const controlsBlocked=blocked();
    status.update({hp:fighter.hp,maxHp:healthLimit,armor:fighter.armor??0,maxArmor:armorLimit,visible:!controlsBlocked});
    controls.update({state,fighter,engaged:inBout,attackAvailable:fighting&&Boolean(attackPlan(fighter,now)),
      combo:fighting?attackCombo(fighter,now):null,danger:inBout&&fighter.hp>0&&underThreat(state,player),
      nearReward:reward,inReach:opportunity()?.type==='loot',blocked:controlsBlocked,now,pending});
    view.update(state,id,player,party,now,seconds);
  }
  function pose(actorId=id){
    const fighter=state.fighters[actorId];
    if(!fighter?.hp||!playerInBout(state,actorId))return null;
    const now=clock(),strike=actorId===id&&preview?preview:fighter.strike;
    const weapon=strike?.weapon||fighter.pack.weapon,step=strike?.step??0;
    const spec=attackSpec(weapon,step);
    const windup=strike?strike.hitAt-strike.at:spec.windup;
    const fastExit=attackFollowThrough(weapon,step);
    const recovery=fastExit==null?spec.recovery:windup+fastExit;
    const elapsed=strike?Math.max(0,Math.min(now-strike.at,recovery)):recovery;
    const evade=(now-fighter.evadeAt)/dodgeDuration;
    return {weapon,step,elapsed,windup,recovery,reduced:reduceMotion.matches,
      facing:strike?.facing,evading:evade>=0&&evade<1,evade};
  }
  function facingFor(actorId=id){
    const strike=(actorId===id&&preview)||state.fighters[actorId]?.strike;
    return playerInBout(state,actorId)&&strike&&clock()<strike.hitAt+145?strike.facing:null;
  }
  return {
    perform,opportunity,tick,pose,facingFor,showPack,updateSnapshot,drawParticles:view.drawParticles,
    get engaged(){return engaged();},
    get hideMap(){return engaged()||rewardNearby();},
    get dash(){return dash&&clock()<dash.until?dash:null;},
    get state(){return state;},
    get pack(){return mine()?.pack;},
    atEnemy(point){
      if(!engaged())return false;
      const target=state.enemies.find(enemy=>enemy.hp&&distance(point,enemy)<.86);
      if(!target)return false;
      perform('strike',{target});return true;
    },
    reset(){if(!session){state=newCombat(null,id);nextTick=previousTick=0;preview=dash=lastStrike=null;wasEngaged=false;pastPhase=state.phase;lastHurt=0;}},
    dispose(){disposed=true;inventoryButton.hidden=true;controls.dispose();view.dispose();delete play.dataset.sparring;}
  };
}
