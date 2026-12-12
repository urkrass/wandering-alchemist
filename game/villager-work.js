import * as T from 'three';
import {Atelier} from './art/atelier.js';
import {limbSolver} from './sparring-pose.js';

const tau=Math.PI*2,up=new T.Vector3(0,1,0);
const ash=0x99613b,honey=0xdfa253,linen=0xffe7ad,teal=0x286f69;
const {sin,cos}=Math;

// Each object is baked once, in metres relative to the grip or the carrying tray.
// The same geometry goes through the skin rasterizer in Canvas mode.
function breadBasket(b){
  b.cyl(0,-.204,0,.202,.144,.187,0xb37034,10);
  for(let i=0;i<4;i++){
    const r=.161+i*.016;
    b.cyl(0,-.262+i*.049,0,r+.007,r,.024,i===3?honey:0xd18940,10);
  }
  for(let i=0;i<2;i++){
    const s=i?1:-1;
    b.beam([0,0,s*.049],[0,-.134,s*.164],.029,.025,ash,true);
    b.box(s*.135,-.029,0,.091,.258,.078,0xecad56,.07,0,-s*.32);
    b.spindle(s*.175,.089,0,.049,.053,.045,0xefae57);
    for(let cut=0;cut<3;cut++)
      b.box(s*(.128+cut*.022),-.057+cut*.066,.043,.064,.022,.012,linen,0,0,-s*.1+.26);
  }
  b.cyl(0,-.135,0,.182,.177,.023,0xf8d093,10);
  b.spindle(-.036,-.098,.085,.091,.07,.071,0xd99345,1);
  b.spindle(.055,-.092,-.081,.091,.072,.073,0xf0ac59,1);
  b.beam([0,0,-.075],[0,0,.075],.042,.042,ash,true);
}
function bouquet(b){
  const colors=[0xd75854,0xf3ba4a,0xe97f71,0xffebbf,0x9973b8,0xdb627c];
  for(let i=0;i<6;i++){
    const a=i*tau/5+.12,r=i===5?0:.146,x=r*cos(a),z=r*sin(a),y=i===5?.426:.32+.038*sin(i*4);
    b.beam([-x*.32,-.12,-z*.32],[x,y,z],.02,.019,0x427353);
    b.spindle(x,.237,z,.052,.067,.057,0x698c48);
    for(let j=0;j<5;j++){
      const q=j*tau/5;
      b.spindle(x+.052*cos(q),y,z+.052*sin(q),.053,.051,.053,colors[i]);
    }
    b.spindle(x,y+.04,z,.043,.038,.045,0xffd276);
  }
  b.cyl(0,.068,0,.063,.051,.058,teal,7);
  b.box(.051,.015,.041,.037,.19,.021,teal,.45,0,.68);
}
function broom(b){
  b.cyl(0,.785,0,.023,.023,1.146,ash,7);
  b.cyl(0,1.344,0,.026,.03,.055,honey,7);
  for(let i=-5;i<=5;i++){
    b.beam([i*.014,.29,0],[i*.045,.001,.013*(i%2)],.052,.077,i%2?honey:0xf0c071);
  }
  b.box(0,.25,0,.208,.057,.1,teal);
  b.box(0,.196,0,.247,.035,.104,0xc26b41);
}
function wateringCan(b){
  b.cyl(0,-.18,.018,.153,.15,.26,teal,12);
  b.cyl(0,-.304,.018,.157,.157,.022,0x234d4e,12);
  b.cyl(0,-.052,.018,.158,.158,.027,0x6cc0b9,12);
  b.cyl(0,-.037,.018,.12,.12,.01,0x173f46,12);
  b.beam([0,-.12,-.089],[0,.016,-.079],.035,.032,honey,true);
  b.beam([0,.016,-.079],[0,.016,.102],.035,.032,honey,true);
  b.beam([0,.016,.102],[0,-.12,.118],.035,.032,honey,true);
  b.beam([0,-.226,.117],[0,.049,.452],.07,.068,teal,true);
  b.beam([0,.034,.435],[0,.081,.495],.131,.12,honey,true);
}
function book(b){
  for(const s of [-1,1]){
    const a=s*.205;
    b.box(s*.127,0,0,.266,.032,.328,0x773e32,0,0,a);
    b.box(s*.118,.031,0,.232,.034,.294,linen,0,0,a);
    for(let l=0;l<4;l++)
      b.box(s*.109,.05,-.038+l*.045,l===3?.093:.13,.006,.011,0x986940,0,0,a);
    b.box(s*.108,.05,-.091,.129,.009,.031,s===1?teal:0xc26b41,0,0,a);
  }
  b.box(.016,.029,.1,.023,.006,.156,0xb74233);
}
function fruitCrate(b){
  b.box(0,-.082,0,.554,.024,.324,ash);
  for(const s of [-1,1]){
    for(let j=0;j<2;j++)b.box(0,-.021+j*.084,s*.156,.552,.069,.026,j?0xd69b55:0xb7793d);
    b.box(.265*s,.006,0,.03,.17,.301,ash);
    for(const z of [-.116,.116])b.box(.231*s,.013,z,.043,.217,.044,honey);
    for(let j=-1;j<=1;j++){
      b.spindle(j*.152,.073,.069*s,.087,.089,.087,j===s?0xf19f23:0xe67819,1);
      b.spindle(j*.152+.023,.155,.069*s,.048,.019,.024,0x50783a);
    }
  }
}

