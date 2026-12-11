// Workshop joinery and fixtures are baked with the same palette and mesh builder
// as the village. The canvas renderer reads these same meshes on low-power devices.
import * as T from 'three';
import {Atelier, mix, rng} from './art/atelier.js';
import {pot} from './art/props.js';
import {tree} from './art/foliage.js';
import {LAB_ENTRY} from '../shared/lab-layout.js';

export const CELL = 1.65;
const oak=0x946747, endgrain=0x6d5040, lightOak=0xbf9568, green=0x466d67;
const pale=0xe6d9b5, brass=0xbe9451, shadow=0x574b3f, stone=0xb8b9a5;
const tint=[0xa47a51,0xb3875d,0xbc9167,0xaa8059,0xae8156];
const stain=[0x4e7166,0x5d7b6b,0x729080];
export function labMaterials() {
  return {
    shade:new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.14,depthWrite:false}),
    matte:new T.MeshStandardMaterial({vertexColors:true,roughness:.90,side:T.DoubleSide}),
    metal:new T.MeshStandardMaterial({vertexColors:true,metalness:.30,roughness:.34,side:T.DoubleSide}),
    glass:new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.43,roughness:.16,metalness:.08,depthWrite:false,side:T.FrontSide})
  };
}
function table(b) {
  for (const x of [-.55,.55]) for(const z of [-.34,.34]) {
    b.box(x,.38,z,.115,.76,.115,endgrain);
    b.box(x,.10,z,.15,.18,.15,oak);
  }
  for(const x of [-.55,.55])b.box(x,.27,0,.09,.11,.73,lightOak);
  b.box(0,.27,0,1.15,.10,.085,oak);
  b.box(0,.71,0,1.22,.18,.72,green);
  b.box(0,.73,.376,.66,.12,.027,stain[2]);b.box(0,.74,.401,.12,.024,.02,brass);
  for(let i=0;i<4;i++)b.box(0,.82,(i-1.5)*.22,1.39,.091,.215,tint[i]);
}
function card(b,x,y,z,scale=1){
  b.box(x,y,z,.38*scale,.017,.29*scale,0xd0ba8b,0,.17,0);
  b.box(x+.04*scale,y+.012,z+.03*scale,.33*scale,.01,.28*scale,0xe6d5ac,0,.07,0);
  for(let i=0;i<3;i++)b.box(x+.016*scale,y+.02,z+(.01+i*.038)*scale,(.20-i*.023)*scale,.006,.008,0x8e8b6a,0,.07,0);
}
function herb(b,x,y,z,s,seed){
  const r=rng(seed);
  for(let i=0;i<7;i++){
    const a=r()*Math.PI*2,h=(.30+r()*.37)*s;
    const top=[x+Math.cos(a)*.24*s,y+h,z+Math.sin(a)*.24*s];
    b.beam([x,y,z],top,.022*s,.022*s,0x657b53,true);
    for(let n=1;n<4;n++) {
      const t=n/4,sign=n%2?1:-1;
      b.spindle(x+(top[0]-x)*t+sign*.036*s,y+h*t,z+(top[2]-z)*t,.064*s,.084*s,.038*s,0x64835d,0);
    }
    b.spindle(top[0],top[1],top[2],.033*s,.101*s,.032*s,[0x94859a,0x9c8299,0x7b728c][i%3]);
  }
}
function stopperBottle(b,x,y,z,s,tone){
  b.cyl(x,y+.16*s,z,.096*s,.112*s,.26*s,tone,16,'glass');
  b.cyl(x,y+.13*s,z,.082*s,.09*s,.18*s,0xc78f53,16);
  b.cyl(x,y+.315*s,z,.045*s,.095*s,.070*s,tone,16,'glass');
  b.cyl(x,y+.383*s,z,.043*s,.043*s,.075*s,tone,14,'glass');
  b.cyl(x,y+.423*s,z,.042*s,.037*s,.027*s,oak,12);
  b.box(x-.061*s,y+.184*s,z+.077*s,.012*s,.095*s,.013*s,0xeae6cb);
}
function basin(b) {
  b.box(0,.72,0,1.16,.11,.88,0x959e8a);
  b.box(0,.798,-.36,1.16,.14,.14,pale);b.box(0,.792,.36,1.16,.14,.14,pale);
  for(const x of [-.515,.515])b.box(x,.795,0,.13,.14,.65,pale);
  b.box(0,.778,0,.92,.018,.57,0x759d97);b.cyl(.17,.792,0,.048,.048,.009,shadow,10);
  b.cyl(.24,1.01,-.34,.035,.044,.39,brass,10,'metal');
  b.beam([.24,1.19,-.34],[.24,1.19,-.03],.064,.064,brass,true,'metal');
  b.cyl(.24,1.15,-.02,.037,.033,.10,brass,8,'metal');
}
function fixture(b,kind) {
  switch(kind) {
    case 'bench':
      table(b);card(b,.19,.876,.11);
      for(let i=0;i<3;i++)stopperBottle(b,-.47+i*.22,.869,-.17,[.83,1.13,.78][i],0xa8d9cc);
      b.box(.42,.894,-.23,.28,.05,.17,0x76534a,0,-.13,0);
      b.box(.44,.925,-.22,.25,.025,.14,0xe3c594,0,-.13,0);break;
    case 'vent':
      b.box(0,.17,0,1.12,.34,.94,stone);b.box(0,.56,0,1.02,.44,.84,green);
      b.box(0,.82,0,1.17,.08,.98,lightOak);
      for(const x of [-.48,.48])b.box(x,1.14,-.05,.08,.58,.69,endgrain);
      b.box(0,1.16,-.38,.98,.6,.10,stain[1]);b.box(0,.885,-.03,.86,.028,.62,0x9a9c83);
      for(let i=0;i<3;i++)b.box(0,.99+i*.11,-.299,.69,.027,.02,0x384f47);
      b.cyl(0,1.58,-.07,.27,.72,.38,0xa86e50,4,'metal');b.cyl(0,1.98,-.07,.19,.19,.52,0xaa7958,12,'metal');
      b.cyl(0,2.26,-.07,.29,.25,.08,brass,12,'metal');b.cyl(0,2.34,-.07,.07,.33,.13,0x7d5948,12,'metal');break;
    case 'sink':
      b.box(0,.38,0,.94,.67,.67,green);for(const x of [-.23,.23])b.box(x,.39,.346,.42,.52,.026,stain[2]);
      basin(b);break;
    case 'safety':
      b.cyl(0,.07,0,.30,.34,.14,stone);b.cyl(0,.48,0,.058,.067,.75,green,12,'metal');
      b.cyl(0,.86,0,.31,.14,.16,0xdfd7ae,16);b.cyl(0,.945,0,.26,.26,.018,0x7a9b87,16);
      for(const x of [-.12,.12]){b.cyl(x,1,0,.024,.027,.13,brass,10);b.spindle(x,1.07,0,.05,.036,.05,green,1);}
      b.box(0,1.06,-.23,.055,.61,.044,green);b.box(0,1.33,-.23,.39,.26,.046,0x48785c);
      b.box(0,1.33,-.2,.17,.045,.008,pale);b.box(0,1.33,-.2,.05,.16,.008,pale);break;
    case 'waste':
      b.box(0,.10,0,1.09,.16,.8,endgrain);b.box(0,.18,0,1.1,.05,.82,brass);
      for(let i=0;i<2;i++){
        const x=(i-.5)*.47, c=i?0x7c715f:0x647c74;
        b.cyl(x,.46,0,.18,.20,.52,c,12);b.cyl(x,.728,0,.205,.21,.06,shadow,12);
        b.cyl(x+.055,.767,0,.053,.053,.035,brass,8);b.box(x,.49,.187,.15,.119,.013,0xe0ca96);
      }break;
    case 'cabinet':
    case 'shelf':
      b.box(0,.10,0,1.17,.18,.73,endgrain);b.box(0,.76,-.30,1.1,1.35,.09,green);
      for(const x of [-.51,.51])b.box(x,.75,0,.09,1.36,.61,green);
      for(let n=0;n<3;n++)b.box(0,.22+n*.55,0,1.17,.071,.69,n===2?lightOak:oak);
      if(kind==='shelf'){
        for(let n=0;n<2;n++)for(let i=0;i<5;i++){
          let c=[0x8a6251,0x627668,0x826c52,0xbca57b][(i+n)%4],x=-.37+i*.15;
          b.box(x,.44+n*.55,.02,.111,.38-i%2*.055,.31,c,0,0,.04*(i%3-1));
          b.box(x,.36+n*.55,.183,.091,.019,.008,brass);
        }
      } else {
        for(let i=0;i<4;i++)stopperBottle(b,-.35+.22*i,.8,0,.82,0xb6d8cf);
        for(const x of [-.242,.242]){b.box(x,.51,.286,.45,.50,.048,stain[2]);b.cyl(x,.59,.32,.023,.025,.056,brass);}
      }break;
    case 'balance':
      table(b);b.box(0,.908,0,.68,.071,.36,endgrain);b.cyl(0,1.14,0,.033,.050,.45,brass,12,'metal');
      b.beam([-.33,1.36,0],[.34,1.37,0],.045,.05,brass,false,'metal');
      for(const x of [-.30,.30]){
        for(const z of [-.13,.13])b.beam([x,1.34,0],[x,1.05,z],.012,.012,shadow,true);
        b.cyl(x,1.04,0,.157,.095,.05,brass,14,'metal');
      }break;
    case 'garden':
    case 'glasshouse':
      b.box(0,.14,0,1.34,.23,1.08,oak);b.box(0,.27,0,1.23,.05,.97,0x675643);
      herb(b,-.26,.29,-.09,.76,54);herb(b,.24,.29,.06,.8,372);
      if(kind==='glasshouse') {
        for(const x of [-.64,.64])for(const z of [-.50,.50])b.box(x,.49,z,.045,.64,.045,green);
        for(const x of [-.65,.65,0])for(const z of [-.50,.50])b.beam([x,.80,z],[x,1.11,0],.044,.05,green);
        for(const z of [-1,1])b.face([[-.62,.81,z*.49],[.62,.81,z*.49],[.62,1.1,0],[-.62,1.1,0]],0xb1e3dd,'glass');
      }break;
  }
}
function botanicalPlate(b) {
  b.box(0,1.12,.086,.56,.63,.044,endgrain);
  b.box(0,1.12,.112,.50,.56,.014,0xe4d7af);
  const stem=[[-.12,.94,.123],[.01,1.09,.123],[.08,1.20,.123],[.14,1.31,.123]];
  for(let i=1;i<stem.length;i++)b.beam(stem[i-1],stem[i],.012,.010,0x667459);
  for(let i=0;i<5;i++){
    const x=-.085+i*.044,y=.99+i*.056,side=i%2?1:-1;
    b.spindle(x+side*.035,y,.126,.036,.033,.006,i<3?0x7a8a61:0x8c7392,0);
  }
  b.box(.05,.886,.126,.205,.009,.008,0xa58964);
}
function wall(b,edge,isFront,roof,closed){
  const d=CELL,w=.13,h=isFront&&!closed?.36:1.69;
  if(edge.kind==='door'){
    for(const x of [-d*.42,d*.42])b.box(x,h*.50,0,.14,h,.16,oak);
    if(h>1)b.box(0,h+.02,0,d,.15,.17,endgrain);
    b.box(0,.035,0,d*.86,.07,.26,lightOak);return;
  }
  b.box(0,.16,0,d,.32,w+.06,0xa3a28d);
  if(edge.kind==='window'&&h>1){
    b.box(0,.52,0,d,.41,w,pale);b.box(0,1.54,0,d,.23,w,pale);
    for(const x of [-.69,.69])b.box(x,1.075,0,.29,.71,w,pale);
    b.box(0,1.075,0,.99,.65,.035,0x92b6ae);
    b.box(0,.745,.04,1.13,.067,.24,lightOak);b.box(0,1.424,0,1.09,.065,.16,endgrain);
    for(const x of [-.50,0,.50])b.box(x,1.08,.052,.039,.66,.045,green);
    b.box(0,1.08,.056,1.02,.036,.048,green);
  }else if(h>.32)b.box(0,(h+.31)/2,0,d,h-.31,w,pale);
  b.box(-d*.48,h/2,0,.084,h,.17,oak);b.box(0,h,0,d,.089,.20,endgrain);
  if(h>1){
    if(edge.kind==='wall' && edge.id==='rear-2') botanicalPlate(b);
    if(edge.kind==='wall' && edge.id==='rear-4'){
      b.box(0,.88,.127,.99,.055,.23,oak);
      for(const x of [-.32,.3])b.beam([x,.72,.075],[x,.85,.21],.049,.039,endgrain);
      for(let j=0;j<3;j++)stopperBottle(b,-.27+j*.25,.908,.14,.68,0xb0d5c6);
    }
    if(edge.kind==='wall'&&edge.id==='gable-0'){
      for(const x of [-.39,.39])b.beam([0,1.29,.089],[x,1.61,.089],.064,.04,lightOak);
    }
    const colors={slate:0x617c8b,clay:0xaf7259,copper:0x5e8a79};
    for(let i=0;i<5;i++)b.box((i-2)*d/5,h+.075,-.036,d/5-.01,.083,.32,mix(colors[roof],0xc2b597,(i%3)*.09),.12);
  }
}
// Soft painted contact on the garden and the floor also survives the low-power renderer.
function contact(b,x,y,z,rx,rz,angle=0){
  const c=Math.cos(angle),s=Math.sin(angle),color=0x37564d;
  const points=Array.from({length:18},(_,i)=>{
    const t=-Math.PI*2*i/18,dx=rx*Math.cos(t),dz=rz*Math.sin(t);
    return [x+c*dx-s*dz,y,z+s*dx+c*dz];
  });
  b.face(points,color,'shade');
}
// The workshop stands on the garden terrace. Keep the approach and border planting
// outside the selectable grid so the same parcel reads in plan and cutaway.
function gardenApproach(b,w,d) {
  const end=d-CELL*.5,gate=LAB_ENTRY.x*CELL;
  const paving=[0xc4bea8,0xd5cfb7,0xcac5ad,0xdcd4bc];
  const course=1.12, count=Math.ceil((w+44)/course);
  for(let row=0;row<3;row++){
    const z=end+1.00+row*.48;
    for(let i=0;i<count;i++){
      const x=-22+(i+(row%2)*.45)*course;
      const bend=Math.max(0,x-w)*.16+Math.max(0,-x-1)*.19;
      b.box(x,-.072,z+bend,course-.016,.052,.48,paving[(i*3+row)%4],0,x>w?-.16:x< -1?.18:0);
    }
  }
  // The short steps meet the original workshop threshold.
  for(let i=0;i<2;i++)b.box(gate,-.026-i*.018,end+.37+i*.23,1.18,.09,.27,paving[i+1]);
  const r=rng(8311);
  // First Ferry's cypress silhouettes mark the path beyond the property.
  // Colored leaf groups reuse the opaque batch. The trees sit clear of every grid cell.
  contact(b,-3.63,-.108,end+.24,1.4,.43,.24);
  contact(b,w+4.04,-.108,d*.23+.1,1.48,.44,.23);
  contact(b,w+1.47,-.108,-3.24,1.55,.81,.27);
  tree(b,-4.2,end+.11,.88,'cypress',29);
  tree(b,w+3.5,d*.23,.85,'cypress',703);
  tree(b,w+.9,-3.5,.74,'olive',3305);
  for(const [x,z,n] of [[-2.2,d*.65,6],[-2.5,d*.18,3],[w+.9,d*.17,5],[w+1.3,end-.73,4]]){
    for(let i=0;i<n;i++){
      const a=r()*Math.PI*2,radius=.9*r(),tall=.18+r()*.3;
      b.spindle(x+Math.cos(a)*radius,-.10+tall*.45,z+Math.sin(a)*radius,.28+r()*.24,tall,.33+r()*.3,[0x689875,0x628f72,0x80a67c][i%3],1);
    }
    if(n>4)herb(b,x+.25,-.08,z+.36,.84,n);
  }
}
function terrain(b,lab) {
  const w=lab.width*CELL,d=lab.height*CELL,r=rng(31419);
  const cx=(w-CELL)*.5,cz=(d-CELL)*.5;
  b.box(cx,-.165,cz,90,.1,90,0x98b398);
  gardenApproach(b,w,d);
  b.box(cx,-.13,cz,w+.46,.18,d+.46,0xb0a991);
  b.box(cx,-.042,cz,w+.42,.13,d+.42,0xa7b99a);
  for(let i=0;i<55;i++){
    const x=r()*w-CELL*.5,z=r()*d-CELL*.5;
    if(lab.floors.some(t=>Math.abs(t.x*CELL-x)<CELL*.54&&Math.abs(t.y*CELL-z)<CELL*.54))continue;
    const h=.04+r()*.07;
    for(let j=0;j<3;j++)b.spindle(x+j*.05,h*.63,z+r()*.05,.032,h,.019,0x839b70,0);
  }
  // Sandstone courses soften the exposed edges of the small parcel.
  for(let i=0;i<lab.width*2;i++)b.box(-CELL*.24+i*CELL/2,-.056,d-CELL/2+.22,CELL*.48,.135,.10,[0xa6a28e,0xb1a996,0x9b9984][i%3]);
  for(let i=0;i<lab.height*2;i++)b.box(w-CELL/2+.22,-.056,-CELL*.24+i*CELL/2,.10,.135,CELL*.48,i%2?0xa39e8a:0xb3ac97);
}
function coverWorkshop(b,lab) {
  const roofColor={slate:0x617889,clay:0xae6d54,copper:0x6d927f}[lab.roof];
  const indoor=new Set(lab.floors.filter(t=>t.kind!=='path').map(t=>t.x+','+t.y));
  const covered=new Set(),free=(x,y)=>indoor.has(x+','+y)&&!covered.has(x+','+y);
  for(let y=0;y<lab.height;y++){
    for(let x=0;x<lab.width;x++){
      if(!free(x,y))continue;
      const first=x;
      while(x+1<lab.width&&free(x+1,y))x++;
      let rear=y;
      while(rear+1<lab.height && Array.from({length:x-first+1},(_,i)=>free(first+i,rear+1)).every(Boolean))rear++;
      for(let z=y;z<=rear;z++)for(let c=first;c<=x;c++)covered.add(c+','+z);
      const z0=(y-.5)*CELL-.05,z1=(rear+.5)*CELL+.05,tiles=(rear-y+1)*4;
      const left=(first-.5)*CELL-.10,right=(x+.5)*CELL+.10,ridge=(left+right)/2,peak=1.88+Math.min(1.33,(right-left)*.18);
      const h=t=>1.88+(peak-1.88)*(1-Math.abs(t-ridge)/(ridge-left));
      for(const sign of [-1,1]){
        const run=ridge-left,rows=Math.max(2,Math.round(run/.40));
        for(let i=0;i<rows;i++){
          const a=ridge+sign*i*run/rows,c=ridge+sign*(i+1)*run/rows;
          for(let j=0;j<tiles;j++){
            const za=z0+j*(z1-z0)/tiles,zb=z0+(j+1)*(z1-z0)/tiles-.012;
            const corners=[[a,h(a),za],[a,h(a),zb],[c,h(c)+.032,zb],[c,h(c)+.032,za]];
            if(sign===-1)corners.reverse();
            b.face(corners,mix(roofColor,lightOak,((i+y+j)%4)*.052));
          }
        }
        for(const [z,neighbor] of [[z0,y-1],[z1,rear+1]]){
          if(indoor.has(first+','+neighbor)&&indoor.has(x+','+neighbor))continue;
          const out=sign<0?left:right;
          b.face([[out,1.82,z],[ridge,1.82,z],[ridge,peak-.025,z],[out,1.86,z]],pale);
          b.beam([out,1.88,z],[ridge,peak,z],.078,.085,endgrain);
        }
      }
      b.beam([ridge,peak+.033,z0],[ridge,peak+.033,z1],.116,.132,roofColor,true);
    }
  }
}
export function bakeLab(scene, materials, lab, angle, closed=false) {
  const b=new Atelier({...materials,crown:materials.matte,leaf:materials.matte});
  terrain(b,lab);
  for(const p of lab.floors){
    const x=p.x*CELL,z=p.y*CELL;
    b.box(x,.021,z,CELL-.009,.13,CELL-.009,p.kind==='timber'?endgrain:0xaba894);
    if(p.kind==='timber'){
      for(let n=0;n<4;n++){
        let c=tint[(p.x*3+p.y*7+n*3)%tint.length];
        b.box(x,.105,z+(n-1.5)*CELL*.25,CELL-.021,.056,CELL*.25-.011,c);
        b.box(x+((n+p.x)%3-1)*.37,.136,z+(n-1.5)*CELL*.25,.009,.004,CELL*.25-.026,endgrain);
      }
    } else {
      for(let j=0;j<4;j++)b.box(x+((j%2)-.5)*CELL/2,.095,z+(Math.floor(j/2)-.5)*CELL/2,CELL*.5-.03,.052,CELL*.5-.03,
        mix(p.kind==='path'?0xc2b699:0xb7b9a6,0xe1d4b5,((j+p.x)%3)*.10));
    }
  }
  if(closed)coverWorkshop(b,lab);
  for(const e of lab.edges){
    const rotation=e.rotation*Math.PI/2,dx=Math.sin(rotation),dz=-Math.cos(rotation);
    const near=dx*Math.sin(angle)+dz*Math.cos(angle)>.28;
    b.frameAt((e.x+dx*.5)*CELL,.12,(e.y+dz*.5)*CELL,-rotation,()=>wall(b,e,near,lab.roof,closed));
  }
  for(const p of lab.objects){
    contact(b,p.x*CELL+.11,.143,p.y*CELL+.04,.65,.43,.16);
  }
  for(const p of lab.objects)b.frameAt(p.x*CELL,.13,p.y*CELL,p.rotation*Math.PI/2,()=>fixture(b,p.kind));
  const entryX=LAB_ENTRY.x*CELL,entryZ=(LAB_ENTRY.y+.63)*CELL;
  if(!lab.floors.some(p=>p.x===LAB_ENTRY.x&&p.y===LAB_ENTRY.y+1))b.box(entryX,.068,entryZ,1.04,.074,.30,stone);
  if(!lab.floors.some(p=>p.x===0&&p.y===4)){
    pot(b,-.26,4*CELL,.018,1.05,0xb57d60);herb(b,-.26,.43,4*CELL,.8,13);
  }
  return b.bake(scene);
}

export function bakeLabPreview(scene,materials,kind,x,y,rotation,roof){
  const b=new Atelier(materials);
  if(kind==='wall'||kind==='door'||kind==='window'){
    const a=rotation*Math.PI/2;
    b.frameAt((x+Math.sin(a)*.5)*CELL,.14,(y-Math.cos(a)*.5)*CELL,-a,()=>wall(b,{kind},false,roof,false));
  }else if(kind==='foundation'||kind==='path'){
    b.box(x*CELL,.12,y*CELL,CELL-.03,.16,CELL-.03,0xffffff);
  }else b.frameAt(x*CELL,.16,y*CELL,rotation*Math.PI/2,()=>fixture(b,kind));
  return b.bake(scene,false);
}
