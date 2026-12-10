// The same three compositions drawn from live perspective geometry when WebGL
// is unavailable. Mara uses the game's existing CPU skin rasterizer.
import {PerspectiveCamera,Vector3} from 'three';
import {newActor} from './presentation.js';
import {characterFrame} from './wardrobe-raster.js';

const colors={
  water:'#3a777e',shallows:'#689a88',grass:'#acc39e',path:'#ded8b9',
  wood:'#aa805a',edge:'#795639',cream:'#efd9a9'
};
const sun=[-.60,.72,.36];
const inks=new Map();
function litColor(hex,light){
  const shade=Math.round((.84+Math.max(-.38,light)*.26)*40)/40;
  const key=hex+shade;
  if(!inks.has(key)){
    const n=parseInt(hex.slice(1),16);
    const byte=x=>Math.min(255,Math.max(0,Math.round(x*shade)));
    inks.set(key,'rgb('+[byte(n>>16),byte((n>>8)&255),byte(n&255)].join(',')+')');
  }
  return inks.get(key);
}
const flat=(x0,x1,z0,z1,y)=>[[x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0]];
function face(set,points,color,lit=true){
  if(lit){
    const [a,b,c]=points,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    const normal=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];
    color=litColor(color,normal.reduce((d,v,i)=>d+v*sun[i],0)/(Math.hypot(...normal)||1));
  }
  set.push({points,color});
}
function box(set,x,y,z,w,h,d,color){
  const low=y-h/2,high=y+h/2,footprint=flat(x-w/2,x+w/2,z-d/2,z+d/2,low);
  const top=footprint.map(([px,,pz])=>[px,high,pz]);
  for(let i=0;i<4;i++){const j=(i+1)%4;face(set,[footprint[i],footprint[j],top[j],top[i]],color);}
  face(set,top,color);
}
function cylinder(set,x,y,z,profile,color,sides=12){
  const ring=([r,h])=>Array.from({length:sides},(_,i)=>{
    const a=i*2*Math.PI/sides;
    return [x+Math.cos(a)*r,y+h,z+Math.sin(a)*r];
  });
  let lower=ring(profile[0]);
  for(let row=1;row<profile.length;row++){
    const upper=ring(profile[row]);
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides;
      face(set,[lower[i],upper[i],upper[j],lower[j]],color);
    }
    lower=upper;
  }
  face(set,lower.slice().reverse(),color);
}
function tree(set,x,z,scale){
  cylinder(set,x,0,z,[[.17*scale,0],[.14*scale,1.86*scale]],'#796653',7);
  const crown=[[.33,0],[.62,.30],[.66,.69],[.46,1.06],[.17,1.31],[0,1.39]];
  for(const [dx,y,dz,size,color] of [[-.32,1.22,.04,.77,'#719c86'],[.40,1.28,-.08,.81,'#598978'],[.02,1.58,.14,.94,'#78a28a']]){
    cylinder(set,x+dx*scale,y*scale,z+dz*scale,crown.map(([r,h])=>[r*scale*size,h*scale*size]),color,9);
  }
}
function ringWheel(set,x,y,z){
  const r=.46,rim=.073;
  for(let i=0;i<14;i++){
    const a=i*Math.PI/7,b=(i+1)*Math.PI/7;
    const at=(t,s)=>[x+Math.cos(t)*s,y+Math.sin(t)*s,z];
    face(set,[at(a,r),at(b,r),at(b,r-rim),at(a,r-rim)],'#315b50',false);
    if(i%2===0)face(set,[at(a-.048,r),at(a+.048,r),[x-.020,y-.025,z],[x+.024,y+.020,z]],'#436b54',false);
  }
  box(set,x,y-.34,z-.09,.13,.70,.21,'#756047');
  box(set,x,y,z+.015,.13,.13,.10,'#b39858');
}
function landing(){
  const ground=[],scenery=[],boat=[],background=[];
  face(ground,flat(-24,24,-16,-1.09,-.020),colors.grass,false);
  face(ground,flat(-24,24,2.25,18,-.021),colors.grass,false);
  face(ground,flat(-24,24,-1.09,2.25,-.042),colors.water,false);
  for(const [a,b] of [[-1.09,-.76],[1.88,2.25]])face(ground,flat(-18,18,a,b,-.039),colors.shallows,false);
  face(ground,flat(-12,12,-2.84,-1.29,-.014),colors.path,false);
  face(ground,flat(2.15,3.91,2.25,6,-.012),colors.path,false);
  for(let i=0;i<24;i++){
    const x=(i-12)*.28;
    box(scenery,x,.092,-1.12,.27,.14,1.10,i%3===0?'#96714f':colors.wood);
  }
  for(let i=0;i<18;i++){
    const z=-2.06+i*.264;
    box(scenery,2.99,.193,z,1.42,.145,.251,i%3===0?'#96714f':colors.wood);
  }
  for(let i=0;i<5;i++){
    const x=(i-2)*1.44;
    box(scenery,x,.37,-.565,.105,.67,.11,colors.edge);
    box(scenery,x,.707,-.565,.14,.055,.15,'#9c7954');
  }
  box(scenery,0,.51,-.566,5.9,.036,.035,'#beaa72');
  for(const x of [2.27,3.71]){
    for(const z of [-1.99,-.72,.57,1.82,2.42])box(scenery,x,.46,z,.080,.69,.090,colors.edge);
    box(scenery,x,.67,.23,.070,.07,4.50,'#987753');
  }
  ringWheel(scenery,-.62,.92,-1.29);
  box(scenery,-2.35,.34,-1.15,.56,.34,.42,'#436d5b');
  box(scenery,-2.35,.53,-1.15,.60,.09,.45,'#c19766');
  for(const x of [-2.51,-2.19])box(scenery,x,.581,-1.15,.061,.023,.46,'#b29558');
  box(background,-4.82,.86,-3.51,2.84,1.8,1.34,'#c3a689');
  box(background,-4.82,1.82,-3.51,3.08,.21,1.57,'#95634d');
  tree(background,1.4,-3.22,.79);
  tree(background,-3.52,-3.10,.64);
  for(const [x,z,size] of [[-1.34,2.22,.24],[.79,2.22,.35],[-2.64,-.95,.22],[1.51,-.95,.21]]){
    cylinder(scenery,x,-.04,z,[[size*.80,0],[size,size*.22],[size*.58,size*.65],[size*.21,size*.70]],'#a8b4a2',6);
  }
  for(let i=0;i<24;i++){
    const x=i*.37-4.54;
    const z=i%2?2.22+Math.sin(i*2)*.09:-1.07+Math.cos(i*4)*.13;
    if(Math.abs(x-2.99)<.78)continue;
    for(let j=0;j<4;j++){
      const a=x+(j-1.5)*.034,h=.2+.14*(.5+.5*Math.sin(i*18+j*7));
      face(scenery,[[a-.027,-.020,z],[a+.025,-.02,z],[a+.044,h,z+.03]],j%2?'#54867b':'#3f7467');
    }
  }
  const ribs=[[-2.41,.05],[-2.02,.53],[-1.23,.77],[-.20,.86],[.82,.82],[1.65,.62],[2.15,.31],[2.36,.06]];
  for(const side of [-1,1])for(let i=0;i<ribs.length-1;i++){
    const [x,w]=ribs[i],[next,v]=ribs[i+1],a=[x,.33,side*w],b=[next,.33,side*v];
    const lower=[next,.08,side*v*.78],start=[x,.08,side*w*.78];
    face(boat,side===1?[start,lower,b,a]:[lower,start,a,b],'#286c62');
    face(boat,[[x,.33,side*w*.90],[next,.33,side*v*.90],[next,.37,side*v],[x,.37,side*w]],'#bc8c52');
    face(boat,[a,b,[next,.24,side*v*.88],[x,.24,side*w*.88]],'#418478',false);
  }
  for(let i=0;i<20;i++){
    const x=-2.21+i*.228,span=Math.min(.70,(2.31-Math.abs(x))*.68);
    box(boat,x,.102,0,.222,.06,span*1.91,i%2?'#b89166':'#c09b6d');
  }
  for(const x of [-1.28,-.18,.96])box(boat,x,.217,0,.24,.073,Math.min(1.50,(2.36-Math.abs(x))*.95),'#405f56');
  for(const z of [-.18,.13]){
    box(boat,-.24,.26,z,1.78,.035,.048,'#d4b478');
    box(boat,-1.18,.26,z,.32,.026,.118,'#caab72');
  }
  box(boat,.45,.18,-.20,.42,.16,.29,'#97724c');
  box(boat,.45,.27,-.20,.45,.042,.31,'#b8a177');
  return {ground,background,scenery,boat};
}
function recipe(){
  const ground=[],scenery=[];
  face(ground,flat(-8,8,-1.55,7,-.020),'#a47b55',false);
  box(scenery,0,.77,-1.56,8,1.56,.17,'#475e4b');
  box(scenery,0,.068,-1.45,8,.137,.14,'#8c694c');
  for(let i=0;i<14;i++){
    const z=-1.39+i*.251;
    face(ground,flat(-8,8,z,z+.004,-.018),'#886446',false);
    for(let j=0;j<6;j++){
      const x=-2.8+j*.85+Math.sin(i*j)*.17;
      face(ground,flat(x,x+.61,z+.065+j*.013,z+.067+j*.013,-.017),'#98724f',false);
    }
  }
  box(scenery,.30,.014,.26,1.54,.05,.71,'#6c4938');
  box(scenery,.30,.045,.26,1.49,.022,.67,'#d5bfa0');
  face(scenery,flat(-.462,1.05,-.07,.59,.064),colors.cream,false);
  const rim=[[-.43,.065,-.05],[-.43,.065,.56],[1.02,.065,.56],[1.02,.065,-.05]];
  cylinder(scenery,-.63,.004,-.21,[[.23,0],[.27,.05],[.26,.37],[.132,.51],[.119,.62],[.141,.653]],'#c7c998');
  cylinder(scenery,-.63,.018,-.21,[[.261,.025],[.269,.065]],'#c29b56');
  cylinder(scenery,-.63,.646,-.21,[[.138,0],[.138,.027]],'#999267');
  cylinder(scenery,-.63,.675,-.21,[[.12,0],[.136,.023],[.128,.09],[.108,.118]],'#7a6448');
  face(scenery,[[-.784,.065,.012],[-.80,.15,.012],[-.797,.332,.024],[-.772,.295,.045]],'#e6e2b1',false);
  face(scenery,[[.46,.074,.52],[.480,.083,.52],[.72,.172,.10],[.707,.166,.095]],'#426756');
  for(let i=0;i<7;i++){
    const f=i/7,x=.555+.145*f,z=.344-.30*f;
    cylinder(scenery,x,.082+i*.010,z,[[.030,0],[.045,.029],[.030,.054]],i%2?'#9b86af':'#7c6b9d',6);
  }
  return {ground,scenery,rim};
}
function facade(){
  const ground=[],scenery=[],background=[],shell=[];
  face(ground,flat(-14,14,-7,15,0),colors.path,false);
  for(let x=-5;x<5;x++)for(let z=-1;z<9;z++){
    const start=x+(z%2?.5:0);
    face(ground,flat(start+.013,start+.985,z*.54+.008,z*.54+.532,.003),z%3===0?'#cbcbbb':'#d8d5c0',false);
  }
  tree(background,-3.99,-2.68,1.29);
  tree(background,3.93,-3.34,1.22);
  box(background,4.74,1.09,-4.19,1.55,2.18,1.74,'#ddbe83');
  box(background,4.74,2.19,-4.20,1.75,.28,1.89,'#b37357');
  box(shell,0,1.60,-2.16,5.41,3.20,1.54,'#d8a794');
  box(scenery,0,.133,-1.32,5.53,.27,.28,'#bbb9a5');
  box(scenery,0,3.20,-1.94,5.75,.185,2.31,'#765949');
  for(let i=0;i<14;i++){
    const x=(i-6.5)*.398;
    face(scenery,[[x-.198,3.31,-.795],[x+.198,3.31,-.795],[x+.198,4.05,-2.36],[x-.198,4.05,-2.36]],i%3?'#bd7559':'#d2886a');
  }
  for(const x of [-2.63,2.63])for(let i=0;i<8;i++)box(scenery,x,.329+i*.363,-1.362,i%2?.30:.21,.22,.17,'#dacaac');
  box(scenery,0,1.13,-1.367,1.09,2.05,.208,'#e2cfab');
  box(scenery,0,.982,-1.239,.86,1.92,.086,'#355b55');
  for(const x of [-1.69,1.69]){
    box(scenery,x,1.54,-1.354,.97,1.11,.164,'#e8d5ba');
    box(scenery,x,1.53,-1.257,.71,.83,.061,'#547e7f');
    for(const s of [-1,1]){
      box(scenery,x+s*.525,1.53,-1.288,.20,1,.075,'#376e64');
      for(let i=0;i<5;i++)box(scenery,x+s*.525,1.17+i*.178,-1.235,.21,.026,.028,'#699385');
    }
    box(scenery,x,1.54,-1.215,.045,.82,.033,'#4c5749');
    box(scenery,x,1.54,-1.215,.71,.045,.033,'#4c5749');
    box(scenery,x,1.07,-1.22,1,.13,.29,'#927456');
  }
  box(scenery,0,2.80,-1.28,2.67,.59,.09,'#365e57');
  for(let i=0;i<12;i++){
    const x=(i-5.5)*.438,col=i%3===1?'#40756a':'#e9ddc0';
    face(scenery,[[x-.22,2.409,.03],[x+.22,2.409,.03],[x+.22,2.596,-1.25],[x-.22,2.596,-1.25]],col);
    face(scenery,[[x-.22,2.41,.04],[x+.22,2.41,.04],[x+.155,2.28,.07],[x,2.25,.075],[x-.155,2.28,.07]],col,false);
  }
  for(const x of [-2.55,2.55])box(scenery,x,1.226,.067,.071,2.46,.091,'#80634f');
  box(scenery,-1.46,.66,-.73,1.30,.115,.63,'#987355');
  for(const x of [-1.97,-.96])box(scenery,x,.31,-.55,.091,.62,.106,'#795c44');
  cylinder(scenery,-1.46,.719,-.74,[[.18,0],[.231,.07],[.22,.22],[.16,.32],[.071,.41],[.061,.50]],'#b27150');
  cylinder(scenery,-1.46,1.21,-.74,[[.067,0],[.065,.091]],'#c8905b');
  for(const x of [-2.17,1.69,2.45]){
    const z=x>2?.35:-.54;
    cylinder(scenery,x,0,z,[[.11,0],[.12,.071],[.17,.23],[.186,.24],[.195,.28]],'#b17a53',10);
    for(let i=0;i<5;i++){
      const px=x+.10*Math.sin(i*12),pz=z+.09*Math.cos(i*21),t=.38+.12*Math.sin(i*1.42)**2;
      face(scenery,[[x-.009,.233,z],[px+.013,t,pz],[x+.019,.23,z]],'#557c64');
      cylinder(scenery,px,t,pz,[[.018,0],[.035,.035],[.018,.067]],i%2?'#907fa8':'#776493',5);
    }
  }
  const shadow=Array.from({length:24},(_,i)=>{
    const a=i*Math.PI/12;
    return [.45*Math.cos(a)+.10,.014,.33*Math.sin(a)+.90];
  });
  face(ground,shadow,'#afb0a0',false);
  return {ground,background,shell,scenery};
}

