import * as T from 'three';
import {rng,mix,Atelier} from './atelier.js';
import {tree,tufts,lavender} from './foliage.js';
import {TREES,RIVER,riverAt,HOUSES,nearBridge} from '../../shared/terrain.js';
import {pot} from './props.js';
const wood=0xa57759;
const flint=0x99aba1;
export const backdrop=[[-22,12,1.2,'cypress'],[-21,16,.99,'olive'],[-23,8,1.15,'olive'],[-23,-1,1.18,'cypress'],[-16,-23,1.25,'olive'],[-12,-23,1.26,'cedar'],[-2,-22,1.1,'cypress'],[11,-23,1.16,'olive'],[23,-11,1.13,'cypress'],[21,-8,1.35,'olive'],[23,11,.94,'cypress'],[20,18,1.2,'olive'],[17,22,.95,'cypress'],[-17,23,1.15,'olive']];
export function landscapeDressing(b){
  const rand=rng(1468);
  // Banks alternate between reedbeds, stony shoals, and long slabs of worn limestone.
  for(let i=1;i<RIVER.length;i++){
    const a=RIVER[i-1],p=RIVER[i],dx=p[0]-a[0],dz=p[1]-a[1],len=Math.hypot(dx,dz);
    for(let k=0;k<len*3.5;k++){
      const t=rand(),side=rand()<.5?-1:1,d=side*(1.22+rand()*.89),x=a[0]+dx*t-dz/len*d,z=a[1]+dz*t+dx/len*d;
      if(nearBridge(x,z))continue;
      if(rand()<.39){const s=.12+rand()*.30;b.spindle(x,-.12+Math.max(0,Math.abs(d)-1.4)*.19,z,s*1.52,s*.63,s,mix(flint,0xc6d4bc,rand()*.64),0,'matte',rand()*6);}
      else {for(let j=0;j<3;j++)tufts(b,x+(rand()-.5)*.23,z+(rand()-.5)*.22,1+rand(),rand);}
    }
  }
  // A low triangular flower island finishes the three-way junction at the gate.
  // The low heads and leaves sit within the walking clearance.
  for(const [x,z] of [[2,4.05],[1.95,4.47],[2.32,4.58],[1.81,4.92],[2.21,5.05],[2.63,4.98],[1.74,5.43],[2.18,5.41],[2.61,5.29],[3.02,5.17]]){
    b.thicket(x,.075,z,.23,.13,.23,0x5b917e,Math.floor(rand()*47));
    for(let j=0;j<3;j++){
      const a=rand()*6.28,rad=.036+rand()*.09;
      b.spindle(x+Math.cos(a)*rad,.18+rand()*.05,z+Math.sin(a)*rad,.052,.045,.049,
        j%3===0?0xe99883:0xf1d69f,1,'leaf');
    }
  }
  // Plants are composed around masonry, window boxes, the cedar and the drying beds.
  for(const [i,t] of TREES.entries()){
    for(let j=0;j<12;j++){let a=rand()*6.28,d=.35+rand()*.94;
      const x=t[0]+Math.cos(a)*d,z=t[1]+Math.sin(a)*d;
      if(riverAt(x,z)>1.85)tufts(b,x,z,.57+rand()*.7,rand,i%3===1&&j%4===0?0xe4cf91:false);}
  }
  for(const [i,h] of HOUSES.entries()){
    b.frameAt(h.x,0,h.z,h.r,()=>{
      for(let j=0;j<13;j++){
        const x=(rand()-.5)*h.w,z=(rand()<.5?-1:1)*(h.d*.5+.22+rand()*.28);
        if(Math.abs(x)>1)tufts(b,x,z,.68+rand()*.48,rand,j%5===0?0xd4bb8c:false);
      }
      if(i<6){
        for(let j=0;j<2;j++){
          const x=(j?1:-1)*h.w*.32,yy=.96;
          b.box(x,yy,h.d*.5+.28,.91,.17,.24,wood);
          for(let k=0;k<13;k++){
            const px=x+(rand()-.5)*.77,pz=h.d*.5+.27+(rand()-.5)*.16;
            b.sprig(px,yy+.14+rand()*.06,pz,.30,rand()*6,.55,0x6e845d);
            if(k%2===0)b.spindle(px,yy+.23+rand()*.075,pz,.054,.057,.051,i%3?0xc97f70:0xcba4a0,0,'leaf');
          }
        }
      }
    });
  }
  for(const [x,z,s] of [[-12.4,.75,1.25],[-6.4,.45,1.16],[-10.44,2.36,.63],[9.4,-6.1,.87],[6.7,4.15,1.07],[11.75,4.43,.8],[2.91,-5.39,.86]]){
    pot(b,x,z,0,s,0xac795f);for(let j=0;j<17;j++)b.sprig(x+(rand()-.5)*s*.23,.55*s+rand()*.19,z+(rand()-.5)*s*.18,.39*s,rand()*6,.45,0x87916b);
  }
  for(const [x,z] of [[-5.25,2.17],[-12.87,1.35],[8.1,-9.72],[10.44,-10.14],[6.20,-5.33],[9.1,-9.6],[-6.58,5.2]]){
    for(let j=0;j<7;j++)lavender(b,x+(rand()-.5)*1.18,z+(rand()-.5)*.73,.63+rand()*.55,rand);
  }
  // Ivy climbs the workshop and one alley façade, each stem follows the wall.
  for(const idx of [0,1,5]){
    const h=HOUSES[idx];b.frameAt(h.x,0,h.z,h.r,()=>{
      const base=-h.w*.45;
      for(let stalk=0;stalk<4;stalk++){
        let prev=[base+stalk*.14,.03,h.d*.5+.13];
        for(let k=0;k<9;k++){
          let y=.35+k*.31,x=base+Math.sin(k*.8+stalk)*.16+stalk*.10+k*.045;
          const nex=[x,y,h.d*.5+.15];b.beam(prev,nex,.034,.035,wood,true);
          for(let j=0;j<4;j++)b.sprig(x+(rand()-.5)*.48,y+(rand()-.5)*.30,h.d*.5+.21,.31+rand()*.29,(rand()-.5)*1.1,.17,mix(0x526f55,0xa8ab71,rand()*.72));
          prev=nex;
        }
      }
    });
  }
  // Distant groves form the frame of the village without filling its walkable streets.
  // A small line of linen runs from the lodging to a post, with uneven suspended cloth.
  b.frameAt(11.35,0,10.65,-.42,()=>{
    b.beam([-2.89,0,-.3],[-2.89,2.68,-.3],.075,.079,wood,true);
    for(let j=0;j<8;j++){
      const t=j/8,n=(j+1)/8,pt=f=>[-2.89+f*4.5,2.65+.29*f-.34*Math.sin(f*Math.PI),-.3-.12*f];
      b.beam(pt(t),pt(n),.026,.025,0x756a50,true);
    }
    for(let j=0;j<5;j++){
      const x=-2.52+j*.73,y=2.53+.05*j-.26*Math.sin(j/5*Math.PI);
      const w=j%2?.42:.64,h=j%2?.57:.89,co=[0xdcd4bc,0xb98270,0xc5c5a9,0xab9f89,0xd6cdbb][j];
      for(let k=0;k<4;k++){let l=-w/2+k*w/4,rr=l+w/4;b.face([[x+l,y,-.30],[x+l-.04,y-h,-.28+.08*(k%2)],[x+rr-.04,y-h+.015,-.28+.08*((k+1)%2)],[x+rr,y,-.30]],mix(co,0x8d795e,k%2*.08));}
    }
  });
}
export function flowersEnding(b){
  const r=rng(22074);
  for(let i=0;i<120;i++){
    const a=r()*Math.PI*2,rad=.61+r()*.45,x=1.1+Math.cos(a)*rad,z=-1.57+Math.sin(a)*rad;
    const y=.48+(1.1-rad)*.21+r()*.12;
    b.sprig(x,y,z,.20+r()*.15,a,.6,0x438f72);
    if(i%2===0)b.spindle(x,y+.07,z,.047,.046,.047,[0xec9e91,0xffddbb,0xd185ad][i%3],0,'leaf');
  }
  // Festival pennants are only hoisted when the last fragrance returns.
  for(const [ax,az,bx,bz] of [[-5.4,1.5,4.9,3.3],[4.9,3.3,7.65,-1.2]]){
    const pt=t=>[ax+(bx-ax)*t,3.06-.54*Math.sin(t*Math.PI),az+(bz-az)*t];
    for(let j=0;j<18;j++){
      const t=j/18,n=(j+1)/18;b.beam(pt(t),pt(n),.02,.022,wood,true);
      if(j%2===0){let a=pt(t+.008),bb=pt(t+.059),cc=pt(t+.035);cc[1]-=.39;b.face([a,bb,cc],[0xd17a68,0xebc37f,0x5caaa9][j%3]);}
    }
  }
}
export function diegeticSign(scene,x,y,z,rot,title,caption,emblem){
  const c=document.createElement('canvas');c.width=768;c.height=208;
  const g=c.getContext('2d');
  g.fillStyle='#245d65';g.fillRect(0,0,c.width,c.height);
  g.strokeStyle='#a2c6be';g.lineWidth=3;g.beginPath();g.roundRect(11,13,746,181,21);g.stroke();
  g.fillStyle='#fff6e6';g.textAlign='center';g.font='600 54px Arial,sans-serif';g.fillText(title,417,104);
  g.font='20px Arial,sans-serif';g.fillText(caption.toUpperCase().split('').join(' '),417,151);
  g.save();g.translate(90,105);g.strokeStyle='#ffca80';g.lineWidth=5;
  if(emblem==='flask'){g.beginPath();g.moveTo(-9,-33);g.lineTo(9,-33);g.lineTo(8,-9);g.bezierCurveTo(40,25,21,38,0,37);g.bezierCurveTo(-27,37,-31,23,-8,-9);g.closePath();g.stroke();g.beginPath();g.ellipse(0,15,14,4,0,0,7);g.stroke();}
  else{for(let j=0;j<3;j++){g.beginPath();g.ellipse(j*5-3,-j*13+7,13,6,-.58,0,7);g.stroke();}g.beginPath();g.moveTo(-7,28);g.lineTo(7,-28);g.stroke();}
  g.restore();const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const plaque=new T.Mesh(new T.PlaneGeometry(2.89,.76),new T.MeshStandardMaterial({map:tex,roughness:.93,side:T.DoubleSide}));
  plaque.position.set(x,y,z);plaque.rotation.y=rot;scene.add(plaque);return plaque;
}
export function villageEdges(b){
  const r=rng(71274);
  // Parapets follow three properties; gaps open toward the lane.
  const walls=[[-12.74,7.7,-9.96,7.18],[-7.19,7.12,-6.68,9.05],[2.30,9.47,3.60,11.90],[3.6,11.90,2.96,12.85],[11.4,-10.76,13.98,-10.51],[13.98,-10.51,15.19,-8.65],[-11.88,-4.46,-8.66,-4.89]];
  for(const [ax,az,bx,bz] of walls){
    const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),a=Math.atan2(dx,dz);
    b.frameAt(ax,0,az,a,()=>{
      for(let j=0,n=Math.ceil(len/.57);j<n;j++){
        const z=(j+.5)*len/n,w=.33+r()*.10;
        b.box(0,.13,z,w,.25,len/n+.015,mix(0xa4b0a5,0xc4caba,r()*.41),0,(r()-.5)*.09);
        b.box(0,.34,z+.014,w*.97,.19,len/n-.019,mix(0xb8c5b9,0xd3d8c6,r()*.50),0,(r()-.5)*.07);
        b.box(0,.46,z,w+.10,.095,len/n+.012,mix(0xcdd4c6,0xdde0d1,r()*.50));
        if(j%2===0)tufts(b,w*.52,z,.87,r);
      }
    });
  }
  // Wild, uneven patches along the meadows, with breathing room at the middle of each path.
  const patches=[[-5.45,8.10,1.49],[-13.36,8.85,1.34],[1.52,11.72,1.23],[3.97,9.56,1.32],
      [5.84,2.05,1.03],[5.48,-1.40,1.1],[-5.37,-9.12,.82],[-.80,-14.06,1.61],[12.8,-8.15,1.35],[4.27,5.38,.73],[3.95,-4.72,.9]];
  for(const [x,z,radius] of patches){
    for(let k=0;k<32;k++){const a=r()*6.28,d=Math.sqrt(r())*radius,px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;
      tufts(b,px,pz,.41+r()*.57,r,k%7===0?0xd7c7a0:false);
      if(k%9===0)b.spindle(px,.051,pz,.115+r()*.075,.06,.12,0xa3a08b,0);}
  }
  tideBoard(b);
}

// Hand-cut tally marks, pinned notice and old ferry oar.
export function tideBoard(b){
  b.frameAt(-3.82,0,-13.00,.28,()=>{
    for(const x of [-.69,.69])b.box(x,.73,0,.126,1.46,.135,wood);
    for(let j=0;j<4;j++)b.box(0,.72+j*.19,0,1.62,.172,.104,mix(wood,0xa99068,(j%3)*.14));
    b.box(0,1.43,0,1.80,.13,.26,0x786452);
    b.box(-.24,1.02,.069,.51,.53,.026,0xdac89e,0,0,-.067);
    for(let j=0;j<4;j++)b.box(-.25,1.13-j*.069,.087,.26+(j%2)*.06,.015,.011,0x948263,0,0,-.05);
    for(let j=0;j<4;j++)b.box(.19+j*.096,.98,.067,.018,.27,.016,0xbba77e,0,0,-.1);
    b.beam([.82,.08,.23],[.32,1.55,.15],.061,.058,wood,true);
    b.spindle(.78,.22,.23,.13,.26,.053,0x9e8663,1);
  });
}
