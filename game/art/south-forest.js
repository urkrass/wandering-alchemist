import {Color} from 'three';
import {mix,rng} from './atelier.js';
import {tree,tufts} from './foliage.js';
import {woodlandTrees} from '../../shared/forest-footprint.js';

const tau = Math.PI*2;
const {sin,cos,hypot} = Math;

// The same tied field tag marks collectible plants and geological specimens.
export function specimenStake(b,x,z){
  b.frameAt(x,0,z,.52,()=>{
    b.box(0,.38,0,.068,.77,.065,0x956749,0,0,-.07);
    b.box(.014,.73,0,.39,.26,.068,0x955939,0,0,.05);
    b.box(.014,.73,.037,.34,.214,.018,0xffe8ae,0,0,.05);
    b.box(.014,.73,.05,.086,.086,.009,0x346755,0,0,Math.PI/4);
    for(const side of [-1,1])b.box(.014+side*.103,.73,.05,.032,.032,.009,0xb2814a,0,0,Math.PI/4);
    b.box(0,.53,0,.095,.081,.09,0xb43529);
    b.face([[.025,.563,.028],[.156,.52,.044],[.29,.546,.083],[.227,.447,.077],[.025,.5,.056]],0xe34c37,'leaf');
    b.face([[.034,.548,.048],[.16,.44,.09],[.163,.277,.09],[.093,.374,.09]],0xc63e27,'leaf');
  });
}

// Dirt trails form a loop from the paved road through the meadow to the oak.
const trails=[
  [[13.7,20.45],[14.6,22.55],[16.1,23.4],[18,23.52],[21,22.4],[22.65,20.3],[23,17.1],[22,14.2],[20.1,13.7],[18.1,12.2],[16.6,12.35]],
  [[18.1,12.2],[18.95,14.55],[18.25,17.95],[18.84,20.5],[18.15,23.43]]
];
function trailDistance(x,z){
  let dist=Infinity;
  for(const path of trails){
    for(let i=1;i<path.length;i++){
      const [ax,az]=path[i-1],dx=path[i][0]-ax,dz=path[i][1]-az;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
      dist=Math.min(dist,(x-ax-t*dx)**2+(z-az-t*dz)**2);
    }
  }
  return Math.sqrt(dist);
}

function undergrowth(b,r){
  // Low-contrast, irregular banks of colour painted directly onto one indexed
  // patch of ground. Keep the village paving visible at both trailheads.
  const soil=b.part('matte'),first=soil.p.length/3,steps=90;
  const tint=new Color(),green=new Color(0x8ab394),pine=new Color(0x58896b);
  const sun=new Color(0xc3cc71),loam=new Color(0xdcc596),deep=new Color(0x356b5c);
  const clamp=x=>Math.min(1,Math.max(x,0));
  for(let i=0;i<=steps;i++){
    for(let j=0;j<=steps;j++){
      const x=9+j*20/steps+(r()-.5)*.11,z=9+i*20/steps+(r()-.5)*.11;
      const t=trailDistance(x,z);
      const d=Math.min(x-9,27.8-x,z-9,27.8-z,Math.max(x-16.1,z-20.65));
      const mottling=.075*sin(x*1.2+z*.56)+.1*cos(x-z*1.76)+.04*sin(5*z+2*x);
      tint.copy(pine).lerp(sun,clamp(.5+.115*(z-20)+mottling)*.88);
      for(const [tx,tz,scale] of woodlandTrees){
        const shade=1-((x-tx)**2+(z-tz)**2)/(3*scale**2);
        if(shade>0)tint.lerp(deep,shade*.84);
      }
      tint.lerp(loam,clamp((.87-t+mottling*.64)*2.9)*(.78+r()*.17));
      tint.lerp(green,1-clamp(d*.46+sin(x+z)*.14));
      soil.p.push(x,.001,z);soil.n.push(0,1,0);soil.u.push(x,z);soil.c.push(tint.r,tint.g,tint.b);
      const k=first+i*(steps+1)+j;
      if(i&&j&&d>-.2)soil.i.push(k-steps-2,k-1,k,k-steps-2,k,k-steps-1);
    }
  }
  for(let i=0;i<960;i++){
    const x=10+r()*17.7,z=10+r()*17.8;
    if(x<16.5&&z<20.9)continue;
    const t=trailDistance(x,z);
    if(t<.61){
      if(i%3===0)b.spindle(x,.006,z,.05+r()*.11,.024,.05,i%2?0xccb691:0xe1d5ad,0,'matte',r()*tau);
      continue;
    }
    const shade=z<18.5+sin(x);
    if(shade&&r()<.26){
      b.spindle(x,.012,z,.076,.01,.036,i%2?0x9d8353:0xb8a055,0,'matte',r()*tau);
      b.sprig(x,.23,z,.53,r()*tau,.48,0x497763);
    }else{
      tufts(b,x,z,.36+r()*.6,r);
    }
    if(t>1.1&&r()<.086)b.spindle(x,.078,z,.32,.17,.28,shade?0x66926b:0x94b161,1,'crown',r()*tau);
  }
}

