// A small rail-mounted magnetic separator. Every piece is posed from an
// absolute time so seeking, replay and reduced motion show identical results.
import * as T from 'three';
import {Atelier,rng} from './art/atelier.js';

const brass=0xe0a553,light=0xffd58a,bronze=0x99572f,patina=0x31736e,deep=0x19454b;
const cream=0xfff1cf, glaze=0xdfdcc9, steel=0x5b7076,silver=0xd5e3e7;
const {sin,cos,PI}=Math;
const {lerp,smoothstep,clamp}=T.MathUtils;
const left=-1.17,right=1.39,front=.12;

function magnet(b){
  // Enamel follows the profile all the way round the two pole shoes.
  const path=new T.Shape();
  path.moveTo(-.685,.3);path.lineTo(-.685,.78);
  path.absarc(0,.78,.685,PI,0,true);
  path.lineTo(.685,.3);path.lineTo(.285,.3);
  path.absarc(0,.78,.285,0,PI,false);path.lineTo(-.285,.3);
  path.closePath();
  const shell=new T.ExtrudeGeometry(path,{depth:.335,bevelThickness:.032,bevelSize:.027,bevelSegments:2,curveSegments:14});
  b.geometry(shell,0,0,-.1675,1,1,1,new T.Quaternion(),0xc53f32);
  shell.dispose();
  for(const side of [-1,1]){
    const x=side*.485;
    b.box(x,.158,0,.453,.304,.396,silver,0,0,0,'metal');
    b.box(x,.014,0,.46,.028,.4,steel,0,0,0,'metal');
    b.box(x,.322,0,.47,.059,.413,bronze,0,0,0,'metal');
    b.box(x,.337,0,.473,.033,.418,light,0,0,0,'metal');
    for(const y of [.485,.719]){
      b.spindle(x,y,.196,.054,.054,.024,bronze,1,'metal');
      b.spindle(x,y,.21,.042,.042,.02,light,1,'metal');
      b.box(x,y,.229,.038,.009,.004,bronze,0,0,side*.7);
    }
  }
  b.box(0,1.4,0,.28,.262,.419,bronze,0,0,0,'metal');
  b.box(0,1.465,0,.33,.123,.44,brass,0,0,0,'metal');
  b.spindle(0,1.32,.216,.148,.149,.035,light,1,'metal');
  b.spindle(0,1.32,.233,.115,.116,.03,deep,1);
  b.box(0,1.32,.264,.092,.092,.01,light,0,0,PI/4);
}

// Foot, ceramic bowl and glazed lip share the same hand-turned profile.
function dish(b,x,r){
  b.frameAt(x,0,front,0,()=>{
    b.cyl(0,.051,0,r*.77,r*.8,.102,deep,56);
    b.cyl(0,.107,0,r*.81,r*.78,.045,brass,56,'metal');
    const profile=[[0,.11],[.76,.11],[.83,.145],[.965,.308],[1,.37],[1,.406],[.96,.424],[.92,.397],[.89,.322],[.77,.207],[.685,.19],[0,.19]];
    const face=[deep,patina,patina,deep,brass,cream,cream,cream,glaze,glaze,cream];
    for(let i=1;i<profile.length;i++){
      const pair=profile.slice(i-1,i+1).map(([rad,h])=>new T.Vector2(rad*r,h));
      const piece=new T.LatheGeometry(pair,56),col=face[i-1];
      b.geometry(piece,0,0,0,1,1,1,new T.Quaternion(),col,col===brass?'metal':'matte');
      piece.dispose();
    }
    for(const sign of [-1,1]){
      b.box(sign*r,.362,0,.27,.075,.44,brass,0,0,0,'metal');
      b.box(sign*(r+.089),.385,0,.088,.125,.486,bronze);
      for(const z of [-.16,.16])b.spindle(sign*(r+.089),.441,z,.03,.018,.03,light,1,'metal');
    }
  });
}

function bridge(b){
  // Brass rack with a sliding crosshead, above a pair of ceramic pans.
  for(const x of [-2.04,2.04]){
    for(const [h,y,r,c] of [[.11,.055,.31,deep],[.075,.144,.287,brass],[.14,.249,.182,patina],
      [2.53,1.56,.091,bronze],[2.07,1.54,.105,brass],[.14,.4,.143,bronze],
      [.07,.49,.152,light],[.16,2.62,.135,bronze],[.1,2.74,.158,light],[.3,2.924,.138,deep]]){
      b.cyl(x,y,-.98,r,r,h,c,20,'metal');
    }
    b.spindle(x,3.108,-.98,.126,.126,.126,brass,1,'metal');
  }
  b.box(0,2.945,-.98,4.38,.226,.196,deep);
  for(const y of [2.844,3.043])b.box(0,y,-.98,4.4,.032,.235,brass,0,0,0,'metal');
  for(let i=-18;i<=18;i++)b.box(i*.105,2.966,-.875,.014,i%5===0?.116:.054,.013,light);
  for(const x of [-2.04,2.04])b.spindle(x,2.948,-.871,.075,.075,.032,light,1,'metal');
  dish(b,left,1.25);
  dish(b,right,1.012);
}

