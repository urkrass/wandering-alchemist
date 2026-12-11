import * as T from 'three';
const walnut=0x78543d, honey=0xbe8e62, pine=0x497368, dark=0x334741, linen=0xe6d5a9;
const brass=0xca9e59, paper=0xf3e3bc, leather=0xa65a3e, ink=0x484941;

function table(a,w,d,y,paint){
  for(const x of [-1,1])for(const z of [-1,1]){
    a.box(x*(w/2-.10),y*.5,z*(d/2-.09),.10,y,.10,paint);
  }
  a.box(0,y-.10,0,w-.07,.16,d-.08,paint);
  a.box(0,y,0,w,.085,d,honey);
}
function flacon(a,x,y,z,scale,color,shape){
  a.frameAt(x,y,z,0,()=>{
    const profile=shape==='pear'?[[.07,0],[.14,.04],[.18,.17],[.14,.30],[.047,.40]]:
      [[.10,0],[.13,.03],[.13,.24],[.10,.28],[.054,.30]];
    const throat=profile.at(-1)[1];
    for(let i=1;i<profile.length;i++){
      const [r0,y0]=profile[i-1],[r1,y1]=profile[i];
      a.cyl(0,(y0+y1)*scale/2,0,r1*scale,r0*scale,(y1-y0)*scale,color,14,'metal');
    }
    a.cyl(0,(throat+.044)*scale,0,.047*scale,.045*scale,.1*scale,color,12,'metal');
    a.cyl(0,(throat+.102)*scale,0,.053*scale,.053*scale,.028*scale,brass,12);
    a.cyl(0,(throat+.14)*scale,0,.040*scale,.039*scale,.062*scale,honey,9);
    if(shape!=='pear')a.box(0,.16*scale,.124*scale,.128*scale,.097*scale,.009,paper);
  });
}
function ledger(a,x,y,z,w,rotation,cover=pine){
  a.frameAt(x,y,z,rotation,()=>{
    a.box(0,.016,0,w,.032,w*.64,cover);
    a.box(0,.048,0,w-.02,.034,w*.61,paper);
    for(const side of [-1,1]){
      a.box(side*w*.24,.072,0,w*.46,.025,w*.60,linen,0,0,side*-.032);
      for(let i=0;i<3;i++)a.box(side*w*.23,.087,(i-1)*w*.095,w*(i===1?.22:.29),.005,.008,ink);
    }
    a.box(.035,.091,-.01,.022,.009,w*.66,leather);
  });
}
function specimenBag(a){
  // The notebook is tucked beneath the satchel; leave its fore-edge and ribbon visible.
  a.frameAt(-.035,0,.01,-.16,()=>{
    a.box(0,.035,0,.72,.060,.47,pine);
    a.box(0,.081,0,.69,.055,.445,paper);
    a.box(0,.12,0,.72,.027,.47,pine);
    a.box(-.20,.1,.217,.037,.025,.09,leather,-.22);
  });
  a.box(.01,.29,-.02,.50,.31,.23,leather);
  a.box(.01,.45,-.01,.52,.065,.25,0x976145,0,0,.03);
  a.box(.01,.352,.11,.46,.15,.030,0xb87952,.07);
  for(const x of [-.152,.16]){
    a.box(x,.30,.134,.047,.21,.020,walnut);
    a.box(x,.31,.152,.064,.055,.013,brass);
    a.box(x,.309,.161,.039,.026,.007,walnut);
    a.box(x,.307,.166,.009,.033,.004,brass);
  }
  a.beam([-.083,.473,-.011],[-.065,.568,-.011],.033,.039,walnut);
  a.beam([-.065,.568,-.011],[.066,.568,-.011],.030,.039,walnut);
  a.beam([.066,.568,-.011],[.09,.473,-.011],.033,.039,walnut);
  for(let i=0;i<5;i++){
    const x=-.30+i*.034,tip=.70+Math.sin(i*3)*.058;
    a.beam([-.08,.45,-.047],[x,tip,-.053],.012,.014,pine);
    for(let flower=0;flower<4;flower++){
      const side=(flower%2?1:-1)*.013;
      a.spindle(x+side,tip-.047+flower*.021,-.053,.022,.025,.021,flower%2?0x8c7c9e:0xa896b0,1,'matte',i);
    }
  }
  ledger(a,.24,.125,.15,.34,.32);
}
function reagentStall(a){
  table(a,1.66,.75,.82,pine);
  for(const x of [-.75,-.02])a.box(x,1.17,-.29,.059,.80,.059,walnut);
  a.box(-.38,1.47,-.24,.90,.06,.27,honey);
  for(const [i,x] of [-.63,-.39,-.13].entries())
    flacon(a,x,1.50,-.24,.64,[0xaa7845,0x648578,0x8f7978,0x966b44][i]);
  for(const [i,x] of [-.52,-.19,.16].entries())
    flacon(a,x,.862,.11,.85+i*.08,[0xbf864c,0x4d8583,0x997143][i]);
  ledger(a,.52,.862,.11,.38,-.12);
}
function glassCart(a){
  table(a,1.64,.72,.81,0x477a7a);
  for(const side of [-1,1]){
    const ring=new T.TorusGeometry(.255,.029,6,18);
    const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2);
    a.geometry(ring,side*.77,.28,.10,1,1,1,turn,walnut);ring.dispose();
    for(let i=0;i<5;i++){
      const angle=i*Math.PI/5,c=Math.cos(angle)*.25,s=Math.sin(angle)*.25;
      a.beam([side*.77,.28+c,.1+s],[side*.77,.28-c,.1-s],.031,.031,honey);
    }
  }
  for(const [i,x] of [-.55,-.06,.46].entries())
    flacon(a,x,.856,i%2===0?-.065:.15,[1.15,1.38,.94][i],[0x82b5ab,0x6d9fb0,0xabbd9b][i],'pear');
  a.box(.16,.91,-.19,.43,.12,.13,walnut);
  for(let i=0;i<3;i++)a.cyl(.03+i*.13,1.07,-.19,.04,.037,.32,0x9cbcc2,10,'metal');
}
function orderDesk(a){
  table(a,1.39,.70,.78,0x7c5246);
  a.box(-.37,.88,-.12,.49,.13,.25,pine);
  a.box(-.37,.956,-.12,.49,.036,.25,brass);
  ledger(a,.18,.823,.10,.68,-.15);
  a.cyl(-.47,.875,.13,.065,.088,.11,0x354e53,9);
  a.beam([-.47,.93,.13],[-.60,1.20,.08],.020,.020,honey);
  a.spindle(-.60,1.20,.08,.032,.097,.020,linen,1);
}
function bookstall(a){
  table(a,1.23,.70,.82,pine);
  for(let i=0;i<5;i++){
    const h=.24+.04*(i%3);
    a.box(-.42+i*.13,.862+h/2,-.19,.11,h,.22,[leather,pine,walnut][i%3],0,0,-.04);
    a.box(-.42+i*.13,.91,-.073,.084,.022,.009,brass);
  }
  ledger(a,.11,.863,.14,.70,-.17);
}
function receivingCrate(a){
  for(let i=0;i<5;i++)a.box(-.32+i*.16,.23,0,.15,.42,.54,i%2?honey:0xab7d55);
  for(const x of [-.28,.28])a.box(x,.23,0,.062,.45,.57,pine);
  a.box(0,.46,0,.53,.13,.37,linen,0,.13);
  a.box(0,.53,0,.038,.019,.40,leather,0,.13);
  a.cyl(.05,.548,.02,.055,.060,.025,0xb45136,10);
}
function workshopGate(a){
  for(const x of [-.64,.64]){
    a.box(x,.20,0,.24,.40,.32,0xb7af93);
    a.box(x,.97,0,.145,1.36,.16,walnut);
  }
  a.box(0,1.68,0,1.48,.16,.20,honey);
  for(const side of [-1,1])a.beam([side*.63,1.32,0],[side*.34,1.62,0],.078,.075,walnut);
  // A pierced brass flask makes the workshop recognisable from the footpath.
  a.beam([-.23,1.64,0],[-.23,1.46,0],.019,.019,brass);
  a.beam([.23,1.64,0],[.23,1.46,0],.019,.019,brass);
  a.box(0,1.24,0,.66,.45,.065,pine);
  flacon(a,0,1.03,.07,.76,brass,'pear');
}
export const guildFurnishings={garden:specimenBag,market:reagentStall,glass:glassCart,perfumer:orderDesk,library:bookstall,ferry:receivingCrate,lab:workshopGate};
