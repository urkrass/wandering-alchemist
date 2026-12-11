// The opening can also be staged with a lightweight Canvas painter on devices
// without WebGL2. These are live geometry, props and camera moves.
const W=960,H=540,ink='#222b2e';
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=value=>Math.max(0,Math.min(1,value));
const smooth=(value,a,b)=>{
  const t=clamp((value-a)/(b-a));
  return t*t*(3-2*t);
};
const variant=(i,salt=0)=>.5+.5*Math.sin(i*16.491+salt*3.271);
const tintCache=new Map();
function tint(color,shade){
  const key=color+shade;
  if(!tintCache.has(key)){
    const rgb=Number.parseInt(color.slice(1),16);
    const channel=shift=>Math.min(255,Math.round(((rgb>>shift)&255)*shade));
    const shaded=(channel(16)<<16)|(channel(8)<<8)|channel(0);
    tintCache.set(key,'#'+shaded.toString(16).padStart(6,'0'));
  }
  return tintCache.get(key);
}

function panel(set,points,color){set.push({points,color});}
function floor(set,x0,x1,y0,y1,z,color){
  panel(set,[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],color);
}
function box(set,x,y,z,w,d,h,color){
  const p=[[x-w/2,y-d/2],[x+w/2,y-d/2],[x+w/2,y+d/2],[x-w/2,y+d/2]];
  const low=p.map(([a,b])=>[a,b,z]),high=p.map(([a,b])=>[a,b,z+h]);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    panel(set,[low[i],low[j],high[j],high[i]],tint(color,[.90,.69,.72,.85][i]));
  }
  panel(set,high,tint(color,1.09));
  panel(set,low.slice().reverse(),tint(color,.81));
}
function lathe(set,x,y,z,profile,color,sides=11,aspect=1){
  const ring=([radius,height])=>Array.from({length:sides},(_,i)=>{
    const a=i*2*Math.PI/sides;
    return [x+radius*Math.cos(a),y+radius*Math.sin(a)*aspect,z+height];
  });
  let lower=ring(profile[0]);
  for(const level of profile.slice(1)){
    const upper=ring(level);
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides;
      const shade=[1.07,1.03,.98,.88,.82,.76,.79,.84,.91,.96,1.02,1.06][i%12];
      panel(set,[lower[i],lower[j],upper[j],upper[i]],tint(color,shade));
    }
    lower=upper;
  }
  panel(set,lower,tint(color,1.08));
}
function transform(faces,move){
  return faces.map(({points,color})=>({points:points.map(move),color}));
}
function projection(angle,pitch,scale,origin,center){
  const a=Math.cos(angle),b=Math.sin(angle),s=Math.sin(pitch),c=Math.cos(pitch);
  return ([x,y,z])=>{
    x-=center[0];y-=center[1];z-=center[2];
    return [origin[0]+scale*(a*x+b*y),origin[1]+scale*(s*(b*x-a*y)-c*z),
      c*(a*y-b*x)-s*z];
  };
}

function house(set,x,y,w,d,h,wall,roof){
  const z=.08;
  box(set,x,y,z,w,d,h,wall);
  const l=x-w*.57,r=x+w*.57,f=y-d*.59,b=y+d*.59,ledge=z+h,peak=ledge+.98;
  panel(set,[[l,f,ledge],[r,f,ledge],[r,y,peak],[l,y,peak]],tint(roof,1.08));
  panel(set,[[l,y,peak],[r,y,peak],[r,b,ledge],[l,b,ledge]],tint(roof,.88));
  panel(set,[[l,b,ledge],[l,f,ledge],[l,y,peak]],wall);
  panel(set,[[r,f,ledge],[r,b,ledge],[r,y,peak]],tint(wall,.76));
  for(let i=0;i<10;i++){
    const tx=mix(l,r,i/10)+.018;
    panel(set,[[tx,f,ledge+.007],[tx+.022,f,ledge+.007],[tx+.022,y,peak+.007],[tx,y,peak+.007]],tint(roof,.88));
  }
  for(const side of [-1,1]){
    const xx=x+side*w*.26;
    box(set,xx,y-d/2-.015,ledge-.69,.40,.055,.39,'#263b40');
    box(set,xx,y-d/2-.049,ledge-.62,.28,.028,.26,side<0?'#857b64':'#caa466');
  }
  box(set,x-.15,y-d/2-.024,z,.48,.062,.85,'#405957');
  box(set,x+w*.24,y+.12,peak-.42,.31,.34,.76,'#7e6a5c');
  box(set,x+w*.24,y+.12,peak+.34,.39,.40,.11,'#5a4942');
}
function shrub(set,x,y,scale){
  box(set,x,y,.08,.13,.12,.56,'#6d5848');
  lathe(set,x,y,.38,[[.13,0],[.47*scale,.16],[.55*scale,.47],[.38*scale,.70],[.04,.87]],'#587769',7);
}