function basket(b){
  const wall=new T.CylinderGeometry(1.061,.934,.18,48,1,true);
  b.geometry(wall,0,.434,0,1,1,1,new T.Quaternion(),steel,'metal');
  wall.dispose();
  for(let j=-10;j<=10;j++){
    const a=j*.087,len=2*Math.sqrt(.944**2-a*a);
    b.box(a,.346,0,.014,.014,len,steel);
    b.box(0,.352,a,len,.009,.014,steel);
  }
  const lip=new T.TorusGeometry(1.05,.032,8,48);
  b.geometry(lip,0,.52,0,1,1,1,new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),PI/2),brass,'metal');
  lip.dispose();
}

function faucet(b){
  b.cyl(0,0,0,.147,.147,.254,patina,24);
  for(const h of [-.12,.12])b.cyl(0,h,0,.157,.157,.04,brass,24,'metal');
  b.beam([0,0,0],[0,0,1.39],.145,.145,brass,true,'metal');
  b.spindle(0,0,1.39,.104,.106,.103,light,1,'metal');
  b.cyl(0,-.146,1.39,.091,.091,.291,brass,18,'metal');
  b.cyl(0,-.294,1.39,.1,.147,.148,bronze,18,'metal');
  b.cyl(0,-.369,1.39,.156,.156,.046,light,18,'metal');
}

// Distinct crystalline silhouettes and a handful of lighter cleavage faces keep
// the two components readable in motion even on a phone.
function grainBatch(parent,random,ore,count){
  const geometry=ore?new T.DodecahedronGeometry(1):new T.IcosahedronGeometry(1);
  const palette=ore?[0x243444,0x334c5e,0x475f73,0x182333,0x28394c]:[0xfff8df,0xf4dec3,0xfaf0d9,0xd5c0ac];
  const colors=[],vertices=geometry.attributes.position;
  for(let j=0;j<vertices.count;j+=3){
    const tone=new T.Color(palette[Math.floor(random()*palette.length)]);
    for(let k=0;k<3;k++)colors.push(tone.r,tone.g,tone.b);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const material=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:ore?.36:.71,metalness:ore?.24:0});
  const batch=new T.InstancedMesh(geometry,material,count);
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  batch.receiveShadow=batch.castShadow=true;
  batch.frustumCulled=false;
  parent.add(batch);
  return batch;
}

