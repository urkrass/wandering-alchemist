import * as T from 'three';

const oak=0x896042,walnut=0x5b4537,ochre=0xc59c62,patina=0x58766b,sea=0x39594f;
const copper=0xb76b46,bronze=0xc59755,linen=0xe4cfa1,reed=0x9c9270;
const palettes=new Map(),items=new Map();
function ink(color,metalness=0){
  const key=color+'/'+metalness;
  if(!palettes.has(key))palettes.set(key,new T.MeshStandardMaterial({color,roughness:metalness?.46:.84,metalness}));
  return palettes.get(key);
}
function mesh(parent,geometry,x,y,z,color,metalness){
  const result=new T.Mesh(geometry,ink(color,metalness));
  result.position.set(x,y,z);result.receiveShadow=true;parent.add(result);return result;
}
const box=(p,x,y,z,w,h,d,c,m)=>mesh(p,new T.BoxGeometry(w,h,d),x,y,z,c,m);
const cylinder=(p,x,y,z,r1,r2,h,c,n=10,m)=>mesh(p,new T.CylinderGeometry(r1,r2,h,n),x,y,z,c,m);
const knob=(p,x,y,z,rx,ry,rz,c)=>{
  const o=mesh(p,new T.IcosahedronGeometry(1,1),x,y,z,c);
  o.scale.set(rx,ry,rz);return o;
};
function carved(p,points,depth,x,y,z,color,metalness=0){
  const shape=new T.Shape();
  points.forEach(([a,b],i)=>i?shape.lineTo(a,b):shape.moveTo(a,b));shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelSize:.009,bevelThickness:.008,bevelSegments:1,curveSegments:1});
  return mesh(p,geo,x,y,z-depth/2,color,metalness);
}
function makeItem(id){
  const o=new T.Group();
  if(id==='staff'){
    cylinder(o,0,-.03,0,.044,.049,1.42,oak,9);
    cylinder(o,0,-.05,0,.054,.052,.21,sea);
    for(const y of [-.70,-.17,.065,.54,.67])cylinder(o,0,y,0,.055,.055,.034,bronze,10,.25);
    const ferrule=cylinder(o,0,.67,0,.069,.055,.09,patina,9,.17);
    ferrule.rotation.z=.09;
    knob(o,.027,.742,0,.056,.073,.055,0x86a180);
  }else if(id==='blade'){
    cylinder(o,0,-.076,0,.059,.045,.22,sea);
    knob(o,0,-.20,0,.072,.054,.052,bronze);
    carved(o,[[-.17,.040],[-.12,.100],[-.035,.080],[.035,.080],[.12,.100],[.17,.034],[.10,.015],[-.10,.015]],.052,0,0,0,bronze,.30);
    carved(o,[[-.098,.069],[.099,.069],[.137,.44],[.102,.61],[.039,.738],[-.048,.645],[-.085,.44]],.041,0,0,0,copper,.35);
    carved(o,[[-.032,.134],[.022,.134],[.042,.583],[.026,.644],[-.019,.57]],.014,0,0,.024,0xce8c61,.19);
  }else if(id==='maul'){
    cylinder(o,0,-.035,0,.060,.049,1.15,oak,9);
    cylinder(o,0,-.164,0,.061,.060,.21,sea);
    for(const y of [-.61,-.28,-.054,.31])cylinder(o,0,y,0,.069,.069,.031,bronze,10,.32);
    const hammer=cylinder(o,0,.54,0,.158,.166,.58,walnut,9);
    hammer.rotation.z=Math.PI/2;
    const heel=cylinder(o,-.263,.54,0,.165,.153,.155,patina,9,.37);
    const toe=cylinder(o,.263,.54,0,.153,.165,.155,patina,9,.37);
    heel.rotation.z=toe.rotation.z=Math.PI/2;
    knob(o,0,.60,.124,.106,.115,.035,bronze);
  }else{
    cylinder(o,0,-.039,0,.173,.162,.275,0x65947a,13);
    cylinder(o,0,.121,0,.088,.173,.055,0x9dbaa2,13);
    cylinder(o,0,.155,0,.100,.100,.054,0x456b5e,12);
    cylinder(o,0,.195,0,.083,.086,.074,ochre,10);
    box(o,0,-.037,.157,.193,.114,.024,linen);
    box(o,0,-.038,.172,.100,.026,.010,patina);
    box(o,0,-.038,.173,.025,.066,.010,patina);
  }
  return o;
}
export function fieldItem(id){
  if(!items.has(id))items.set(id,makeItem(id));
  return items.get(id).clone(true);
}