function town(){
  const terrain=[],houses=[],bridge=[],water=[];
  floor(terrain,-11,-2.25,-18,19,-.14,'#616967');
  floor(terrain,2.25,11,-18,19,-.14,'#66706b');
  floor(terrain,-3.28,-2.27,-18,19,-.045,'#78746b');
  floor(terrain,2.27,3.28,-18,19,-.045,'#79776c');
  floor(terrain,-2.26,2.26,-18,19,-.42,'#38636f');
  for(const side of [-1,1]){
    box(terrain,side*2.34,.5,-.32,.19,37,.39,'#77766a');
    for(let i=0;i<64;i++){
      const y=-17.7+.57*i;
      for(let j=0;j<2;j++){
        const yy=y+(j%2)*.26,xx=(2.8+j*.36)*side;
        floor(terrain,xx-.18,xx+.17,yy,yy+.49,-.018,tint('#89887c',.69+.21*variant(i,j)));
      }
      box(terrain,side*2.28,y,-.008,.27,.55,.085,tint('#97907f',.81+.12*variant(i,2)));
    }
  }
  for(let i=0;i<14;i++){
    const side=i<7?-1:1,j=i%7;
    const y=-15.1+j*4.65+variant(i,4)*.81;
    const roofs=['#865b52','#9c6d57','#615c60'];
    house(houses,side*(5.6+.48*variant(i,3)),y,2.78+variant(i),2.86,
      1.59+variant(i,1)*.88,['#b4a38d','#baa78f','#958c7b'][i%3],roofs[(i+1)%3]);
    if(i%3!==2)shrub(houses,side*3.87,y+1.91,.8);
  }
  for(let i=0;i<24;i++){
    const x=-2.60+i*.227,z=.08+.57*Math.sin(Math.PI*(i+.5)/24);
    box(bridge,x,-.28,z-.09,.228,1.41,.12,tint('#a09a87',.86+.14*variant(i,6)));
    for(const side of [-1,1])box(bridge,x,-.28+side*.67,z,.227,.15,.20,'#8f8776');
  }
  for(let i=0;i<230;i++){
    water.push({x:mix(-2.15,2.15,variant(i,6)),y:-18+(i*8.641%37),phase:variant(i,3),
      length:mix(.07,.66,variant(i,9))});
  }
  return {terrain,houses,bridge,water};
}

function traveler(position){
  const figure=[],[x,y,z]=position;
  for(const side of [-1,1]){
    box(figure,x+side*.115,y+.035,z,.16,.235,.13,'#514139');
    box(figure,x+side*.11,y,z+.11,.12,.16,.24,'#394942');
    box(figure,x+side*.252,y-.01,z+.35,.106,.15,.32,'#426b6b');
  }
  lathe(figure,x,y,z+.30,[[.268,0],[.22,.25],[.178,.40],[.12,.47]],'#517c78',11,.80);
  box(figure,x-.026,y-.19,z+.39,.28,.15,.36,'#815635');
  lathe(figure,x,y,z+.713,[[.137,0],[.146,.053],[.133,.082]],'#ae7b4d');
  lathe(figure,x,y,z+.774,[[.126,0],[.134,.12],[.102,.188],[0,.19]],'#263338');
  lathe(figure,x,y,z+.92,[[.211,0],[.287,.019],[.296,.040],[.125,.064],
    [.115,.158],[.095,.215],[.061,.231],[0,.231]],'#584538',13);
  return figure;
}

