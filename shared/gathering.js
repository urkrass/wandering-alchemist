// All travellers receive these two starter instruments. Only one fits the field slot.
export const fieldTools={
  pick:{name:'Geologist’s pick',description:'Break ore and loosen mineral crystals.',keys:['N','H'],period:660,strokes:6},
  snips:{name:'Botanical snips',description:'Clip stems, petals and oak galls.',keys:['X','C'],period:480,strokes:6}
};
export const toolFor={iron:'pick',chalk:'pick',salt:'pick',oak:'snips',violet:'snips',mint:'snips'};

// The first stroke sets the tempo. A missed pulse can be picked up on either
// of the next two beats. The server allows a little extra delivery jitter.
export function beatWindow(now,previous,period,jitter=0){
  const elapsed=now-previous.at;
  const pulse=Math.max(1,Math.round(elapsed/period));
  const error=elapsed-pulse*period;
  const margin=Math.round(period*.35)+jitter;
  if(elapsed>3*period+margin)return 'expired';
  if(error < -margin||now-previous.start<previous.count*period*.8-jitter)return 'early';
  return error>margin?'late':'hit';
}

// Work in progress belongs to the live seat. It never enters a save or a trade.
export function checkStroke(toolId,previous,action,now,jitter=0){
  const tool=fieldTools[toolId];
  const {source,step,key}=action;
  const fail=reason=>({ok:false,reason});
  if(!Number.isInteger(step)||step<0||step>=tool.strokes||key!==tool.keys[step%2])return fail('Alternate '+tool.keys.join(' and ')+'.');
  if(step>0){
    if(!previous||previous.source!==source||previous.count!==step)return fail('Restart with '+tool.keys[0]+'.');
    if(beatWindow(now,previous,tool.period,jitter)!=='hit')return fail('Follow the pulse and try again.');
  }
  return {ok:true,complete:step+1===tool.strokes,work:{source,count:step+1,at:now,start:step?previous.start:now}};
}
