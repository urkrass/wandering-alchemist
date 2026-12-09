import {rng,mix} from './atelier.js';
const bark=0x746046;
const twig=0x706548;
// Painted groups of five solid blades stay legible at isometric game scale.
// Small, overlapping shells give the crowns a lobed silhouette while larger colour
// masses follow the branching structure. These surfaces use no cutout texture.
function leafCluster(b,x,y,z,size,heading,col,r){
  const cs=Math.cos(heading),sn=Math.sin(heading);
  for(let j=0;j<5;j++){
    const t=j/5,turn=(j%2?1:-1)*(.58+r()*.41),a=heading+turn;
    const bx=x+cs*(t-.41)*size*.42,by=y+(t-.41)*size*.17,bz=z+sn*(t-.41)*size*.42;
    const dx=Math.cos(a)*size*(.31+r()*.18),dz=Math.sin(a)*size*(.31+r()*.18);
    const wx=-Math.sin(a)*size*.074,wz=Math.cos(a)*size*.074,tilt=size*(.10+r()*.10);
    b.face([[bx,by,bz],[bx+dx*.43+wx,by+tilt*.34,bz+dz*.43+wz],
      [bx+dx,by+tilt,bz+dz],[bx+dx*.53-wx,by+tilt*.57,bz+dz*.53-wz]],col,'leaf');
  }
}
function leafCanopy(b,x,y,z,radius,shade,r,count=38,flat=.67){
  const base=mix(shade,0x516b50,.23);
  b.thicket(x,y-.03,z,radius*.77,radius*flat*.73,radius*.72,base,Math.floor(r()*47));
  // Asymmetric clumps overlap into a single locally shaded crown.
  for(let j=0;j<7;j++){
    const a=j*2.399+1.22, v=(j+.5)/7*1.7-.75, s=Math.sqrt(Math.max(0,1-v*v));
    const q=.44+r()*.18, cc=mix(base,v<0?0x49644b:0xa7a875,v<0?.09:Math.max(0,v)*.28);
    b.thicket(x+Math.cos(a)*s*radius*.65,y+v*radius*flat*.64,z+Math.sin(a)*s*radius*.67,
      radius*q*1.32,radius*flat*q*.68,radius*q*.97,cc,Math.floor(r()*47));
  }
  for(let k=0;k<count;k++){
    const a=r()*Math.PI*2,v=r()*1.71-.66,s=Math.sqrt(Math.max(0,1-v*v)),rad=radius*(.91+r()*.11);
    const px=x+Math.cos(a)*s*rad,py=y+v*flat*rad,pz=z+Math.sin(a)*s*rad,size=radius*(.57+r()*.45);
    const tint=mix(shade,v<-.15?0x526c52:0xb7b07a,v<-.15?.12+r()*.12:Math.max(0,v)*.26+r()*.18);
    leafCluster(b,px,py,pz,size,a+(r()-.5)*1.5,tint,r);
  }
}
function cypress(b,s,r){
  const dark=0x485e4c;
  b.beam([0,.02,0],[.12,3.75*s,.07],.25*s,.22*s,bark,true);
  for(let j=0;j<10;j++){
    const t=j/9,y=(.9+t*3.55)*s;
    const radius=(.08+.67*Math.pow(Math.sin(Math.PI*(.10+t*.89)),.64))*(1-.38*t)*s;
    const x=.12*s*Math.sin(t*3),z=.10*s*Math.cos(t*2.8);
    leafCanopy(b,x,y,z,radius,mix(dark,0x9b9e67,t*.43),r,9,.83);
  }
}
function cedar(b,s,r){
  const trunk=[[0,0,0],[-.11,1.3,.07],[.10,2.55,.02],[-.14,4.1,-.08]];
  for(let i=1;i<trunk.length;i++)b.beam(trunk[i-1].map(v=>v*s),trunk[i].map(v=>v*s),(.54-i*.10)*s,(.54-i*.10)*s,bark,true);
  for(let j=0;j<10;j++){
    const a=j*2.39+.3, level=1.25+j*.27,len=(2.05-j*.12)*s,px=Math.cos(a)*len,pz=Math.sin(a)*len;
    b.beam([0,level*s,0],[px*.72,level*s+.13,pz*.72],.19*s,.17*s,bark,true);
    b.beam([px*.72,level*s+.13,pz*.72],[px,level*s+.47,pz],.12*s,.105*s,twig,true);
    leafCanopy(b,px*.84,level*s+.58,pz*.84,(1.28-j*.043)*s,mix(0x3e6153,0x829071,j*.066),r,23,.42);
  }
  leafCanopy(b,0,4.17*s,0,.94*s,0x708a71,r,24,.61);
}
function broadleaf(b,s,r,type){
  const olive=type==='olive',willow=type==='willow';
  const base=olive?0x858e65:willow?0x869668:0x76895c;
  const thick=(olive?.36:.42)*s;
  b.beam([0,0,0],[-.13*s,1.17*s,.10*s],thick,thick,bark,true);
  b.beam([-.13*s,1.0*s,.10*s],[.14*s,2.65*s,-.04*s],thick*.7,thick*.7,olive?0x88795e:0x807055,true);
  for(let i=0;i<(olive?6:8);i++){
    const a=i*2.4+r()*.35, spread=(.75+r()*.70)*s, px=Math.cos(a)*spread,pz=Math.sin(a)*spread;
    const y0=(.9+i*.15)*s,y1=(1.65+i*.14+r()*.4)*s, y2=(olive?2.65:3.05)*s+(r()-.3)*.85*s;
    b.beam([0,y0,0],[px*.47,y1,pz*.47],thick*.53,thick*.56,bark,true);
    b.beam([px*.47,y1,pz*.47],[px,y2,pz],thick*.29,thick*.29,twig,true);
    const radius=(olive?.81:willow?.88:1.16)*s*(.84+r()*.28);
    leafCanopy(b,px,y2,pz,radius,mix(base,olive?0xc0bd8e:0xbcb36b,r()*.33),r,olive?24:31,olive?.60:.74);
    if(willow){
      for(let j=0;j<13;j++){const f=r()*Math.PI*2,dx=px+Math.cos(f)*radius*.8,dz=pz+Math.sin(f)*radius*.8,len=.42+r()*.76;
        b.face([[dx-.075,y2,dz],[dx+.065,y2+.16,dz+.09],[dx+.055,y2-len,dz+.04]],mix(base,0xb4ba74,r()*.62),'leaf');}
    }
  }
  leafCanopy(b,.04*s,(olive?3.20:3.67)*s,0,(olive?.87:1.19)*s,mix(base,0xaeae75,.23),r,30,.65);
  for(let i=0;i<5;i++){
    const a=i*1.24+r()*.24;b.beam([0,.27*s,0],[Math.cos(a)*.54*s,.032,Math.sin(a)*.54*s],.11*s,.13*s,bark,true);
  }
}
export function tree(b,x,z,s,type,seed){
  const r=rng(seed);b.frameAt(x,0,z,r()*6.28,()=>{if(type==='cypress')cypress(b,s,r);else if(type==='cedar')cedar(b,s,r);else broadleaf(b,s,r,type);});
}
export function tufts(b,x,z,s,r,flowers=false){
  const stem=0x748151;
  for(let j=0;j<5;j++){
    const dx=(r()-.5)*.38*s,dz=(r()-.5)*.37*s,y=(.20+r()*.24)*s,lean=(r()-.5)*.24*s,w=.035*s;
    b.face([[x+dx-w,.01,z+dz],[x+dx+w,.01,z+dz+.018],[x+dx+lean,y,z+dz+.04]],mix(stem,0xb7ae71,r()*.60),'leaf');
    if(flowers)b.spindle(x+dx+lean,y,z+dz+.04,.047*s,.045*s,.047*s,flowers===true?0xece2bb:flowers,0,'leaf');
  }
}
export function lavender(b,x,z,s,r){
  for(let j=0;j<9;j++){
    const a=j*2.45,rad=.12+r()*.19,px=x+Math.cos(a)*rad*s,pz=z+Math.sin(a)*rad*s,py=(.30+r()*.22)*s;
    b.beam([x,.035,z],[px,py,pz],.019*s,.02*s,0x78906a,true,'leaf');
    b.spindle(px,py+.062*s,pz,.052*s,.117*s,.056*s,mix(0x76688b,0xb397b2,r()*.83),0,'leaf',a);
  }
}
