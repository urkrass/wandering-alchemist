import * as T from 'three';
import {rng,mix} from './atelier.js';
import {gatePosts,streetLamps,shopBoards} from '../../shared/terrain.js';
import {bridges,ferryLanding,shopFloor} from '../../shared/ground.js';
import {colors} from './architecture.js';
import {fountainCenter} from './fountain.js';
const {stone,timber,litWood,brass}=colors;
const copper=0xc37554,darkMetal=0x376772;
const upright=new T.Quaternion();
const vesselProfiles=new Map();

function turned(b,profile,x,y,z,scale,color,kind='matte',sides=16){
  const key=profile.join(',')+':'+sides;
  if(!vesselProfiles.has(key)){
    vesselProfiles.set(key,new T.LatheGeometry(profile.map(([radius,height])=>new T.Vector2(radius,height)),sides));
  }
  b.geometry(vesselProfiles.get(key),x,y,z,scale,scale,scale,upright,color,kind);
}

function tube(b,points,radius,color,kind='metal'){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const mesh=new T.TubeGeometry(path,Math.max(10,points.length*3),radius,8);
  b.geometry(mesh,0,0,0,1,1,1,upright,color,kind);
  mesh.dispose();
}

const crock=[[0,0],[.145,0],[.178,.035],[.207,.11],[.254,.34],[.266,.405],[.281,.415],[.294,.448],[.282,.477],[.246,.475],[.226,.438],[.215,.35],[.16,.115],[0,.10]];
const sampleFlask=[[0,0],[.068,0],[.087,.016],[.106,.049],[.113,.189],[.108,.238],[.096,.265],[.060,.285],[.045,.316],[.045,.366],[.055,.377],[.051,.394],[0,.394]];
export function pot(b,x,z,y,s,col=0xb27356){
  turned(b,crock,x,y,z,s,col);
  b.cyl(x,y+.382*s,z,.266*s,.262*s,.024*s,mix(col,0xf1d49a,.36),16);
  b.cyl(x,y+.120*s,z,.150*s,.150*s,.022*s,0x5d4938,16);
}
export function bottle(b,x,y,z,s,col){
  turned(b,sampleFlask,x,y,z,s,col,'metal',12);
  b.cyl(x,y+.411*s,z,.038*s,.043*s,.037*s,0xb78f5e,9);
  b.box(x,y+.154*s,z+.105*s,.133*s,.094*s,.011*s,0xf2dcb1);
  b.box(x,y+.153*s,z+.113*s,.088*s,.015*s,.008*s,mix(col,0x4b473b,.24));
}
function plankTable(b,x,z,w,d,h){
  for(const sx of [-1,1])for(const sz of [-1,1])b.box(x+sx*(w*.5-.12),h*.5,z+sz*(d*.5-.1),.13,h,.13,timber);
  for(let i=0;i<5;i++) b.box(x,h,z+(i-2)*d/5,w,.115,d/5-.012,mix(litWood,0xb88c61,(i%3)*.138));
  b.box(x,h-.17,z+d/2-.09,w-.1,.16,.11,timber);
}
export function awning(b,x,y,z,w,d,cols,rot=0){
  b.frameAt(x,y,z,rot,()=>{
    for(const side of [-1,1]){
      b.beam([side*w*.5,-y,0],[side*w*.5,.08,0],.085,.09,timber,true);
      b.beam([side*w*.5,-y,-d],[side*w*.5,.48,-d],.085,.09,timber,true);
      b.spindle(side*w*.5,.16,0,.088,.113,.088,brass,0,'metal');
    }
    const segments=12,n=Math.ceil(w/.39);
    for(let j=0;j<n;j++){
      const x0=-w*.5+j*w/n,x1=x0+w/n,c=cols[j%cols.length];
      function yy(u){return u*.46-Math.sin(u*Math.PI)*.19;}
      for(let k=0;k<segments;k++){
        const a=k/segments,b1=(k+1)/segments;
        b.face([[x0,yy(a),-d*a],[x1,yy(a),-d*a],[x1,yy(b1),-d*b1],[x0,yy(b1),-d*b1]],mix(c,0x67584d,Math.sin(a*Math.PI)*.071));
      }
      b.face([[x0,0,0],[x0+.025,-.18,.028],[x0+(x1-x0)*.5,-.254,.045],[x1-.025,-.18,.026],[x1,0,0]],c);
    }
    b.beam([-w*.5,.025,0],[w*.5,.025,0],.074,.07,timber,true);
  });
}

