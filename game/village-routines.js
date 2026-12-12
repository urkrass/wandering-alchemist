// A market round is shared by the whole cast. A stop gives arrival time,
// position, then (if staying) departure time, facing in radians, activity.
// Waypoints and pauses are explicit so two walkers really meet, stop, and
// take turns speaking. Everything here is cosmetic and needs no room packets.
const east=Math.PI/2,west=-east,north=Math.PI;
export const round=52;
const cast=[
  ['baker','Piet','wayfarer','madder','cap','roll',[
    [0,.08,4.4],[1.6,.28,6.5],[2.9,.86,7.4,13,2.04],
    [14.3,-.48,6.7],[18.4,-.42,1.3],[20,-.8,-.72],[22.3,-.75,-3.65],
    [24,1.08,-4.74,32,north,'work'],[33.5,2.69,-4.08],[35,3.65,-2.25],
    [37.2,3.57,.56,40.4,-2.14,'work'],[42.4,1.86,1.68],[44,.38,2.28,50.3,.28],
    [52,.08,4.4]
  ]],
  ['florist','Alba','archivist','lichen','bare','folio',[
    [0,5.95,6.86],[1.7,3.93,7.57],[2.9,2.24,6.9,13,-1.11],
    [15.2,5.5,6.9],[18.2,9.5,6.3],[20.8,12.92,5.34,27.7,north,'work'],
    [30.3,9.39,5.92],[32.5,6.6,6.45],[34.4,4.12,7.09,41,north,'work'],
    [42.6,2.84,7.85,44,.8],[46.8,5.99,9.35,49.4,1.96,'work'],[51,5.19,7.64],
    [52,5.95,6.86]
  ]],
  ['sweeper','Remy','boatwright','petrol','field','roll',[
    [0,3.33,1.97,6.2,-.57,'work'],[8.4,1.01,1.31,12.7,-2.21,'work'],
    [15.3,3.58,-.47],[17.2,4.74,-2.17,28.6,east],
    [31.1,.39,-3.75,35,-1.41,'work'],[37.7,-1.11,-2.93,42.5,.42,'work'],
    [45.2,-.7,.27],[47,1.39,1.46,50,.54,'work'],[52,3.33,1.97]
  ]],
  ['porter','Bruno','boatwright','madder','bare','vials',[
    [0,8.03,5.87,5.1,north,'work'],[7.3,5.12,5.51],[9.9,3.57,2.79],[11.36,2.91,.82],
    [12.4,4.87,-.28],[15.1,6.13,-2.42,28.6,west],
    [31,8.05,-5.49],[32.7,9.84,-6.24,36.4,north,'work'],
    [39,7.16,-4.26],[41.2,5.1,-1.97],[43.7,3.11,.67],[45.3,3.73,2.76],[47,5.02,5.22],
    [49.4,7.42,6.54,51,.7],[52,8.03,5.87]
  ]],
  ['gardener','Pearl','wayfarer','madder','field','vials',[
    [0,-3.61,6.04,6,.02,'work'],[7.4,-2.85,6.01,14,-.12,'work'],[15.58,-1.97,4.86],[17,-.54,5.82],
    [19.45,.97,9.2],[21.75,1.49,11.92,27,east,'work'],[28.6,1.3,10.46,30,east,'work'],
    [31.5,.06,10.52,35,west],[36.3,-.55,11.39,46.5,west],
    [48.3,-.86,8.72],[50.55,-1.97,4.86],[52,-3.61,6.04]
  ]],
  ['reader','Luc','wayfarer','lichen','cap','folio',[
    [0,-2.56,10.11,6,north,'work'],[7,-1.27,10.04],[7.95,-1.12,8.96],[10.4,-1.17,5.54],
    [14,-.62,.98],[16.1,-2.88,1.47],[18,-4.65,2.15,24,-2.82,'work'],
    [26,-2.51,1.41],[28.2,-.87,3.19],[32.2,-.82,8.17],[33.9,-1.38,10.22],
    [35.6,-2.06,11.07,46.5,east],[48.3,-1.52,9.88],[50,-2.56,10.11,52,north,'work'],
    [52,-2.56,10.11]
  ]]
];
export const villagers=cast.map(([job,name,character,coat,hat,kit,route])=>({
  job,name,appearance:{character,coat,hat,kit},route
}));

// Keep the conversations short enough to overhear while walking by.
// Rotate through different errands on subsequent laps.
const meetings=[
  [3.6,'baker','florist',[
    ['Bread for the ferry?', 'Two loaves. And one for me.', 'Yours is still warm.'],
    ['Is that lavender for Mara?', 'These are for your window.', 'I’ll fetch a jug.'],
    ['Smell that orange peel?', 'Have you been baking again?', 'Save room for a bun.']
  ]],
  [18.3,'sweeper','porter',[
    ['Lose an orange, Bruno?', 'Three. Did you find them?', 'The ducks found two.'],
    ['How’s the ferry crossing?', 'Quieter since the wind turned.', 'I might take the long way home.'],
    ['That crate looks heavy.', 'Last of the morning crop.', 'I’ll clear the steps.']
  ]],
  [37,'reader','gardener',[
    ['What’s growing by the gate?', 'Poppies. The bees love them.', 'So that’s the hum I hear.'],
    ['I found your pressed violet.', 'Which book was it in?', 'The one about growing mint.'],
    ['Is that mint by the wall?', 'It’s taking over the garden.', 'I’ll put the kettle on.']
  ]]
];

function place(route,t){
  let i=0;
  while(route[i+1][0]<=t)i++;
  const [arrival,x,z,leave=arrival,heading,action='idle']=route[i];
  if(t<leave)return {x,z,heading,action};
  const [next,tx,tz]=route[i+1];
  const f=(t-leave)/(next-leave);
  return {x:x+(tx-x)*f,z:z+(tz-z)*f,heading:Math.atan2(tx-x,tz-z),action:'walk'};
}

export function villageAt(seconds){
  const lap=Math.floor(seconds/round),t=seconds-lap*round;
  const people={};
  for(const {job,route} of villagers)people[job]=place(route,t);
  for(const [start,a,b,dialogues] of meetings){
    const elapsed=t-start,turn=Math.floor(elapsed/3.02);
    if(turn<0||turn>=3)continue;
    const [from,to]=turn===1?[b,a]:[a,b];
    const speaker=people[from],listener=people[to];
    speaker.heading=Math.atan2(listener.x-speaker.x,listener.z-speaker.z);
    listener.heading=speaker.heading+Math.PI;
    listener.action='listen';
    if(elapsed-turn*3.02<2.82){
      speaker.action='talk';
      speaker.line=dialogues[lap%dialogues.length][turn];
    }
  }
  return people;
}
