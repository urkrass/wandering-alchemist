import * as T from 'three';
import './physical-bench.css';
import {nextBlendSample} from '../shared/chapter.js';

const samples=[
  {id:'orange',name:'Orange peel',mark:'CITRUS',color:0xba6a25,glass:0xefcf8c,x:-2.22,z:.42,height:1.32,radius:.36},
  {id:'lavender',name:'Lavender',mark:'LAVANDA',color:0x654d79,glass:0xc7bccf,x:-.93,z:-.12,height:1.55,radius:.31},
  {id:'vanilla',name:'Vanilla pod',mark:'VANILLA',color:0x754627,glass:0xd9bd86,x:.36,z:-.35,height:1.13,radius:.37}
];
const firstFerry={x:2.15,z:.88};
const TAU=Math.PI*2;
function random(seed){return()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};}
function surface(w,h,draw){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
function woodTexture(){
  return surface(768,384,(c,w,h)=>{
    const rand=random(9);c.fillStyle='#ac8766';c.fillRect(0,0,w,h);
    for(let i=0;i<4200;i++){
      const y=rand()*h,x=rand()*w,len=12+rand()*200,slope=(rand()-.5)*2;
      c.strokeStyle=rand()<.54?'rgba(56,37,24,.24)':'rgba(226,197,148,.17)';c.lineWidth=.25+rand()*1.35;c.beginPath();c.moveTo(x,y);
      c.bezierCurveTo(x+len*.35,y-.8+Math.sin(y*.058)*2,x+len*.72,y+Math.sin(x*.02)*2,x+len,y+slope);c.stroke();
    }
    for(let j=0;j<4;j++){const cx=rand()*w,cy=rand()*h;for(let k=1;k<13;k++){c.strokeStyle='rgba(65,44,28,.14)';c.beginPath();c.ellipse(cx,cy,7+k*3.7,1+k*.5,.04,0,TAU);c.stroke();}}
  });
}
function bottleLabel({name,mark},swatch){
  return surface(384,160,(c,w,h)=>{
    const rand=random(50);
    c.fillStyle='#f6eddb';
    c.fillRect(0,0,w,h);
    for(let i=0;i<700;i++){
      c.fillStyle=i%2?'#8c744412':'#fffdf33d';
      c.fillRect(rand()*w,rand()*h,1+rand()*2,1.2);
    }
    c.fillStyle=swatch;
    c.fillRect(0,0,w,12);
    c.strokeStyle=swatch;
    c.lineWidth=2;
    c.strokeRect(15,22,w-30,h-34);
    c.textAlign='center';c.textBaseline='middle';
    c.fillStyle='#182d2e';
    c.font='650 39px "Overpass Variable",Arial,sans-serif';
    c.fillText(name,w/2,69);
    c.fillStyle=swatch;
    c.font='600 20px "Overpass Variable",Arial,sans-serif';
    c.fillText(mark,w/2,115);
  });
}
function railTexture(){
  return surface(1024,80,(c,w,h)=>{
    const rand=random(17);c.fillStyle='#b29559';c.fillRect(0,0,w,h);
    for(let i=0;i<250;i++){c.fillStyle=i%2?'#e2c27f55':'#66533840';c.fillRect(rand()*w,rand()*h,10+rand()*80,.6);}
    c.fillStyle='#43351e';c.textAlign='center';c.font='500 18px Arial';
    for(let i=0;i<=60;i++){const x=24+i*16.3;c.fillRect(x,10,1.8,i%10===0?32:i%5===0?25:13);if(i%10===0)c.fillText(String(i/10),x,64);}
  });
}
function environment(){
  const env=surface(256,128,(c,w,h)=>{
    c.fillStyle='#6c6356';c.fillRect(0,0,w,h);c.fillStyle='#d1c19f';c.fillRect(0,0,w,51);c.fillStyle='#282720';c.fillRect(0,85,w,43);
    for(const [x,y,a,b] of [[17,28,37,31],[60,29,10,29],[178,26,16,22],[206,18,13,39]]){c.fillStyle='#fff3d5';c.fillRect(x,y,a,b);}
  });
  env.mapping=T.EquirectangularReflectionMapping;return env;
}
function makeScene(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(1.35,devicePixelRatio||1));renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.89;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(29,1,.1,60);
  scene.background=new T.Color(0xc5d6cb);const env=environment();scene.environment=env;scene.environmentIntensity=.64;
  const hemi=new T.HemisphereLight(0xfff1dc,0x52645f,1.20);scene.add(hemi);
  const sun=new T.DirectionalLight(0xffebd1,2.8);sun.position.set(-2,5,4);scene.add(sun);
  const rim=new T.DirectionalLight(0xabc5c5,1.05);rim.position.set(4,3,-4);scene.add(rim);
  const std=(color,roughness=.75,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const wood=woodTexture(),oak=new T.MeshStandardMaterial({map:wood,roughness:.72}),walnut=std(0x6a5240),dark=std(0x403c31),brass=std(0xb1975e,.33,.66),bronze=std(0x786040,.47,.53),copper=std(0xa66543,.40,.59),linen=std(0xdbcfac),cork=std(0xa68058),corkShade=std(0x80674b);
  const unitBox=new T.BoxGeometry();
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:18});sun.shadow.normalBias=.012;sun.shadow.bias=-.0003;
  function mesh(geo,mat,x,y,z,parent=scene){const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=!mat.transparent;o.receiveShadow=true;parent.add(o);return o;}
  function box(x,y,z,w,h,d,m,p){const o=mesh(unitBox,m,x,y,z,p);o.scale.set(w,h,d);return o;}
  function lathe(points,mat,p,n=40){return mesh(new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),n),mat,0,0,0,p);}
  function tube(x,y,z,r,h,m,p){return mesh(new T.CylinderGeometry(r,r,h,24),m,x,y,z,p);}
  function curve(points,r,m,p){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a))),24,r,8,false),m,0,0,0,p);}
  const plaster=surface(256,256,(c,w,h)=>{const rand=random(44);c.fillStyle='#b5c7b9';c.fillRect(0,0,w,h);for(let i=0;i<9000;i++){c.fillStyle=i%2?'#edeadb09':'#687e7310';c.fillRect(rand()*w,rand()*h,1+rand()*4,1+rand()*2);}});
  // Cut a real recess in the studio wall. The buildings and cypresses behind it
  // are solid meshes, so daylight and depth change naturally with the camera.
  const wall=new T.MeshStandardMaterial({map:plaster,roughness:.98});
  box(-7.91,2,-4.45,5.50,30,.28,wall);box(4.46,2,-4.45,13.57,30,.28,wall);
  box(-3.76,-4.16,-4.45,2.96,10,.28,wall);box(-3.76,9.15,-4.45,2.96,10,.28,wall);
  const casing=std(0x57726a,.66), hedge=std(0x809888,.92), roof=std(0xb89073), cliff=std(0xa2b399);
  for(const x of [-5.29,-2.27])box(x,2.48,-4.14,.13,3.46,.28,casing);
  for(const y of [.82,4.14])box(-3.78,y,-4.14,3.1,.13,.28,casing);
  box(-4.7,2.45,-9.8,12,8,.1,new T.MeshBasicMaterial({color:0xdce8dc}));
  const hill=mesh(new T.SphereGeometry(1,20,8),cliff,-5.2,.52,-8.90);hill.scale.set(5.6,1.12,.49);
  for(const [x,y,h,w] of [[-4.7,1.15,1.22,1.26],[-3.81,1.18,.93,.87],[-6.04,1.17,1.08,.98]]){
    box(x,y,-7.0,w,h,.80,linen);
    const gable=mesh(new T.ConeGeometry(1,.52,4),roof,x,y+h*.5+.19,-7.0);
    gable.rotation.y=Math.PI/4;gable.scale.set(w*.86,1,.7);
    for(const xx of [-.25,.25])box(x+xx*w,y+.1,-6.58,.12,.20,.03,casing);
  }
  for(const [x,y] of [[-5.54,2.0],[-5.77,1.83],[-3.30,1.76]]){
    const tree=mesh(new T.SphereGeometry(1,10,8),hedge,x,y,-6.97);tree.scale.set(.22,.77,.2);
  }
  for(const x of [-4.54,-3.8,-3.06])box(x,2.47,-4.04,.046,3.32,.07,bronze);
  for(const y of [1.62,2.44,3.27])box(-3.8,y,-4.04,2.95,.055,.07,bronze);box(-3.8,.73,-3.95,3.36,.13,.56,oak);
  const enamel=std(0x5d786b,.62),drawer=std(0x819789,.67);
  box(3.3,1.16,-3.89,5.25,2.55,.69,enamel);
  for(let row=0;row<3;row++)for(let col=0;col<5;col++){
    const x=1.32+col*.98,y=.32+row*.81;box(x,y,-3.48,.93,.744,.16,drawer);box(x,y+.13,-3.38,.4,.13,.025,brass);box(x,y+.13,-3.36,.31,.076,.018,linen);
    const knob=tube(x,y-.12,-3.32,.057,.11,bronze);knob.rotation.x=Math.PI/2;
  }
  box(0,-.29,0,14,.34,6.2,walnut);
  // The long cabinet and plinth remain in view below the worktop on a phone.
  box(0,-5.46,0,21,.20,28,std(0xb4b8a5));
  box(0,-2.8,.25,13.66,4.83,5.29,enamel);
  for(let j=0;j<7;j++){
    const x=(j-3)*1.91;
    box(x,-.91,2.95,1.87,.83,.14,drawer);box(x,-3.04,2.95,1.87,3.22,.14,drawer);
    box(x,-.89,3.05,.42,.06,.09,brass);
  }
  for(let i=0;i<7;i++)box(0,-.086,-2.75+i*.92,14,.17,.909,oak);
  const shade=surface(128,128,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(30,23,16,.58)');g.addColorStop(.52,'rgba(33,27,18,.26)');g.addColorStop(1,'rgba(32,26,18,0)');c.fillStyle=g;c.fillRect(0,0,w,h);});
  const shadMat=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false});
  function shadow(x,z,sx,sz,y=.012){const a=mesh(new T.PlaneGeometry(sx,sz),shadMat,x,y,z);a.rotation.x=-Math.PI/2;}
  box(-.89,.125,-.04,4.25,.24,1.9,walnut);box(-.89,.252,-.04,4.17,.027,1.82,oak);
  for(const x of [-2.85,.99]){box(x,.266,-.04,.055,.045,1.85,brass);}
  const rail=mesh(new T.PlaneGeometry(4.13,.24),new T.MeshStandardMaterial({map:railTexture(),metalness:.29,roughness:.56}),-.89,.136,.923);
  const bottleMap={},parts=[],v3=new T.Vector3(),pointer=new T.Vector2(),ray=new T.Raycaster();
  function addPick(o,id){o.userData.ingredient=id;parts.push(o);}
  function shell(r,h,glassColor,group,kind){
    const shoulder=kind==='lavender'?.66:kind==='flask'?.43:.57,neck=kind==='flask'?.28:.36;
    const outline=[[.018,.014],[r*.69,.016],[r*.94,.056],[r,.12],[r*.97,h*shoulder],[r*.85,h*(shoulder+.10)],[r*neck,h*.82],[r*neck,h*.92],[r*(neck+.07),h*.93],[r*(neck+.07),h*.99],[r*neck,h],[r*(neck-.055),h-.02],[r*(neck-.055),h*.91]];
    const glass=new T.MeshPhysicalMaterial({color:glassColor,roughness:.15,metalness:.1,transparent:true,opacity:.36,clearcoat:1,clearcoatRoughness:.13,side:T.DoubleSide,depthWrite:false,envMapIntensity:1.3});
    const o=lathe(outline,glass,group,kind==='vanilla'?12:48);o.renderOrder=4;
    for(const [height,radius] of [[.065,r*.92],[h*.94,r*(neck+.065)]]){
      const a=mesh(new T.TorusGeometry(radius,.014,6,40),glass,0,height,0,group);a.rotation.x=Math.PI/2;a.renderOrder=5;
    }
    const moulding=new T.MeshPhysicalMaterial({
      color:glassColor,roughness:.23,clearcoat:.8,transparent:true,opacity:.44,depthWrite:false
    });
    const heel=lathe([[r*.78,.036],[r*.91,.048],[r*.97,.067],[r*.96,.085],[r*.87,.094]],moulding,group,kind==='vanilla'?12:32);
    heel.renderOrder=5;
    // A narrow painted reflection gives the mouth and shoulder a readable edge on low-end GPUs.
    const glint=new T.MeshBasicMaterial({color:0xffedc7,transparent:true,opacity:.46,depthWrite:false});
    const highlight=curve([[-r*.57,.15,r*.73],[-r*.61,h*.36,r*.74],[-r*.58,h*shoulder,r*.70],[-r*.37,h*(shoulder+.1),r*.53]],r*.026,glint,group);highlight.renderOrder=6;
    return o;
  }
  function liquid(r,h,color,p){const a=lathe([[.01,.02],[r*.86,.025],[r*.93,.08],[r*.935,h],[r*.88,h+.014],[.01,h+.002]],new T.MeshPhysicalMaterial({color,roughness:.23,metalness:.15,clearcoat:1}),p,36);return a;}
  const homes={},caps={};
  for(let i=0;i<samples.length;i++){
    const s=samples[i],p=new T.Group();scene.add(p);p.position.set(s.x,.278,s.z);homes[s.id]=p.position.clone();bottleMap[s.id]=p;
    const body=shell(s.radius,s.height,s.glass,p,s.id);addPick(body,s.id);
    const juice=liquid(s.radius,s.height*.47,s.color,p);addPick(juice,s.id);
    const cap=lathe([[s.radius*.25,-.09],[s.radius*.30,-.075],[s.radius*.34,.064],[s.radius*.31,.085],[0,.085]],cork,p,16);
    cap.position.y=s.height+.07;
    const inset=lathe([[s.radius*.295,.049],[s.radius*.34,.053],[s.radius*.34,.062],[s.radius*.297,.065]],corkShade,cap,16);
    inset.castShadow=false;
    addPick(cap,s.id);caps[s.id]=cap;
    const band=tube(0,s.height*.878,0,s.radius*.384,.049,brass,p);addPick(band,s.id);
    const labelMap=bottleLabel(s,['#c8753f','#8a6d99','#87694a'][i]);
    const mat=new T.MeshStandardMaterial({map:labelMap,side:T.DoubleSide,roughness:.9});
    const tag=mesh(new T.CylinderGeometry(s.radius*1.014,s.radius*1.014,.26,28,1,true,-.85,1.7),mat,0,s.height*.37,0,p);tag.renderOrder=7;addPick(tag,s.id);
    shadow(s.x,s.z,s.radius*3.5,s.radius*3.2,.277);
  }
  // The flacon sits inside a brass collar with a reading arm, stop pin and graduation scale.
  const flask=new T.Group();scene.add(flask);flask.position.set(firstFerry.x,.14,firstFerry.z);
  shadow(firstFerry.x,firstFerry.z,2.3,1.94);
  const collar=new T.Group();
  collar.position.set(firstFerry.x,0,firstFerry.z);
  scene.add(collar);
  lathe([[0,.013],[.61,.013],[.69,.029],[.70,.059],[.68,.080],[.63,.101],[.63,.136],[.60,.142],[0,.142]],bronze,collar);
  lathe([[.58,.136],[.66,.136],[.669,.149],[.658,.167],[.573,.167],[.56,.15]],brass,collar);
  for(let i=0;i<4;i++){
    const angle=(i+.5)*TAU/4,x=Math.cos(angle)*.628,z=Math.sin(angle)*.628;
    tube(x,.171,z,.026,.012,bronze,collar);
    box(x,.178,z,.032,.003,.006,walnut,collar).rotation.y=-angle;
  }
  const receiver=shell(.50,1.34,0xdbdec5,flask,'flask');addPick(receiver,'flask');
  const contents=liquid(.50,.60,0xb67435,flask);addPick(contents,'flask');
  const neckBand=tube(0,1.18,0,.15,.056,brass,flask);addPick(neckBand,'flask');
  const stopper=lathe([[.079,0],[.12,.15],[.18,.18],[.20,.24],[.14,.31],[.10,.34],[.01,.34]],new T.MeshPhysicalMaterial({color:0xa09e81,metalness:.34,roughness:.21,clearcoat:1}),flask,8);addPick(stopper,'stopper');
  tube(2.85,.77,.75,.044,1.45,brass);tube(2.85,.10,.75,.15,.17,bronze);curve([[2.85,1.44,.75],[2.85,1.58,.75],[2.70,1.61,.75],[2.35,1.61,.79]],.025,brass);
  box(2.78,.76,.755,.082,1.18,.045,bronze);
  for(let i=0;i<7;i++){
    box(2.74,.29+i*.15,.776,i%2?.13:.19,.014,.018,brass);
  }
  tube(2.85,.30,.75,.068,.055,bronze);
  tube(2.85,1.28,.75,.061,.054,bronze);
  // Blotter fan with progressively fading ink, and a folded swatch woven in the original palette.
  const stripGeo=new T.BoxGeometry(.125,.012,1.1);
  for(let i=0;i<3;i++){const strip=mesh(stripGeo,linen,-1.91+i*.27,.018,1.66);strip.rotation.y=-.48+i*.13;
    const stain=mesh(new T.CircleGeometry(.045,14),std(samples[i].color),strip.position.x+.15,.028,strip.position.z-.31);stain.rotation.x=-Math.PI/2;}
  const pot=new T.Group();pot.position.set(-3.58,.01,-1.89);scene.add(pot);
  lathe([[.03,0],[.28,.03],[.34,.08],[.35,.48],[.34,.51],[.29,.50],[.28,.12]],copper,pot);
  for(let i=0;i<5;i++){const rod=tube((i-2)*.062,.71,.03,.028,.73,brass,pot);rod.rotation.z=(2-i)*.16;}
  const stopperHome=new T.Vector3(.77,-.07,.04);
  const drops=[];for(let i=0;i<4;i++){const a=mesh(new T.SphereGeometry(.034,8,8),std(0xb98040,.2,.12),0,0,0);a.scale.y=1.5;a.visible=false;drops.push(a);}
  function resize(){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),a=w/h;cam.aspect=a;
    const dist=Math.max(8.8,11.8/a);cam.position.set(.19,2.74+dist*.11,dist);cam.lookAt(0,.82,.20);cam.updateMatrixWorld();cam.updateProjectionMatrix();renderer.setSize(w,h,false);
  }
  function state(c){contents.visible=c.blend.length>0;contents.scale.y=Math.max(.08,c.blend.length/6);if(c.bottled){stopper.position.set(0,1.23,0);stopper.rotation.z=0;}else{stopper.position.copy(stopperHome);stopper.rotation.z=-1.26;}}
  function hit(e,onlyReceiver=false){const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);ray.setFromCamera(pointer,cam);return ray.intersectObjects(onlyReceiver?parts.filter(p=>p.userData.ingredient==='flask'):parts,false)[0]?.object.userData.ingredient;}
  function lift(id){for(const s of samples){bottleMap[s.id].position.copy(homes[s.id]);bottleMap[s.id].rotation.set(0,0,0);const cap=caps[s.id];if(s.id===id){
        bottleMap[s.id].position.y+=.13;scene.add(cap);cap.position.copy(homes[s.id]);cap.position.x+=s.radius+.15;cap.position.y+=.08;cap.rotation.z=1.10;
      }else{bottleMap[s.id].add(cap);cap.position.set(0,s.height+.07,0);cap.rotation.z=0;}}}
  const dragPlane=new T.Plane(new T.Vector3(0,1,0),-.90);
  function drag(id,e){hit(e);if(ray.ray.intersectPlane(dragPlane,v3)){
    bottleMap[id].position.set(T.MathUtils.clamp(v3.x,-3,2.85),.90,T.MathUtils.clamp(v3.z,-1.2,1.65));render();
  }}
  function pose(id,k){
    const p=bottleMap[id],home=homes[id],height=samples.find(s=>s.id===id).height,x=firstFerry.x-Math.sin(1.30)*height,z=firstFerry.z,y=1.93-Math.cos(1.30)*height;
    const ramp=v=>{v=T.MathUtils.clamp(v,0,1);return v*v*(3-2*v);};let liftT=ramp(k/.32)*(1-ramp((k-.70)/.30));
    p.position.copy(home).lerp(v3.set(x,y,z),liftT);p.rotation.z=-1.30*liftT;
    for(let i=0;i<drops.length;i++){const phase=(k-.31)*7-i*.36;const particle=drops[i];particle.visible=k>.31&&k<.73&&phase>0&&phase<1.8;
      const f=phase%1;particle.position.set(firstFerry.x+.015,1.89-.51*f*f,firstFerry.z);particle.material.color.set(samples.find(s=>s.id===id).color);}
  }
  const anchor=new T.Vector3();
  function markerPosition(target){
    const sample=samples.find(s=>s.id===target);
    const object=sample?bottleMap[target]:target==='stopper'?stopper:flask;
    object.updateWorldMatrix(true,false);
    anchor.set(0,sample?sample.height*.54:target==='stopper'?.15:.68,0)
      .applyMatrix4(object.matrixWorld).project(cam);
    return {x:(anchor.x+1)*canvas.clientWidth/2,y:(1-anchor.y)*canvas.clientHeight/2};
  }
  function render(){renderer.render(scene,cam);}
  function dispose(){const geos=new Set(),mats=new Set(),textures=new Set([env]);scene.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material){for(const m of [].concat(o.material)){mats.add(m);if(m.map)textures.add(m.map);}}});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());renderer.dispose();renderer.forceContextLoss();}
  return {resize,state,hit,lift,drag,pose,markerPosition,render,dispose};
}