function alembic(b,x,y,z){
  const boiler=[[0,0],[.24,0],[.31,.035],[.367,.11],[.401,.21],[.40,.33],[.364,.43],[.315,.48],[.237,.51],[.171,.565],[.118,.66],[.082,.742],[.078,.80],[0,.80]];
  b.frameAt(x,y,z,0,()=>{
    b.cyl(0,.036,0,.303,.318,.072,0x755246,17,'metal');
    turned(b,boiler,0,.037,0,1,copper,'metal',26);
    b.cyl(0,.39,0,.40,.405,.035,0x965337,26,'metal');
    b.cyl(0,.50,0,.323,.339,.022,0xe2a171,24,'metal');
    b.cyl(0,.833,0,.102,.092,.063,brass,12,'metal');
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4;
      b.spindle(.401*Math.cos(angle),.392,.401*Math.sin(angle),.023,.023,.023,0xe7ae72,0,'metal');
    }
    tube(b,[[0,.864,0],[.026,.951,0],[.128,.983,0],[.24,.948,0],[.398,.839,.002],[.515,.759,.007]],.041,0xcc8c5b);
    const coil=[];
    for(let i=0;i<=18;i++){
      const angle=i*.66;
      coil.push([.661-.156*Math.cos(angle),.759-i*.018,.007+.106*Math.sin(angle)]);
    }
    tube(b,coil,.026,brass);
    tube(b,[coil.at(-1),[.626,.372,.021],[.653,.329,.020],[.667,.302,.024]],.023,0xb77947);
  });
}

function airBellows(b,x,y,z){
  b.frameAt(x,y,z,-.32,()=>{
    b.box(0,.015,0,.92,.072,.51,0x785344);
    for(let i=0;i<5;i++){
      const w=.852-i*.017,h=.066+i*.041;
      b.box(.017*i,h,0,w,.041,.463-i*.020,i%2===0?0x754140:0xa56951,0,0,.052);
    }
    b.box(.037,.251,0,.843,.067,.421,0xb48a60,0,0,.135);
    for(const side of [-1,1])b.box(.033,.29,side*.122,.745,.025,.046,0x765046,0,0,.135);
    tube(b,[[.42,.137,0],[.57,.136,0],[.671,.116,0],[.745,.109,0]],.043,brass);
    tube(b,[[-.28,.304,0],[-.46,.335,0],[-.64,.343,.004],[-.686,.326,.008]],.036,0x8e6950,'matte');
    b.box(-.61,.36,.006,.22,.051,.22,0xb18d61);
    for(let i=0;i<3;i++)b.box(-.675+i*.064,.389,.006,.018,.015,.166,0x815846);
  });
}

function blendingBench(b,r){
  plankTable(b,.8,1.18,2.10,.77,.87);
  b.box(.80,.841,1.588,1.93,.159,.089,0x3e6863);
  b.box(.80,.847,1.638,1.38,.014,.017,0x73a19a);
  alembic(b,.81,.932,1.20);
  bottle(b,1.49,.931,1.17,1.15,0x647d69);
  b.box(1.33,.940,1.445,.57,.031,.205,0x6d5747);
  for(let i=0;i<4;i++){
    bottle(b,.04+i*.18,.932,1.43,.60+r()*.20,[0xb38e55,0x68877e,0x8e6759][i%3]);
    b.box(.14+i*.081,.947,1.1,.052,.012,.253,0xebd7ac,0,(-1+i)*.17);
  }
}
function airTreadle(b){
  plankTable(b,-1.63,1.46,1.57,.75,.65);
  airBellows(b,-1.65,.71,1.45);
}
export function workshopInteraction(b,id){
  b.frameAt(-9.32,0,-.05,.07,()=>{
    if(id==='still'){
      const r=rng(715);
      for(let i=0;i<13;i++)r(); // Match the stone threshold draws in workshop().
      blendingBench(b,r);
    }
    else airTreadle(b);
  });
}

