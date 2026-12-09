import {rng,mix} from './atelier.js';
import {colors} from './architecture.js';
import {fountainCenter} from './fountain.js';
const {stone,timber,litWood,brass}=colors;
const copper=0xc37554,darkMetal=0x376772;
export function pot(b,x,z,y,s,col=0xb27356){
  b.cyl(x,y+.23*s,z,.26*s,.155*s,.42*s,col,12);b.cyl(x,y+.455*s,z,.291*s,.261*s,.08*s,mix(col,0xe8ba88,.26),12);
  b.cyl(x,y+.494*s,z,.216*s,.21*s,.011*s,0x594b39,12);
}
export function bottle(b,x,y,z,s,col){
  b.cyl(x,y+.125*s,z,.11*s,.106*s,.25*s,col,10,'metal');b.cyl(x,y+.275*s,z,.044*s,.109*s,.058*s,col,10,'metal');
  b.cyl(x,y+.333*s,z,.043*s,.044*s,.078*s,col,9,'metal');b.cyl(x,y+.386*s,z,.044*s,.042*s,.03*s,0xb49770,8);
  b.box(x,y+.14*s,z+.104*s,.115*s,.107*s,.012*s,0xe1cb9a);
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
export function workshop(b){
  const r=rng(715);b.frameAt(-9.32,0,-.05,.07,()=>{
    // Stone threshold, exterior service bench, shelves of retired formulae.
    for(let i=0;i<13;i++)b.box(-2.97+i*.49,.027,1.28,.467,.055,2.3,mix(stone,0xe0c59c,r()*.26));
    awning(b,.12,2.55,2.02,5.83,1.88,[0x467f80,0xece8d7,0xece8d7]);
    plankTable(b,.8,1.18,2.10,.77,.87);
    b.cyl(.81,1.15,1.19,.40,.29,.45,copper,17,'metal');
    b.cyl(.81,1.44,1.19,.18,.40,.17,0xc38354,17,'metal');
    b.cyl(.81,1.61,1.19,.092,.18,.18,copper,14,'metal');
    b.beam([.81,1.69,1.19],[1.03,1.82,1.19],.11,.1,copper,true,'metal');
    b.beam([1.03,1.82,1.19],[1.49,1.58,1.17],.089,.09,brass,true,'metal');
    b.beam([1.49,1.58,1.17],[1.50,1.39,1.17],.058,.06,brass,true,'metal');
    bottle(b,1.49,.931,1.17,1.15,0x647d69);
    for(let i=0;i<4;i++)bottle(b,.06,.932,1.02+i*.12,.64+r()*.24,[0xb38e55,0x68877e,0x8e6759][i%3]);
    plankTable(b,-1.63,1.46,1.57,.75,.65);
    b.spindle(-1.65,.77,1.43,.53,.12,.29,0x805343,1);b.box(-1.61,.88,1.45,.78,.075,.39,litWood,0,-.22);
    b.beam([-1.99,.87,1.45],[-2.34,.88,1.4],.082,.077,brass,true,'metal');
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
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,c=(i+1)*Math.PI/6,pt=f=>[Math.cos(f)*rad,Math.sin(f)*rad,0];
      b.beam(pt(a),pt(c),.074,.09,0x584a3e);
      if(i%2===0)b.beam([0,0,0],pt(a),.044,.042,litWood);
    }
    b.beam([0,0,-.082],[0,0,.08],.14,.14,brass,true,'metal');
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
export function market(b){
  const r=rng(6684);
  b.frameAt(7.1,0,4.58,-.22,()=>{
    awning(b,0,2.1,.31,3.38,1.69,[0x5686a1,0xf4eee0,0xf4eee0]);
    for(const side of [-1,1])wagonWheel(b,side*.99,.41,.16,.41);
    plankTable(b,0,-.2,3.04,.85,.86);
    for(let k=0;k<3;k++){
      const cx=(k-1)*.93;
      crate(b,cx,.91,-.17,.87,.71,.20,r);
      for(let j=0;j<21;j++){
        const dx=(j%5-2)*.145+(r()-.5)*.05,dz=(Math.floor(j/5)-1.6)*.133;
        b.spindle(cx+dx,1.11+Math.sin(j*1.3)*.03,-.17+dz,.086,.087,.084,mix(k===1?0xa14e34:0xe88637,k===1?0xd98855:0xffbd67,r()*.71),0);
        if(j%6===0)b.sprig(cx+dx,1.21,-.17+dz,.107,r()*5,.5,0x687a4f);
      }
    }
    crate(b,-1.99,.025,-.46,.78,.73,.53,r);crate(b,-1.88,.57,-.44,.69,.61,.45,r);
    pot(b,2.18,-.13,0,1.14,0xaa8068);
    // Three strings of drying orange wheels.
    for(let k=0;k<3;k++){
      const x=(k-1)*.71;
      b.beam([x,2.04,-.41],[x,1.42,-.41],.017,.019,litWood);
      for(let j=0;j<4;j++)b.spindle(x,1.45+j*.129,-.41,.088,.084,.032,0xcb8452,1);
    }
  });
}
export function garden(b){
  const r=rng(252);
  b.frameAt(9.33,0,-8.39,-.19,()=>{
    // Timber cold frames with sea-green patinated hinges; the centre row is accessible.
    for(let j=0;j<3;j++){
      const x=(j-1)*1.41,z=-.74;
      b.box(x,.09,z,1.1,.18,2.22,0x78654a);
      for(let i=0;i<2;i++)b.box(x+(i-.5)*.98,.21,z,.115,.25,2.23,0xa48b66);
      for(let q of [-1,1])b.box(x,.22,z+q*1.08,1.08,.25,.12,litWood);
      for(let q=-1;q<2;q++)for(let k=-1;k<2;k++){
        const xx=x+q*.29+(r()-.5)*.10,zz=z+k*.58+(r()-.5)*.18;
        for(let j=0;j<3;j++)b.sprig(xx,.34+r()*.12,zz,.36+r()*.14,r()*6,.53,0x789170);
        for(let m=0;m<3;m++)b.spindle(xx+(r()-.5)*.19,.48+r()*.14,zz+(r()-.5)*.17,.047,.093,.046,mix(0x7866a1,0xc4a7d5,r()),0,'leaf');
      }
    }
    // Raised glass lid leaning open over a rear bed: internal panes made from thin milky highlights.
    for(let i=0;i<4;i++)b.beam([-2.02+i*1.34,.36,-1.89],[-2.02+i*1.34,1.35,-.91],.065,.06,darkMetal,true,'metal');
    for(const j of [0,.5,1])b.beam([-2.02,.36+.99*j,-1.89+.98*j],[2.00,.36+.99*j,-1.89+.98*j],.063,.06,darkMetal,true,'metal');
    for(let k=0;k<3;k++){const x=-1.92+k*1.34;
      b.face([[x,.46,-1.78],[x+.18,.46,-1.78],[x+.74,1.24,-1.0],[x+.56,1.24,-1.0]],0xa9b9a8,'metal');
    }
    for(let j=0;j<4;j++)pot(b,2.48+(j%2)*.43,-.13-Math.floor(j/2)*.44,0,.68+r()*.41);
    for(let j=0;j<6;j++){const x=-2.32+j*.93;
      b.beam([x,0,-2.46],[x,.87,-2.46],.10,.10,litWood,true);
      if(j<5)b.beam([x,.66,-2.46],[x+.93,.66,-2.46],.075,.07,timber,true);
    }
  });
}
export function sluice(b){
  b.frameAt(-10.4,0,-8.12,.06,()=>{
    for(let j=0;j<11;j++)b.box(-2.57+j*.50,.075,-.36,.472,.14,1.41,mix(litWood,0xac8a60,(j%4)*.12));
    for(let x of [-2.75,-1.28,.28,2.72]){
      b.beam([x,-.24,-1.00],[x,.99,-1.0],.13,.14,timber,true);
    }
    b.beam([-2.75,.81,-1],[2.72,.81,-1],.048,.046,0x958564,true);
    // The sluice spindle turns a chain over three cogs. One wooden handwheel is accessible from the bank.
    wagonWheel(b,-1.54,.99,.30,.54);
    b.box(-1.54,.47,.22,.17,.79,.22,timber);
    b.beam([-1.54,.99,.28],[-1.54,.99,-1.02],.13,.14,0x777361,true,'metal');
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
export function furnishings(b){
  const r=rng(6452);
  const bench=(x,z,rot)=>b.frameAt(x,0,z,rot,()=>{
    for(let j=0;j<3;j++)b.box(0,.39,(j-1)*.14,1.42,.085,.12,mix(litWood,0xb2956c,j*.18));
    for(let dx of [-.57,.57]){b.box(dx,.19,0,.13,.40,.34,darkMetal);b.box(dx,.56,-.21,.07,.62,.065,darkMetal);}
    b.box(0,.78,-.22,1.47,.17,.07,litWood);
  });
  bench(2.50,-2.16,-1.12);bench(-4.94,1.26,.33);bench(10.98,-5.26,-1.25);
  // A folding sandwich board, copper lantern posts, a rope flight of laundry, and handcart.
  for(const [x,z,rotation] of [[-5.15,1.26,.25],[5.43,4.15,-.18]]){
    b.frameAt(x,0,z,rotation,()=>{
      b.box(0,.54,0,.57,.96,.09,litWood,-.14);b.box(0,.58,.059,.45,.70,.033,0x505f54,-.14);
      b.box(0,.50,-.27,.48,.91,.065,litWood,.21);
      for(let i=0;i<3;i++)b.box(-.022,.69-i*.104,.103,.22+r()*.08,.017,.019,0xc5bda1,-.14);
    });
  }
  for(const [x,z] of [[-4.45,5.1],[5.53,7.96],[4.26,-3.63]]){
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
  ruralBridge(b,-15.1,-9.55,.02,4.7);ruralBridge(b,-7.48,-16.0,Math.PI/2,4.80);
}
export function interior(b){
  b.frameAt(-9.2,0,-1.8,.07,()=>{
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
