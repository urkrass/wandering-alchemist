// A tilted slate seam above the mill. All static parts are batched by Atelier.
import {rng,mix} from './atelier.js';
import {tree,tufts} from './foliage.js';
import {specimenStake} from './south-forest.js';
import {track,chalkFace,saltFace} from '../../shared/mine-footprint.js';

const timber=0x895b42,oak=0xad7851,iron=0x425358,brass=0xd79e56;
const slate=0x778688,shale=0x90958a,limestone=0xe6decb;

// Broken rims and dipping beds keep the faces contiguous across the strata.
function ledge(b,r,x,y,z,rx,h,rz,colour,cap){
  const rim=[];
  for(let i=0;i<8;i++){
    const a=(i+r()*.28)*Math.PI/4;
    rim.push([Math.cos(a)*rx*(.91+r()*.16),Math.sin(a)*rz*(.92+r()*.10)]);
  }
  const slope=(r()-.5)*.27;
  const levels=[[0,1],[.53,.93],[.64,.96],[.87,.89],[1,.75]];
  let prev;
  for(const [level,scale] of levels){
    const loop=rim.map(([dx,dz])=>[x+dx*scale,y+h*level*(1+slope*dx/rx+.04*r()),z+dz*scale-h*level*.075]);
    if(prev)for(let j=0;j<loop.length;j++){
      const k=(j+1)%loop.length;
      const pigment=level===1&&cap?cap:level===.64?mix(colour,0x3e5158,.32):colour;
      const tint=mix(pigment,0xd3c9ad,r()*.13);
      b.face([prev[j],loop[j],loop[k]],tint);
      b.face([prev[j],loop[k],prev[k]],tint);
    }
    prev=loop;
  }
  b.face(prev.reverse(),cap||mix(colour,limestone,.15));
}

function mountainside(b,r){
  for(const [x,z,w,h,d] of [
    [-27,-28,6,7.7,4.7],[-20,-30,6.2,6.4,4.6],[-14,-29,4.5,4.1,4.4],[-10,-27,2.9,2.6,2.6],
    [-29,-21,4.7,5.4,5.8],[-29,-15,3.8,3.5,4.3],[-27,-12,1.9,1.74,1.8],
    [-25.7,-21,2.62,3.4,3.2],[-24.9,-19.45,1.85,1.63,1.7],
    [-16.6,-26.2,2.1,3.56,1.62],[-13.4,-25.8,2.66,1.51,1.6]
  ]){
    ledge(b,r,x,-.18,z,w,h,d,mix(slate,shale,r()),mix(0x699679,0x95b081,r()));
    b.frameAt(x,h-.21,z,0,()=>{
      for(let j=0;j<7;j++){
        const px=(r()-.5)*w,pz=(r()-.5)*d;
        tufts(b,px,pz,.95,r);
        b.spindle(px,.01,pz,.26,.1+r()*.15,.23,mix(0x4f876b,0xa9ba79,r()));
      }
    });
  }
  for(const [x,y,z,s] of [[-26,7,-28,1],[-27,6.7,-27,.73],[-20,5.9,-29,.81],[-28,4.8,-21,.85],[-28,3,-15,.77],[-14,3.4,-28,.86]]){
    b.frameAt(x,y,z,0,()=>tree(b,0,0,s,'cypress',Math.floor(r()*1e4)));
  }
}

