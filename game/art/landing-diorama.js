import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {Atelier,rng} from './atelier.js';

const tau=2*Math.PI;
const iron=0x435d52,verdigris=0x6e8b79,brass=0xc6995e,bronze=0x79583c;
const oak=0xb4895c,walnut=0x735035,hemp=0xdfc18c;
const wheelX=-3.66,chestX=3.55,hingeY=.83,caseDepth=1.18,caseWidth=2.03;
const identity=new T.Quaternion();
const alongZ=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2);

function grainTexture(){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=96;
  const ctx=canvas.getContext('2d'),random=rng(388);
  ctx.fillStyle='#ece6d9';ctx.fillRect(0,0,256,96);
  for(let i=0;i<290;i++){
    const x=random()*260-18,y=random()*96,length=8+random()*85,weight=random();
    ctx.strokeStyle=weight<.5?'#70634a2c':'#fff8dc68';ctx.lineWidth=.36+random()*.64;
    ctx.beginPath();ctx.moveTo(x,y);
    ctx.bezierCurveTo(x+length*.34,y-1.8,x+length*.72,y+1.3,x+length,y+.4);ctx.stroke();
  }
  for(let i=1;i<5;i++){
    ctx.strokeStyle='#6d5d4337';ctx.lineWidth=.61;ctx.beginPath();
    ctx.ellipse(119,42,2+i*3.5,.3+i*.8,-.07,0,tau);ctx.stroke();
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.repeat.set(.62,.83);texture.anisotropy=4;
  return texture;
}

function artMaterials(){
  return {
    matte:new T.MeshStandardMaterial({vertexColors:true,roughness:.89}),
    metal:new T.MeshStandardMaterial({vertexColors:true,roughness:.49,metalness:.27}),
    wood:new T.MeshStandardMaterial({vertexColors:true,map:grainTexture(),roughness:.86}),
    panels:new T.MeshStandardMaterial({vertexColors:true,roughness:.79,side:T.DoubleSide})
  };
}

function bevel(b,x,y,z,w,h,d,r,color,surface='matte'){
  const geometry=new RoundedBoxGeometry(w,h,d,1,r);
  b.geometry(geometry,x,y,z,1,1,1,identity,color,surface);
  geometry.dispose();
}
function hubDisk(b,x,y,z,r,depth,color,segments=32){
  const geometry=new T.CylinderGeometry(r,r,depth,segments);
  b.geometry(geometry,x,y,z,1,1,1,alongZ,color,'metal');geometry.dispose();
}
function ring(b,x,y,z,r,t,color){
  const geometry=new T.TorusGeometry(r,t,8,48);
  b.geometry(geometry,x,y,z,1,1,1,identity,color,'metal');geometry.dispose();
}

function dock(scene,materials){
  const deck=new Atelier(materials),random=rng(324);
  const timber=[0xaa865e,0xb48e65,0xb28b61,0xa78158,0xbc986c];
  deck.box(0,-.18,1.81,25,.22,5.62,walnut,0,0,0,'wood');
  for(let row=0;row<12;row++){
    const z=-.88+row*.47;
    for(let start=-13+random()*.8;start<13;){
      const length=1.9+random()*2.9,x=start+length*.5;
      deck.box(x,-.06,z,length-.022,.12,.444,timber[Math.floor(random()*timber.length)],0,0,0,'wood');
      for(const xOffset of [.09,length-.12]){
        deck.cyl(start+xOffset,.002,z-.126,.019,.019,.005,0x68513d,7);
        deck.cyl(start+xOffset,.002,z+.126,.018,.018,.005,0x745b42,7);
      }
      start+=length;
    }
  }
  deck.box(0,-.054,-1.13,26,.16,.16,0x967149,0,0,0,'wood');
  deck.bake(scene,false);

  const railing=new Atelier(materials),posts=[-6.06,-1.58,2.78,6.56];
  for(const [index,x] of posts.entries()){
    const height=index===2?2.1:1.45;
    bevel(railing,x,height*.5,-1.08,.18,height,.21,.024,walnut,'wood');
    bevel(railing,x,height-.028,-1.07,.193,.079,.221,.014,oak,'wood');
    for(const y of [1.22,1.268]){
      railing.box(x,y,-1.08,.194,.029,.226,hemp);
    }
    if(index) {
      const start=posts[index-1];
      for(let i=0;i<8;i++){
        const point=t=>[T.MathUtils.lerp(start,x,t),1.247-.13*Math.sin(Math.PI*t),-1.192];
        railing.beam(point(i/8),point((i+1)/8),.027,.027,0xc9ad7e,true);
      }
    }
  }
  railing.bake(scene);
}

function river(scene,materials){
  const uniforms={time:{value:0}};
  const water=new T.ShaderMaterial({uniforms,
    vertexShader:`varying vec2 surface;
      void main(){surface=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float time;
      varying vec2 surface;
      void main(){
        float flow=surface.x+time*.43;
        float swell=sin(flow*.91+surface.y*1.18+.42*sin(flow*.5-surface.y*2.));
        float depth=smoothstep(.03,2.25,surface.y)*(1.-smoothstep(5.2,7.3,surface.y));
        vec3 water=mix(vec3(.245,.416,.339),vec3(.126,.308,.284),depth);
        water+=.021*swell+vec3(.015,.030,.024)*sin(surface.y*2.9+flow*.37);
        float tracks=surface.y*12.+1.65*sin(flow*.61)+.72*swell;
        float ribbon=smoothstep(.92,.997,sin(tracks))*(1.-smoothstep(.50,2.3,fwidth(tracks)));
        float breaks=smoothstep(.48,.99,sin(flow*2.3+surface.y*7.+swell*.86));
        float foam=smoothstep(.88,.995,sin(surface.y*13.8+flow*.64))*smoothstep(5.45,6.5,surface.y);
        water=mix(water,vec3(.56,.71,.60),ribbon*breaks*.37+foam*.25);
        gl_FragColor=vec4(water,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const surface=new T.Mesh(new T.PlaneGeometry(29,18),water);
  surface.rotation.x=-Math.PI/2;surface.position.set(0,-.23,0);scene.add(surface);

  const bank=new Atelier(materials),random=rng(498);
  const shore=i=>-6.86+.34*Math.sin(i*.76)+.15*Math.sin(i*1.71);
  for(let i=0;i<24;i++){
    const x=(i-12)*1.30,z=shore(i);
    const terrace=(n,step)=>[(n-12)*1.30,-.28+step*.26+.055*Math.sin(n*1.27)*step,shore(n)-step*.83];
    for(let level=0;level<3;level++){
      const near=terrace(i,level),far=terrace(i,level+1);
      const nearEnd=terrace(i+1,level),farEnd=terrace(i+1,level+1);
      bank.face([near,nearEnd,farEnd],level===0?0xa3a681:0x9eac81);
      bank.face([near,farEnd,far],level===0?0x9d9e7a:0xa5af84);
    }
    if(i%3===0){
      for(let j=0;j<3;j++)bank.spindle(x+(random()-.5)*1.18,-.22,z+.31+random()*.28,.11+random()*.18,.083+random()*.087,.14+random()*.15,j%2?0xb2b39a:0x939e86,0);
    }
    if(i%2===0){
      for(let j=0;j<4;j++){
        const stemX=x+j*.093,stemZ=z-.42+random()*.22;
        bank.face([[stemX-.021,-.14,stemZ],[stemX+.024,-.14,stemZ],[stemX+.14*random()-.06,.09+random()*.19,stemZ+.07]],0x718d70,'panels');
      }
    }
  }
  bank.bake(scene,false);
  return uniforms.time;
}

function winch(scene,materials){
  const fixed=new Atelier(materials);
  bevel(fixed,wheelX,.09,.04,1.81,.18,1.06,.043,0x5d695d);
  bevel(fixed,wheelX,.191,.065,1.58,.108,.94,.029,0x6d7c6d);
  for(const x of [-.59,.59])for(const z of [-.25,.38])fixed.cyl(wheelX+x,.254,z,.066,.076,.047,bronze,8,'metal');
  for(const x of [-.34,.34]){
    fixed.beam([wheelX+x,.18,-.36],[wheelX+x*.40,1.45,-.12],.20,.24,walnut,false,'wood');
    fixed.beam([wheelX+x,.21,.35],[wheelX+x*.46,1.39,-.10],.15,.18,0x935f3e,false,'wood');
  }
  bevel(fixed,wheelX,1.20,-.107,.68,.33,.40,.045,iron,'metal');
  fixed.beam([wheelX,1.30,-.39],[wheelX,1.30,.47],.29,.29,iron,true,'metal');
  bevel(fixed,-2.78,.087,-.33,1.03,.14,.48,.031,walnut,'wood');
  fixed.beam([-3.23,1.09,-.33],[-2.47,1.09,-.33],.26,.26,iron,true,'metal');
  fixed.bake(scene);

  // The drum is crosswise to the wheel axle. Each wrap has its own shallow lip.
  const spoolAtlas=new Atelier(materials);
  const wrap=new T.TorusGeometry(.149,.028,6,28);
  const alongX=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2);
  for(let i=0;i<7;i++)spoolAtlas.geometry(wrap,-.175+i*.057,0,0,1,1,1,alongX,i%2?hemp:0xc8a977,'matte');
  wrap.dispose();
  for(const x of [-.229,.227])spoolAtlas.beam([x-.028,0,0],[x+.028,0,0],.44,.44,iron,true,'metal');
  const drum=spoolAtlas.bake(scene);drum.position.set(-2.87,1.16,-.28);

  const wheelParts=new Atelier(materials),radius=.99;
  ring(wheelParts,0,0,0,radius,.105,iron);
  ring(wheelParts,0,0,.055,radius,.064,verdigris);
  ring(wheelParts,0,0,.112,radius-.038,.023,brass);
  for(let i=0;i<6;i++){
    const angle=i*tau/6+.04;
    const point=(length,rotation)=>[length*Math.cos(angle+rotation),length*Math.sin(angle+rotation),0];
    const shape=new T.Shape();
    for(const [j,[r,a]] of [[.17,-.26],[.43,-.20],[.72,-.12],[.94,-.062],[.94,.062],[.70,.075],[.42,.13],[.17,.27]].entries()){
      const [x,y]=point(r,a);
      if(j===0)shape.moveTo(x,y);else shape.lineTo(x,y);
    }
    shape.closePath();
    const spoke=new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:true,bevelSize:.017,bevelThickness:.016,bevelSegments:2,steps:1});
    wheelParts.geometry(spoke,0,0,-.062,1,1,1,identity,0x6f8c77,'metal');spoke.dispose();
  }
  for(let i=0;i<12;i++){
    const a=i*tau/12+.03;
    hubDisk(wheelParts,Math.cos(a)*1.0,Math.sin(a)*1.0,.121,.025,.026,brass,10);
  }
  hubDisk(wheelParts,0,0,.021,.24,.24,iron);
  hubDisk(wheelParts,0,0,.169,.171,.073,brass);
  hubDisk(wheelParts,0,0,.222,.083,.058,iron,6);
  const crank=[Math.cos(.64)*.91,Math.sin(.64)*.91,.17];
  const tip=[crank[0]+.20,crank[1]+.14,.39];
  wheelParts.beam(crank,tip,.078,.078,bronze,true,'metal');
  wheelParts.beam([tip[0],tip[1],.35],[tip[0],tip[1],.72],.139,.139,0xae774c,true,'wood');
  hubDisk(wheelParts,tip[0],tip[1],.714,.071,.028,brass,18);
  const wheel=wheelParts.bake(scene);wheel.position.set(wheelX,1.30,.26);
  const handle=new T.Object3D();handle.position.set(tip[0],tip[1],.70);wheel.add(handle);

  const ratchet=new Atelier(materials);
  ratchet.beam([0,0,0],[-.35,.21,.035],.10,.11,bronze,false,'metal');
  hubDisk(ratchet,0,0,.062,.068,.06,brass,12);
  const pawl=ratchet.bake(scene);pawl.position.set(-2.42,1.47,-.12);
  return {wheel,handle,drum,pawl};
}

function chest(scene,materials){
  const chest=new T.Group();chest.position.set(chestX,0,.25);chest.rotation.y=-.19;scene.add(chest);
  const body=new Atelier(materials),z=caseDepth*.5;
  for(const x of [-.74,.74])for(const foot of [-.42,.42]){
    bevel(body,x,.082,foot,.29,.165,.29,.020,0x434e3e);
  }
  bevel(body,0,.184,0,caseWidth,.145,caseDepth,.029,0x546455,'wood');
  for(const front of [-1,1]){
    body.box(0,.49,front*(z-.056),caseWidth,.64,.124,0x4c685b,0,0,0,'wood');
    for(let i=0;i<8;i++){
      const x=(i-3.5)*.247;
      bevel(body,x,.482,front*z,.233,.57,.052,.011,[0x789781,0x638673,0x719481,0x82a087][i%4],'wood');
    }
  }
  for(const side of [-1,1]){
    body.box(side*(caseWidth*.5-.054),.49,0,.122,.64,caseDepth,0x587565,0,0,0,'wood');
    for(let i=0;i<5;i++){
      bevel(body,side*caseWidth*.5,.48,(i-2)*.218,.041,.54,.206,.010,i%2?0x678c77:0x739482,'wood');
    }
    for(const y of [.29,.74])bevel(body,side*(caseWidth*.5+.020),y,0,.059,.085,caseDepth+.078,.014,iron,'metal');
  }
  for(const y of [.29,.74])for(const front of [-1,1]){
    bevel(body,0,y,front*(z+.026),caseWidth+.109,.085,.061,.013,iron,'metal');
  }
  for(const x of [-.79,.79])for(const y of [.29,.74]){
    hubDisk(body,x,y,z+.064,.025,.019,brass,10);
  }
  body.box(0,.405,.0,1.74,.075,.93,0x526153,0,0,0,'wood');
  bevel(body,0,.65,z+.043,.234,.26,.065,.017,iron,'metal');
  hubDisk(body,0,.65,z+.086,.052,.027,brass,12);
  for(const x of [-.67,.67])body.beam([x-.14,hingeY,-z],[x+.14,hingeY,-z],.106,.106,bronze,true,'metal');
  body.bake(chest);

  const lidParts=new Atelier(materials),width=caseWidth+.102,front=caseDepth+.022;
  const arch=t=>.045+.345*Math.sin(t*Math.PI);
  const roofColors=[0xb78350,0xbe8c56,0xc49a61,0xbb8a55,0xcb9c62];
  for(let i=0;i<12;i++){
    const start=i/12,end=(i+1)/12;
    const point=(x,t,inside=0)=>[x,arch(t)-inside,t*front];
    lidParts.face([point(-width/2,start),point(-width/2,end),point(width/2,end),point(width/2,start)],roofColors[i%5],'panels');
    lidParts.face([point(width/2,start,.064),point(width/2,end,.064),point(-width/2,end,.064),point(-width/2,start,.064)],i%3===0?0xb48352:0xb99362,'panels');
    for(const x of [-.77,.77]){
      lidParts.beam(point(x,start,-.018),point(x,end,-.018),.143,.051,verdigris,false,'metal');
      lidParts.beam(point(x,start,.079),point(x,end,.079),.133,.036,iron,false,'metal');
      if(i%4===1)lidParts.spindle(x,arch((start+end)*.5)+.038,(start+end)*.5*front,.027,.021,.027,brass,0,'metal');
    }
  }
  for(const side of [-1,1]){
    const x=side*width*.5;
    const profile=[[x,-.02,0],...Array.from({length:13},(_,i)=>[x,arch(i/12),i/12*front]),[x,-.02,front]];
    lidParts.face(profile,0x9c744e,'panels');
  }
  for(const edge of [.012,front]){
    bevel(lidParts,0,.020,edge,width+.06,.109,.105,.018,iron,'metal');
  }
  const lid=lidParts.bake(chest);lid.position.set(0,hingeY,-z);
  const catchParts=new Atelier(materials);
  bevel(catchParts,0,-.118,.032,.20,.306,.048,.024,brass,'metal');
  hubDisk(catchParts,0,-.004,.061,.052,.019,bronze,14);
  bevel(catchParts,0,-.173,.059,.046,.080,.016,.008,bronze,'metal');
  const latch=catchParts.bake(lid);latch.position.set(0,.007,front+.017);
  const latchPin=new T.Object3D();latchPin.position.set(0,-.137,.068);latch.add(latchPin);

  const parcelParts=new Atelier(materials);
  bevel(parcelParts,0,.017,0,.92,.24,.58,.092,0xe6bf83);
  parcelParts.face([[-.37,.123,-.25],[-.09,.143,.235],[.29,.129,.26],[.44,.114,-.18]],0xf2d4a1,'panels');
  parcelParts.beam([.09,.146,-.288],[.09,.146,.286],.023,.021,0xf4dfb4,true);
  parcelParts.beam([-.42,.145,-.055],[.43,.145,-.055],.024,.021,0xf4dfb4,true);
  parcelParts.cyl(.095,.156,-.046,.108,.097,.038,0xab6b46,16);
  parcelParts.cyl(.095,.178,-.046,.081,.092,.017,0xc98854,16);
  parcelParts.beam([.06,.188,-.055],[.122,.19,-.035],.012,.014,0x94593b,true);
  const parcel=parcelParts.bake(chest);parcel.position.set(-.03,.638,.083);parcel.rotation.y=.24;
  const parcelPin=new T.Object3D();parcelPin.position.set(.095,.178,-.046);parcel.add(parcelPin);
  return {lid,latch,latchPin,parcelPin};
}

function windingRope(scene,materials){
  const pulley=new Atelier(materials);
  bevel(pulley,2.81,1.934,-.979,.263,.386,.151,.023,iron,'metal');
  hubDisk(pulley,2.83,1.974,-.836,.132,.102,bronze,26);
  hubDisk(pulley,2.83,1.974,-.769,.097,.039,brass,24);
  hubDisk(pulley,2.83,1.974,-.740,.038,.036,iron,8);
  pulley.bake(scene);

  const start=new T.Vector3(-2.60,1.285,-.28),top=new T.Vector3(2.83,2.118,-.805);
  const slices=46,sides=7,radius=.019;
  const position=new Float32Array((slices+1)*sides*3),normal=new Float32Array(position.length),colors=new Float32Array(position.length);
  const indices=[],color=new T.Color();
  for(let row=0;row<=slices;row++)for(let side=0;side<sides;side++){
    color.set((side+Math.floor(row*.72))%5===0?0xc3a478:hemp).toArray(colors,(row*sides+side)*3);
    if(row===slices)continue;
    const a=row*sides+side,b=row*sides+(side+1)%sides;
    indices.push(a,b,a+sides,b,b+sides,a+sides);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(position,3).setUsage(T.DynamicDrawUsage));
  geometry.setAttribute('normal',new T.BufferAttribute(normal,3).setUsage(T.DynamicDrawUsage));
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));geometry.setIndex(indices);
  const rope=new T.Mesh(geometry,materials.matte);rope.frustumCulled=false;scene.add(rope);
  const centers=Array.from({length:slices+1},()=>new T.Vector3());
  const tangent=new T.Vector3(),axial=new T.Vector3(),radial=new T.Vector3(),fixed=new T.Vector3(0,0,1);
  return tension=>{
    for(let i=0;i<=slices;i++){
      const t=i/slices,point=centers[i];
      if(t<=.72){
        const main=t/.72;
        point.lerpVectors(start,top,main);
        point.y-=Math.sin(main*Math.PI)*T.MathUtils.lerp(.53,.038,tension);
      }else if(t<=.86){
        const bend=(t-.72)/.14*Math.PI*.53;
        point.set(2.83+Math.sin(bend)*.144,1.974+Math.cos(bend)*.144,-.805);
      }else{
        const drop=(t-.86)/.14;
        point.set(2.973+drop*.163,1.96-drop*1.164,-.805+drop*.426);
      }
    }
    for(let row=0;row<=slices;row++){
      tangent.subVectors(centers[Math.min(slices,row+1)],centers[Math.max(0,row-1)]).normalize();
      axial.crossVectors(tangent,fixed).normalize();radial.crossVectors(tangent,axial).normalize();
      const where=centers[row];
      for(let side=0;side<sides;side++){
        const angle=side/sides*tau,cos=Math.cos(angle),sin=Math.sin(angle),offset=(row*sides+side)*3;
        normal[offset]=axial.x*cos+radial.x*sin;
        normal[offset+1]=axial.y*cos+radial.y*sin;
        normal[offset+2]=axial.z*cos+radial.z*sin;
        position[offset]=where.x+radius*normal[offset];
        position[offset+1]=where.y+radius*normal[offset+1];
        position[offset+2]=where.z+radius*normal[offset+2];
      }
    }
    geometry.attributes.position.needsUpdate=true;geometry.attributes.normal.needsUpdate=true;
  };
}

export function makeLandingDiorama(scene){
  const materials=artMaterials();
  const waterTime=river(scene,materials);
  dock(scene,materials);
  const machine=winch(scene,materials),box=chest(scene,materials);
  const setRope=windingRope(scene,materials);
  setRope(0);
  return {waterTime,setRope,...machine,...box};
}
