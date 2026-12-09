import * as T from 'three';
import {createWorld} from './world.js';
import {Atelier,surfaceMaterials} from './art/atelier.js';
import {newActor} from './presentation.js';
import {attachContactShadows} from './art/contact-shadows.js';

const gold=0xad8955,teak=0x96633f,dark=0x3b5f54;

function buildFerry(scene,materials){
  const b=new Atelier(materials);
  const ribs=[[-2.47,.03],[-2.13,.53],[-1.37,.82],[-.50,.94],[.45,.91],[1.32,.77],[2.08,.49],[2.38,.05]];
  function row(i,side,h,s){
    return [ribs[i][0],h+(i===0||i===ribs.length-1?.16:0),side*ribs[i][1]*s];
  }
  for(let i=0;i<ribs.length-1;i++){
    for(const side of [-1,1]){
      b.face([row(i,side,-.24,.64),row(i+1,side,-.24,.64),row(i+1,side,.26,.96),row(i,side,.26,.96)],0x325c55);
      b.face([row(i,side,.19,.88),row(i+1,side,.19,.88),row(i+1,side,.43,1),row(i,side,.43,1)],0x498279);
      b.beam(row(i,side,.42,1),row(i+1,side,.42,1),.12,.12,teak,true);
      b.beam(row(i,side,.31,1.015),row(i+1,side,.31,1.015),.036,.04,gold,true,'metal');
    }
  }
  for(let j=0;j<18;j++){
    const x=-2.07+j*.229, span=Math.min(.80,(2.29-Math.abs(x))*.47);
    b.box(x,.088,0,.21,.06,span*2,j%2?0x9f7956:0xb89266);
  }
  for(const x of [-1.32,-.24,1.10]){
    b.box(x,.30,0,.26,.10,Math.min(1.65,(2.45-Math.abs(x))*.85),dark);
  }
  // Paired oars lie flat; the mooring cleat defines the bow.
  for(const z of [-.25,.10]){
    b.beam([-.99,.37,z],[1.41,.37,z],.047,.047,0xaf885c,true);
    b.box(1.31,.37,z,.39,.033,.148,0xc6a270);
  }
  b.cyl(-1.79,.46,.13,.055,.076,.16,teak,8);
  b.beam([-1.79,.45,.14],[-2.15,.42,-.14],.042,.042,0xd7b68a,true);
  b.box(.61,.21,-.28,.48,.18,.35,0x927050);
  b.box(.61,.316,-.28,.50,.05,.37,0xbaa27c);
  for(const x of [.45,.77])b.box(x,.347,-.28,.039,.014,.37,gold,0,0,0,'metal');
  const boat=b.bake(scene);
  boat.position.set(-11.87,-.18,-10.49);
  boat.scale.setScalar(.94);
  boat.rotation.y=-.19;
  return boat;
}

function glassBottle(){
  const group=new T.Group();
  const base=.23;
  const stem=.085;
  const samples=[
    [0,0],[base*.79,0],[base,.027],[base,.33],[base*.89,.38],
    [stem,.49],[stem,.55],[stem*1.25,.55],[stem*1.25,.59],[stem*.65,.59],[stem*.65,.50]
  ];
  const metallic=new T.MeshStandardMaterial({color:0xb18f5e,metalness:.42,roughness:.32});
  const glass=new T.MeshPhysicalMaterial({color:0xd8dfb0,transparent:true,opacity:.42,depthWrite:false,roughness:.18,clearcoat:.7,side:T.DoubleSide});
  const lathe=(values,material)=>new T.Mesh(new T.LatheGeometry(values.map(([x,y])=>new T.Vector2(x,y)),24),material);
  const shell=lathe(samples,glass);
  shell.renderOrder=5;
  const amber=new T.MeshStandardMaterial({color:0xb97428,roughness:.25,metalness:.12});
  const perfume=lathe([[0,.034],[base*.88,.034],[base*.90,.041],[base*.92,.056],[base*.86,.060],[0,.060]],amber);
  const cuff=lathe([[stem,.52],[stem*1.05,.525],[stem*1.05,.556],[stem,.559]],metallic);
  const plug=lathe([[stem*.57,.56],[stem*1.04,.56],[stem*1.15,.62],[stem*.91,.652],[0,.652]],new T.MeshStandardMaterial({color:0x65564a,roughness:.76}));
  const reflection=new T.MeshBasicMaterial({color:0xfff1bf,transparent:true,opacity:.5,depthWrite:false});
  const shine=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-.18,.09,.14),new T.Vector3(-.18,.24,.14),new T.Vector3(-.137,.36,.139)]),10,.008,5,false),reflection);
  shine.renderOrder=6;
  group.add(perfume, shell, cuff, plug, shine);
  group.traverse(object=>{if(object.isMesh){object.receiveShadow=true;object.castShadow=object!==shell&&object!==shine;}});
  return group;
}

