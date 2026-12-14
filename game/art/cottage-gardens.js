import {mix,rng} from './atelier.js';
import {pot} from './props.js';
import {streetClearance} from './street-plan.js';

const poppy=[0xda5540,0xf67956,0xffac68],mauve=[0x8665a8,0xae7cc0,0xe995a6],
  daisy=[0xfff3cf,0xffe9bc,0xf4cb5b],gold=[0xf4a333,0xffc147,0xffdc81];

// Small faces of colour tilted towards the light. The leaf surface carries the
// same breeze through stems, flowers and foliage without another draw call.
function clump(b,x,y,z,s,palette,r){
  const green=mix(0x29674d,0x6c9857,r()*.83);
  b.spindle(x,y+.12*s,z,.27*s,.19*s,.26*s,green,0,'leaf',r()*6);
  for(let i=0;i<9;i++){
    const a=i*2.4,dx=Math.cos(a)*s,dz=Math.sin(a)*s;
    const tip=.26+r()*.12,reach=.18+r()*.15;
    b.face([[x,y+.065*s,z],[x+dx*.15-dz*.09,y+.23*s,z+dz*.15+dx*.09],
      [x+dx*reach,y+tip*s,z+dz*reach],[x+dx*.15+dz*.09,y+.23*s,z+dz*.15-dx*.09]],
      mix(green,0xc2dc80,r()*.48),'leaf');
  }
  const start=r()*6.28;
  for(let i=0;i<4;i++){
    const a=start+i*2.4,reach=(i===0?.03:.16)*s;
    const cx=x+Math.cos(a)*reach,cz=z+Math.sin(a)*reach;
    const h=y+(i===0?.52:.35+r()*.10)*s,rad=(.095+r()*.045)*s;
    b.face([[x-.018*s,y+.15*s,z],[x+.018*s,y+.15*s,z],[cx+.012*s,h,cz],[cx-.012*s,h,cz]],green,'leaf');
    const shade=palette[(r()*palette.length)|0],n=palette===daisy?7:5;
    const pt=(t,d,dy)=>{
      const px=Math.cos(t)*d,pz=Math.sin(t)*d;
      return [cx+rad*px,h+rad*(dy-.22*px-.32*pz),cz+rad*pz];
    };
    const middle=[];
    for(let j=0;j<n;j++){
      const t=a-j*2*Math.PI/n,span=2.25/n;
      b.face([[cx,h,cz],pt(t+span,.72,.23),pt(t+span*.38,1,.31),
        pt(t-span*.38,.99,.29),pt(t-span,.72,.18)],mix(shade,0xfff1bf,r()*.19),'leaf');
      middle.push(pt(t,.36,.18));
    }
    b.face(middle,palette===poppy?0x733734:palette===gold?0x995032:0xea9b32,'leaf');
  }
}

export function cottageGardens(b){
  const r=rng(4766);
  // Bands follow the low walls and curve back from the corners of the square.
  // Each little sweep has a dominant colour, punctuated by a second variety.
  const borders=[
    [1.94,9.89,2.77,12.33,.35,poppy,gold],
    [-5.94,8.12,-2.65,6.84,.48,mauve,daisy],
    [-2.32,6.55,-1.9,5.47,-.11,daisy,poppy],
    [-6.33,8.68,-4.76,9.66,-.13,gold,poppy],
    [4.93,2.69,5.63,-.19,.54,gold,daisy],
    [4.02,-4.68,5.94,-5.62,-.26,mauve,poppy],
    [-11.55,5.73,-9.07,5.08,.19,poppy,daisy],
    [8.68,9.55,10.03,8.86,.24,daisy,mauve]
  ];
  for(const [ax,az,bx,bz,bend,col,accent] of borders){
    const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),nx=dz/len,nz=-dx/len;
    const n=Math.ceil(len/.40);
    for(let j=0;j<=n;j++){
      const t=j/n,q=bend*Math.sin(t*Math.PI),s=.84+r()*.34;
      const x=ax+t*dx-q*nx,z=az+t*dz-q*nz;
      if(streetClearance(x,z)<s*.3)continue;
      b.spindle(x,.006,z,.34*s,.062,.35*s,0x678565,0);
      clump(b,x,0,z,s,j%5===2?accent:col,r);
      if(j%2===0&&streetClearance(x+.28*nx,z+.28*nz)>.22)
        clump(b,x+.28*nx,0,z+.28*nz,.69,accent,r);
    }
  }
  // The workshop's pair of large crocks flank the counters.
  b.frameAt(-9.32,0,-.05,.07,()=>{
    clump(b,-3.11,.54,.55,1.38,mauve,r);
    clump(b,2.96,.45,.56,1.15,gold,r);
  });
  // The market fork's little garden is finished with individually set stones.
  const island=[[1.92,3.52],[3.64,5.19],[1.51,5.87]];
  for(const [i,[x,z]] of island.entries()){
    const [bx,bz]=island[(i+1)%island.length],dx=bx-x,dz=bz-z;
    const len=Math.hypot(dx,dz),n=Math.ceil(len/.34);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n;
      b.box(x+t*dx,.045,z+t*dz,.128,.118,len/n-.016,mix(0xb9ada0,0xe8d9bf,r()),
        0,Math.atan2(dx,dz),(r()-.5)*.1);
    }
  }
  for(const [x,z,i] of [[1.99,4.04,0],[2,4.47,0],[2.32,4.58,1],[1.89,4.92,0],[2.21,5.05,1],
    [2.63,4.98,2],[1.79,5.43,1],[2.18,5.41,2],[2.61,5.29,2],[3.02,5.17,1]]){
    clump(b,x,0,z,.8+r()*.26,[poppy,daisy,gold][i],r);
  }
}

// The mat sits on the doorstone. Cropped herbs and glazed pots frame the
// entrance without narrowing the walking gap or blocking shop counters.
export function doorstep(b,house){
  if(['perfumery','dyer'].includes(house.id))return;
  const r=rng(733+Math.round(house.w*100)),z=house.d*.5+.447,x=house.w*.08;
  const dye=house.palette==='rose'?0x457976:0xaa6040;
  b.box(x,.153,z,1,.014,.38,dye);
  for(const dx of [-.43,-.36,.36,.43])b.box(x+dx,.162,z,.036,.005,.36,0xefd4a2);
  const px=-house.w*.32,cs=Math.cos(house.r),sn=Math.sin(house.r);
  if(streetClearance(house.x+px*cs+z*sn,house.z+z*cs-px*sn)<.32)return;
  pot(b,px,z,0,.76,0xbe704d);
  clump(b,px,.299,z,.76,house.palette==='rose'?daisy:poppy,r);
}