function workshop(){
  const floorboards=[],wall=[],furniture=[],chest=[],interior=[],lid=[];
  floor(floorboards,-2.9,2.58,-2.7,2.7,-.018,'#705a4a');
  for(let i=0;i<10;i++){
    const y=-2.60+i*.52;
    floor(floorboards,-2.87,2.58,y,y+.504,0,tint('#8e7259',.82+.22*variant(i,9)));
  }
  box(wall,-.45,2.76,0,5.12,.18,2.83,'#ac967a');
  box(wall,-.45,2.62,.15,5.06,.105,.097,'#634d40');
  for(const x of [-2.94,2.03])box(wall,x,2.58,0,.15,.23,2.84,'#6c5343');
  box(wall,-.98,2.36,1.60,1.80,.46,.096,'#745641');
  box(wall,-2.18,2.48,2.12,.25,.25,.34,'#574739');
  box(wall,-2.18,2.335,2.18,.17,.045,.205,'#c49c60');
  box(wall,-2.18,2.48,2.45,.28,.27,.075,'#5c4938');
  for(let i=0;i<6;i++){
    const x=-1.69+i*.25;
    lathe(wall,x,2.34,1.70,[[.08,0],[.11,.072],[.086,.25],[.041,.32],[.048,.35]],
      ['#a39165','#678583','#898472'][i%3],8);
    lathe(wall,x,2.34,2.043,[[.041,0],[.045,.06],[0,.063]],'#ac8f66',8);
  }
  for(const x of [-.76,1.18])for(const y of [-.44,.66])box(furniture,x,y,0,.155,.15,.86,'#654936');
  box(furniture,.22,.11,.73,2.22,1.34,.142,'#70503a');
  for(let i=0;i<7;i++){
    box(furniture,.22,-.52+i*.213,.87,2.48,.205,.097,tint('#a58869',.81+.14*variant(i,4)));
  }
  box(furniture,-.57,-.26,.971,.42,.29,.034,'#8a7054');
  box(furniture,-.57,-.26,1.006,.411,.275,.017,'#c9b68b');
  lathe(furniture,1.10,.37,.967,[[.162,0],[.17,.048],[.119,.092],[.064,.092],[.056,.045]],
    '#777f70');
  box(furniture,.98,-.48,.985,.35,.034,.033,'#b69562');
  box(chest,.19,.20,.967,1.10,.70,.07,'#604736');
  for(const side of [-1,1]){
    box(chest,.19+side*.52,.20,1.038,.06,.69,.30,'#5d776f');
    box(chest,.19,.20+side*.32,1.038,1.00,.057,.30,'#567971');
    box(chest,.19+side*.398,-.16,1.017,.089,.023,.324,'#b89662');
    box(chest,.19+side*.398,-.177,1.236,.026,.019,.033,'#dfc28c');
  }
  box(chest,.19,-.171,1.224,.118,.03,.103,'#b69b6d');
  box(chest,.19,-.191,1.269,.036,.009,.033,'#4d4136');
  box(interior,.19,.20,1.040,.98,.57,.033,'#353c37');
  box(lid,.19,-.356,0,1.13,.713,.085,'#667e70');
  for(const side of [-1,1]){
    box(lid,.19+side*.398,-.356,.087,.089,.699,.015,'#bc9a64');
  }
  return {floorboards,wall,furniture,chest,interior,lid,
    figure:traveler([-1.52,.21,.002])};
}

function vial(x,y,z,tilt,lit){
  const bottle=[],glass=lit?'#dc9e42':'#557e7a';
  lathe(bottle,0,0,0,[[0,0],[.103,0],[.129,.047],[.125,.194],[.114,.216],
    [.053,.259],[.044,.313],[.053,.326]],glass,10);
  lathe(bottle,0,0,.326,[[.043,0],[.044,.056],[0,.06]],'#a68863',9);
  return transform(bottle,([a,b,c])=>[x+Math.cos(tilt)*a+Math.sin(tilt)*c,y+b,z-Math.sin(tilt)*a+Math.cos(tilt)*c]);
}