function handwrittenPaper(){
  const sheet=document.createElement('canvas');
  sheet.width=768;sheet.height=540;
  const c=sheet.getContext('2d');
  c.fillStyle='#ddd0a8';c.fillRect(0,0,768,540);
  c.lineWidth=4;c.strokeStyle='#978565';c.strokeRect(26,23,716,494);
  c.fillStyle='#564537';c.font='italic 61px Georgia';
  c.fillText('First Ferry',63,114);
  c.font='italic 26px Georgia';c.fillText('Elise',62,451);
  c.lineWidth=4;c.strokeStyle='#7e6754';
  for(let i=0;i<4;i++){
    const y=175+i*59;
    c.beginPath();c.moveTo(63,y);c.bezierCurveTo(120,y-5,167,y-7,200+((i*41)%84),y-2);c.stroke();
  }
  const stain=c.createRadialGradient(446,248,30,453,257,233);
  stain.addColorStop(0,'rgba(212,186,141,.8)');stain.addColorStop(1,'rgba(212,186,141,0)');
  c.fillStyle=stain;c.fillRect(0,0,768,540);
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return map;
}

function buildWorktop(materials){
  const worktop=new T.Scene();
  worktop.background=new T.Color(0x38564b);
  worktop.add(new T.HemisphereLight(0xd8eaf0,0xd4a384,1.83));
  const keyLight=new T.DirectionalLight(0xffe0bb,2.44);
  keyLight.position.set(-1.4,3.8,2.4);
  keyLight.castShadow=true;
  keyLight.shadow.mapSize.set(1024,1024);
  Object.assign(keyLight.shadow.camera,{left:-2,right:2,top:2,bottom:-2,near:.1,far:9});
  keyLight.shadow.bias=-.00008;
  keyLight.shadow.normalBias=.012;
  worktop.add(keyLight);
  const fill=new T.DirectionalLight(0xc7e2ef,.64);
  fill.position.set(2,1.8,-1);
  worktop.add(fill);

  const table = new T.Group();
  const b = new Atelier(materials);
  b.box(0,-.08,0,7,.15,4,0x995f43);
  for(let i=0;i<7;i++){
    const z=(i-3)*.562;
    b.box(0,-.004,z,7,.01,.56,i%2?0xa07150:0xa97b58);
    for(let j=0;j<9;j++){
      const k=(j-4)*.047+z;
      b.box((j%3-1)*.38,.003,k,7,.001,.003,i%2?0x9f6c4f:0xa37555);
    }
  }
  b.box(0,.76,-1.51,7,1.56,.19,0x556c5c);
  b.box(0,.11,-1.35,7,.22,.21,0x936748);
  b.box(.29,.016,.29,1.59,.04,.76,0x603f36,0,-.12);
  b.box(.29,.046,.29,1.51,.019,.70,0xc6b082,0,-.12);
  b.bake(table);
  const tag = new T.Mesh(new T.PlaneGeometry(1.48,.679),new T.MeshStandardMaterial({map:handwrittenPaper(),roughness:.88,side:T.DoubleSide}));
  tag.rotation.set(-Math.PI/2,0,.12);
  tag.position.set(.29,.058,.29);
  tag.receiveShadow=true;
  table.add(tag);
  const vial=glassBottle();
  vial.position.set(-.62,.005,-.075);
  vial.scale.setScalar(1.23);
  table.add(vial);
  const sprig=new Atelier(materials);
  sprig.beam([.74,.06,.61],[.99,.09,.13],.016,.019,0x5b7351,true);
  for(let k=0;k<7;k++){
    const t=k/6,x=.82+t*.17,z=.44-t*.31;
    sprig.spindle(x,.088,z,.034,.024,.045,k%2?0x7f749c:0x9a84b4,0);
  }
  sprig.bake(table);
  worktop.add(table);

  return worktop;
}

// These are world-space dollies. Portrait reframing keeps the same subject
// distance while giving the boat, recipe and perfumery room in the crop.
const shots=[
  {
    target:[-11.90,.47,-10.31],position:[-11.48,4.25,-15.15],drift:[.27,-.22,.25],
    fov:46,portraitFov:74,light:[-28,28,2],focus:{x:-12,z:-10}
  },
  {
    target:[.04,.24,.12],position:[.41,1.57,2.10],drift:[-.20,-.10,-.12],
    fov:35,portraitFov:66,light:null,focus:{x:-8.7,z:2.99}
  },
  {
    target:[-7.36,1.48,2.78],position:[-6.29,2.40,8.03],drift:[-.21,-.13,-.36],
    fov:41,portraitFov:52,light:[-13,15,12],focus:{x:-8.01,z:3.25}
  }
];
const openingChapter={tide:'closed'};