export function workshop(b){
  const r=rng(715);b.frameAt(-9.32,0,-.05,.07,()=>{
    // Stone threshold, exterior service bench, shelves of retired formulae.
    for(let i=0;i<13;i++)b.box(-2.97+i*.49,.027,1.28,.467,.055,2.3,mix(stone,0xe0c59c,r()*.26));
    awning(b,.12,2.55,2.02,5.83,1.88,[0x467f80,0xece8d7,0xece8d7]);
    blendingBench(b,r);
    airTreadle(b);
    for(let j=0;j<2;j++){
      b.box(.06,1.28+j*.5,.08,2.92,.095,.29,timber);
      for(let i=0;i<7;i++)bottle(b,-1.20+i*.38,1.33+j*.5,.08,.61+r()*.51,[0x687b66,0x9d7658,0x586f72][i%3]);
    }
    pot(b,-3.11,.55,0,1.38);pot(b,2.96,.56,0,1.15,0xb68a64);
  });
}
export function fountain(b,{staticJets=false}={}){
  const {x,z}=fountainCenter;
  b.cyl(x,.09,z,1.08,1.19,.18,0xb1bfb5,13);b.cyl(x,.30,z,1.01,.95,.32,0xd1d6ca,13);
  b.cyl(x,.47,z,1.10,1.0,.1,0xe6e8d7,13);b.cyl(x,.526,z,.944,.944,.009,0x2d989f,13,'metal');
  b.cyl(x,.69,z,.265,.39,.37,stone,10);b.cyl(x,.98,z,.17,.27,.25,0xb8c6bd,10);
  b.cyl(x,1.17,z,.50,.18,.16,stone,12);b.cyl(x,1.27,z,.47,.49,.064,0xe3e3d3,12);
  b.cyl(x,1.31,z,.39,.40,.011,0x4ab0b1,12,'metal');b.spindle(x,1.48,z,.135,.23,.135,0xdea45e,1,'metal');
  if(staticJets)for(let i=0;i<4;i++){const a=i*Math.PI/2,ca=Math.cos(a),sa=Math.sin(a);for(let j=0;j<7;j++){let t=j/7,n=(j+1)/7;
    const pt=f=>[x+ca*(.39+.31*f),1.28+.21*f-.92*f*f,z+sa*(.39+.31*f)];
    b.beam(pt(t),pt(n),.025,.026,0xb7e3de,true,'metal');
  }}
}
function wagonWheel(b,x,y,z,rad,rot=0){
  b.frameAt(x,y,z,rot,()=>{
    const circle=(angle,distance=rad,depth=0)=>[Math.cos(angle)*distance,Math.sin(angle)*distance,depth];
    for(let i=0;i<18;i++){
      const angle=i*Math.PI/9,end=(i+1)*Math.PI/9;
      b.beam(circle(angle),circle(end),.085,.103,0x534c42);
      b.beam(circle(angle,rad-.042,.052),circle(end,rad-.042,.052),.037,.035,0xa6835b);
    }
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4;
      b.beam(circle(angle,.076),circle(angle,rad-.052),.050,.071,0xab855e);
      const [x,y]=circle(angle,rad-.036);
      b.spindle(x,y,.074,.021,.021,.019,0xc3a275,0,'metal');
    }
    b.beam([0,0,-.092],[0,0,.081],.185,.185,0x644b38,true);
    b.beam([0,0,.073],[0,0,.108],.131,.131,brass,true,'metal');
    b.spindle(0,0,.121,.037,.037,.020,0xd2aa6f,0,'metal');
  });
}
function crate(b,x,y,z,w,d,h,r){
  b.box(x,y+.05,z,w,.10,d,litWood);
  for(const side of [-1,1]){
    for(let k=0;k<3;k++){
      b.box(x,y+.11+k*h/3,z+side*d*.5,w,.095,.065,mix(litWood,0xc69c69,r()*.49));
      b.box(x+side*w*.5,y+.11+k*h/3,z,.066,.095,d,mix(litWood,0xc69c69,r()*.49));
    }
    for(let s of [-1,1])b.box(x+side*w*.5,y+h*.5,z+s*d*.5,.08,h+.04,.081,timber);
  }
}

