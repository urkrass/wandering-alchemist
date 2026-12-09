import { setupRooms } from "../rooms.js";
const catalog = {
  exploration:["Survey walk","Click the field to move, or focus it and use the arrow keys. Claim the survey marker to record one shared discovery."],
  puzzle:["The two sluices","Open both sluices. Each switch belongs to the same room and either player can operate it."],
  turns:["The seed garden","Plant an empty plot on your turn. Pass the seed bag when you are ready for the next gardener."],
  scores:["Bell buoy","Tap the bell buoy while it is ringing. Each successful tap adds a point to your tally."],
  sandbox:["Tidal basin","Choose a water level. Everyone in the room sees the basin change."]
};
const requested = new URLSearchParams(location.search).get("kind");
const kind = Object.hasOwn(catalog,requested)?requested:"exploration";
const $ = id => document.getElementById(id);
$("name").textContent=catalog[kind][0]; $("instructions").textContent=catalog[kind][1]; document.title=catalog[kind][0]+" · Classroom workshop";
const initial = () => ({host:"solo",players:{solo:{alias:"You",slot:0,connected:true,x:0,z:0}},objects:{},values:{},scores:{solo:0},turn:"solo"});
let room=null, local=initial(), state=local, unsubscribe=()=>{}, player="solo", lastStrike=-Infinity;
const controls={};
function button(key,label,handler,place=$("board")){
  const node=document.createElement("button");node.type="button";node.textContent=label;
  node.addEventListener("click",handler);place.appendChild(node);controls[key]=node;return node;
}
function act(type,fields={}){
  if(room) return room.act(type,fields);
  const {key,value}=fields;
  if(type==="toggle")state.values[key]=!state.values[key];
  if(type==="set")state.values[key]=value;
  if(type==="claim" && !state.objects[key])state.objects[key]=player;
  if(type==="score")state.scores[player]++;
  render();
}
let field;
if(kind==="exploration"){
  field=document.createElement("canvas");field.width=320;field.height=160;field.tabIndex=0;field.setAttribute("aria-label","Survey field. Use arrow keys to move.");$("board").appendChild(field);
  function move(x,z){
    const pos={x:Math.max(-100,Math.min(100,x)),z:Math.max(-50,Math.min(50,z)),facing:0,animation:"walk"};
    if(room)room.move(pos);else{Object.assign(state.players[player],pos);render();}
  }
  field.onclick=e=>{const r=field.getBoundingClientRect();move((e.clientX-r.left)/r.width*200-100,(e.clientY-r.top)/r.height*100-50);};
  field.onkeydown=e=>{
    const steps={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,-5],ArrowDown:[0,5]};
    if(!steps[e.key])return;e.preventDefault();const p=state.players[player];if(p)move(p.x+steps[e.key][0],p.z+steps[e.key][1]);
  };
  button("mark","Claim survey marker",()=>act("claim",{key:"marker"}));
}
if(kind==="puzzle"){
  button("north","North sluice",()=>act("toggle",{key:"north"}));
  button("south","South sluice",()=>act("toggle",{key:"south"}));
}
if(kind==="turns"){
  const bed=document.createElement("div");bed.className="bed";$("board").appendChild(bed);
  for(let i=0;i<9;i++)button("plot"+i,"Plot "+(i+1),()=>act("claim",{key:"plot"+i}),bed);
  button("pass","Pass seed bag",()=>act("turn"));
}
if(kind==="scores")button("bell","Waiting…",()=>{
  if(ringing()&&performance.now()-lastStrike>=520){lastStrike=performance.now();act("score",{delta:1});}
});
if(kind==="sandbox")for(const level of ["low","half","high"])button(level,level+" tide",()=>act("set",{key:"tide",value:level}));
function ringing(){return Date.now()%2200<1000;}
function render(){
  const s=state, alias=id=>s.players[id]?.alias||"Former player";
  let note="";
  if(kind==="exploration"){
    const ctx=field.getContext("2d");ctx.fillStyle="#bdbd99";ctx.fillRect(0,0,320,160);
    ctx.strokeStyle="#718b7d";
    for(let i=0;i<25;i++){
      ctx.beginPath();ctx.moveTo(i*19-90,0);ctx.bezierCurveTo(i*17-110,50,i*16,89,i*15-15,160);ctx.stroke();
    }
    Object.entries(s.players).forEach(([id,p])=>{
      const x=160+p.x*1.6,y=80+p.z*1.6;ctx.beginPath();ctx.fillStyle=["#953e2c","#254b55","#60375e","#a47b13"][p.slot];ctx.arc(x,y,7,0,Math.PI*2);ctx.fill();ctx.fillStyle="#1a3538";ctx.fillText(id===player?"You":p.alias,x+9,y+3);
    });
    const positions=Object.values(s.players).map(p=>p.alias+" at "+Math.round(p.x)+", "+Math.round(p.z));
    field.setAttribute("aria-label","Survey field. Use arrow keys to move. "+positions.join(". "));
    note=s.objects.marker?"Marker claimed by "+alias(s.objects.marker)+".":"The survey marker is unclaimed.";
    controls.mark.disabled=Boolean(s.objects.marker);
  }
  if(kind==="puzzle"){
    for(const key of ["north","south"])controls[key].setAttribute("aria-pressed",Boolean(s.values[key]));
    note=s.values.north&&s.values.south?"Both sluices are open. Water fills the basin.":"North "+(s.values.north?"open":"closed")+" · South "+(s.values.south?"open":"closed");
  }
  if(kind==="turns"){
    for(let i=0;i<9;i++){
      const key="plot"+i, owner=s.objects[key];controls[key].textContent=owner?alias(owner):"Plot "+(i+1);
      controls[key].disabled=Boolean(owner)||s.turn!==player;
    }
    controls.pass.disabled=s.turn!==player;note="Seed bag held by "+alias(s.turn)+".";
  }
  if(kind==="scores"){
    controls.bell.disabled=!ringing();controls.bell.textContent=ringing()?"Ring! Tap the buoy":"Listen for the bell…";
    note=Object.entries(s.scores).map(([id,total])=>alias(id)+" · "+total).join("  /  ");
  }
  if(kind==="sandbox"){
    const level=s.values.tide||"low";
    for(const key of ["low","half","high"])controls[key].setAttribute("aria-pressed",key===level);
    $("board").style.boxShadow="inset 0 -"+({low:12,half:66,high:148}[level]||0)+"px #4a7773";
    note="The basin is at "+level+" tide.";
  }
  if($("read").textContent!==note)$("read").textContent=note;
  $("mode").textContent=room?"Private room · "+room.code:"Local practice";
}
setupRooms({game:"workshop-"+kind,template:kind,mount:$("lobby"),onRoom(next){
  unsubscribe();room=next;
  if(room){player=room.id;unsubscribe=room.on("state",s=>{state=s;render();});}
  else{player="solo";state=local;render();}
}});
if(kind==="scores")setInterval(render,160);
render();
