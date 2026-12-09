// Loaded by bake-items.py through a local Vite server.
import * as T from 'three';
import {newActor} from '../presentation.js';
import {dressTraveller, livery, bodies} from '../wardrobe-costume.js';

const renderer = new T.WebGLRenderer({alpha:true, antialias:true, preserveDrawingBuffer:true});
renderer.setSize(660,660,false);
renderer.setClearColor(0,0);
renderer.outputColorSpace=T.SRGBColorSpace;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.16;

const scene=new T.Scene();
scene.add(new T.HemisphereLight(0xfff9e7,0xa8b1a1,1.65));
function softbox(rgb,intensity,position,castsShadow=false) {
  const light=new T.DirectionalLight(rgb,intensity);
  light.position.set(...position);light.target.position.set(0,.6,0);
  if(castsShadow){
    light.castShadow=true;
    Object.assign(light.shadow.camera,{left:-1.6,right:1.6,top:1.9,bottom:-1.8,near:.1,far:20});
    light.shadow.mapSize.set(2048,2048);light.shadow.normalBias=.002;light.shadow.bias=-.0001;
  }
  scene.add(light, light.target);
}
softbox(0xfff1d9,2.25,[-3,4.5,4],true);
softbox(0xc8e4ea,.95,[3,1.8,2]);
softbox(0xffe8bb,1.55,[1,2.3,-3]);
const view=new T.OrthographicCamera(-1,1,1,-1,.02,30);
const brass=new T.MeshStandardMaterial({color:0xb99b65,metalness:.43,roughness:.4});
const oak=new T.MeshStandardMaterial({color:0x98694e,roughness:.66});
function wire(points,radius,material){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  return new T.Mesh(new T.TubeGeometry(curve,28,radius,8,false),material);
}
function cutCostume(outfit){
  const rig=new T.Group(), head=new T.Group(),chest=new T.Group();
  head.name='head';chest.name='chest';rig.add(head,chest);
  dressTraveller(rig,outfit,[]);
  return {head,frame:chest.children[0]};
}
function hanger(mantle){
  mantle.add(wire([[-.27,.18,0],[-.12,.24,0],[0,.28,0],[.12,.24,0],[.27,.18,0]],.024,oak));
  mantle.add(wire([[0,.262,0],[0,.326,0],[.048,.373,0],[.05,.417,0],[.018,.439,0],[-.022,.428,0],[-.036,.40,0]],.011,brass));
}
function outfitObject(id,coat='petrol'){
  const outfit={character:'wayfarer',coat:livery[id]?id:coat,hat:id==='cap'?'cap':'field',kit:['folio','roll'].includes(id)?id:'vials'};
  const {head,frame}=cutCostume(outfit);
  if(id==='field'||id==='cap'){
    const hat=head.children[0];hat.position.set(0,0,0);
    return {object:hat,direction:[.56,id==='field'?.43:.55,1.15],fill:.87};
  }
  if(livery[id]){
    const equipment=frame.children.findIndex(child=>child.isGroup);
    // The equipment group and the strap are the last two siblings in the source rig.
    if(equipment<1)throw new Error("Missing wardrobe equipment");
    frame.remove(...frame.children.slice(equipment-1));
    hanger(frame);
    return {object:frame,direction:[-.45,.28,1.14],fill:.80};
  }
  const kit=frame.children.find(node=>node.isGroup);
  kit.position.set(0,0,0);
  return {object:kit,direction:id==='roll'?[-.43,.55,1.17]:[.55,.57,1.26],fill:.76};
}
function fit(object,direction,fill) {
  object.updateMatrixWorld(true);
  const d=new T.Vector3(...direction).normalize();
  view.position.copy(d).multiplyScalar(5);view.lookAt(0,0,0);view.updateMatrixWorld();
  const extent=new T.Box3(),v=new T.Vector3();
  object.traverse(mesh=>{
    const pos=mesh.geometry?.getAttribute('position');
    if(!pos)return;
    for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld).applyMatrix4(view.matrixWorldInverse);extent.expandByPoint(v);}
  });
  const middle=extent.getCenter(new T.Vector3()),size=extent.getSize(new T.Vector3());
  const half=Math.max(size.x,size.y)/(2*fill);
  view.left=middle.x-half;view.right=middle.x+half;view.bottom=middle.y-half;view.top=middle.y+half;view.updateProjectionMatrix();
}
function bustView() {
  const width=1.09;
  view.left=-width/2;view.right=width/2;view.top=width/2;view.bottom=-width/2;
  const target=new T.Vector3(0,1.23,0);
  view.position.set(.0,1.77,4.0);view.lookAt(target);view.updateProjectionMatrix();view.updateMatrixWorld();
}
async function portrait(id,selectedCharacter='wayfarer'){
  // A cropped, hatless portrait makes the three native silhouettes identifiable.
  const character=id==='bare'?selectedCharacter:id;
  const coat=({wayfarer:'petrol',archivist:'madder',boatwright:'lichen'})[character];
  const actor=await newActor('traveller',0,{character,coat,hat:'bare',kit:character==='boatwright'?'roll':character==='archivist'?'folio':'vials'});
  actor.root.rotation.y=id==='bare'?-1.02:({wayfarer:.30,archivist:-.28,boatwright:.20})[character];
  actor.update(.22,'idle');actor.root.updateMatrixWorld(true);scene.add(actor.root);bustView();
  renderer.render(scene,view);const png=renderer.domElement.toDataURL();scene.remove(actor.root);actor.dispose();return png;
}
export async function renderItem(id,variant){
  if(id in bodies||id==='bare')return portrait(id,variant);
  const {object,direction,fill}=outfitObject(id,variant);
  scene.add(object);fit(object,direction,fill);renderer.render(scene,view);
  const png=renderer.domElement.toDataURL();scene.remove(object);return png;
}