function sluiceWheel(b,x,y,z){
  b.frameAt(x,y,z,0,()=>{
    const radius=.55;
    const rim=(a,r=radius)=>[r*Math.cos(a),r*Math.sin(a),0];
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12,end=(i+1)*Math.PI/12;
      b.beam(rim(a),rim(end),.09,.101,0x577068,true,'metal');
      const [x1,y1]=rim(a,radius-.024),[x2,y2]=rim(end,radius-.024);
      b.beam([x1,y1,.049],[x2,y2,.049],.027,.027,0xab9570,true,'metal');
    }
    for(let i=0;i<6;i++){
      const angle=(i+.4)*Math.PI/3;
      tube(b,[rim(angle+.17,.090),rim(angle+.13,.184),rim(angle+.08,.319),rim(angle,.51)],.037,0x708479);
    }
    b.beam([0,0,-.14],[0,0,.105],.248,.248,0x53635a,true,'metal');
    b.beam([0,0,.094],[0,0,.143],.168,.168,0xc39a64,true,'metal');
    b.beam([0,0,.141],[0,0,.161],.084,.084,0x59766a,true,'metal');
    const [x,y]=rim(.62);
    tube(b,[[x,y,-.037],[x,y,.058],[x+.034,y+.021,.14],[x+.039,y+.027,.31]],.053,0x956644,'matte');
    b.spindle(x+.039,y+.027,.31,.061,.064,.061,0xd2a579,1);
  });
}

function ferryChest(b,x,y,z){
  const width=1.02,depth=.62;
  const crown=t=>.50+.145*Math.sqrt(Math.max(0,1-t*t));
  b.frameAt(x,y,z,.13,()=>{
    for(const side of [-1,1])b.box(side*.347,.038,0,.176,.076,.59,0x484f44);
    b.box(0,.253,0,width,.452,depth,0x5d7767);
    for(let j=0;j<7;j++){
      const x=(j-3)*.143;
      b.box(x,.254,depth/2+.008,.133,.398,.026,j%2===0?0x78a18a:0x729481);
    }
    for(let j=0;j<4;j++)for(const side of [-1,1]){
      b.box(side*(width/2+.008),.254,(j-1.5)*.149,.026,.391,.139,j%2===0?0x628270:0x6d917a);
    }
    b.box(0,.087,0,width+.055,.073,depth+.047,0x526051);
    b.box(0,.475,0,width+.077,.071,depth+.071,0xa57e52);
    const endShape=Array.from({length:9},(_,i)=>{
      const t=(i-4)/4;
      return [crown(t),t*depth/2];
    });
    for(const side of [-1,1]){
      b.face([[side*.515,.475,-.31],...endShape.map(([height,z])=>[side*.515,height,z]),[side*.515,.475,.31]],0xb9966e);
    }
    for(let i=0;i<8;i++){
      const a=(i-4)/4,next=(i-3)/4;
      b.beam([0,crown(a),a*depth/2],[0,crown(next),next*depth/2],width+.067,.053,i%2===0?0xb88d56:0xc49e67);
      for(const side of [-1,1]){
        b.beam([side*.393,crown(a)+.029,a*depth/2],[side*.393,crown(next)+.029,next*depth/2],.084,.038,0x505c51);
      }
    }
    for(const side of [-1,1]){
      b.box(side*.393,.32,.345,.083,.293,.041,0x505c51);
      b.spindle(side*.394,.401,.372,.026,.026,.019,0xc7a275,0,'metal');
      b.spindle(side*.394,.239,.371,.026,.026,.019,0xc7a275,0,'metal');
    }
    b.box(0,.418,.350,.185,.221,.044,0x776144);
    b.box(0,.435,.378,.138,.170,.031,0xc79861);
    b.spindle(0,.451,.399,.024,.024,.010,0x544a37,0,'metal');
    b.box(0,.421,.403,.022,.064,.012,0x544a37);
  });
}
export function market(b){
  const r=rng(6684);
  b.frameAt(7.1,0,4.58,-.22,()=>{
    awning(b,0,2.1,.31,3.38,1.69,[0x4e7a88,0xefdfbd,0x678f97]);
    for(const side of [-1,1]){
      const x=side*.99;
      b.beam([x,.43,-.396],[x,.43,.40],.13,.13,0x615246,true,'metal');
      wagonWheel(b,x,.46,.38,.43);
      b.beam([x,.58,-.62],[x,.80,-1.10],.092,.080,litWood,true);
      b.spindle(x,.799,-1.09,.072,.066,.067,0x755243,1);
    }
    plankTable(b,0,-.2,3.04,.85,.86);
    b.box(0,.68,.215,2.99,.345,.128,0x427379);
    b.box(0,.800,.287,2.99,.065,.041,0x89a399);
    b.box(0,.536,.292,2.96,.070,.041,0x5e6560);
    for(const x of [-1.43,1.43]){
      b.box(x,.689,.297,.110,.328,.039,0xb68d60);
      for(const y of [.578,.781])b.spindle(x,y,.329,.026,.026,.013,0xa77d54,0,'metal');
    }
    for(let k=0;k<3;k++){
      const cx=(k-1)*.93;
      crate(b,cx,.91,-.17,.87,.71,.20,r);
      for(let j=0;j<17;j++){
        const dx=(j%4-1.5)*.173+(r()-.5)*.037,dz=(Math.floor(j/4)-1.7)*.137;
        const fruit=mix(0xe18732,0xf6b85e,r()*.77);
        const x=cx+dx,z=-.18+dz,y=1.112+(j>13?.074:0)+r()*.028;
        b.spindle(x,y,z,.094,.091,.087,fruit,1);
        if(j%4===0){
          b.spindle(x,y+.089,z,.018,.012,.016,0x857249,0);
          b.face([[x,y+.087,z],[x+.054,y+.109,z+.020],[x+.106,y+.101,z-.019],[x+.057,y+.100,z-.039]],0x788b4f,'leaf');
        }
      }
    }
    crate(b,-1.99,.025,-.46,.78,.73,.53,r);crate(b,-1.88,.57,-.44,.69,.61,.45,r);
    pot(b,2.18,-.13,0,1.14,0xaa8068);
    // The braided rack dries orange slices above the display.
    for(let k=0;k<3;k++){
      const x=(k-1)*.71;
      b.beam([x,2.04,-.41],[x,1.42,-.41],.017,.019,litWood,true);
      for(let j=0;j<4;j++){
        const y=1.45+j*.129;
        b.spindle(x,y,-.41,.089,.084,.033,0xc77b35,1);
        b.spindle(x,y,-.383,.069,.064,.013,0xe4a85f,1);
      }
    }
  });
}