export function buildIron(parent){
  const random=rng(4907),rig=new T.Group();
  parent.add(rig);rig.rotation.y=.206;rig.scale.y=.921;
  const materials={
    matte:new T.MeshStandardMaterial({vertexColors:true,roughness:.6,side:T.DoubleSide}),
    metal:new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.32,side:T.DoubleSide})
  };
  function assembly(draw){
    const b=new Atelier(materials);draw(b);
    return b.bake(rig);
  }
  assembly(bridge);
  const net=assembly(basket),horseshoe=assembly(magnet),tap=assembly(faucet);
  const slide=assembly(b=>{
    b.box(0,2.943,-.98,.48,.335,.355,patina);
    b.box(0,2.957,-.366,.156,.13,1.06,bronze,0,0,0,'metal');
    b.box(0,3.028,-.366,.1,.019,1.06,light,0,0,0,'metal');
    b.cyl(0,2.94,front,.181,.181,.244,deep,24);
    for(const y of [2.816,3.064])b.cyl(0,y,front,.183,.183,.04,brass,24,'metal');
    b.spindle(0,3.118,front,.117,.072,.117,patina,1);
    for(const x of [-.18,.18])b.spindle(x,2.944,-.79,.044,.044,.034,light,1,'metal');
  });
  const rod=assembly(b=>b.cyl(0,-.5,0,.087,.087,1,silver,16,'metal'));
  rod.position.set(0,2.925,front);
  const water=new T.MeshStandardMaterial({color:0x6cc2cb,roughness:.22,transparent:true,opacity:.67,depthWrite:false});
  const stream=new T.Mesh(new T.CylinderGeometry(.075,.108,1,14),water);
  const pool=new T.Mesh(new T.CylinderGeometry(.96,.91,.094,40),water);
  pool.position.set(left,.446,front);rig.add(stream,pool);
  const bead=new T.IcosahedronGeometry(.033,1);
  const drops=Array.from({length:10},()=>{
    const drop=new T.Mesh(bead,water);rig.add(drop);return drop;
  });
  // A bed of pale grains stays in the sieve. A second layer of dark
  // fragments has matching starting, captured and resting positions.
  const grains=[],batches=[];
  for(const ore of [false,true]){
    const count=ore?18:23;
    const batch=grainBatch(rig,random,ore,count);
    batches.push(batch);
    for(let i=0;i<count;i++){
      const a=i*2.4,d=Math.sqrt((i+.5)/count),side=i%2?1:-1;
      const radius=ore?.253-.096*d+random()*.046:.183-.051*d+random()*.048;
      const scale=new T.Vector3(radius,radius*(ore?.85:.74),radius*(ore?.9:.67));
      const r=ore?.79:.86;
      const base=new T.Vector3(cos(a)*r*d,.362+radius*.73+(ore?.32*(1-d*d):0),sin(a)*r*d);
      const capture=new T.Vector3(side*.485+cos(a*3.1)*.238*d,-radius*.53-.224*d*d,sin(a*3.1)*.274*d);
      const final=new T.Vector3(right+cos(a)*d*.667,.19+radius*.8+.226*(1-d*d),front+sin(a)*d*.667);
      const scatter=cos(a)*1.21;
      const spill=new T.Vector3(left+.18+scatter,radius*.74,front+1.29-.35*scatter*scatter+random()*.29);
      grains.push({batch,i,ore,scale,base,capture,final,spill,seed:random(),d});
    }
  }
  const local=new T.Vector3(),pose=new T.Object3D();
  let resting=false;
  function update(t,outcome,choice,time){
    const idle=outcome==='idle',successful=outcome==='success',lost=outcome==='ruined';
    const wash=!idle&&choice===0,shake=!idle&&choice===2;
    const ease=(a,b)=>smoothstep(t,a,b);
    // Capture on the downstroke. The carriage travels only when the shoes
    // have lifted clear of the sieve, then releases over the second bowl.
    const x=idle?.148+.072*sin(time*.94):successful?
      .148+(left-.148)*ease(0,.205)+(right-left)*ease(.46,.714)-1.03*ease(.87,1):
      .148+1.208*(ease(0,.213)-ease(.861,1));
    const y=idle?1.278+.036*sin(time*1.74):successful?
      1.278-.137*ease(.1,.261)+.279*ease(.354,.455)-.243*ease(.69,.763)+.105*ease(.843,1):1.278;
    horseshoe.position.set(x,y,front);slide.position.x=x;
    rod.position.x=x;rod.scale.y=2.925-y-1.51;
    // Shut the valve or level the sieve before any grains can escape when
    // the player catches a mistake. On a ruined batch the motion carries on.
    const stop=lost?ease(.791,.986):ease(.47,.573);
    const working=ease(.159,.39)-stop;
    net.position.set(left+(shake?.093*working*sin(88*t):0),shake?.431*working:0,front);
    net.rotation.x=shake?(.103*working*sin(56*t)+(lost?.598*(ease(.413,.628)-ease(.703,.95)):.263*(ease(.413,.469)-stop))):0;
    tap.position.set(-2.04,2.181,-.98);
    tap.rotation.y=PI/2-(wash?.902*(ease(.13,.328)-(lost?ease(.738,.93):ease(.515,.673))):0);
    const flow=wash?ease(.329,.41)-(lost?ease(.664,.742):ease(.481,.515)):0;
    const tapX=-2.04+1.39*sin(tap.rotation.y),tapZ=-.98+1.39*cos(tap.rotation.y);
    stream.visible=pool.visible=flow>.001;
    stream.scale.set(Math.sqrt(flow),1.423,Math.sqrt(flow));stream.position.set(tapX,1.097,tapZ);
    pool.scale.setScalar(Math.sqrt(flow));
    drops.forEach((drop,i)=>{
      drop.visible=flow>.001;
      if(!drop.visible)return;
      const p=(t*13+i*.31)%1,a=i*2.39;
      drop.position.set(tapX+cos(a)*p*.67,.66+1.32*p*(1-p),tapZ+sin(a)*p*.67);
      drop.scale.set(flow,flow*1.76,flow);
    });
    if(idle&&resting)return;
    resting=idle;
    for(const g of grains){
      const {batch,i,base,capture,final,scale,seed,d}=g,pos=pose.position;
      pos.copy(base).applyQuaternion(net.quaternion).add(net.position);
      let turn=0;
      if(successful&&g.ore){
        const lift=clamp((t-.191-.107*d-.041*seed)/.089,0,1);
        const fall=clamp((t-.724-.063*seed)/.113,0,1);
        pos.lerp(local.copy(capture).add(horseshoe.position),lift*lift);
        pos.lerp(final,fall*fall);
        const bounce=clamp((t-.837-.063*seed)/.081,0,1);
        pos.y+=.072*sin(PI*bounce);
        turn=lift*.7+fall*2.6+bounce*.42;
      }else if(wash||shake){
        const splash=wash?flow*.037:working*.063;
        pos.y+=splash*Math.abs(sin(67*t+13*seed));
        if(lost){
          const p=clamp((t-.452-seed*.173)/.236,0,1);
          pos.lerp(g.spill,p);
          pos.y+=p*(1-p)*(wash?2.36:1.04);
          turn=p*5.3;
        }
      }
      pose.rotation.set(seed*3+turn,seed*11+turn*.89,d*2+turn*.18);
      pose.scale.copy(scale);
      pose.updateMatrix();
      batch.setMatrixAt(i,pose.matrix);
    }
    for(const batch of batches)batch.instanceMatrix.needsUpdate=true;
  }
  update(0,'idle',null,0);
  return update;
}
