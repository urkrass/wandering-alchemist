import {rng,mix} from './atelier.js';
const bark=0x865f48;
const twig=0x80644e;

// Each crown is built around the end of a visible branch. Large fused forms
// describe its species before the few flattened leaf blades are visible.
function leafCanopy(b,x,y,z,radius,shade,r,count=0,flat=.67){
  const angle=r()*6.28;
  b.thicket(x,y,z,radius*.90,radius*flat*.93,radius*.90,shade,Math.floor(r()*47));
  const lobes=flat<.50?3:4;
  for(let j=0;j<lobes;j++){
    const a=angle+j*6.28/lobes, q=.41+r()*.14, rise=(r()-.40)*.31;
    const tone=mix(shade,j%2?0x457e73:0xb0d8ae,.115);
    b.thicket(x+Math.cos(a)*radius*.54,y+rise*radius,z+Math.sin(a)*radius*.53,
      radius*q*1.28,radius*flat*q*1.25,radius*q*1.12,tone,Math.floor(r()*47));
  }
  if(count>22){
    // One shallow pair of lance-shaped reliefs follows the sweep of the crown.
    // Recess the ends in the curved surface to avoid detached leaf silhouettes.
    for(let k=0;k<2;k++){
      const a=angle+k*.72,dx=Math.cos(a),dz=Math.sin(a),width=radius*.092;
      const sx=x+dx*radius*.37,sz=z+dz*radius*.37,sy=y+flat*radius*.84;
      b.face([[sx-dx*.22*radius,sy,sz-dz*.22*radius],
        [sx-dz*width,sy+.022*radius,sz+dx*width],
        [sx+dx*.38*radius,sy-.23*flat*radius,sz+dz*.38*radius],
        [sx+dz*width,sy,sz-dx*width]],mix(shade,0xbee0ad,.32),'leaf');
    }
  }
}