function lavenderStems(b,x,y,z,scale,seed){
  const r=rng(seed);
  for(let i=0;i<5;i++){
    const angle=i*2.4+r()*.5,spread=(.11+r()*.10)*scale,height=(.31+r()*.19)*scale;
    const dx=Math.cos(angle),dz=Math.sin(angle);
    const tip=[x+dx*spread,y+height,z+dz*spread];
    b.beam([x,y,z],tip,.020*scale,.026*scale,0x60795b,true,'leaf');
    for(let j=0;j<3;j++){
      const f=.26+j*.14,xx=x+dx*spread*f,yy=y+f*height,zz=z+dz*spread*f;
      const side=j%2===0?1:-1,wx=dz*scale*.075*side,wz=-dx*scale*.075*side;
      b.face([[xx,yy,zz],[xx+wx*.55,yy+.062*scale,zz+wz*.55],[xx+wx,yy+.098*scale,zz+wz],[xx+dx*.028,yy+.059*scale,zz+dz*.029]],j%2===0?0x88a478:0x708960,'leaf');
    }
    for(let j=0;j<4;j++){
      const f=1-j*.09,width=(.028+j*.004)*scale;
      b.spindle(x+dx*spread*f,y+f*height,z+dz*spread*f,width,.042*scale,width,mix(0x806797,0xc7a9d6,.72-j*.14),0,'leaf');
    }
  }
}