// A feathered gravel apron, split by the worn path to the mill and outcrops.
function gravel(b,r){
  function patch(x,z,rx,rz,y,col){
    const rim=[];
    for(let i=0;i<22;i++){
      const a=i*Math.PI/11,l=.87+r()*.17;
      rim.push([x+Math.cos(a)*rx*l,y,z+Math.sin(a)*rz*l]);
    }
    rim.reverse().forEach((p,i)=>b.face([[x,y,z],p,rim[(i+1)%rim.length]],col));
  }
  patch(-21,-20.63,6.44,5.1,.001,0x98a584);
  patch(-21,-20.78,6,4.8,.003,0xb0ab94);
  patch(-21,-21.05,5.15,4.45,.005,0xbeb299);
  patch(-19.5,-21.91,6,2.35,.007,0xc9b89c);
  patch(-21.23,-20.99,3.1,3.77,.009,0xc7b69c);
  patch(-21,-22.3,2.9,1.45,.011,0x9b927d);
  patch(-24,-17,2.1,1.14,.013,0xbdb7a1);
  patch(-15,-22.5,1.75,1.02,.013,0xb89f81);
  for(const [x,z,radius] of [[-24.8,-14,1.6],[-21.99,-15.97,1.05],[-18.12,-18.51,.78],[-21,-13.3,1.03]]){
    patch(x,z,radius,radius*.72,.014,0x80a47e);
    for(let j=0;j<23;j++){
      const dx=(r()-.5)*radius*1.49,dz=(r()-.5)*radius*.97;
      tufts(b,x+dx,z+dz,.76+r()*.66,r,j%4===0?0xedc684:false);
      if(j%4===0)b.spindle(x+dx,.025,z+dz,.19,.085,.17,mix(slate,shale,r()));
    }
  }
  const route=[[-15.7,-12.56],[-17.55,-12.78],[-19.2,-13.9],[-20.4,-15.63],[-20.6,-17.71],[-21.3,-19.5]];
  let prev;
  for(let i=0;i<route.length-1;i++){
    const [x,z]=route[i],[tx,tz]=route[i+1],len=Math.hypot(tx-x,tz-z);
    for(let j=0;j<6;j++){
      const t=j/6,px=x+(tx-x)*t,pz=z+(tz-z)*t;
      const dx=(tz-z)/len,dz=(x-tx)/len;
      const next=[-1,1].map(sign=>{
        const d=sign*(.68+r()*.26);
        const xx=px+d*dx,zz=pz+d*dz;
        if(r()<.56)tufts(b,xx,zz,.65,r,r()<.3?0xebc788:false);
        return [xx,.012,zz];
      });
      if(prev)b.face([next[0],next[1],prev[1],prev[0]],0xc9b89c);
      prev=next;
    }
  }
  for(let i=0;i<185;i++){
    const a=r()*Math.PI*2,d=Math.sqrt(r()),x=-21+5.28*d*Math.cos(a),z=-20.74+4.77*d*Math.sin(a);
    const s=.036+r()**3*.20;
    b.spindle(x,.014,z,s,.016+s*.14,s*.72,mix(shale,limestone,r()),0,'matte',a);
    if(d>.93&&x< -22)tufts(b,x,z,.58+r()*.62,r);
  }
}

function adit(b,r){
  for(const side of [-1,1]){
    ledge(b,r,side*3.40,-.19,-2.70,2.02,4.85,2.56,slate,0x83a183);
    ledge(b,r,side*2.62,-.15,-1.88,1.14,3.56,1.87,shale);
  }
  ledge(b,r,0,2.91,-3.25,3.36,2.67,2.55,slate,0x769877);
  ledge(b,r,-.82,5.12,-3.74,1.88,.86,1.61,shale,0x92b081);
  // The rear is closed in near-black, while receding props give the opening depth.
  b.box(0,1.55,-3.63,3.48,3.22,.2,0x162427);
  b.box(0,.03,-2.42,2.9,.026,2.6,0x373c39);
  for(const z of [-2.85,-1.19]){
    const outer=z> -2,wood=outer?timber:0x493e33;
    b.box(0,2.92,z,3.94,.34,.49,wood);
    for(const sign of [-1,1]){
      const x=sign*1.44;
      b.beam([x,0,z],[x*.91,2.92,z],.33,.36,wood);
      b.beam([x,1.87,z+.08],[x*.42,2.87,z+.08],.21,.20,wood);
      if(!outer)continue;
      b.box(x,.21,z,.5,.42,.53,0x99978a);
      for(const y of [.49,2.6,2.92]){
        const dx=x*(1-y*.03);
        b.box(dx,y,z,.38,.14,y>2.7?.54:.40,iron,0,0,sign*.04,'metal');
        b.spindle(dx,y,z+(y>2.7?.28:.21),.05,.05,.025,brass,0,'metal');
      }
      // Hooded brass lamps suspended below each exposed end of the lintel.
      const p=sign*1.09;
      b.beam([p,2.8,z+.27],[p,2.38,z+.27],.035,.035,iron);
      b.cyl(p,2.41,z+.27,.076,.226,.16,iron,8,'metal');
      b.cyl(p,2.16,z+.27,.15,.14,.34,0xffd587,8);
      b.cyl(p,1.98,z+.27,.19,.13,.09,brass,8,'metal');
    }
  }
  // Copper roof and a brass ore crystal inlaid in the lintel.
  b.box(0,3.18,-1.31,4.12,.15,1.05,0x447f77,.18,0,0,'metal');
  b.box(0,3.08,-.82,4.25,.086,.12,0x75a497,0,0,0,'metal');
  b.box(0,2.79,-.92,1.24,.53,.12,0x325b59);
  for(const x of [-.42,0,.42]){
    const d=x===0?.28:.144;
    b.box(x,2.79,-.835,d,d,.055,brass,0,0,Math.PI*.25,'metal');
  }
  // Reuse the same timber and rails as the winding gear and the trolley.
  for(let i=0;i<17;i++)b.box(0,.048,i*.43-3.08,1.45,.07,.16,mix(timber,oak,r()),0,(r()-.5)*.06);
  for(const x of [-.48,.48])b.box(x,.106,.365,.075,.074,7.38,iron,0,0,0,'metal');
}