function oldOak(b,r){
  const wood=0x76533c,twig=0x89664d;
  for(let i=0;i<8;i++){
    const a=i*2.4;
    b.beam([0,.57,0],[cos(a)*(.65+r()*.5),.025,sin(a)*.81],.17,.21,wood,true);
  }
  b.cyl(0,.59,0,.32,.45,1.18,wood,9);
  b.beam([0,.95,0],[-.31,2.45,-.14],.62,.55,twig,true);
  b.beam([-.31,2.33,-.14],[-.52,3.68,-.4],.39,.32,wood,true);
  // Raised canopy leaves the gall-bearing lower branch in view from the trail.
  for(let j=0;j<7;j++){
    const a=j*2.4,span=1.58-j*.12;
    const x=cos(a)*span-.39,z=sin(a)*span-.32,y=2.9+j*.23;
    b.beam([-.17,1.25+.22*j,-.05],[x*.71,y-.78,z*.71],.26,.26,wood,true);
    b.beam([x*.71,y-.78,z*.71],[x,y,z],.15,.14,twig,true);
    for(let k=0;k<4;k++){
      const q=k*1.57+.9*j,size=k?.7:.99;
      const color=mix(0x37694d,0x9ebf63,.09*j+r()*.28);
      b.thicket(x+cos(q)*.52,y+(k?.08:.45),z+sin(q)*.57,size,.88*size,size,color,j+k);
    }
  }
  b.beam([.04,1.08,.11],[.82,1.34,.59],.12,.1,twig,true);
  b.beam([.82,1.34,.59],[1.45,1.1,.55],.08,.073,twig,true);
  for(let i=0;i<12;i++){
    const x=.63+i*.072,y=1.36-Math.max(0,x-.85)*.3,z=.58+sin(i*3)*.17;
    b.spindle(x,y,z,.14,.056,.216,i%2?0x96b945:0x5c943b,0,'leaf',r()*1.2);
    if(i%3===1){
      b.spindle(x,y-.068,z+.091,.112,.12,.112,0xd79a49,1,'leaf');
      b.spindle(x+.04,y-.1,z+.178,.032,.028,.025,0x915127,0,'leaf');
    }
  }
  for(let k=0;k<9;k++){
    const a=k*2.39,dist=.57+r()*.5;
    const x=cos(a)*dist,z=sin(a)*dist;
    b.spindle(x,.05,z,.16,.034,.09,0x78963c,0,'leaf',a);
    b.spindle(x,.122,z,.104,.109,.104,0xc7833e,1);
  }
}