export function garden(b){
  const r=rng(252);
  b.frameAt(9.33,0,-8.39,-.19,()=>{
    for(let j=0;j<3;j++){
      const x=(j-1)*1.41,z=-.74;
      b.box(x,.09,z,1.1,.18,2.22,0x6f5744);
      for(const side of [-1,1]){
        b.box(x+side*.49,.20,z,.105,.25,2.23,0x8a7862);
        b.box(x+side*.49,.327,z,.135,.056,2.26,0xb3956f);
        for(const front of [-1,1])b.box(x+side*.44,.18,z+front*1.05,.143,.367,.162,0x6c705f);
      }
      for(const side of [-1,1])b.box(x,.22,z+side*1.08,1.08,.25,.12,litWood);
      for(let q=-1;q<2;q++)for(let k=-1;k<2;k++){
        const xx=x+q*.29+(r()-.5)*.10,zz=z+k*.58+(r()-.5)*.18;
        b.spindle(xx,.183,zz,.137,.069,.138,0x695742,0);
        lavenderStems(b,xx,.225,zz,.97+r()*.29,Math.floor(r()*10000));
      }
    }
    // Raised glass lid leaning open over a rear bed.
    for(let i=0;i<4;i++)b.beam([-2.02+i*1.34,.36,-1.89],[-2.02+i*1.34,1.35,-.91],.065,.06,darkMetal,true,'metal');
    for(const j of [0,.5,1])b.beam([-2.02,.36+.99*j,-1.89+.98*j],[2.00,.36+.99*j,-1.89+.98*j],.063,.06,darkMetal,true,'metal');
    for(let k=0;k<3;k++){
      const x=-1.92+k*1.34;
      b.face([[x,.46,-1.78],[x+.18,.46,-1.78],[x+.74,1.24,-1.0],[x+.56,1.24,-1.0]],0xa9b9a8,'metal');
    }
    for(let j=0;j<4;j++){
      const x=2.48+(j%2)*.46,z=-.13-Math.floor(j/2)*.49,size=.69+r()*.26;
      pot(b,x,z,0,size,j%2===0?0xa86f5c:0x66887b);
      lavenderStems(b,x,.42*size,z,.88,Math.floor(r()*10000));
    }
    for(let j=0;j<6;j++){
      const x=-2.32+j*.93;
      b.beam([x,0,-2.46],[x,.87,-2.46],.10,.10,litWood,true);
      if(j<5)b.beam([x,.66,-2.46],[x+.93,.66,-2.46],.075,.07,timber,true);
    }
  });
}

function wheelAssembly(b){
  sluiceWheel(b,-1.54,.99,.30);
  b.box(-1.54,.48,.19,.26,.70,.25,0x75604d);
  b.box(-1.54,.41,.323,.144,.535,.027,0x93927a);
  b.box(-1.54,.159,.20,.65,.16,.49,0x54635c);
  b.box(-1.54,.494,.22,.437,.093,.444,0xa29d7b);
  b.box(-1.54,.895,.177,.35,.345,.32,0x4a665d);
  b.beam([-1.54,.99,.28],[-1.54,.99,-1.02],.13,.14,0x777361,true,'metal');
  tube(b,[[-1.91,.26,.34],[-1.87,.47,.315],[-1.64,.69,.273],[-1.55,.93,.215]],.049,0x8e775a);
}
export function landingInteraction(b,id){
  b.frameAt(ferryLanding.x,0,ferryLanding.z,ferryLanding.r,()=>{
    if(id==='wheel')wheelAssembly(b);
    else ferryChest(b,1.96,.15,.10);
  });
}

export function sluice(b){
  b.frameAt(ferryLanding.x,0,ferryLanding.z,ferryLanding.r,()=>{
    for(let j=0;j<11;j++)b.box(-2.57+j*.50,.075,-.36,.472,.14,1.41,mix(litWood,0xac8a60,(j%4)*.12));
    for(const x of [-2.75,-1.28,.28,2.72]){
      b.beam([x,-.24,-1.00],[x,.99,-1.0],.13,.14,timber,true);
    }
    b.beam([-2.75,.81,-1],[2.72,.81,-1],.048,.046,0x958564,true);
    wheelAssembly(b);
    ferryChest(b,1.96,.15,.10);
    b.box(1.97,.68,-.55,.12,1.19,.13,timber);b.box(1.97,1.27,-.82,.13,.12,.69,timber);
  });
}

