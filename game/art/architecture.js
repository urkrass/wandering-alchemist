import {mix,rng} from './atelier.js';
const stone=0xdbd9c9, timber=0x654d43, litWood=0x9f755b, brass=0xe2b25b;
const palettes={
  rose:[0xf0b5a2,0x2c696d,0xc66b56,0xe38b70],lichen:[0xc4d8c8,0x376675,0x4f6a79,0x708b97],
  ochre:[0xf0cf97,0x447c83,0xc67b62,0xe09a74],ivory:[0xf0e7ce,0x477789,0x588281,0x78a29b]
};
function blockwall(b,w,d,h,col,r){
  b.box(0,h*.5,0,w,h,d,col);
  for(const side of [[0,d/2+.015,0,w],[0,-d/2-.015,Math.PI,w],[w/2+.015,0,Math.PI/2,d],[-w/2-.015,0,-Math.PI/2,d]]){
    b.frameAt(side[0],0,side[1],side[2],()=>{
      b.box(0,.12,0,side[3]+.05,.25,.13,0xaab6a9);
      for(let j=0;j<2;j++){
        let off=(r()-.5)*(side[3]-.9), sy=.28+r()*.35;
        for(let k=0;k<3;k++)b.box(off+(k-1)*.235,(k%2)*.105+sy,.013,.17+r()*.1,.085,.035,mix(col,0xb1b3a1,.2+r()*.28));
      }
    });
  }
  // Alternating quoin stones at exposed corners.
  for(const x of [-1,1]) for(const z of [-1,1]) for(let j=0;j<h/.32;j++){
    const len=j%2?.25:.41;
    b.box(x*(w/2-.1),j*.32+.15,z*(d/2-.08),len,.27,j%2?.4:.24,mix(stone,col,r()*.28));
  }
}
function windowUnit(b,x,y,z,s,shutter,r){
  b.frameAt(x,y,z,0,()=>{
    const w=.75*s,h=1.08*s;
    b.box(0,0,.027,w+.19,h+.17,.12,0xebe8d9);
    b.box(0,0,.10,w,h,.09,0x3c474c);
    b.box(0,0,.151,w*.83,h*.84,.025,0x4b818e);
    b.box(-w*.20,h*.16,.169,w*.32,h*.32,.018,0xafcecf);
    b.box(0,0,.18,.046,h,.05,timber);b.box(0,-h*.02,.18,w,.05,.05,timber);
    b.box(0,-h/2-.09,.115,w+.3,.102,.29,0xc7d4c6);
    for(const d of [-1,1]){
      const sx=d*(w*.5+.17*s);b.box(sx,0,.07,.28*s,h+.02,.095,shutter);
      for(let j=0;j<6;j++) b.box(sx,-h*.4+j*h*.15,.14,.23*s,.05,.045,mix(shutter,0xb2cbbe,r()*.38),.16);
      for(const dy of [-h*.38,h*.38]) b.box(sx,dy,.145,.26*s,.034,.025,0x665b4b);
    }
  });
}
function carvedDoor(b,x,z,h,col){
  b.frameAt(x,0,z,0,()=>{
    const w=1.05, top=h*.56;
    b.box(0,top*.48,.035,w+.27,top,.17,0xe4e3d1);
    b.box(0,top*.49,.142,w,top*.97,.07,0x483b34);
    for(let i=0;i<6;i++)b.box((i-2.5)*.148,top*.46,.186,.14,top*.88,.055,mix(col,timber,i*.035+.22));
    for(const y of [top*.24,top*.72])b.box(0,y,.23,.92,.073,.055,litWood);
    b.box(.32,top*.46,.262,.07,.12,.08,brass);
    b.box(0,.073,.32,1.53,.146,.65,stone);
    for(let i=0;i<7;i++){
      const a=(i+.5)*Math.PI/7,rad=.6;
      b.box(rad*Math.cos(a),top+.19*Math.sin(a)-.025,.1,.23,.18,.24,mix(stone,0xf4ecda,i*.07),0,0,a-Math.PI/2);
    }
  });
}
function stack(b,x,z,h,rand){
  b.box(x,h+.60,z,.65,1.2,.63,0xe4cfb9);
  for(let i=0;i<8;i++)b.box(x+(rand()-.5)*.3,h+.11+rand()*.90,z+.319,.20,.09,.02,0xc58d7c);
  b.box(x,h+1.22,z,.80,.17,.78,stone);
  for(const j of [-.18,.18]){
    b.cyl(x+j,h+1.48,z,.11,.14,.41,0xaa6852,10);
    b.cyl(x+j,h+1.69,z,.147,.14,.08,0xc78a64,10);
    b.cyl(x+j,h+1.736,z,.074,.074,.008,0x4c433f,10);
  }
}
// Each roof strip has a raised curved lip, tapered courses, individual tile pigments and recessed eaves.
function tiles(b,w,d,h,rise,p,r){
  const rz=d*.5+.34,ex=w*.5+.34,step=.39,rows=Math.ceil(rz/.60),cols=Math.ceil(ex*2/step);
  for(const side of [-1,1]){
    const point=(x,dist,lift=0)=>[x,h+rise*(1-dist/rz)+lift,side*dist];
    let face=[point(-ex,0),point(ex,0),point(ex,rz),point(-ex,rz)];
    if(side===1)face.reverse();b.face(face,0x784f3f);
    b.box(0,h-.10,side*rz,ex*2+.06,.16,.13,timber);
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const x=-ex+(i+.5)*(2*ex/cols),half=ex/cols,start=j*rz/rows,end=(j+1)*rz/rows+.015,stepY=.02;
      let pigment=mix(p[2],p[3],.37+r()*.35);
      let left=[point(x-half,start,stepY),point(x-half*.19,start,.079),point(x-half*.14,end,.107),point(x-half,end,.043)];
      let right=[point(x-half*.19,start,.079),point(x+half,start,.028),point(x+half,end,.052),point(x-half*.14,end,.107)];
      if(side===1){left.reverse();right.reverse();}
      b.face(left,mix(pigment,0xffc2a1,.11));b.face(right,pigment);
      b.face([point(x-half,end,.043),point(x-half*.14,end,.107),point(x+half,end,.052),point(x+half,end,.012),point(x-half,end,.009)],mix(pigment,timber,.33));
    }
  }
  for(let i=0,n=Math.ceil(2*ex/.47);i<n;i++)
    b.box(-ex+(i+.5)*2*ex/n,h+rise+.055,0,ex*2/n-.018,.14,.21,mix(p[2],p[3],r()*.6),0,0,(r()-.5)*.022);
  for(const x of [-ex,ex])for(const side of [-1,1]) b.beam([x,h-.085,side*rz],[x,h+rise,0],.12,.13,litWood);
}
// The tollhouse's slate-blue sheet roof and the lookout's oxidised copper
// roof have continuous folded seams. They identify the market and hilltop
// at a distance, beside the heavier, overlapping clay roofs of the homes.
function foldedRoof(b,w,d,h,p){
  const rz=d*.5+.33,ex=w*.5+.30,rise=1.46,n=Math.ceil(2*ex/.54);
  for(const side of [-1,1]){
    const point=(x,t,lift=0)=>[x,h+rise*(1-t)+lift,side*t*rz];
    for(let j=0;j<n;j++){
      const x=-ex+(2*ex)*j/n,next=-ex+(2*ex)*(j+1)/n;
      const coords=[point(x,0),point(next,0),point(next,1),point(x,1)];
      if(side===1)coords.reverse();
      b.face(coords,mix(p[2],p[3],.25+(j%3)*.085));
      b.beam(point(x,0,.035),point(x,1,.035),.040,.056,mix(p[2],p[3],.77),false,'metal');
    }
    b.box(0,h-.06,side*rz,2*ex+.04,.11,.085,p[2]);
    for(const x of [-ex,ex])b.beam(point(x,0,.02),point(x,1,.02),.075,.095,p[2]);
  }
  b.box(0,h+rise+.055,0,ex*2+.07,.11,.15,mix(p[2],p[3],.67),0,0,0,'metal');
}
export function house(body,roof,h,index){
  const r=rng(54854+index*379),p=palettes[h.palette],w=h.w,d=h.d,y=h.h;
  body.frameAt(h.x,0,h.z,h.r,()=>{
    blockwall(body,w,d,y,p[0],r);
    for(const x of [-w/2,w/2]) body.face([[x,y,-d/2],[x,y,d/2],[x,y+1.45,0]],p[0]);
    body.box(0,y-.16,d/2+.02,w+.12,.13,.15,mix(p[0],stone,.7));
    carvedDoor(body,w*.08,d/2,y,p[1]);
    for(const x of [-w*.32,w*.33]){
      windowUnit(body,x,1.55,d/2+.017,.91,p[1],r);
      if(y>3.1) windowUnit(body,x,y-.66,d/2+.017,.65,p[1],r);
    }
    for(const side of [-1,1]) body.frameAt(side*w*.5,0,0,side*Math.PI/2,()=>{
      windowUnit(body,0,1.72,.018,.87,p[1],r);windowUnit(body,-d*.18,y+.23,.02,.59,p[1],r);
    });
    // Modest timber gutter and downpipe with rounded joints.
    body.beam([-w*.5-.19,y-.12,d*.5+.32],[w*.5+.2,y-.12,d*.5+.32],.105,.10,0x78685a,true,'metal');
    body.beam([w*.47,y-.14,d*.5+.3],[w*.47,.23,d*.5+.14],.1,.1,0x78685a,true,'metal');
    if(h.id==='perfumery'){
      body.box(0,2.53,d/2+.215,3.2,.37,.15,0x316b6d);
      body.box(0,2.72,d/2+.21,3.35,.06,.19,brass);
      // Lattice of a climbing espalier.
      for(let i=0;i<4;i++)body.beam([-w*.49+i*.22,.15,d*.5+.16],[-w*.35+i*.16,2.1+i*.25,d*.5+.21],.062,.07,litWood,true);
    }
  });
  roof.frameAt(h.x,0,h.z,h.r,()=>{
    if(h.palette==='lichen'||h.palette==='ivory')foldedRoof(roof,w,d,y,p);
    else tiles(roof,w,d,y,1.46,p,r);
    stack(roof,-w*.3,-d*.19,y+1.03,r);
    if(index===2||index===5){
      roof.box(w*.20,y+1.63,-.02,.83,.51,.86,p[0]);
      for(let j=0;j<3;j++)roof.box(w*.20+(j-1)*.21,y+1.66,.42,.1,.23,.035,timber);
      roof.box(w*.20,y+1.96,-.02,1.1,.18,1.03,p[2]);
      roof.cyl(w*.2,y+2.24,0,.015,.04,.44,0x514b42,8,'metal');
    }
    if(index===0 || index===4){
      const dx=w*.27,dz=d*.24,base=y+.75;
      roof.box(dx,base+.15,dz,.86,.64,.6,p[0]);
      roof.box(dx,base+.1,dz+.32,.56,.43,.04,0x4c5350);
      roof.box(dx,base+.1,dz+.35,.04,.43,.045,litWood);
      roof.box(dx,base+.52,dz,.97,.13,.87,p[3],-.20);
    }
  });
}
export const colors={stone,timber,litWood,brass};
// Masonry voussoirs close a true three-dimensional arch; the opening remains clear.
export function arch(b,x,y,z,r,inner,depth,angle,col){
  b.frameAt(x,y,z,angle,()=>{
    const n=13;
    for(let j=0;j<n;j++){
      const a=j*Math.PI/n+.009,c=(j+1)*Math.PI/n-.009;
      const rr=j===6?r+.08:r;
      const pt=(ang,rad,dz)=>[Math.cos(ang)*rad,Math.sin(ang)*rad,dz];
      const front=[pt(a,inner,depth*.5),pt(a,rr,depth*.5),pt(c,rr,depth*.5),pt(c,inner,depth*.5)];
      const back=front.map(p=>[p[0],p[1],-depth*.5]);
      const pigment=mix(col,0xf1e5cf,(j*7%11)*.021);
      b.face(front,pigment);b.face(back.slice().reverse(),pigment);
      for(let k=0;k<4;k++)b.face([front[k],back[k],back[(k+1)%4],front[(k+1)%4]],mix(pigment,0x8c806c,k===3?.16:.05));
    }
  });
}
export function landmarks(b){
  // Ferry tollhouse: four open belfry arches, an actual suspended bell, and an octagonal copper spire.
  const h={x:8.6,z:1,w:4.8,d:4.8,h:3.85,r:-.13};
  b.frameAt(h.x,0,h.z,h.r,()=>b.frameAt(1.32,0,-.80,0,()=>{
    const p=0xb8a27e;
    b.box(0,3.15,0,1.76,6.30,1.76,p);
    for(let j=0;j<16;j++)for(const X of [-1,1])for(const Z of [-1,1]){
      const l=j%2?.29:.43;b.box(X*.77,.21+j*.36,Z*.77,l,.30,j%2?.43:.29,mix(0xc8b594,p,(j%4)*.13));
    }
    for(const y of [4.22,5.51,6.24])b.box(0,y,0,1.93,.13,1.93,0xcbbb9a);
    // Clock faces: blue enamel, gilt bezel and hands set to the old ferry hour.
    for(const ang of [0,Math.PI/2]){
      b.frameAt(0,5.58,0,ang,()=>{
        const cx=0,cy=-.02,zz=.891;
        for(let j=0;j<24;j++){
          const a=j*Math.PI/12,n=(j+1)*Math.PI/12;
          const pt=(rr,aa,d)=>[cx+Math.cos(aa)*rr,cy+Math.sin(aa)*rr,zz+d];
          b.face([pt(0,a,.01),pt(.53,a,.01),pt(.53,n,.01)],0x255965);
          b.face([pt(.51,a,.023),pt(.58,a,.023),pt(.58,n,.023),pt(.51,n,.023)],0xc9af75,'metal');
          if(j%2===0)b.beam(pt(.40,a,.032),pt(.48,a,.032),.028,.025,0xe8d6a8);
        }
        b.beam([cx,cy,zz+.05],[-.26,.12,zz+.05],.040,.027,0xf0d693);
        b.beam([cx,cy,zz+.06],[.042,.37,zz+.06],.027,.021,0xf0d693);
      });
    }
    for(const X of [-1,1])for(const Z of [-1,1])b.box(X*.72,6.83,Z*.72,.32,1.07,.32,0xdacbb5);
    for(let j=0;j<4;j++)b.frameAt(0,0,0,j*Math.PI/2,()=>arch(b,0,7.25,.73,.89,.54,.32,0,0xe2d8c4));
    b.box(0,8.05,0,1.96,.16,1.96,0xe4ddcd);
    b.beam([-.73,7.68,0],[.73,7.68,0],.12,.14,timber);
    b.cyl(0,7.28,0,.16,.27,.48,0xa67e4d,13,'metal');b.cyl(0,7.0,0,.27,.42,.17,0xa98656,13,'metal');
    b.spindle(0,6.87,0,.093,.14,.093,0x745845,1,'metal');
    b.cyl(0,8.25,0,.84,1.39,.28,0x407e80,4,'metal');
    b.cyl(0,8.74,0,.33,.96,.72,0x549094,8,'metal');
    b.cyl(0,9.28,0,.1,.34,.38,0x78aba2,8,'metal');
    b.spindle(0,9.55,0,.13,.14,.13,0xb59863,1,'metal');
    b.beam([0,9.59,0],[0,10.05,0],.042,.045,0x7c7259,true,'metal');
    b.face([[0,9.95,0],[.50,9.87,0],[0,9.73,0]],0x8b8e76,'metal');
  }));
  // Vine portico attached to the baker. An independent timber gallery projects from the west house.
  b.frameAt(.9,0,-7.6,.07,()=>{
    for(let x of [-1.99,0,1.99]){
      b.box(x,.15,2.99,.35,.30,.41,stone);b.box(x,.95,2.99,.20,1.43,.24,0xcdbba4);
      b.box(x,1.65,2.99,.35,.11,.38,0xcbb693);
    }
    for(let x of [-1,1])arch(b,x,1.68,2.99,1.1,.90,.28,0,0xdfcfba);
    b.box(0,2.78,2.99,4.4,.13,.38,stone);
    for(let j=0;j<13;j++)b.beam([-2.11+j*.35,2.78,3.21],[-2.11+j*.35,3.15,1.76],.10,.077,litWood);
  });
  b.frameAt(-10,0,11.1,-.38,()=>{
    const z=2.23;b.box(0,1.94,z,3.58,.13,.82,litWood);
    for(let i=0;i<15;i++)b.box(-1.62+i*.233,2.23,z+.35,.062,.51,.065,timber);
    b.box(0,2.50,z+.35,3.62,.075,.088,litWood);
    for(let x of [-1.48,-.52,.52,1.48])b.beam([x,1.28,1.99],[x,1.91,2.59],.086,.086,timber);
  });
}