const shapes={baker:breadBasket,florist:bouquet,sweeper:broom,gardener:wateringCan,reader:book,porter:fruitCrate};
const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');

// A single small mesh carries the moving droplets. The spout is transformed
// every frame, while gravity and the landing height remain in the village frame.
function shower(b,group){
  const emit=new T.Vector3();
  for(let i=0;i<10;i++)b.spindle(0,0,0,.023,.045,.023,i%2?0xe4fafa:0x80d0ea);
  const mesh=b.bake(group,false).children[0];
  const positions=mesh.geometry.attributes.position,local=positions.array.slice();
  positions.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  return (prop,pour,t)=>{
    emit.set(0,.083,.505).applyQuaternion(prop.quaternion).add(prop.position);
    const strength=T.MathUtils.smoothstep(pour,.45,.83);
    const n=positions.count/10;
    for(let i=0;i<10;i++){
      const phase=(t*2.3+i*.213)%1;
      const x=emit.x+.105*phase*sin(i*4.3),y=emit.y*(1-phase*phase),z=emit.z+.168*phase*(.74+cos(i)*.26);
      for(let j=i*n;j<(i+1)*n;j++)
        positions.setXYZ(j,x+local[j*3]*strength,y+local[j*3+1]*strength,z+local[j*3+2]*strength);
    }
    positions.needsUpdate=true;
  };
}

