import * as T from 'three';
import {Atelier} from './art/atelier.js';

const brass=0xe0aa57,bronze=0xb26d35,iron=0x294849,cream=0xffefd0,teal=0x367371;
const tau=Math.PI*2, v=(...p)=>new T.Vector3(...p);
const step=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
const arc=(t,a,b)=>Math.sin(Math.PI*step(t,a,b));
const lathe=points=>new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),28);
const ring=(r,d)=>new T.TorusGeometry(r,d,7,32).rotateX(Math.PI/2);
const tube=(points,r)=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>v(...p))),24,r,8);
function group(parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
}
function mesh(parent,geo,mat,x=0,y=0,z=0){
  const obj=new T.Mesh(geo,mat);
  obj.position.set(x,y,z);obj.castShadow=!mat.transparent;obj.receiveShadow=!mat.transparent;
  parent.add(obj);return obj;
}
function colour(hex){return new T.MeshStandardMaterial({color:hex,roughness:.34,flatShading:true});}

// Use a shared pane reflection across the curved surfaces of the vessels.
// View-space normals also work when the workbench camera is orthographic.
function workshop(parent){
  const scene=group(parent);scene.rotation.y=.28;
  const surfaces={
    matte:new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,roughness:.72}),
    metal:new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.4,metalness:.28}),
    pane:new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`varying vec3 n;void main(){
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader:`varying vec3 n;void main(){
        vec3 N=normalize(n);
        float edge=pow(1.-abs(N.z),2.);
        float shine=1.-smoothstep(.025,.105,abs(N.x+.61));
        shine+=.7*(1.-smoothstep(.01,.04,abs(N.x-.78)));
        shine*=smoothstep(.18,.4,N.z);
        vec3 tint=mix(vec3(.62,.88,.92),vec3(.062,.21,.21),edge);
        gl_FragColor=vec4(mix(tint,vec3(1.,.97,.83),shine),min(.94,.14+edge*.7+shine*.52));
        #include <colorspace_fragment>
      }`
    })
  };
  // Bake static pieces together by finish, including rims and fine metalwork.
  function batch(parent,fn){
    const b=new Atelier(surfaces);
    const add=(g,x,y,z,c=cream,k='metal')=>{
      b.geometry(g,x,y,z,1,1,1,new T.Quaternion(),c,k);g.dispose();
    };
    const hoop=(x,y,z,r,d=.025,c=brass)=>add(ring(r,d),x,y,z,c);
    const wire=(points,r,c,k)=>add(tube(points,r),0,0,0,c,k);
    const glass=(x,y,z,profile)=>add(lathe(profile),x,y,z,0xffffff,'pane');
    fn(b,hoop,wire,glass,add);
    const assembly=b.bake(parent);
    for(const item of assembly.children)if(item.material.transparent){item.castShadow=false;item.receiveShadow=false;item.renderOrder=3;}
    return assembly;
  }
  return {scene,batch};
}

function foot(b,hoop,x,z,r){
  b.cyl(x,.075,z,r,r*.94,.12,iron,26);hoop(x,.123,z,r-.015,.022);
  b.cyl(x,.144,z,r-.03,r-.03,.046,teal,26);
}
function stand(b,hoop,x,z,h){
  foot(b,hoop,x,z,.39);
  b.cyl(x,h/2,z,.061,.073,h,iron,12,'metal');
  b.cyl(x,.28,z,.104,.18,.26,bronze,12,'metal');
  for(const y of [.19,.38,h-.04])hoop(x,y,z,y===.19?.16:.093,.026);
  b.spindle(x,h+.025,z,.112,.118,.112,brass,1,'metal');
}
function cup(b,hoop,glass,x,y,z,r,h){
  glass(x,y,z,[[.01,0],[r*.9,0],[r,.063],[r,h-.07],[r+.023,h]]);
  for(const a of [0,h])hoop(x,y+a,z,r,a?.035:.041,0xb7dfd9);
  for(let i=1;i<6;i++){
    const a=.36,l=i%2?.17:.31;
    b.beam([x+Math.sin(a)*r,y+i*h/7,z+Math.cos(a)*r],
      [x+Math.sin(a+l)*r,y+i*h/7,z+Math.cos(a+l)*r],.019,.019,cream);
  }
}
function fill(g,x,y,z,r,c){
  const obj=mesh(g,new T.CylinderGeometry(r,r,1,28).translate(0,.5,0),colour(c),x,y,z);
  return (h,shade)=>{obj.visible=h>.002;obj.scale.y=Math.max(h,.001);if(shade)obj.material.color.copy(shade);};
}
function bead(g,c){
  const drop=mesh(g,new T.IcosahedronGeometry(1,1),colour(c));
  return (x,y,z,r,l=1)=>{drop.visible=r>.001;drop.position.set(x,y,z);drop.scale.set(r,r*l,r);};
}
function wave(g){
  const rim=mesh(g,ring(1,.034),new T.MeshBasicMaterial({color:0xfff5d0,transparent:true,depthWrite:false}));
  return (x,y,z,r,s)=>{
    rim.visible=s>0&&s<1;rim.scale.setScalar(.04+r*s);rim.material.opacity=.85*(1-s);rim.position.set(x,y,z);
  };
}

// A folded midrib, toothed edge and lateral veins distinguish the fresh leaves.
function leaf(b,x,y,z,len,w,angle,rise,col,vein=0xb6cb6c){
  b.frameAt(x,y,z,angle,()=>{
    const p=(s,k=0)=>[len*s,rise*s+.10*len*Math.sin(Math.PI*s)+Math.abs(k)*.24*w,w*k];
    for(const side of [-1,1])for(let i=0;i<7;i++){
      const a=i/7,d=(i+1)/7,f=s=>Math.pow(Math.sin(Math.PI*s),.78)*(1.15-s*.31)*side;
      const l=p(a,f(a)),r=p(d,f(d)),tip=p(d-.03,f((a+d)*.5)*1.12);
      b.face([p(a),l,tip],col);b.face([p(a),tip,p(d)],col);b.face([p(d),tip,r],col);
      if(i===2||i===4)b.beam(p(a-.09),tip,.009,.009,vein);
      if(side>0)b.beam(p(a),p(d),.017,.016,vein);
    }
  });
}
function sprig(b,x,y,z,s){
  b.beam([x,y,z],[x+.18*s,y+.43*s,z-.32*s],.038,.038,0x679045,true);
  for(let i=0;i<5;i++){
    const k=i/5;
    leaf(b,x+.18*s*k,y+.43*s*k,z-.32*s*k,(.87-k*.26)*s,.27*s,
      [2.87,-.22,2.34,.55,1.36][i],(.21+.3*k)*s,[0x417b43,0x62a64a,0x3d8b51,0x7ebc4b,0x92bf4c][i]);
  }
}

function violets({scene,batch}){
  const flowers=group(scene,-2.02,1.03,-.08);
  batch(flowers,b=>{
    for(let i=0;i<6;i++)leaf(b,0,.03,0,.64,.23,i*1.05,.26+i%2*.3,i%2?0x3e8548:0x72a84f);
    for(const [x,y,z,r] of [[-.29,1.08,-.08,.4],[.25,1.42,-.05,.39],[.04,.75,.34,.48]]){
      b.beam([0,-.12,0],[x,y,z],.053,.055,0x387445,true);
      for(let i=0;i<5;i++){
        const a=tau*i/5+.95,dx=Math.cos(a),dy=Math.sin(a);
        const c=[0xa472e0,0x7c45b3,0x8652bd,0x9962d2,0xb47adc][i];
        b.spindle(x+dx*r*.56,y+dy*r*.53,z-dy*r*.18,r*.5,r*.51,r*.23,c,1);
        b.beam([x,y,z+.084],[x+dx*r*.6,y+dy*r*.56,z+.085-dy*r*.18],.03,.03,0xefe3ff);
      }
      b.spindle(x,y,z+.124,.116,.094,.062,0xffbd3e,1);
    }
  });
  const xs=[-.89,.48,1.85],filled=[],waves=[];
  batch(scene,(b,hoop,wire,glass,add)=>{
    add(lathe([[0,0],[.37,.01],[.45,.13],[.43,.65],[.3,.94],[.34,1.04]]),-2.02,0,-.08,teal);
    for(const y of [.16,.23,1.04])hoop(-2.02,y,-.08,y===1.04?.34:.445,.021);
    b.box(.48,.14,.05,4.14,.23,1.52,iron);
    b.box(.48,.25,.05,4.16,.05,1.53,brass);
    b.box(.48,.29,.05,4.1,.055,1.47,teal);
    for(const x of xs){
      cup(b,hoop,glass,x,.35,.05,.547,1.26);
      hoop(x,.36,.05,.56,.047,bronze);hoop(x,.404,.05,.55,.019);
    }
  });
  for(const x of xs){filled.push(fill(scene,x,.395,.05,.51,0xa3d7df));waves.push(wave(scene));}
  const pipette=batch(scene,(b,hoop,wire,glass)=>{
    glass(0,0,0,[[.039,0],[.05,.13],[.118,.26],[.118,.75]]);
    b.cyl(0,.44,0,.084,.078,.52,0x8247ac,16);
    b.cyl(0,.11,0,.046,.02,.22,0x9c5ac4,12);
    b.cyl(0,.743,0,.148,.132,.11,bronze,18,'metal');
    hoop(0,.77,0,.147,.025);hoop(0,.698,0,.135,.014);
    b.spindle(0,.953,0,.172,.248,.172,iron,2);
  });
  const drop=bead(scene,0x964dba),initial=new T.Color(0xafd9db),mixed=new T.Color();
  const colors=[0xed5188,0x975ad5,0x42ba9c].map(c=>new T.Color(c));
  const muddy=new T.Color(0x8d6d59);
  return (t,outcome,choice,time)=>{
    const saved=outcome==='saved',wrong=outcome!=='success';
    flowers.rotation.z=.018*Math.sin(time*1.5);
    const starts=[.12,.4,.68],phase=saved?Math.min(.29,t):wrong&&choice===1?Math.min(t,.522):t;
    const x=xs[0]+1.37*(step(phase,.245,.395)+step(phase,.525,.675));
    const i=phase<.36?0:phase<.64?1:2;
    const release=step(phase,starts[i],starts[i]+.125);
    const y=2.09-.18*arc(phase,starts[i]-.05,starts[i]+.06)+.037*Math.sin(time*2.8);
    pipette.position.set(x,y,.05);
    pipette.rotation.z=-.27+.026*Math.sin(time*2);
    const r=wrong&&choice===0?.085+i*.032:.108;
    drop(x,y-(y-1.085)*release*release,.05,r*step(phase,starts[i]-.085,starts[i])*(1-step(release,.88,1)),1.48);
    xs.forEach((pos,j)=>{
      const a=starts[j]+.115,k=phase>a?step(t,a,a+.144):0,s=phase>a?step(t,a,a+.166):0;
      const concentration=wrong&&choice===0?.34+j*.33:1;
      mixed.copy(initial).lerp(colors[wrong?1:j],k*concentration);
      if(outcome==='ruined'&&k>0)mixed.lerp(muddy,step(t,.87,1)*.24);
      filled[j](.69+k*.053,mixed);
      waves[j](pos,1.098+k*.053,.05,.41,s);
    });
  };
}

// Keep the free surface level as the pitcher tips. Clip each side at the
// inside of the base when the remaining liquid forms a shallow wedge.
function infusion(parent){
  const geo=new T.CylinderGeometry(.468,.468,1,32).translate(0,.5,0);
  const points=geo.attributes.position,original=points.array.slice();
  const obj=mesh(parent,geo,colour(0x994614));
  return (angle,h)=>{
    obj.visible=h>.004;
    for(let i=0;i<points.count;i++){
      const x=original[i*3];
      points.setY(i,original[i*3+1]*Math.max(0,Math.min(.92,h+(x-.468)*Math.tan(angle))));
    }
    points.needsUpdate=true;
  };
}

function oak({scene,batch}){
  const jug=group(scene);
  batch(jug,(b,hoop,wire,glass)=>{
    cup(b,hoop,glass,0,0,0,.501,.985);
    wire([[-.47,.814,0],[-.735,.85,0],[-.835,.62,0],[-.768,.342,0],[-.473,.23,0]],.065,brass);
    for(const y of [.066,.857])hoop(0,y,0,.505,.032);
  });
  const liquid=infusion(jug),settling=wave(jug);liquid(0,.69);
  const x=.94,z=-.05;
  batch(scene,(b,hoop,wire,glass,add)=>{
    stand(b,hoop,2.02,-.37,2.445);
    b.beam([2.02,1.87,-.37],[1.46,1.87,-.2],.105,.12,bronze);
    b.cyl(2.02,1.87,-.37,.142,.142,.248,brass,16,'metal');
    b.beam([2.02,1.87,-.37],[2.02,1.87,-.06],.087,.087,iron,true);
    b.spindle(2.02,1.87,-.06,.125,.104,.05,bronze,1);
    foot(b,hoop,x,z,.896);cup(b,hoop,glass,x,.18,z,.631,.995);
    glass(x,0,z,[[.078,1.16],[.091,1.51],[.68,2.052]]);
    hoop(x,2.06,z,.69,.038,0xadd9d4);hoop(x,1.88,z,.551,.052,brass);
    for(let i=0;i<28;i++){
      const a=i*tau/28,d=(i+1)*tau/28;
      const rim=(theta,s)=>[x+Math.sin(theta)*s,2.175,z+Math.cos(theta)*s];
      b.face([[x,1.528,z],rim(a,i%2?.61:.695),rim(d,i%2?.695:.61)],i%2?0xebd6b5:0xfff0d7);
    }
    // Low porcelain dish and a twig of nut-brown oak galls.
    add(lathe([[0,.02],[.51,.02],[.69,.179],[.66,.21],[.52,.086],[0,.074]]),-.9,0,1.055,cream);
    hoop(-.9,.197,1.055,.673,.019,teal);
    for(const [px,pz,r] of [[-.958,.833,.258],[-.658,1.26,.234],[-1.206,1.227,.224],[-.578,.874,.194]]){
      const a=r+.072;
      b.spindle(px,a,pz,r,r,r,0xbb6a31,1);
      b.cyl(px,a+r*.96,pz,.075,.04,.09,0x75472c,9);
      b.spindle(px+.046,a+.101,pz+r*.83,.047,.048,.03,0x563322,1);
      for(let i=0;i<5;i++){
        b.spindle(px+Math.cos(i*1.25)*r*.76,a+r*.51,pz+Math.sin(i*1.25)*r*.76,.067,.065,.054,0xce853e,0);
      }
    }
    leaf(b,-1.22,.231,1.088,1.01,.29,2.868,.227,0x839443);
    leaf(b,-1.24,.259,.974,.996,.26,3.527,.153,0x5d813e);
  });
  const fibres=batch(scene,b=>{
    for(let j=0;j<28;j++){
      const a=j*2.4,r=.065*Math.sqrt(j);
      b.box(x+Math.cos(a)*r,.021*Math.sin(a),z+Math.sin(a)*r,.179,.056,.097,j%2?0x714424:0xa96126,.22,a);
    }
  });
  const stream=mesh(scene,new T.CylinderGeometry(.049,.035,1,12),colour(0xab571c));
  const drops=Array.from({length:3},()=>bead(scene,0xda841f));
  const amber=fill(scene,x,.22,z,.596,0xcd7622),ripple=wave(scene);
  const spill=group(scene,x,.02,1.01);
  batch(spill,b=>{
    for(const [px,pz,r] of [[0,0,.62],[.49,-.085,.35],[-.51,.057,.31],[.982,.122,.12],[-.907,-.173,.085]]){
      b.spindle(px,0,pz,r,.037,r*.53,0x92421c,1);
    }
  });
  const steam=Array.from({length:5},()=>bead(scene,0xffefd9));
  const waste=bead(scene,0x9e4c1c);
  const normal=new T.Color(0xcd7622),concentrate=new T.Color(0x6b2a0c),tint=new T.Color();
  return (t,outcome,choice,time)=>{
    const ruined=outcome==='ruined',saved=outcome==='saved';
    const lift=step(t,0,.245)-step(t,.594,.84);
    const tilt=.98*(step(t,.192,.359)-step(t,.533,.67));
    const pivotX=-.922+1.75*lift,pivotY=1.017+1.493*lift;
    const c=Math.cos(tilt),s=Math.sin(tilt);
    jug.rotation.z=-tilt;
    jug.position.set(pivotX-.50*c-.985*s,pivotY+.50*s-.985*c,z);
    const run=step(t,.251,.578);
    settling(0,.698,0,.416,outcome==='idle'?(time*.44)%1:0);
    liquid(tilt,(.69+.21*step(tilt,0,.44))*(1-run));
    const weight=step(t,.243,.296)-step(t,.534,.585);
    const bottom=1.83+.145*run;
    stream.visible=weight>.005;
    stream.position.set(pivotX,(pivotY+bottom)/2,z);
    stream.scale.set(weight,pivotY-bottom,weight);
    fibres.visible=t>.288;fibres.position.y=1.888+.107*run;
    const loss=ruined?step(t,.716,.994):0,evaporate=choice===2;
    const level=.772*step(t,.342,.829)*(1-loss*(evaporate?.75:1));
    amber(level,tint.copy(normal).lerp(concentrate,evaporate?loss:0));
    for(const [i,drop] of drops.entries()){
      const a=(t*4.75+i/3)%1,active=t>.32&&t<.82;
      drop(x,1.18-(.953-level)*a*a,z,active?.069:0,1.42);
    }
    ripple(x,.228+level,z,.494,level>.01&&t<.845?(t*7.5)%1:0);
    spill.visible=loss>0&&!evaporate;
    spill.scale.set(loss,1,loss);
    waste(x,.28,.678,!evaporate?.072*Math.sin(loss*Math.PI):0,3.78);
    for(const [i,puff] of steam.entries()){
      const a=(loss*2+i*.21)%1;
      puff(x+.43*Math.cos(i*2.4)+.053*Math.sin(a*10),.8+a*1.17,.352+.252*a,
        evaporate?.1*Math.sin(a*Math.PI)*Math.sin(loss*Math.PI):0,1.25);
    }
    if(saved&&t>.764)fibres.rotation.y=.021*Math.sin(t*75)*arc(t,.764,1);
    else fibres.rotation.y=.005*Math.sin(time);
  };
}

function mint({scene,batch}){
  const boilerX=-1.35,receiverX=1.75;
  const path=[[boilerX,2.293,0],[boilerX,2.742,0],[-1.19,2.926,0],[-.856,2.903,0],
    [1.61,2.116,0],[receiverX,1.983,0],[receiverX,1.651,0]];
  const vaporPath=new T.CatmullRomCurve3(path.map(p=>v(...p)));
  batch(scene,(b,hoop,wire,glass,add)=>{
    foot(b,hoop,boilerX,0,.81);
    for(const a of [0,Math.PI*.66,Math.PI*1.33]){
      b.beam([boilerX+.62*Math.sin(a),.164,.62*Math.cos(a)],[boilerX+.669*Math.sin(a),.583,.669*Math.cos(a)],.106,.096,bronze);
    }
    hoop(boilerX,.58,0,.723,.069);
    b.cyl(boilerX,.535,0,.708,.681,.052,iron,28);
    glass(boilerX,0,0,[[.03,.583],[.605,.583],[.791,.746],[.792,1.553],[.752,1.777],[.286,2.065],[.242,2.087],[.242,2.312]]);
    hoop(boilerX,.745,0,.776,.046,bronze);
    hoop(boilerX,1.616,0,.806,.039);
    b.cyl(boilerX,2.298,0,.265,.219,.223,0x9b643c,22);
    hoop(boilerX,2.267,0,.248,.041);
    hoop(boilerX,2.411,0,.178,.028,bronze);
    wire(path,.111,0xd1e4ce,'pane');
    // Condensing coil suspended between the boiler and the collecting flask.
    const jacketY=x=>2.631-x*.322;
    const slope=(x)=>[x,jacketY(x),0];
    wire([slope(-.689),slope(.31),slope(1.267)],.247,0x97c6c9,'pane');
    for(const a of [-.681,1.26]){
      b.beam(slope(a-.059),slope(a+.059),.577,.577,bronze,true,'metal');
      b.beam(slope(a-.112),slope(a-.058),.599,.599,brass,true,'metal');
    }
    const coil=Array.from({length:104},(_,j)=>{
      const a=j*tau/13,x=-.585+j*.0167;
      return [x,jacketY(x)+.186*Math.sin(a),.186*Math.cos(a)];
    });
    add(new T.TubeGeometry(new T.CatmullRomCurve3(coil.map(p=>v(...p))),128,.03,7),0,0,0,0xdd853b);
    stand(b,hoop,.516,-.452,2.759);
    b.beam([.516,2.342,-.452],[.516,2.342,-.08],.124,.138,iron);
    b.cyl(.516,2.342,-.452,.129,.129,.201,brass,14,'metal');
    foot(b,hoop,receiverX,0,.72);
    cup(b,hoop,glass,receiverX,.19,0,.593,1.13);
    hoop(receiverX,.26,0,.61,.032);
    sprig(b,-.288,.04,.908,1.29);
    sprig(b,-.323,.04,.888,.929);
    sprig(b,boilerX,1.033,0,.82);
  });
  const filtrate=fill(scene,boilerX,.769,0,.748,0x76a444);
  // Wrong separation routes carry the colour into the receiver. Neither
  // mechanical screen catches the dissolved pigment or separates the oil.
  const sieve=group(scene),paper=group(sieve),meshCup=group(sieve);
  batch(sieve,(b,hoop)=>{
    hoop(0,0,0,.656,.048,brass);
    b.beam([.638,0,0],[.988,.13,0],.092,.14,bronze,true);
    leaf(b,-.24,.02,.05,.524,.175,.239,.104,0x4c8841);
    leaf(b,-.21,.022,.048,.533,.19,1.25,.093,0x779c38);
  });
  batch(meshCup,b=>{
    for(let i=-5;i<=5;i++){
      const a=i*.117,r=Math.sqrt(.656**2-a*a);
      b.beam([a,0,-r],[a,0,r],.023,.022,iron);
      b.beam([-r,.016,a],[r,.016,a],.023,.022,iron);
    }
  });
  batch(paper,(b,hoop,wire,glass,add)=>{
    add(lathe([[.067,-.337],[.662,.02],[.676,.036]]),0,0,0,cream,'matte');
  });
  const leak=bead(scene,0x4a781b);
  const source=mesh(scene,new T.CylinderGeometry(.432,.505,.173,22),colour(0xc5772e),boilerX,.296,0);
  const bubbles=Array.from({length:9},()=>bead(scene,0xe2ebbb));
  const steam=Array.from({length:7},()=>bead(scene,0xf5f7e6));
  const drop=bead(scene,0xa9c94f),ripple=wave(scene);
  const hydrosol=fill(scene,receiverX,.237,0,.55,0x8cc8ca);
  const oil=mesh(scene,new T.CylinderGeometry(.551,.551,1,28),colour(0xb0c541),receiverX,.24,0);
  const p=v(),clear=new T.Color(0x8cc8ca),stained=new T.Color(0x668b37);
  return (t,outcome,choice,time)=>{
    const wrong=outcome==='ruined',saved=outcome==='saved';
    const heat=wrong||saved?0:step(t,.004,.211)-step(t,.723,.953);
    source.material.emissive.setHex(0xff622b).multiplyScalar(heat*(.65+.17*Math.sin(time*15)));
    for(const [i,bubble] of bubbles.entries()){
      const a=((t*3.48+i*.382)%1);
      const idle=outcome==='idle'&&i<3;
      const rise=idle?(time*.62+i*.338)%1:a;
      bubble(boilerX+.55*Math.cos(i*2.4),1.078+(idle?.326:.815)*rise,.493*Math.sin(i*2.4)*(1-rise),
        (idle?.047:heat*.076)*Math.sin(rise*Math.PI));
    }
    for(const [i,cloud] of steam.entries()){
      const a=(t-.09-i*.067)*2.48;
      vaporPath.getPoint(T.MathUtils.clamp(a,0,1),p);
      cloud(p.x,p.y,p.z,a>0&&a<1&&!wrong&&!saved?.074:0);
    }
    const collected=outcome==='success'?step(t,.526,.962):0,base=collected*.524;
    const loss=wrong?step(t,.358,.925):0,tryScreen=step(t,.053,.305)-(saved?step(t,.509,.817):0);
    sieve.visible=(wrong||saved)&&tryScreen>.01;
    paper.visible=choice===2;meshCup.visible=!paper.visible;
    sieve.position.set(receiverX,1.396+.173*(1-tryScreen),.888*(1-tryScreen));
    sieve.scale.setScalar(tryScreen);
    sieve.rotation.z=.057*Math.sin(t*57)*(step(t,.218,.372)-step(t,.761,.994));
    const drain=(t*9)%1;
    const flow=wrong&&t>.31&&t<.901;
    const start=choice===2?1.06:1.382;
    leak(receiverX,start-(start-.233-loss*.613)*drain*drain,0,flow?.089:0,1.6);
    filtrate(.337*(1-loss));
    hydrosol(base+loss*.613,wrong?stained:clear);
    oil.visible=collected>.012;oil.scale.y=.135*collected;oil.position.y=.237+base+.067*collected;
    const fall=(t*13+1.72)%1;
    const level=.238+.659*collected;
    drop(receiverX,1.658-(1.655-level)*fall*fall,0,t>.455&&t<.954&&!wrong&&!saved?.085:0,1.48);
    ripple(receiverX,level+.014,0,.433,t>.523&&t<.976&&collected>0?fall:0);
    source.material.color.setHex(wrong&&t>.545?0x422820:0xc5772e);
  };
}

export function buildPlants(parent,id){
  const work=workshop(parent);
  return id==='violet'?violets(work):id==='oak'?oak(work):mint(work);
}