const cameraShots=[
  {eye:[-.34,4.20,5.25],look:[0,.17,.31],drift:[.27,-.22,.25],fov:47},
  {eye:[.41,1.57,2.10],look:[.04,.24,.12],drift:[-.20,-.10,-.12],fov:38},
  {eye:[.81,2.27,6.68],look:[0,1.53,-.18],drift:[-.21,-.13,-.36],fov:42}
];

// The landing uses local coordinates rather than the world river mesh. Keep
// broad highlights, fast details and edge ribbons in three inexpensive paths.
const landingCurrent=[
  {speed:.32,colour:'rgba(160,208,189,.24)',width:2,count:19,z:(i,v)=>-.81+2.84*v,length:1.04},
  {speed:.66,colour:'rgba(207,226,195,.38)',width:.92,count:27,z:(i,v)=>-.77+2.73*v,length:.55},
  {speed:.28,colour:'rgba(219,234,209,.51)',width:.91,count:17,z:(i,v)=>i%2===0?-1.01+v*.09:2.14-v*.11,length:.44}
].map(({count,z,length,...group},band)=>({
  ...group,marks:Array.from({length:count},(_,i)=>{
    const seed=i+band*43,v=.5+.5*Math.sin(seed*19.491+3.1);
    return {x:(i*3.89+v*2.4+band*8.6)%23,z:z(i,v),length:length*(.36+v*.86),phase:seed*2.23};
  })
}));

