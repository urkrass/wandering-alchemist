import * as T from 'three';
import {fountainCenter as center} from './fountain.js';

const {sin,cos,PI}=Math;
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const arc=PI*2/3;
// Separate patches of paving around the basin, measured clockwise from south.
// Each bird knows two other patches to alight on if startled.
const flock=[
  [-.79,2.24,0x8593a3,0x48576d,0x377876],
  [-.47,2.86,0xf2ebd7,0xc8bcae,0xe6d5c8],
  [ .04,2.48,0x677386,0x34435c,0x446c72],
  [ .45,2.91,0xa4adb4,0x545775,0x52677f]
];
const distance=(player,a,r)=>Math.hypot(center.x+r*sin(a)-player.x,center.z+r*cos(a)-player.z);

export function squareBirds(world){
  if(world.compatibility)return null;
  const birds=flock.map(([home,r,coat,slate,throat],i)=>({
    home,r,coat,slate,throat,angle:home,radius:r,heading:home+PI,
    patch:0,flight:0,rest:0,clock:i*1.72
  }));
  // One draw for all articulated parts, plus a soft contact patch per bird.
  const parts=new T.InstancedMesh(new T.IcosahedronGeometry(1),
    new T.MeshLambertMaterial({flatShading:true}),birds.length*20);
  const disc=new T.CircleGeometry(1,12);
  disc.rotateX(-PI/2);
  const rgba=new Float32Array(disc.attributes.position.count*4);
  rgba.set([.02,.046,.039,.54]);
  disc.setAttribute('color',new T.BufferAttribute(rgba,4));
  const shade=new T.InstancedMesh(disc,
    new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false}),birds.length);
  for(const mesh of [parts,shade]){
    mesh.frustumCulled=false;mesh.visible=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    world.scene.add(mesh);
  }
  const body=new T.Matrix4(),wing=new T.Matrix4(),piece=new T.Matrix4();
  const rotation=new T.Euler(),size=new T.Vector3(),color=new T.Color();
  let n=0,coloured=false;
  function part(frame,paint,x,y,z,rx,ry,rz,tilt=0){
    piece.makeRotationX(tilt).scale(size.set(rx,ry,rz)).setPosition(x,y,z);
    parts.setMatrixAt(n,piece.premultiply(frame));
    if(!coloured)parts.setColorAt(n,color.setHex(paint));
    n++;
  }

  function pose(b,i,y,air,stride,peck,hop){
    const t=b.clock,x=center.x+sin(b.angle)*b.radius,z=center.z+cos(b.angle)*b.radius;
    const beat=t*(30+i*.85),lift=air*smooth(y/.33),step=17*t;
    const wobble=stride*.088*sin(step),sway=.014*stride*cos(step*2);
    const pitch=peck*.47-.19*hop+.05*air*cos(beat);
    body.makeRotationFromEuler(rotation.set(pitch,b.heading,wobble,'YXZ')).setPosition(x,y+.145+sway,z);
    const shadow=.24/(1+2.2*y);
    shade.setMatrixAt(i,piece.makeScale(shadow,1,shadow*.71).setPosition(x+.039,.035,z-.029));

    part(body,b.coat,0,0,0,.089,.099,.151,-.22);
    part(body,b.slate,0,.007,-.152,.072,.026,.117,.12);
    const reach=.019*stride*sin(step*2)+.029*air;
    part(body,b.throat,0,.066-peck*.04,.079+reach*.5,.071,.085,.071);
    const head=.134-.118*peck-.046*air,forward=.106+.062*peck+reach;
    part(body,b.slate,0,head,forward,.058,.062,.061);
    part(body,0xcba17e,0,head-.012-.02*peck,forward+.062,.02,.017,.042,.18+peck*.56);
    for(const side of [-1,1]){
      part(body,0x24252a,.047*side,head+.009,forward+.023,.011,.013,.011);
      const foot=step+(side===1?0:PI),knee=.036*air+stride*Math.max(0,sin(foot))*.021;
      const kick=stride*cos(foot)*.041-.083*air;
      part(body,0xba6b52,side*.033,-.093+knee*.5,kick*.5,.012,.053,.012,-kick*10);
      part(body,0xd58061,side*.033,-.131+knee,.01+kick,.018,.011,.034);
      // The shoulder unfolds first, the wrist follows on each downstroke.
      const shoulder=(1-air)*1.48,stroke=(.16+.88*sin(beat))*lift;
      wing.makeRotationFromEuler(rotation.set(0,side*shoulder,side*stroke,'YXZ'))
        .setPosition(.06*side,.035,.05).premultiply(body);
      part(wing,b.coat,side*.075,0,0,.114,.046,.036+air*.071);
      part(wing,b.slate,side*.114,.016,0,.021,.031,.035+air*.065);
      piece.makeTranslation(side*.156,0,0);
      wing.multiply(piece).multiply(piece.makeRotationZ(-side*.49*cos(beat)*lift));
      const tip=.12+.13*air;
      part(wing,b.slate,side*tip*.46,0,0,tip*.68,.025,.026+air*.062);
      part(wing,b.coat,side*tip*.19,.006,-.01,tip*.4,.026,.029+air*.054);
    }
  }

  function tick(b,i,dt,player){
    b.clock+=dt;b.rest-=dt;
    const phase=(b.clock%5.6)/2.8,turn=phase<1?1:-1,p=phase%1;
    let height=0,air=0,stride=0,hop=0,peck=0,heading;
    if(!b.flight){
      const near=distance(player,b.angle,b.radius)<1.32+i*.085;
      const returnHome=b.patch&&b.rest<=0&&distance(player,b.home,b.r)>2.6;
      if(near||returnHome){
        const plus=distance(player,b.angle+arc,2.8),minus=distance(player,b.angle-arc,2.8);
        const direction=returnHome?-b.patch:plus>minus?1:-1;
        b.patch=(b.patch+direction+4)%3-1;
        b.from=b.angle;b.fromRadius=b.radius;
        b.to=b.home+b.patch*arc;
        b.sweep=Math.atan2(sin(b.to-b.from),cos(b.to-b.from));
        b.flight=.0001;b.rest=5.8+i*.9;
      }
    }
    if(b.flight){
      const t=Math.min(1,b.flight+=dt/(1.65+i*.11)),s=smooth(t);
      // Fly around the bowl, remaining outside its rim and the stone bench.
      const target=b.patch?2.8:b.r;
      b.angle=b.from+b.sweep*s;
      b.radius=b.fromRadius+(target-b.fromRadius)*s+.29*sin(PI*t);
      height=(1.16+i*.11)*sin(PI*t);
      air=smooth(t*7)*smooth((1-t)*7);
      heading=b.angle+Math.sign(b.sweep)*PI/2;
      if(t===1){b.flight=0;b.angle=b.to;}
    }else{
      const walk=smooth(p/.37);
      b.angle=b.home+b.patch*arc+turn*(walk-.5)*.127;
      const moving=p<.37;
      stride=moving?sin(PI*p/.37):0;
      if(i%2&&moving)hop=sin(PI*p/.37);
      height=.092*hop;
      const dip=(p-.63)*17;
      peck=Math.max(0,1-dip*dip)**2;
      heading=b.angle+turn*(p>.82?-1:1)*PI/2+.26*sin(b.clock*2.1);
    }
    b.heading+=Math.atan2(sin(heading-b.heading),cos(heading-b.heading))*(1-Math.exp(-dt*11));
    pose(b,i,height,air,stride,peck,hop);
  }

  return {
    update(dt,time,player,reducedMotion){
      const visible=!reducedMotion&&Math.hypot(player.x-center.x,player.z-center.z)<19;
      parts.visible=shade.visible=visible;
      if(!visible)return;
      n=0;
      for(let i=0;i<birds.length;i++)tick(birds[i],i,Math.min(.08,dt),player);
      parts.count=n;
      if(!coloured){parts.instanceColor.needsUpdate=true;coloured=true;}
      parts.instanceMatrix.needsUpdate=shade.instanceMatrix.needsUpdate=true;
    },
    dispose(){
      for(const mesh of [parts,shade]){
        mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();
      }
    }
  };
}