function windingDrum(b){
  b.frameAt(-2.19,0,.43,.14,()=>{
    for(const x of [-.49,.49]){
      for(const z of [-.37,.37])b.beam([x,.028,z],[x,.91,0],.14,.14,oak);
      b.box(x,.092,0,.21,.14,1.01,timber);
      b.beam([x*.74,.84,0],[x*.90,.84,0],.80,.80,timber,true);
    }
    b.beam([-.73,.84,0],[.67,.84,0],.14,.14,iron,true);
    for(let i=0;i<8;i++){
      const x=i*.09-.36;
      b.beam([x,.84,0],[x+.087,.84,0],.54,.54,i%2?0xc2a071:0xb08c5d,true);
    }
    b.beam([.67,.84,0],[.67,1.21,.17],.077,.08,iron);
    b.beam([.67,1.21,.17],[.94,1.21,.17],.079,.08,oak,true);
  });
}

function oreCart(b,r){
  for(const side of [-1,1]){
    for(const z of [-.41,.41]){
      b.beam([side*.39,.32,z],[side*.57,.32,z],.42,.42,iron,true,'metal');
      b.beam([side*.57,.32,z],[side*.62,.32,z],.15,.15,brass,true,'metal');
    }
    b.box(side*.5,.87,0,.085,.73,1.33,0x984f35,0,0,-side*.19);
    b.box(0,.87,side*.607,1.1,.73,.085,0xb0613b,side*.096);
    for(const y of [.54,1.21]){
      const width=y<1?.5:.61;
      b.box(side*width,y,0,.073,.088,1.46,iron,0,0,0,'metal');
      b.box(0,y,side*.694,2*width,.089,.071,iron,0,0,0,'metal');
    }
    b.box(side*.39,.87,.67,.095,.76,.055,iron);
    for(const y of [.67,1.08])b.spindle(side*.39,y,.70,.027,.026,.016,brass);
  }
  b.box(0,.49,0,1.12,.16,1.41,timber);
  b.spindle(0,1.15,0,.57,.27,.63,0x27333a);
  for(let i=0;i<24;i++){
    const x=r()-.5,z=r()-.5,h=.29-.32*Math.hypot(x,z);
    b.spindle(x,1.19+h*.72,z,.12+r()*.105,h,.16,mix(0x1a252f,0x697988,r()*.68),0,'metal',r()*6);
  }
  for(let i=0;i<34;i++){
    const a=r()*Math.PI*2,d=r(),s=.1+.24*r();
    b.spindle(2.33+Math.cos(a)*d,.055+.49*(1-d),.65+Math.sin(a)*d,s,s*.89,s*.81,mix(0x565e62,shale,r()),0,'matte',a);
  }
}

function outcrops(b,r){
  b.frameAt(chalkFace.x,0,chalkFace.z,.19,()=>{
    ledge(b,r,-1.6,-.22,-.89,1.97,2.38,1.59,shale,0x789973);
    for(const [x,z,w,h] of [[-.5,-.42,1.11,1.48],[.67,-.34,.75,1.08],[-.3,.13,.72,.68]]){
      ledge(b,r,x,-.07,z,w,h,.56,limestone);
    }
    for(let i=0;i<12;i++)b.spindle(r()*2.9-1.45,.08,.53+r()*.23,.16,.13,.12,limestone,0,'matte',r()*6);
  });
  // Halite's cubic habit and warm inclusions set it apart from the chalk.
  b.frameAt(saltFace.x,0,saltFace.z,0,()=>{
    ledge(b,r,0,-.15,-.24,1.17,.67,.79,0xad8d80);
    for(const [x,y,z,w,a] of [[0,.95,-.19,.91,.32],[-.59,.66,-.14,.62,-.33],[.61,.57,.08,.64,.15],[.06,.49,.34,.43,-.23]]){
      b.box(x,y,z,w,w,w,0xeec6b5,a,.11,a*.7,'metal');
      b.box(x-.03,y+w*.46,z,w*.88,w*.08,w*.85,0xffe7ce,a,.11,a*.7);
    }
    for(let i=0;i<17;i++){
      const w=.08+r()*.18;
      b.box(r()*2.21-1.12,.08,r()*.66,w,w,w,mix(0xf6dfd0,0xe9a899,r()),r(),r(),r());
    }
  });
}

export function northMine(b){
  const r=rng(67143);
  gravel(b,r);
  mountainside(b,r);
  b.frameAt(track.x,0,track.z,track.yaw,()=>{
    adit(b,r);
    windingDrum(b);
    oreCart(b,r);
  });
  outcrops(b,r);
  specimenStake(b,track.x-.81,track.z+.72);
  specimenStake(b,chalkFace.x+.97,chalkFace.z+.57);
  specimenStake(b,saltFace.x+1.12,saltFace.z+.49);
}
