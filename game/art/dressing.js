import * as T from 'three';
import {rng,mix} from './atelier.js';
import {tufts,lavender} from './foliage.js';
import {TREES,riverAt,HOUSES} from '../../shared/terrain.js';
import {streetClearance} from './street-plan.js';
import {cottageGardens,doorstep} from './cottage-gardens.js';
import {dressRiverbank,riverbankSeed} from './river-bank.js';
const wood=0xa57759;
export const backdrop=[[-22,12,1.2,'cypress'],[-21,16,.99,'olive'],[-23,8,1.15,'olive'],[-23,-1,1.18,'cypress'],[-16,-23,1.25,'olive'],[-9.2,-20.4,.89,'cedar'],[-2,-22,1.1,'cypress'],[11,-23,1.16,'olive'],[23,-11,1.13,'cypress'],[21,-8,1.35,'olive'],[23,11,.94,'cypress'],[20,18,1.2,'olive'],[17,22,.95,'cypress'],[-17,23,1.15,'olive']];
export function landscapeDressing(b){
  const rand=rng(riverbankSeed);
  // Banks alternate between reedbeds, stony shoals, and long slabs of worn limestone.
  dressRiverbank(b,rand);
  cottageGardens(b);
  // Plants are composed around masonry, window boxes, the cedar and the drying beds.
  for(const [i,t] of TREES.entries()){
    for(let j=0;j<12;j++){let a=rand()*6.28,d=.35+rand()*.94;
      const x=t[0]+Math.cos(a)*d,z=t[1]+Math.sin(a)*d;
      if(riverAt(x,z)>2.32&&streetClearance(x,z)>.38)tufts(b,x,z,.57+rand()*.58,rand,i%3===1&&j%4===0?0xe4cf91:false);}
  }
  for(const [i,h] of HOUSES.entries()){
    b.frameAt(h.x,0,h.z,h.r,()=>{
      doorstep(b,h);
      const cs=Math.cos(h.r),sn=Math.sin(h.r);
      for(let j=0;j<13;j++){
        const x=(rand()-.5)*h.w,z=(rand()<.5?-1:1)*(h.d*.5+.22+rand()*.28);
        if(Math.abs(x)>1&&streetClearance(h.x+x*cs+z*sn,h.z+z*cs-x*sn)>.42)tufts(b,x,z,.68+rand()*.48,rand,j%5===0?0xd4bb8c:false);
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
  for(const [x,z] of [[-5.73,1.78],[-12.87,1.35],[5.25,-5.16],[-6.06,5.36]]){
    for(let j=0;j<5;j++){
      const px=x+(rand()-.5)*1.18,pz=z+(rand()-.5)*.73;
      if(streetClearance(px,pz)>.39)lavender(b,px,pz,.63+rand()*.5,rand);
    }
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
  // A small line of linen runs from the lodging to a post, with uneven suspended cloth.
  b.frameAt(11.35,0,10.65,-.42,()=>{
    b.beam([-2.89,0,-.3],[-2.89,2.68,-.3],.075,.079,wood,true);
    const line=t=>[-2.89+t*4.5,2.65+.29*t-.34*Math.sin(t*Math.PI),-.3-.12*t];
    for(let j=0;j<16;j++)b.beam(line(j/16),line((j+1)/16),.026,.025,0x756a50,true);
    for(let j=0;j<5;j++){
      const t=.1+j*.175,w=(j%2?.42:.64)/4.5,h=j%2?.57:.89;
      const cloth=[0xffeed1,0xbc6953,0x87b5a6,0xf2b557,0xd6e4d0][j];
      const hem=(f,k)=>{
        const [x,y,z]=line(f);
        return [x-.04,y-h+.016*(k%2),z+.05+.09*(k%2)];
      };
      for(let k=0;k<4;k++){
        const a=t+w*(k/4-.5),c=a+w/4;
        b.face([line(a),hem(a,k),hem(c,k+1),line(c)],mix(cloth,0x8d795e,k%2*.11));
      }
      for(const side of [-1,1]){
        const [x,y,z]=line(t+side*w*.38);
        b.box(x,y-.018,z,.045,.12,.053,0x995d36,0,0,side*.09);
      }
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
  const walls=[[-10.68,8.43,-9.48,7.91],[-7.19,7.12,-6.68,9.05],[2.30,9.47,3.60,11.90],[3.6,11.90,2.96,12.85],[14.2,-10.03,16.30,-9.9],[14.2,-10.03,15.19,-8.65],[-11.88,-4.46,-8.66,-4.89]];
  for(const [ax,az,bx,bz] of walls){
    const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),a=Math.atan2(dx,dz);
    b.frameAt(ax,0,az,a,()=>{
      for(let j=0,n=Math.ceil(len/.57);j<n;j++){
        const z=(j+.5)*len/n,w=.33+r()*.10;
        if(streetClearance(ax+dx*z/len,az+dz*z/len)<.35)continue;
        b.box(0,.13,z,w,.25,len/n+.015,mix(0xa4b0a5,0xc4caba,r()*.41),0,(r()-.5)*.09);
        b.box(0,.34,z+.014,w*.97,.19,len/n-.019,mix(0xb8c5b9,0xd3d8c6,r()*.50),0,(r()-.5)*.07);
        b.box(0,.46,z,w+.10,.095,len/n+.012,mix(0xcdd4c6,0xdde0d1,r()*.50));
        if(j%2===0)tufts(b,w*.52,z,.87,r);
      }
    });
  }
  // Wild, uneven patches along the meadows, with breathing room at the middle of each path.
  const patches=[[-5.37,8.24,1.23],[-13.36,8.85,1.34],[2.03,11.72,1.23],[3.97,9.56,1.32],
      [5.84,2.05,1.03],[5.48,-1.40,1.1],[-5.37,-9.12,.82],[-.80,-14.06,1.61],[12.8,-8.15,1.35],[4.27,5.38,.73],[3.95,-4.72,.9]];
  for(const [x,z,radius] of patches){
    for(let k=0;k<32;k++){const a=r()*6.28,d=Math.sqrt(r())*radius,px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;
      if(streetClearance(px,pz)<.34||riverAt(px,pz)<2.32)continue;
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