export function createOpeningFallback(canvas){
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw new Error('Opening canvas unavailable');
  const village=town(),room=workshop();
  let disposed=false;

  function painter(faces,project,sorted=true){
    const queue=[];
    for(const {points,color} of faces){
      const flat=points.map(project);
      if(flat.every(p=>p[0]<0)||flat.every(p=>p[0]>W)||flat.every(p=>p[1]<0)||flat.every(p=>p[1]>H))continue;
      // Skip reverse faces of outward-wound geometry.
      const [a,b,c]=flat;
      if((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])>0)continue;
      queue.push({flat,color,depth:flat.reduce((sum,p)=>sum+p[2],0)/flat.length});
    }
    if(sorted)queue.sort((a,b)=>b.depth-a.depth);
    for(const {flat,color} of queue){
      ctx.beginPath();
      ctx.moveTo(flat[0][0],flat[0][1]);
      for(const [x,y] of flat.slice(1))ctx.lineTo(x,y);
      ctx.closePath();
      ctx.fillStyle=ctx.strokeStyle=color;
      ctx.lineWidth=.52;
      ctx.fill();
      ctx.stroke();
    }
  }

  function waterStroke(project,points,color,width){
    const [[x,y],...rest]=points.map(project);
    ctx.beginPath();
    ctx.moveTo(x,y);
    for(const [xx,yy] of rest)ctx.lineTo(xx,yy);
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.stroke();
  }

  function outdoor(shot,t,progress,reduced){
    const close=shot===1;
    const travel=reduced?0.52:progress;
    const aimY=close?mix(-4.6,3.6,travel):mix(-6.5,-4.3,travel);
    const project=projection(close?1.08:.79,.78,close?66:45,[W*.49,H*.55],[0,aimY,-.20]);
    painter(village.terrain,project,false);
    ctx.lineCap='round';
    for(const mark of village.water){
      const y=((mark.y+18.3+t*.52)%37)-18;
      waterStroke(project,[[mark.x,y,-.414],[mark.x+.12*mark.phase,y+mark.length,-.414]],
        `rgba(175,202,191,${.045+mark.phase*.16})`,.75);
    }
    if(close){
      const path=Array.from({length:44},(_,i)=>{
        const y=aimY-4.6+i*.25;
        return [-2.03+Math.sin(y*1.35-t*.63)*.16,y,-.403];
      });
      waterStroke(project,path,'rgba(255,187,75,.16)',6.2);
      waterStroke(project,path,'rgba(248,207,131,.76)',1.7);
    }
    const y=close?mix(-6.0,3.9,travel):mix(-13,-6,travel);
    painter([...village.houses,...village.bridge,...traveler([-3.14,y,.04])],project);
  }

  function reveal(t,progress,reduced){
    const time=reduced?10.9:t;
    const project=projection(-.25,.48,154,[W*.50,H*.61],[.12,.25,mix(.99,1.13,progress)]);
    painter(room.floorboards,project,false);
    painter(room.wall,project);
    painter([...room.furniture,...room.figure],project);
    const angle=Math.PI*.56*smooth(time,8.69,9.58);
    const hingeY=.553,hingeZ=1.351;
    const movingLid=transform(room.lid,([x,y,z])=>[x,hingeY+Math.cos(angle)*y+Math.sin(angle)*z,
      hingeZ-Math.sin(angle)*y+Math.cos(angle)*z]);
    const lift=smooth(time,9.45,10.67),swivel=smooth(time,9.49,10.40);
    const bottle=vial(mix(.045,.19,swivel),.24,mix(1.16,1.94,lift),mix(Math.PI/2,0,swivel),swivel>.24);
    painter([...room.chest,...room.interior,...movingLid,...bottle],project);
  }

  function title(progress){
    const shade=ctx.createLinearGradient(0,0,W,H);
    shade.addColorStop(0,'#5b5b4e');
    shade.addColorStop(.55,'#303c3a');
    shade.addColorStop(1,'#242e30');
    ctx.fillStyle=shade;
    ctx.fillRect(0,0,W,H);
    ctx.save();
    ctx.translate(480,258);
    ctx.scale(1+.025*progress,1+.025*progress);
    ctx.shadowColor='#10171988';ctx.shadowOffsetY=11;ctx.shadowBlur=24;
    ctx.fillStyle='#3a352a';ctx.fillRect(-296,-127,592,254);
    ctx.shadowColor='transparent';
    ctx.fillStyle='#243633';ctx.fillRect(-280,-111,560,222);
    ctx.strokeStyle='#a78e63';ctx.lineWidth=2;ctx.strokeRect(-279,-110,558,220);
    ctx.fillStyle='#e9d5aa';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='500 44px Georgia, serif';ctx.fillText('WANDERING',0,-32);
    ctx.font='500 63px Georgia, serif';ctx.fillText('ALCHEMIST',0,38);
    ctx.restore();
  }

  function render(shot,progress,time,reduced){
    if(disposed)return;
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    const scale=Math.min(window.devicePixelRatio||1,1.5,1280/Math.max(w,h));
    const pixelW=Math.max(1,Math.round(w*scale)),pixelH=Math.max(1,Math.round(h*scale));
    if(canvas.width!==pixelW||canvas.height!==pixelH){canvas.width=pixelW;canvas.height=pixelH;}
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle=ink;
    ctx.fillRect(0,0,pixelW,pixelH);
    const fit=Math.min(pixelW/W,pixelH/H),x0=(pixelW-W*fit)/2,y0=(pixelH-H*fit)/2;
    ctx.setTransform(fit,0,0,fit,x0,y0);
    ctx.save();
    ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();
    ctx.fillStyle=shot===2?'#576369':'#4b575b';
    ctx.fillRect(0,0,W,H);
    const sceneProgress=reduced?.48:progress;
    if(shot<2)outdoor(shot,reduced?0:time,sceneProgress,reduced);
    else if(shot===2)reveal(time,sceneProgress,reduced);
    else title(sceneProgress);
    ctx.restore();
  }

  return {ready:Promise.resolve(),render,dispose(){disposed=true;}};
}