function releaseScene(scene){
  const geometries=new Set(), materials=new Set(), textures=new Set();
  scene.traverse(mesh=>{
    if(mesh.geometry)geometries.add(mesh.geometry);
    if(mesh.material)for(const material of [].concat(mesh.material)){
      materials.add(material);
      if(material.map)textures.add(material.map);
      if(material.alphaMap)textures.add(material.alphaMap);
    }
    if(mesh.shadow)mesh.shadow.dispose();
  });
  geometries.forEach(item=>item.dispose());
  materials.forEach(item=>item.dispose());
  textures.forEach(item=>item.dispose());
}

export async function createOpeningScene(canvas, signal){
  const world=createWorld(canvas,{cinematic:true});
  const {scene,renderer}=world;
  const propMaterials=surfaceMaterials();
  propMaterials.heroCenter.value.set(-100,-100,-100);
  const ferry=buildFerry(scene,propMaterials);
  const worktop=buildWorktop(propMaterials);
  let mara, actorShadows;
  let disposed=false;
  const dispose=()=>{
    if(disposed)return;
    disposed=true;
    if(mara){
      mara.root.removeFromParent();
      mara.dispose();
    }
    actorShadows?.dispose();
    releaseScene(worktop);
    for(const key of ['matte','metal','leaf','crown','spray'])propMaterials[key].dispose();
    propMaterials.spray.alphaMap.dispose();
    world.dispose();
    renderer.forceContextLoss();
  };

  try{
    await Promise.all([newActor('perfumer',4).then(actor=>{mara=actor;}),world.ready]);
    signal?.throwIfAborted();
    scene.add(mara.root);
    mara.root.position.set(-7.32,0,2.99);
    mara.root.rotation.y=.19;
    const sun=scene.children.find(light=>light.isDirectionalLight&&light.castShadow);
    const sky=scene.children.find(light=>light.isHemisphereLight);
    const camera=new T.PerspectiveCamera(35,1,.05,110);
    const drift=new T.Vector3(),target=new T.Vector3();
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,world.software?.78:1.45));
    if(world.software){
      // A fixed sun only needs a new map when its lighting changes between
      // shots. Keep Mara's moving contact independent from the cached map.
      renderer.shadowMap.autoUpdate=false;
      actorShadows=attachContactShadows(scene);
    }
    let shotIndex=-1,width=0,height=0,previousTime=0;

    // Prepare both sets during the loading transition instead of stalling at
    // the tabletop cut when its first shader is compiled.
    await renderer.compileAsync(scene,camera);
    await renderer.compileAsync(worktop,camera);
    signal?.throwIfAborted();

    function render(index,progress,seconds,reduced=false){
      if(disposed)return;
      const pose=shots[index];
      const dt=Math.max(0,Math.min(.1,seconds-previousTime));
      previousTime=seconds;
      const first=shotIndex!==index;
      shotIndex=index;
      ferry.visible=index===0;
      mara.root.visible=index===2;
      if(index!==1){
        world.update(reduced?0:dt,reduced?0:seconds,pose.focus,openingChapter);
        if(first){
          sun.position.fromArray(pose.light);
          sun.color.setHex(index===0?0xffe4ba:0xffe0b0);
          sun.intensity=index===0?2.2:2.45;
          sky.intensity=index===0?1.24:1.60;
          renderer.shadowMap.needsUpdate=true;
        }
      }
      if(index===0&&!reduced){
        ferry.position.y=-.20+Math.sin(seconds*1.72)*.029;
        ferry.rotation.x=Math.sin(seconds*1.63)*.018;
        ferry.rotation.z=Math.cos(seconds*1.33)*.013;
      }
      if(index===2)mara.update(reduced?0:dt,'idle');
      actorShadows?.update();
      const w=canvas.clientWidth||innerWidth;
      const h=canvas.clientHeight||innerHeight;
      if(w!==width||h!==height){
        width=w;height=h;
        renderer.setSize(w,h,false);
        camera.aspect=w/h;
      }
      const portrait=T.MathUtils.clamp((1.12-camera.aspect)/.60,0,1);
      const move=reduced?0:progress*progress*(3-2*progress);
      camera.position.fromArray(pose.position).addScaledVector(drift.fromArray(pose.drift),move);
      target.fromArray(pose.target);
      if(index===1){
        target.x-=portrait*.23;
        target.z+=portrait*.10;
        camera.position.y+=portrait*.16;
      }
      if(index===2)target.y-=portrait*.20;
      camera.fov=T.MathUtils.lerp(pose.fov,pose.portraitFov,portrait);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      if(index===1&&first)renderer.shadowMap.needsUpdate=true;
      renderer.render(index===1?worktop:scene,camera);
    }

    return {render,dispose};
  }catch(error){
    dispose();
    throw error;
  }
}