export function villagerWork(actor,job){
  const root=actor.root,arms=['upperarm','lowerarm','handslot'];
  const right=limbSolver(root,'r',arms),left=limbSolver(root,'l',arms);
  const chest=root.getObjectByName('chest'),head=root.getObjectByName('head');
  if(!right||!left||!head||!chest||!Object.hasOwn(shapes,job))
    return {pose(){},restore(){},dispose(){}};
  const bones=[right.upper,right.lower,left.upper,left.lower,chest,head].map(bone=>({bone,base:new T.Quaternion()}));
  const material={matte:new T.MeshStandardMaterial({vertexColors:true,roughness:.79,side:T.DoubleSide})};
  const group=new T.Group(),b=new Atelier(material);
  shapes[job](b);
  const prop=b.bake(group,false),spray=job==='gardener'?shower(new Atelier(material),group):null;
  group.name='Village work · '+job;
  root.add(group);
  const target=new T.Vector3(),elbow=new T.Vector3(),shaft=new T.Vector3();
  const phase=(root.userData.slot||0)*1.74;
  const twoHands=job==='reader'||job==='porter';
  let posed=false,last=null,work=0,talk=0,listen=0;
  function restore(){
    if(!posed)return;
    for(const {bone,base} of bones)bone.quaternion.copy(base);
    posed=false;
  }
  function aim(arm,x,y,z){
    target.set(x,y,z);
    elbow.set(arm===right?-.7:.7,.46,-.09);
    arm.aim(root.localToWorld(target),root.localToWorld(elbow));
  }
  function pose(action,time){
    restore();
    for(const {bone,base} of bones)base.copy(bone.quaternion);
    posed=true;
    const blend=last==null?1:1-Math.exp(-Math.max(0,time-last)*9);
    last=time;
    work+=((action==='work'?1:0)-work)*blend;
    talk+=((action==='talk'?1:0)-talk)*blend;
    listen+=((action==='listen'?1:0)-listen)*blend;
    const t=time+phase,f=reduced.matches ? .18 : 1;
    const beat=sin(t*4.1)*f,wave=sin(t*2.3)*f;
    const carry=action==='walk' ? .026*sin(root.userData.gaitPhase*tau*2) : .012*wave;
    const nod=listen*(.1+.096*beat)+.042*talk*beat;
    chest.rotateY(job==='sweeper' ? .233*wave*work : .09*talk*wave);
    chest.rotateX(.078*work+.041*talk*beat);
    head.rotateX(nod+(job==='reader' ? .31 : .105)*work);
    head.rotateY(.144*wave*(talk+listen)+.16*work*(job==='sweeper'?wave:-1));

    if(job==='sweeper'){
      // Pivot at the straw, so the broom sweeps across the ground without
      // the bristles lifting as the two hands move along the diagonal.
      const stroke=wave*work;
      prop.position.set(-.57+.32*work+.43*stroke,.043+(.105+carry)*(1-work),.22+.408*work);
      shaft.set(-.442+.57*work-.156*stroke,1+.043*beat,.207).sub(prop.position).normalize();
      prop.quaternion.setFromUnitVectors(up,shaft);
      target.copy(prop.position).addScaledVector(shaft,.704);
      aim(right,target.x,target.y,target.z);
      if(work>.01){
        target.copy(prop.position).addScaledVector(shaft,1.075);
        const x=target.x,y=target.y,z=target.z;
        root.worldToLocal(left.tip.getWorldPosition(target)).lerp(elbow.set(x,y,z),work);
        aim(left,target.x,target.y,target.z);
      }
    }else if(twoHands){
      const reading=job==='reader',lift=reading ? .11*work : .053*work*(1+beat);
      const y=.685+carry+lift+.036*talk*beat,z=.337+.021*work;
      const width=reading ? .195 : .271;
      prop.position.set(0,y,z);
      prop.rotation.x=reading?-.42-.25*work:0;
      for(const side of [-1,1])aim(side===1?left:right,side*width,y,z);
    }else{
      const pour=job==='gardener'?work*(.66+.34*wave):0,offer=job==='gardener'?0:work*(.5+.5*wave);
      const x=-.437+.068*pour+.052*offer,y=.675+carry+.122*pour+.121*offer+.039*talk;
      const z=.171+.162*pour+.18*offer+.121*talk+.056*work;
      aim(right,x,y,z);
      root.worldToLocal(right.tip.getWorldPosition(prop.position));
      if(spray){
        prop.rotation.set(.9*pour,-.35+.28*pour,0,'YXZ');
        spray(prop,pour,t);
      }else if(job==='florist')prop.rotation.set(.49+.28*offer,0,.17+.21*wave);
      else prop.rotation.set(.06*beat,.21*wave,.077*wave);
    }
    if(!twoHands&&talk>.01){
      // The listener keeps one hand free while the speaker punctuates a line.
      root.worldToLocal(left.tip.getWorldPosition(target));
      target.lerp(elbow.set(.427+.094*wave,.92+.192*beat,.23+.071*wave),talk);
      aim(left,target.x,target.y,target.z);
    }
  }
  return {pose,restore,dispose(){
    restore();
    group.removeFromParent();
    group.traverse(o=>o.geometry?.dispose());
    material.matte.dispose();
  }};
}