const benchIcons={
  back:'<path d="M19 12H5m7-7-7 7 7 7"/>',
  orange:'<path d="M8 3h8m-7 0v4l-3 3v9a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-9l-3-3V3M7 13h10"/>',
  lavender:'<path d="M9 3h6m-5 0v6l-2 2v8a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-8l-2-2V3M8 15h8"/>',
  vanilla:'<path d="M9 4h6m-5 0v4l-4 3-1 7 2 3h10l2-3-1-7-4-3V4M6 14h12"/>',
  pour:'<path d="m4 13 8-8 6 6-8 8a3 3 0 0 1-4 0l-2-2a3 3 0 0 1 0-4zm7-7 6 6m1-6 2 2m-2 5c0 0-2 3-2 4a2 2 0 1 0 4 0c0-1-2-4-2-4z"/>',
  find:'<circle cx="12" cy="10" r="2.5"/><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z"/>',
  stopper:'<path d="m9 3 6 0 2 3-3 3h-4L7 6zM9 12h6m-5 0v2l-4 4v3h12v-3l-4-4v-2"/>'
};
const symbol=id=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+benchIcons[id]+'</svg>';
export function createPhysicalBench({mount,send,effect=()=>{},close=()=>{},onFindTreadle=()=>{},isSolo=()=>true,airReady=()=>false}){
  const el=document.createElement('section');el.hidden=true;el.className='physical-bench';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Mara’s blending bench');
  el.innerHTML='<canvas aria-label="Three sample bottles and the receiving flacon"></canvas>'+
    '<div class="pb-marker" aria-hidden="true" hidden><span></span></div>'+
    '<div class="pb-header"><button type="button" class="pb-close game-button game-button--quiet" aria-label="Return to the village" title="Return to the village">'+symbol('back')+'</button><h2>Mara’s blending bench</h2></div>'+
    '<div class="pb-desk"><div class="pb-guide" aria-live="polite" aria-atomic="true"><strong></strong><span></span></div><div class="pb-reading"><div class="pb-meter" role="progressbar" aria-label="Flacon measures" aria-valuemin="0" aria-valuemax="6"><i></i><i></i><i></i><i></i><i></i><i></i></div><p class="pb-caption"><b></b><span></span></p></div>'+
    '<div class="pb-controls"><div class="pb-keys" role="group" aria-label="Sample bottles"></div><button type="button" class="pb-pour game-button game-button--craft"><i></i><span></span></button></div>'+
    '<p class="pb-status" role="status"></p></div>';
  mount.append(el);const $=s=>el.querySelector(s),canvas=$('canvas'),actions=$('.pb-keys'),info=$('.pb-status');
  let table,chapter,selected=null,busy=false,anim=0,pointer=null,previous=null,gen=0;
  let airTimer=0, lastTreadleState='';
  const marker=$('.pb-marker'),guideTitle=$('.pb-guide strong'),guideDetail=$('.pb-guide span');
  function setText(element,text){if(element.textContent!==text)element.textContent=text;}
  function pointAt(target,label=''){
    marker.hidden=!target;
    if(!target)return;
    const {x,y}=table.markerPosition(target);
    marker.dataset.target=target;
    marker.style.left=x+'px';
    marker.style.top=y+'px';
    setText(marker.firstElementChild,label);
  }
  const controls={};
  for(const sample of samples){
    const button=document.createElement('button');button.type='button';button.className='pb-sample game-button game-button--secondary';
    button.innerHTML=symbol(sample.id)+'<span>'+sample.name+'</span>';
    button.setAttribute('aria-label','Select '+sample.name);button.dataset.sample=sample.id;
    actions.append(button);controls[sample.id]=button;button.onclick=()=>select(sample.id);
  }
  const action=$('.pb-pour');
  const disposeListen=new AbortController();
  function sync(){
    if(!chapter)return;const n=chapter.blend.length,full=n===6;
    const target=nextBlendSample(chapter),sample=samples.find(s=>s.id===target);
    const noun=samples.find(s=>s.id===selected)?.name;
    const solo=isSolo(), ready=full&&airReady(chapter);
    lastTreadleState=String(solo)+String(ready);
    let title,detail,focus,markerLabel,primary;
    if(chapter.bottled){
      title='First Ferry is ready';
      detail='Take the finished perfume to the fountain in the square.';
      primary='Take perfume to the village';
    }else if(busy){
      title=noun?'Pouring '+noun+'…':'Fitting the stopper…';
      detail=noun?'Each pour adds one measure.':'Keep the flacon steady.';
      primary=noun?'Pour into flacon':'Fit the glass stopper';
    }else if(full&&ready){
      title='Fit the stopper now';
      detail='Tap the highlighted stopper or use the button below while the treadle is held.';
      focus='stopper';markerLabel='Fit stopper';primary='Fit the glass stopper';
    }else if(full){
      title='The blend is ready. Use the air treadle.';
      detail=solo?'Go to the treadle, hang the workshop weight, then return here.':'Ask another player to press the treadle and stay beside it. The stopper becomes available while they hold it.';
      primary=solo?'Go to the air treadle':'Waiting for a partner';
    }else if(selected===target){
      title='Pour one measure of '+noun.toLowerCase();
      detail='Tap the flacon or use the pour button. You can also drag the bottle onto it.';
      focus='flask';markerLabel=pointer?.dragged?'Drop here':'Pour here';
      primary='Pour into flacon';
    }else{
      title=(selected?'Switch to ':'Pick up ')+sample.name.toLowerCase();
      detail=selected?'That bottle is for a different step. Choose the highlighted sample.':'Tap the highlighted bottle, or drag it directly onto the flacon.';
      focus=target;markerLabel=sample.name;primary='Pour into flacon';
    }
    setText(guideTitle,title);
    setText(guideDetail,detail);
    $('.pb-caption b').textContent=n+'/6';
    $('.pb-caption span').textContent='measures';
    const meter=$('.pb-meter');meter.setAttribute('aria-valuenow',String(n));
    for(let i=0;i<6;i++)meter.children[i].dataset.sample=chapter.blend[i]||'';
    actions.hidden=full;
    for(const id in controls){
      controls[id].setAttribute('aria-pressed',String(selected===id));
      controls[id].disabled=busy||full;
      controls[id].classList.toggle('pb-next',focus===id);
    }
    action.querySelector('i').innerHTML=symbol(full?(chapter.bottled?'back':ready?'stopper':'find'):'pour');
    setText(action.querySelector('span'),primary);
    const craft=!full||(ready&&!chapter.bottled);
    action.classList.toggle('game-button--craft',craft);
    action.classList.toggle('game-button--primary',!craft);
    action.disabled=(!full&&selected!==target)||(full&&!chapter.bottled&&!ready&&!solo);
    action.setAttribute('aria-disabled',String(busy||action.disabled));
    if(!el.hidden&&table){
      table.state(chapter);
      pointAt(focus,markerLabel);
      table.render();
    }
  }
  function select(id){if(busy||chapter.blend.length===6)return;selected=id;table.lift(id);info.textContent='';sync();}
  function focusNext(){(el.querySelector('.pb-next')||(!action.disabled?action:$('.pb-close'))).focus({preventScroll:true});}
  function hide(){clearInterval(airTimer);gen++;el.hidden=true;busy=false;selected=null;pointer=null;cancelAnimationFrame(anim);anim=0;if(previous?.isConnected)previous.focus({preventScroll:true});}
  function leave(){hide();close();}
  async function pour(){
    if(busy||chapter.bottled||(!selected&&chapter.blend.length<6))return;
    const full=chapter.blend.length===6,id=selected,token=gen;
    if(full&&!airReady(chapter)){sync();return;}
    if(!full&&id!==nextBlendSample(chapter)){sync();return;}
    const focusAfterPour=el.contains(document.activeElement)&&document.activeElement!==$('.pb-close');
    busy=true;info.textContent='';sync();
    let result;try{result=await send(full?{type:'stopper',target:'still'}:{type:'dose',target:'still',value:id});}
    catch{result={ok:false,reason:'The room has not acknowledged this measure.'};}
    if(token!==gen)return;
    if(!result?.ok){busy=false;info.textContent=result?.reason||'Try that measure again.';sync();return;}
    if(result.chapter)chapter=result.chapter;
    if(full){busy=false;effect('glass');info.textContent='The stopper fits.';sync();return;}
    effect('pour');const started=performance.now(),total=matchMedia('(prefers-reduced-motion: reduce)').matches?200:1000;
    function draw(t){
      if(token!==gen)return;
      const k=Math.min(1,(t-started)/total);
      table.pose(id,k);
      table.render();
      if(k<1){anim=requestAnimationFrame(draw);return;}
      selected=null;
      table.lift(null);
      busy=false;
      sync();
      if(focusAfterPour&&(document.activeElement===document.body||document.activeElement===action))focusNext();
    }
    anim=requestAnimationFrame(draw);
  }
  action.onclick=()=>{
    if(busy)return;
    if(chapter.bottled){leave();return;}
    if(chapter.blend.length===6&&!airReady(chapter)){
      if(isSolo()){hide();onFindTreadle();}
      else sync();
      return;
    }
    pour();
  };
  $('.pb-close').onclick=leave;
  canvas.addEventListener('pointerdown',e=>{if(busy||e.button!==0)return;const id=table.hit(e);pointer={id,x:e.clientX,y:e.clientY};if(controls[id])select(id);canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{
    if(!pointer||!controls[pointer.id]||busy)return;
    if(Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)<=5)return;
    if(!pointer.dragged&&selected===nextBlendSample(chapter))setText(marker.firstElementChild,'Drop here');
    pointer.dragged=true;
    table.drag(pointer.id,e);
  });
  canvas.addEventListener('pointerup',e=>{
    if(!pointer)return;
    const from=pointer.id,to=table.hit(e,pointer.dragged===true);
    pointer=null;
    table.lift(selected);
    const fitting=from==='stopper'&&to==='stopper'&&chapter.blend.length===6;
    const pouring=to==='flask'&&(from==='flask'||controls[from])&&chapter.blend.length<6;
    if(fitting||pouring)pour();
    else sync();
  });
  canvas.addEventListener('pointercancel',()=>{pointer=null;table.lift(selected);sync();});
  el.addEventListener('keydown',e=>{if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();leave();}else if(e.key==='Tab'){const buttons=[...el.querySelectorAll('button:not(:disabled)')];if(e.shiftKey&&e.target===buttons[0]){e.preventDefault();buttons.at(-1).focus();}else if(!e.shiftKey&&e.target===buttons.at(-1)){e.preventDefault();buttons[0].focus();}}});
  window.addEventListener('resize',()=>{if(table&&!el.hidden){table.resize();sync();}},{signal:disposeListen.signal});
  return {show(c){previous=document.activeElement;chapter=c;el.hidden=false;info.textContent='';if(!table)table=makeScene(canvas);table.resize();table.lift(null);sync();
      clearInterval(airTimer);
      airTimer=setInterval(()=>{
        if(chapter.blend.length===6&&!chapter.bottled&&lastTreadleState!==String(isSolo())+String(airReady(chapter)))sync();
      },250);
      focusNext();},
    update(c){if(!c||!c.blend)return;const changed=c.bottled!==chapter?.bottled||c.blend.length!==chapter?.blend.length;chapter=c;if(changed&&!el.hidden)sync();},
    hide,dispose(){hide();disposeListen.abort();table?.dispose();el.remove();},get isOpen(){return !el.hidden;}};
}