export function createOpeningFallback(canvas){
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw new Error('Opening canvas unavailable');
  const sets=[landing(),recipe(),facade()];
  const camera=new PerspectiveCamera(45,1,.07,85),target=new Vector3();
  let width=0,height=0,disposed=false,mara=null,lastTime=0,lastShot=-1;
  const ready=newActor('perfumer',4).then(actor=>{
    if(disposed){actor.dispose();return;}
    mara=actor;
  }).catch(()=>{});

  function cameraPoint([x,y,z]){
    const m=camera.matrixWorldInverse.elements;
    return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],-(m[2]*x+m[6]*y+m[10]*z+m[14])];
  }
  function pixels([x,y,depth]){
    const m=camera.projectionMatrix.elements;
    return [(1+x*m[0]/depth)*width/2,(1-y*m[5]/depth)*height/2];
  }
  function project(point){return pixels(cameraPoint(point));}
  function clipNear(points){
    const result=[],near=.085;
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      if(a[2]>=near)result.push(a);
      if((a[2]>=near)!==(b[2]>=near)){
        const t=(near-a[2])/(b[2]-a[2]);
        result.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,near]);
      }
    }
    return result;
  }
  function path(points){
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
  }
  function drawFaces(faces,transform,sort=true){
    const paint=[];
    for(const {points,color} of faces){
      const clipped=clipNear(points.map(p=>cameraPoint(transform?transform(p):p)));
      if(clipped.length<3)continue;
      const xy=clipped.map(pixels);
      if(xy.every(p=>p[0]<0)||xy.every(p=>p[0]>width)||xy.every(p=>p[1]<0)||xy.every(p=>p[1]>height))continue;
      paint.push({xy,color,depth:clipped.reduce((d,p)=>d+p[2],0)/clipped.length});
    }
    if(sort)paint.sort((a,b)=>b.depth-a.depth);
    for(const {xy,color} of paint){
      path(xy);
      ctx.closePath();
      ctx.fillStyle=color;
      ctx.fill();
      // Cover antialiasing seams between adjoining faces.
      ctx.strokeStyle=color;
      ctx.lineWidth=.46;
      ctx.stroke();
    }
  }
  function stroke(points,color,weight){
    path(points);
    ctx.lineWidth=weight;ctx.strokeStyle=color;ctx.stroke();
  }
  function current(time){
    ctx.lineCap='round';
    for(const {speed,colour,width:weight,marks} of landingCurrent){
      ctx.beginPath();ctx.strokeStyle=colour;ctx.lineWidth=Math.max(.53,height/600*weight);
      for(const mark of marks){
        const x=(mark.x+time*speed)%23-11.5;
        const swell=.08*Math.sin(mark.phase+x*.68),length=mark.length*(.74+.26*Math.sin(mark.phase+time*1.35));
        const z=mark.z+swell*.32;
        const a=cameraPoint([x,-.031,z]), b=cameraPoint([x+length*.55,-.031,z+swell]), c=cameraPoint([x+length,-.031,z+swell*.4]);
        if(Math.min(a[2],b[2],c[2])<.1)continue;
        ctx.moveTo(...pixels(a));ctx.quadraticCurveTo(...pixels(b),...pixels(c));
      }
      ctx.stroke();
    }
    ctx.lineCap='butt';
  }
  function letter({rim}){
    stroke([...rim.map(project),project(rim[0])],'#ac966d',Math.max(.65,height/530));
    const origin=project([-.32,.069,.059]),right=project([.36,.069,.059]),forward=project([-.32,.069,.21]);
    const a=[(right[0]-origin[0])/100,(right[1]-origin[1])/100];
    const b=[(forward[0]-origin[0])/22,(forward[1]-origin[1])/22];
    ctx.save();
    ctx.transform(a[0],a[1],b[0],b[1],origin[0],origin[1]);
    ctx.fillStyle='#524536';ctx.font='italic 18px Georgia,serif';ctx.fillText('First Ferry',0,0);
    ctx.strokeStyle='#9b835a';ctx.lineWidth=.7;
    for(let i=0;i<4;i++){
      ctx.beginPath();ctx.moveTo(0,14+i*7);ctx.lineTo(30+(i*11%25),14+i*7);ctx.stroke();
    }
    ctx.font='italic 10px Georgia,serif';ctx.fillText('Elise',0,61);
    ctx.restore();
  }
  function shopSign(){
    const origin=project([-1.20,2.98,-1.229]),right=project([1.20,2.98,-1.229]),bottom=project([-1.20,2.62,-1.229]);
    ctx.save();
    ctx.transform((right[0]-origin[0])/160,(right[1]-origin[1])/160,(bottom[0]-origin[0])/22,(bottom[1]-origin[1])/22,...origin);
    ctx.textAlign='center';ctx.fillStyle='#efe2be';
    ctx.font='600 14px Georgia,serif';ctx.fillText('Parfumerie',80,10);
    ctx.font='600 6px system-ui,sans-serif';ctx.fillText('MAISON MARA',80,20);
    ctx.restore();
  }
  function drawMara(dt,time,reduced){
    if(!mara)return;
    mara.update(reduced?0:dt,'idle');
    const [x,y]=project([0,.91,.90]),[upperX,upperY]=project([0,2.06,.90]);
    const span=2*Math.hypot(x-upperX,y-upperY);
    if(span<1||!Number.isFinite(span))return;
    const sprite=characterFrame(mara.root,{size:192,angle:.045,pitch:.099,span:2.29,center:.91,key:reduced?'steady':'mara-'+Math.floor(time*21)});
    ctx.drawImage(sprite,x-span/2,y-span/2,span,span);
  }

  function render(shot,progress,time,reduced){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    const scale=Math.min(1,1050/Math.max(w,h));
    const nextW=Math.round(w*scale),nextH=Math.round(h*scale);
    if(width!==nextW||height!==nextH){width=canvas.width=nextW;height=canvas.height=nextH;}
    const aspect=width/height,portrait=aspect<.83,pose=cameraShots[shot];
    const moving=reduced?.4:progress,t=moving*moving*(3-2*moving);
    const dt=shot===lastShot?Math.max(0,Math.min(.12,time-lastTime)):0;
    lastTime=time;lastShot=shot;
    // Preserve the subject's framing on vertical displays.
    camera.aspect=aspect;
    camera.fov=pose.fov+(portrait?(shot===2?25:36)*(.83-aspect)/.40:0);
    camera.position.fromArray(pose.eye);
    if(portrait&&shot===0){camera.position.y+=.30;camera.position.z+=.91;}
    camera.position.x+=pose.drift[0]*t;
    camera.position.y+=pose.drift[1]*t;
    camera.position.z+=pose.drift[2]*t;
    target.fromArray(pose.look);
    if(portrait&&shot===1)target.x-=.11;
    camera.lookAt(target);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    ctx.fillStyle=shot===1?'#4b6150':'#c8dfd6';
    ctx.fillRect(0,0,width,height);
    const set=sets[shot];
    drawFaces(set.ground,null,false);
    if(set.background)drawFaces(set.background);
    if(set.shell)drawFaces(set.shell);
    if(shot===0){
      current(reduced?0:time);
      const hullShadow=Array.from({length:20},(_,i)=>{
        const a=i*Math.PI/10,x=2.2*Math.cos(a);
        return project([x,-.036,.68+x*.08+.73*Math.sin(a)]);
      });
      path(hullShadow);
      ctx.fillStyle='#315e62';
      ctx.fill();
      drawFaces(set.scenery);
      const wave=reduced?0:time;
      const roll=.026*Math.sin(wave*1.68),lift=.04*Math.sin(wave*1.64);
      drawFaces(set.boat,([x,y,z])=>[x,y+lift+roll*z,z+.63+x*.08]);
    }else{
      drawFaces(set.scenery);
      if(shot===1)letter(set);
      else{shopSign();drawMara(dt,time,reduced);}
    }
  }

  return {ready,render,dispose(){disposed=true;mara?.dispose();mara=null;}};
}