function cypress(b,s,r){
  const tip=.24*s;
  b.beam([0,0,0],[tip,3.98*s,.06*s],.20*s,.21*s,bark,true);
  const tones=[0x296857,0x33745e,0x438064,0x56896b];
  for(let i=0;i<4;i++){
    const y=(1.08+i*.73)*s,rad=(.65-i*.116)*s,x=tip*i*.26;
    b.thicket(x,y,0,rad,(1.16-i*.11)*s,rad*.86,tones[i],Math.floor(r()*47));
    if(i<3){
      const angle=1.1+i*2.4;
      const px=x+Math.cos(angle)*rad*.48,pz=Math.sin(angle)*rad*.57;
      b.thicket(px,y-.18*s,pz,rad*.54,.57*s,rad*.49,mix(tones[i],0x83a98b,.21),Math.floor(r()*47));
    }
  }
}
function willowFronds(b,x,y,z,radius,angle,col){
  const dx=Math.cos(angle),dz=Math.sin(angle),sx=-dz,sz=dx;
  for(let i=0;i<4;i++){
    const a=i*.14-.21,length=radius*(1.04-i*.12);
    const root=[x+sx*a*radius,y+.17*radius,z+sz*a*radius];
    const middle=[root[0]+dx*.30*radius,root[1]-length*.30,root[2]+dz*.30*radius];
    const tip=[middle[0]+dx*.12*radius,middle[1]-length*.70,middle[2]+dz*.12*radius];
    const w=radius*.12;
    b.face([root,[middle[0]+sx*w,middle[1],middle[2]+sz*w],tip,[middle[0]-sx*w,middle[1],middle[2]-sz*w]],mix(col,0x9ab680,i*.09),'leaf');
    b.beam(root,middle,.014,.014,mix(col,twig,.45),true,'leaf');
  }
}
function cedar(b,s,r){
  const trunk=[[0,0,0],[-.11,1.3,.07],[.10,2.55,.02],[-.14,4.1,-.08]];
  for(let i=1;i<trunk.length;i++)b.beam(trunk[i-1].map(v=>v*s),trunk[i].map(v=>v*s),(.54-i*.10)*s,(.54-i*.10)*s,bark,true);
  for(let j=0;j<10;j++){
    const a=j*2.39+.3, level=1.25+j*.27,len=(2.05-j*.12)*s,px=Math.cos(a)*len,pz=Math.sin(a)*len;
    b.beam([0,level*s,0],[px*.72,level*s+.13,pz*.72],.19*s,.17*s,bark,true);
    b.beam([px*.72,level*s+.13,pz*.72],[px,level*s+.47,pz],.12*s,.105*s,twig,true);
    leafCanopy(b,px*.84,level*s+.58,pz*.84,(1.28-j*.043)*s,mix(0x2b7165,0x63ab8f,j*.066),r,23,.42);
  }
  leafCanopy(b,0,4.17*s,0,.94*s,0x5ca185,r,24,.61);
}
function broadleaf(b,s,r,type){
  const olive=type==='olive',willow=type==='willow';
  const base=olive?0x81ae82:willow?0x4da48d:0x449276;
  const thick=(olive?.36:.42)*s;
  b.beam([0,0,0],[-.13*s,1.17*s,.10*s],thick,thick,bark,true);
  b.beam([-.13*s,1.0*s,.10*s],[.14*s,2.65*s,-.04*s],thick*.7,thick*.7,olive?0x88795e:0x807055,true);
  for(let i=0;i<(olive?5:6);i++){
    const a=i*2.4+r()*.35, spread=(.75+r()*.70)*s, px=Math.cos(a)*spread,pz=Math.sin(a)*spread;
    const y0=(.9+i*.15)*s,y1=(1.65+i*.14+r()*.4)*s, y2=(olive?2.65:3.05)*s+(r()-.3)*.85*s;
    b.beam([0,y0,0],[px*.47,y1,pz*.47],thick*.53,thick*.56,bark,true);
    b.beam([px*.47,y1,pz*.47],[px,y2,pz],thick*.29,thick*.29,twig,true);
    const radius=(olive?.81:willow?.88:1.16)*s*(.84+r()*.28);
    const shade=mix(base,olive?0xbdc8a3:0x96bb80,r()*.37);
    leafCanopy(b,px,y2,pz,radius,shade,r,olive?21:26,olive?.50:willow?.62:.72);
    if(willow){
      for(let j=0;j<3;j++){
        const angle=a+(j-1)*.95;
        willowFronds(b,px+Math.cos(angle)*radius*.70,y2-.12*radius,pz+Math.sin(angle)*radius*.70,radius,angle,shade);
      }
    }
    if(olive){
      for(let j=0;j<3;j++){
        const angle=a+j*2.38;
        const side=.66*radius,x=px+Math.cos(angle)*side,z=pz+Math.sin(angle)*side;
        b.spindle(x,y2-.17*radius,z,.057*s,.073*s,.052*s,j%2?0x535d46:0x75804d,0,'leaf');
      }
    }
  }
  leafCanopy(b,.04*s,(olive?3.20:3.67)*s,0,(olive?.87:1.19)*s,mix(base,0x9cc998,.23),r,30,.65);
  for(let i=0;i<5;i++){
    const a=i*1.24+r()*.24;b.beam([0,.27*s,0],[Math.cos(a)*.54*s,.032,Math.sin(a)*.54*s],.11*s,.13*s,bark,true);
  }
}
export function tree(b,x,z,s,type,seed){
  const r=rng(seed);b.frameAt(x,0,z,r()*6.28,()=>{if(type==='cypress')cypress(b,s,r);else if(type==='cedar')cedar(b,s,r);else broadleaf(b,s,r,type);});
}
export function tufts(b,x,z,s,r,flowers=false){
  const stem=0x41836d;
  for(let j=0;j<5;j++){
    const dx=(r()-.5)*.38*s,dz=(r()-.5)*.37*s,y=(.20+r()*.24)*s,lean=(r()-.5)*.24*s,w=.035*s;
    b.face([[x+dx-w,.01,z+dz],[x+dx+w,.01,z+dz+.018],[x+dx+lean,y,z+dz+.04]],mix(stem,0x88b78a,r()*.60),'leaf');
    if(flowers)b.spindle(x+dx+lean,y,z+dz+.04,.047*s,.045*s,.047*s,flowers===true?0xece2bb:flowers,0,'leaf');
  }
}
export function lavender(b,x,z,s,r){
  for(let j=0;j<7;j++){
    const a=j*2.45,dx=Math.cos(a),dz=Math.sin(a);
    const reach=(.13+r()*.18)*s,height=(.30+r()*.22)*s;
    const px=x+dx*reach,pz=z+dz*reach;
    const stem=mix(0x536f58,0x9aa276,r()*.48);
    b.beam([x,.035,z],[px,height,pz],.020*s,.020*s,stem,true,'leaf');
    const leafX=x+dx*reach*.62,leafZ=z+dz*reach*.62;
    b.face([[leafX,height*.55,leafZ],[leafX-dz*.044*s,height*.65,leafZ+dx*.044*s],
      [leafX+dx*.12*s,height*.76,leafZ+dz*.12*s],[leafX+dz*.037*s,height*.61,leafZ-dx*.037*s]],
      mix(stem,0xa9b48f,.38),'leaf');
    const shade=mix(0x66558f,0xa38abb,r()*.76);
    for(let k=0;k<4;k++){
      const tier=(.052-.007*k)*s, yy=height+k*.039*s;
      b.spindle(px+dx*k*.006*s,yy,pz+dz*k*.006*s,tier,.045*s,tier*.89,
        mix(shade,0xc7aeda,k*.12),0,'leaf',a+k*.65);
    }
  }
}