function violets(b,x,z,r){
  for(let i=0;i<46;i++){
    const a=i*2.4,d=Math.sqrt(r()),px=x+cos(a)*1.27*d,pz=z+sin(a)*.72*d;
    b.spindle(px,.12,pz,.23,.115,.15,i%2?0x377554:0x5c9753,0,'leaf',a);
    if(i%3===0)continue;
    const y=.27+r()*.27;
    b.beam([px,.1,pz],[px,y,pz],.014,.014,0x44853c,false,'leaf');
    for(let k=0;k<5;k++){
      const q=a+tau*k/5;
      b.spindle(px+cos(q)*.081,y,pz+sin(q)*.08,.086,.045,.073,
        k<2?0x6141ae:i%2?0x9265d0:0xa881f1,0,'leaf',q);
    }
    b.spindle(px,y+.055,pz,.042,.025,.042,0xffda56,0,'leaf');
  }
}

function mint(b,x,z,r){
  for(let i=0;i<28;i++){
    const a=i*2.4,d=Math.sqrt(r()),px=x+cos(a)*1.17*d,pz=z+sin(a)*.68*d;
    const y=.47+(1-d)*.32+r()*.23;
    b.beam([px,.02,pz],[px,y,pz],.024,.024,0x39734d,false,'leaf');
    // Opposite leaf pairs turn a quarter-turn between nodes.
    for(let j=0;j<4;j++){
      const h=y*(.22+j*.22),reach=.27-.029*j;
      for(const side of [-1,1]){
        const q=a+j*Math.PI*.5,dx=cos(q)*side*reach,dz=sin(q)*side*reach;
        b.face([[px,h,pz],[px+dx*.52-dz*.4,h+.09,pz+dz*.52+dx*.4],
          [px+dx,h+.125,pz+dz],[px+dx*.52+dz*.4,h+.09,pz+dz*.52-dx*.4]],
          mix(0x1d8250,0x94d763,j*.17+r()*.2),'leaf');
      }
    }
    if(i%3!==0)for(let k=0;k<4;k++){
      const rad=.082-k*.011;
      b.spindle(px,y+.06*k,pz,rad,.065,rad,mix(0xce90ba,0xffe7ec,k*.32),0,'leaf',a);
    }
  }
}

export function southForest(b){
  const r=rng(31998);
  undergrowth(b,r);
  for(const [i,[x,z,s,type]] of woodlandTrees.entries()){
    if(type==='oak')b.frameAt(x,0,z,0,()=>oldOak(b,r));
    else tree(b,x,z,s,type,980+i*157);
  }
  // Small drifts of yellow and ivory wildflowers between the two herb beds.
  for(let j=0;j<45;j++){
    const x=10.4+r()*16.5,z=18.3+r()*9;
    if(x<16.5&&z<21)continue;
    const bloom=[0xffb730,0xfdf3cf,0xef8860][j%3];
    for(let k=0;k<11;k++){
      const px=x+(r()-.5)*1.9,pz=z+(r()-.5)*1.34,y=.17+r()*.22;
      if(trailDistance(px,pz)<.8||hypot(px-21,pz-21)<1.45||hypot(px-14,pz-21)<1.5)continue;
      b.face([[px-.023,.01,pz],[px+.023,.01,pz+.02],[px,y,pz+.08]],0x67914f,'leaf');
      b.spindle(px,y,pz+.08,.065,.046,.062,bloom,0,'leaf',k);
    }
  }
  // Low outcrops sit beyond the far edge of the walkable glade.
  for(const [x,z] of [[27.2,14],[27,17],[27.3,19.4],[24,27.5],[22,27.35],[12.5,27]]){
    for(let j=0;j<6;j++){
      const scale=.5+r()*.49;
      const px=x+cos(j*2.4)*.63,pz=z+sin(j*2.4)*.52;
      b.spindle(px,.08,pz,.71*scale,.57*scale,.57*scale,mix(0x798e7a,0xb5b495,r()),0,'matte',r()*tau);
      b.spindle(px,.13+.36*scale,pz,.45*scale,.15*scale,.33*scale,0x74955f,0,'crown',r()*tau);
    }
  }
  violets(b,21,21.09,r);
  mint(b,14,21.09,r);
  specimenStake(b,20.97,13.48);
  specimenStake(b,19.85,21.46);
  specimenStake(b,15.13,21.56);
}
