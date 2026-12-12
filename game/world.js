import {northMine} from './art/north-mine.js';
import {southForest} from './art/south-forest.js';
import * as T from 'three';
import {sceneryCache} from './art/scenery-cache.js';
import {Atelier,surfaceMaterials} from './art/atelier.js';
import {house,landmarks} from './art/architecture.js';
import {workshop,fountain,market,garden,sluice,liftBasket,furnishings,interior} from './art/props.js';
import {landscapeDressing,flowersEnding,diegeticSign,villageEdges,backdrop} from './art/dressing.js';
import {tree} from './art/foliage.js';
import {landscape} from './art/landscape.js';
import {makeRiverStones} from './art/river-stones.js';
import {makeFountainWater} from './art/fountain.js';
import {attachContactShadows} from './art/contact-shadows.js';
import {HOUSES,TREES} from '../shared/terrain.js';

export function createWorld(canvas,{low=false,bake=false,cinematic=false}={}){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  const gl=renderer.getContext(),details=gl.getExtension('WEBGL_debug_renderer_info');
  const software=details&&/SwiftShader|llvmpipe|software rasterizer/i.test(gl.getParameter(details.UNMASKED_RENDERER_WEBGL));
  const economical=low||software,plates=!!software&&!bake&&!cinematic;
  renderer.setPixelRatio(economical?Math.min(window.devicePixelRatio||1,.80):Math.min(window.devicePixelRatio||1,1.6));
  renderer.shadowMap.enabled=!plates;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=.98;
  const scene=new T.Scene();scene.background=new T.Color(0xc5ded9);scene.fog=new T.FogExp2(0xd5e6df,.0042);
  const sun=new T.DirectionalLight(0xfff4e8,2.40);sun.position.set(-15,25,12);sun.castShadow=true;
  const sh=sun.shadow;const shadowSize=economical&&!bake?1024:2048;sh.mapSize.set(shadowSize,shadowSize);
  Object.assign(sh.camera,{left:-39,right:39,top:31,bottom:-31,near:1,far:78});sh.bias=-.00020;sh.normalBias=.022;
  const skylight=new T.HemisphereLight(0xd9edff,0xb3bdb6,1.57);
  const rim=new T.DirectionalLight(0xd0e9ff,.38);rim.position.set(12,14,-18);
  scene.add(sun,sun.target,skylight,rim);
  const camera=new T.OrthographicCamera(-18,18,10,-10,.1,170);
  const materials=surfaceMaterials(),land=landscape(scene,renderer,{withGround:!plates,compact:economical&&!bake,plateLighting:plates});
  const riverStones=makeRiverStones(scene,materials);
  const built=new T.Group();scene.add(built);const roofs=[];
  const fountainWater=bake?null:makeFountainWater({cached:plates});
  if(fountainWater)scene.add(fountainWater.group);
  if(!plates){
    for(const [i,h] of HOUSES.entries()){
      const body=new Atelier(materials),top=new Atelier(materials);house(body,top,h,i);
      const shell=body.bake(built),roof=top.bake(built);roofs.push({h,roof,shell});
    }
    const props=new Atelier(materials);workshop(props);fountain(props,{staticJets:bake});market(props);garden(props);sluice(props);furnishings(props);interior(props);
    landscapeDressing(props);villageEdges(props);landmarks(props);props.bake(built);

    for(const draw of [northMine,southForest]){
      const region=new Atelier(materials);
      draw(region);region.bake(built);
    }
    for(const [i,t] of [...TREES,...backdrop].entries()){
      const a=new Atelier(materials);tree(a,...t,520+i*997);
      a.bake(built);
    }
  }
  const end=new Atelier(materials);flowersEnding(end);const flowers=end.bake(built);flowers.visible=false;
  const basketArt=new Atelier(materials);liftBasket(basketArt);const basket=basketArt.bake(built);basket.position.set(-8.37,-.35,-9.51);
  const flaskArt=new Atelier(materials);flaskArt.cyl(0,.5,0,.091,.086,1,0xc88d49,13,'metal');
  const flask=flaskArt.bake(built);flask.position.set(-7.75,.94,1.17);
  const corkArt=new Atelier(materials);corkArt.cyl(0,0,0,.045,.04,.057,0xb49064,10);const cork=corkArt.bake(built);cork.position.set(-7.75,1.39,1.17);
  const sign=plates?null:diegeticSign(scene,-8.88,2.98,.60,.07,'Parfumerie','Maison Mara','flask');
  const motes=new T.BufferGeometry(),birds=new T.BufferGeometry(),birdVerts=new Float32Array(12*3),petalVerts=new Float32Array(28*3);
  birds.setAttribute('position',new T.BufferAttribute(birdVerts,3).setUsage(T.DynamicDrawUsage));motes.setAttribute('position',new T.BufferAttribute(petalVerts,3).setUsage(T.DynamicDrawUsage));
  const swifts=new T.LineSegments(birds,new T.LineBasicMaterial({color:0x475449,transparent:true,opacity:.68}));
  const pollen=new T.Points(motes,new T.PointsMaterial({color:0xe1ecdc,size:.032,sizeAttenuation:true,transparent:true,opacity:.70}));
  swifts.frustumCulled=false;pollen.frustumCulled=false;scene.add(swifts,pollen);
  renderer.shadowMap.autoUpdate=cinematic;
  renderer.shadowMap.needsUpdate=true;
  let hadFlowers=false;
  const cached=plates?sceneryCache(renderer,scene,camera,materials.heroCenter):null;
  const contacts=!bake&&!cinematic?attachContactShadows(scene):null;
  if(bake){
    scene.traverse(o=>o.layers.set(1));
    for(const obj of [land.water,riverStones,flowers,basket,flask,cork,swifts,pollen]) obj.traverse(o=>o.layers.set(0));
    scene.traverse(o=>{if(o.isLight)o.layers.enable(0);});camera.layers.enable(1);
  }
  let insideShop=false,previousInterior=false;
  const center=new T.Vector3(),look=new T.Vector3();
  const camOffset=new T.Vector3(10.8,22.8,15.9);
  let ready=false,width=0,height=0,riverTravel=0;
  const resize=()=>{
    const w=Math.max(1,Math.round(canvas.clientWidth||innerWidth)),h=Math.max(1,Math.round(canvas.clientHeight||innerHeight));
    if(w===width&&h===height)return; width=w;height=h;
    const aspect=w/h,span=aspect<1?19.1:16.9;
    camera.top=span/2;camera.bottom=-span/2;camera.right=span*aspect/2;camera.left=-camera.right;camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
  };
  function update(dt,time,focus={x:0,z:8},state={}){
    resize();look.set(focus.x||0,.28,focus.z||0);
    if(!ready){center.copy(look);ready=true;}else center.lerp(look,1-Math.exp(-Math.min(dt,.2)*5));
    camera.position.copy(center).add(camOffset);camera.lookAt(center);camera.updateMatrixWorld();
    fountainWater?.update(time);
    const chapter=state?.chapter||state||{};
    materials.leafTime.value=time;
    riverTravel+=dt*(chapter.tide==='open'?.63:.39);
    land.waterMat.uniforms.uCurrent.value=riverTravel;
    const drawn=chapter.tide==='open',goal=drawn?.23:-.36;
    basket.position.y+= (goal-basket.position.y)*(1-Math.exp(-Math.min(dt,.2)*2.6));
    flowers.visible=!!chapter.complete;
    flask.visible=!!chapter.blend?.length;flask.scale.y=.027+(chapter.blend?.length||0)*.035;cork.visible=!!chapter.bottled;
    if(bake||cinematic)materials.heroCenter.value.set(-100,-100,-100);
    else materials.heroCenter.value.set(focus.x||0,1.0,focus.z||0);
    for(let i=0;i<28;i++){
      const a=time*(.11+i%4*.023)+i*8.34;
      petalVerts[i*3]=Math.sin(a*.79)*(3+i%3)+Math.sin(i*18.37)*11;
      petalVerts[i*3+1]=1.3+Math.sin(a*1.5+i)*.79+i%4*.20;
      petalVerts[i*3+2]=Math.cos(a)*2.7+Math.sin(i*17.41)*12;
    }
    for(let i=0;i<3;i++){
      const a=time*.23+i*.96,X=-10+Math.sin(a+i*.08)*7,Y=3.95+Math.sin(a*1.7)*.42+i*.14,Z=-7+Math.cos(a)*3.3,flap=Math.sin(time*6.7+i)*.12;
      birdVerts.set([X-.16,Y+flap,Z+.06,X,Y,Z,X,Y,Z,X+.15,Y+flap,Z+.086],i*12);
    }
    birds.attributes.position.needsUpdate=true;motes.attributes.position.needsUpdate=true;
    const shop=HOUSES[0],dx=focus.x-shop.x,dz=focus.z-shop.z,cs=Math.cos(shop.r),sn=Math.sin(shop.r);
    insideShop=Math.abs(dx*cs-dz*sn)<shop.w*.5+.32&&Math.abs(dx*sn+dz*cs)<shop.d*.5+.42;
    if(roofs.length){
      roofs[0].shell.visible=roofs[0].roof.visible=!insideShop;
      sign.visible=!insideShop;
    }
    if(!plates&&(flowers.visible!==hadFlowers||insideShop!==previousInterior)){
      renderer.shadowMap.needsUpdate=true;
    }
    hadFlowers=flowers.visible;previousInterior=insideShop;
  }
  const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0);
  function screenToGround(clientX,clientY){
    const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((clientX-r.left)/r.width*2-1,1-(clientY-r.top)/r.height*2),camera);
    return ray.ray.intersectPlane(plane,new T.Vector3());
  }
  return {scene,camera,renderer,software:!!software,ready:Promise.all([cached?.ready,land.ready]),resize,update,render(){contacts?.update();if(cached)cached.render(insideShop);else renderer.render(scene,camera);},groundAt:()=>0,screenToGround,
    dispose(){contacts?.dispose();cached?.dispose();const meshes=new Set(),mats=new Set(),tex=new Set();scene.traverse(o=>{if(o.geometry)meshes.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){mats.add(m);if(m.map)tex.add(m.map);if(m.alphaMap)tex.add(m.alphaMap);}});meshes.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());tex.forEach(t=>t.dispose());renderer.dispose();}};
}