export function liftBasket(b){
  const r=rng(881);b.frameAt(0,0,0,0,()=>{
    b.cyl(0,.16,0,.37,.27,.33,0x9c7b54,12);
    for(let j=0;j<3;j++)b.cyl(0,.08+j*.10,0,.30+j*.032,.30+j*.032,.035,0x695c47,12);
    for(let j=0;j<7;j++)b.spindle((r()-.5)*.46,.33,(r()-.5)*.43,.095,.13,.10,0xada27c,0);
    for(let i of [-1,1])b.beam([i*.31,.32,0],[0,.73,0],.028,.03,timber,true);
    b.beam([0,.73,0],[0,2.35,0],.023,.024,litWood,true);
  });
}
export function ruralBridge(b,x,z,rot,span){
  const r=rng(Math.floor(972+x*27));b.frameAt(x,0,z,rot,()=>{
    for(let j=0,n=Math.ceil(span/.28);j<n;j++)
      b.box(0,.04,-span/2+(j+.5)*span/n,1.95,.10,span/n-.020,mix(litWood,0xa79977,r()*.63));
    for(let side of [-1,1]){
      for(let j=0;j<4;j++)b.box(side*.94,.34,-span*.47+j*span*.313,.12,.77,.13,timber);
      b.beam([side*.94,.64,-span*.47],[side*.94,.64,span*.47],.085,.077,litWood);
    }
  });
}
// Swags mark the village gate and the turn to the orange barrow. Each
// pennant folds around its centre seam and shares the foliage's breeze.
function marketDay(b){
  const dye=[0xb8493b,0xe5a13b,0x387675,0xffedc4,0xcb6a55,0x497e85];
  for(const [x,z] of gatePosts){
    b.cyl(x,.16,z,.16,.21,.32,stone,8);
    b.cyl(x,1.82,z,.062,.092,3.14,0x805439,10);
    for(const y of [.36,.49,2.88,3.27])b.cyl(x,y,z,.105,.11,.075,0x286065,10);
    b.cyl(x,3.39,z,.045,.164,.17,0x347570,8);
    b.spindle(x,3.51,z,.093,.111,.093,brass,1,'metal');
    // Hanging brass lantern on a short oak bracket.
    b.beam([x,2.5,z],[x,2.89,z+.34],.065,.066,timber);
    b.beam([x,2.88,z-.12],[x,2.88,z+.65],.08,.085,litWood);
    b.cyl(x,2.74,z+.52,.022,.022,.25,darkMetal,6);
    b.cyl(x,2.36,z+.52,.15,.12,.36,0xffd48a,6);
    b.cyl(x,2.61,z+.52,.043,.215,.15,0x356567,6);
    b.cyl(x,2.15,z+.52,.17,.078,.12,0x356567,6);
    for(const s of [-1,1])b.beam([x+s*.13,2.55,z+.58],[x+s*.11,2.2,z+.58],.023,.024,darkMetal);
  }
  function garland([ax,az],[bx,bz],endHeight,n){
    const at=t=>[ax+(bx-ax)*t,3.21+(endHeight-3.21)*t-.43*Math.sin(t*Math.PI),az+(bz-az)*t];
    for(let j=0;j<n;j++){
      const a=at(j/n),c=at((j+1)/n),m=at((j+.5)/n);
      b.beam(a,c,.029,.029,timber,true);
      if(j===0||j===n-1)continue;
      const left=at((j+.09)/n),right=at((j+.91)/n),dy=.44+.11*Math.sin(j*2.91);
      const point=[m[0]+.095,m[1]-dy,m[2]+.14+.055*Math.sin(j*.91)];
      m[2]+=.047;
      const shade=dye[(j+n)%dye.length];
      b.face([left,point,m],shade,'leaf');
      b.face([m,point,right],mix(shade,0xffefce,.12),'leaf');
    }
  }
  garland(gatePosts[0],gatePosts[1],3.21,10);
  garland(gatePosts[2],[10.33,3.63],3.63,14);
}