export function sparringBell(){
  const o=new T.Group();
  for(const x of [-.36,.36]){
    box(o,x,.58,0,.12,1.17,.14,oak);
    box(o,x,.085,0,.22,.16,.24,0x868a6d);
    box(o,x,1.21,0,.19,.083,.21,ochre).rotation.z=x*.25;
  }
  box(o,0,1.10,0,.89,.11,.15,walnut);
  const bell=new T.Group();bell.position.set(0,1.065,.020);o.add(bell);
  const outline=[[.005,0],[.064,-.053],[.079,-.113],[.097,-.188],[.141,-.266],[.147,-.294],[.109,-.303],[.090,-.258],[.056,-.08]];
  mesh(bell,new T.LatheGeometry(outline.map(([r,y])=>new T.Vector2(r,y)),24),0,0,0,bronze,.45);
  knob(bell,0,-.274,0,.047,.061,.047,copper);
  cylinder(o,0,.64,.005,.023,.023,.28,linen,7);
  knob(o,0,.494,.009,.052,.035,.044,ochre);
  return {root:o,bell};
}

export function prizeCache(){
  const o=new T.Group();
  box(o,0,.20,0,.77,.39,.49,sea);
  box(o,0,.362,0,.83,.11,.55,patina);
  box(o,0,.414,0,.80,.062,.52,0x85a181);
  for(const x of [-.24,.24]){
    box(o,x,.431,0,.061,.035,.54,bronze,.24);
    box(o,x,.234,.255,.057,.31,.030,0x7d936f);
  }
  box(o,0,.324,.271,.111,.112,.043,bronze,.3);
  knob(o,0,.326,.300,.024,.025,.013,walnut);
  return o;
}

export function trainingSentry(kind){
  const keeper=kind==='keeper';
  const root=new T.Group(),body=new T.Group(),left=new T.Group(),right=new T.Group(),feet=[];
  root.add(body);body.add(left,right);
  const w=keeper?.435:.324;
  for(const side of [-1,1]){
    feet.push(knob(body,side*w*.57,.168,.059,.137,.160,.177,walnut));
    const arm=side<0?left:right;
    arm.position.set(side*w,.636,0);
    cylinder(arm,side*.068,-.128,0,.071,.107,.298,oak,6).rotation.z=side*.36;
    knob(arm,side*.137,-.277,.043,.134,.173,.093,keeper?patina:reed);
    box(arm,side*.136,-.261,.130,.071,.027,.027,bronze);
  }
  const pot=cylinder(body,0,.522,0,w,w*.75,.635,keeper?sea:0xa47d4b,9);
  pot.rotation.y=.16;
  const staves=keeper?10:8;
  for(let i=0;i<staves;i++){
    const a=i*2*Math.PI/staves,r=w*.92;
    box(body,Math.sin(a)*r,.520,Math.cos(a)*r,.026,.54,.044,i%2===0?ochre:oak).rotation.y=a;
  }
  cylinder(body,0,.308,0,w*.872,w*.83,.066,keeper?patina:walnut,10);
  cylinder(body,0,.773,0,w*1.04,w*1.01,.076,keeper?patina:ochre,10);
  if(keeper){
    const seal=cylinder(body,0,.56,.425,.170,.170,.035,bronze,12,.22);
    seal.rotation.x=Math.PI/2;
    knob(body,0,.56,.457,.088,.081,.026,0x7d935f);
  }
  knob(body,0,.957,.025,w*.85,.277,.281,keeper?0x869d76:0xc39e6d);
  for(const x of [-.099,.099]){
    knob(body,x,.977,.266,.049,.054,.032,walnut);
    knob(body,x+.010,.989,.289,.016,.017,.011,0xf8da86);
  }
  for(const [x,y,rot] of [[-.090,1.26,.66],[.057,1.28,-.54],[.147,1.20,-1.04]]){
    knob(body,x,y,0,.056,.156,.035,keeper?0x557953:0x7e9557).rotation.z=rot;
  }
  const size=keeper?1.24:1.06;body.scale.setScalar(size);
  return {root,body,left,right,feet,size,height:1.40*size};
}

export function releaseModel(root){
  root.traverse(object=>{if(object.isMesh)object.geometry.dispose();});
}