export function furnishings(b){
  marketDay(b);
  const r=rng(6452);
  const bench=(x,z,rot)=>b.frameAt(x,0,z,rot,()=>{
    for(let j=0;j<3;j++)b.box(0,.39,(j-1)*.14,1.42,.085,.12,mix(litWood,0xb2956c,j*.18));
    for(let dx of [-.57,.57]){b.box(dx,.19,0,.13,.40,.34,darkMetal);b.box(dx,.56,-.21,.07,.62,.065,darkMetal);}
    b.box(0,.78,-.22,1.47,.17,.07,litWood);
  });
  bench(2.50,-2.16,-1.12);bench(-4.94,1.26,.33);bench(10.98,-5.26,-1.25);
  // A folding sandwich board, copper lantern posts, a rope flight of laundry, and handcart.
  for(const [x,z,rotation] of shopBoards){
    b.frameAt(x,0,z,rotation,()=>{
      b.box(0,.54,0,.57,.96,.09,litWood,-.14);b.box(0,.58,.059,.45,.70,.033,0x505f54,-.14);
      b.box(0,.50,-.27,.48,.91,.065,litWood,.21);
      for(let i=0;i<3;i++)b.box(-.022,.69-i*.104,.103,.22+r()*.08,.017,.019,0xc5bda1,-.14);
    });
  }
  for(const [x,z] of streetLamps){
    b.cyl(x,.14,z,.15,.21,.28,stone,8);b.cyl(x,1.11,z,.054,.087,1.86,darkMetal,9,'metal');
    b.beam([x,2.04,z],[x+.31,2.22,z],.058,.05,darkMetal,true,'metal');
    b.beam([x+.31,2.22,z],[x+.43,2.05,z],.055,.05,darkMetal,true,'metal');
    b.cyl(x+.43,1.90,z,.13,.106,.26,0xf0c893,4,'metal');
    b.cyl(x+.43,2.066,z,.036,.184,.10,darkMetal,4,'metal');
    for(let dx of [-.077,.077])b.beam([x+.43+dx,1.76,z+.08],[x+.43+dx,2.04,z+.08],.016,.017,darkMetal);
  }
  b.frameAt(-7.68,0,8.7,-.8,()=>{
    wagonWheel(b,-.45,.39,0,.37,Math.PI/2);wagonWheel(b,.45,.39,0,.37,Math.PI/2);
    crate(b,0,.44,0,.79,1.16,.32,r);
    for(let j of [-1,1])b.beam([j*.33,.37,.38],[j*.34,.82,1.33],.069,.06,timber);
    pot(b,0,-.23,.52,.71);
  });
  // Bridge and riverside mooring.
  for(const {x,z,r,span} of bridges)ruralBridge(b,x,z,r,span);
}
export function interior(b){
  b.frameAt(shopFloor.x,0,shopFloor.z,shopFloor.r,()=>{
    const r=rng(9031);
    for(let j=0;j<7;j++)for(let i=0;i<12;i++)b.box(-3.12+i*.565,.023,-1.74+j*.55,.552,.054,.54,mix(0xb89779,0xe0c9a4,((i+j)%2)*.65));
    b.box(0,.74,-1.93,6.83,1.49,.15,0xc99c7d);b.box(-3.34,.60,0,.15,1.19,3.96,0xc99c7d);
    for(let j=0;j<3;j++){
      b.box(-.85,.56+j*.46,-1.69,3.88,.09,.34,timber);
      for(let i=0;i<10;i++)bottle(b,-2.53+i*.37,.61+j*.46,-1.67,.6+r()*.53,[0x658474,0x936d53,0x667779,0xb4935e][i%4]);
    }
    plankTable(b,1.94,-1.39,1.77,.69,.78);pot(b,2.55,-1.39,.85,.64);
    b.box(1.73,.86,-1.38,.54,.059,.39,0x765f4f,0,-.32);b.box(1.73,.899,-1.38,.50,.03,.355,0xe3cc9f,0,-.32);
    b.cyl(-2.67,.51,1.0,.305,.30,.08,litWood,11);
    for(let j=0;j<3;j++){let a=j*2.094;b.beam([-2.67+Math.sin(a)*.16,.49,1+Math.cos(a)*.16],[-2.67+Math.sin(a)*.23,.015,1+Math.cos(a)*.23],.079,.074,timber);}
  });
}
