import * as T from 'three';

export const livery={
  petrol:{color:'#27686a',trim:'#cdaf6e'},madder:{color:'#a34537',trim:'#e7b887'},lichen:{color:'#858458',trim:'#dfcc96'}
};
export const bodies={wayfarer:'traveller',archivist:'perfumer',boatwright:'ferryman'};

let clothMap;
function wool(){
  if(clothMap)return clothMap;
  const c=document.createElement('canvas');c.width=192;c.height=96;
  const context=c.getContext('2d'),pixels=context.createImageData(c.width,c.height);
  let seed=1741;
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
    seed=(1664525*seed+1013904223)>>>0;
    const fleck=seed/4294967296;
    const thread=7*Math.sin(x*2.1+y*.11)+4*Math.sin(y*2.07-x*.08);
    const value=234+thread+10*(fleck-.45)+4*Math.sin(x*.15+y*.21);
    const i=(y*c.width+x)*4;pixels.data.set([value+3,value+1,value-3,255],i);
  }
  context.putImageData(pixels,0,0);
  clothMap=new T.CanvasTexture(c);clothMap.colorSpace=T.SRGBColorSpace;clothMap.flipY=false;return clothMap;
}

function lathe(profile,segments=32){
  return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments);
}
function ribbon(points,width){
  return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),Math.max(12,points.length*2),width,5,false);
}
function leafShape(){
  const s=new T.Shape().moveTo(0,0).quadraticCurveTo(-.055,.065,.05,.19).quadraticCurveTo(.105,.1,0,0);
  return new T.ShapeGeometry(s);
}
// Tailored in bone-local space, with a front opening, a standing neck and a dipped back hem.
function capelet(){
  const pts=[],uvs=[],indices=[],rows=6,cols=26;
  const rings=[[.205,.16,.235],[.29,.225,.205],[.395,.285,.095],[.433,.305,-.035],[.435,.30,-.18],[.425,.3,-.24]];
  for(let j=0;j<rows;j++){
    const [rx,rz,y]=rings[j];
    for(let i=0;i<=cols;i++){
      const a=.31+(Math.PI*2-.62)*i/cols;
      uvs.push(i/cols,j/(rows-1));
      const ripple=(.018*Math.sin(7*a)+.01*Math.sin(3*a))*(j/(rows-1));
      pts.push((rx+ripple)*Math.sin(a),y-(j/(rows-1))*(.08*(1-Math.cos(a))+.014*Math.sin(6*a)),(rz+ripple)*Math.cos(a));
      if(i&&j){const n=j*(cols+1)+i;indices.push(n-cols-2,n-1,n,n-cols-2,n,n-cols-1);}
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();
  return {geo,hem:Array.from({length:cols+1},(_,i)=>pts.slice(3*((rows-1)*(cols+1)+i),3*((rows-1)*(cols+1)+i)+3))};
}
function volumeShape(points,depth,bevel=.012){
  const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
  return new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1});
}
export function dressTraveller(model,outfit,extras){
  const head=model.getObjectByName('head'),chest=model.getObjectByName('chest');
  if(!head||!chest)return;
  const dye=livery[outfit.coat];
  const dark=new T.Color(dye.color).multiplyScalar(.69);
  const thread=new T.Color(dye.trim);
  function part(geometry,color,parent,roughness=.87){
    const material=new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide,metalness:roughness<.5?.32:0});
    const o=new T.Mesh(geometry,material);o.castShadow=true;o.receiveShadow=true;parent.add(o);extras.push(o);return o;
  }
  const peg=(r,parent,x,y,z,color=dye.trim)=>{const p=part(new T.IcosahedronGeometry(r,1),color,parent,.40);p.position.set(x,y,z);return p;};
  const place=(o,x,y,z)=>{o.position.set(x,y,z);return o;};
  const frame=new T.Group();frame.scale.set(1.13,1.13,1.12);chest.add(frame);
  // The rigged, original cape continues to swing behind the tailored overdress.
  model.traverse(o=>{
    if(!o.isMesh||!/_Cape$/.test(o.name))return;
    const m=o.material.clone();m.map=wool();m.color.set(dye.color);o.material=m;extras.push({material:m});
  });
  const cloth=capelet();part(cloth.geo,dye.color,frame).material.map=wool();
  // Flax embroidery on the back of the mantle, legible as a sprig at a distance.
  const stem=[[.025,-.163,-.295],[.0,-.094,-.314],[-.024,-.033,-.321],[-.052,.040,-.302]];
  part(ribbon(stem,.008),dye.trim,frame);
  for(const [x,y,z,side] of [[.006,-.107,-.311,1],[-.012,-.066,-.321,-1],[-.027,-.024,-.323,1]]){
    part(ribbon([[x,y,z],[x+side*.033,y+.042,z-.005],[x+side*.046,y+.059,z+.004],[x+side*.019,y+.032,z-.005],[x,y,z]],.006),dye.trim,frame);
  }
  part(ribbon(cloth.hem,.016),dye.trim,frame);
  for(const side of [-1,1]){
    const edge=[[.081,.21,.17],[.107,.091,.27],[.128,-.035,.299],[.135,-.14,.306],[.146,-.239,.303]]
      .map(([x,y,z])=>[side*x,y,z]);
    part(ribbon(edge,.019),dark,frame);
    const facing=edge.map(([x,y,z])=>[x+side*.017,y,z+.009]);
    part(ribbon(facing,.007),thread,frame);
  }
  const collar=part(lathe([[.145,.218],[.18,.278],[.217,.238],[.225,.18]],28),dye.color,frame);
  collar.scale.z=.82;
  part(ribbon([[-.12,.167,.245],[-.04,.134,.285],[.07,.157,.265],[.13,.184,.246]],.012),dye.trim,frame);
  peg(.038,frame,.09,.164,.282);
  peg(.029,frame,-.093,.151,.285);
  const closure=part(new T.TorusGeometry(.045,.008,6,14,Math.PI*1.7),dye.trim,frame,.4);
  closure.position.set(.008,.144,.307);closure.scale.y=.67;closure.rotation.z=.19;
  // The posed GLTF heads reach y=.945–.961 in head-bone space.
  const brow=outfit.character==='archivist'?.685:.67;
  if(outfit.hat==='field'){
    const hat=place(part(lathe([[.005,.294],[.20,.332],[.32,.277],[.423,.105],[.445,.062],[.535,.022],[.59,.008],[.615,-.018],[.54,-.036],[.28,-.018]]),'#816440',head),0,brow,0);
    hat.rotation.z=.065;hat.scale.set(1.24,1.04,1.17);
    const band=part(lathe([[.429,.102],[.448,.054],[.451,.044]]),dye.color,hat);
    place(part(leafShape(),'#bea275',band),.342,.077,.241).rotation.z=-.55;
    part(lathe([[.542,.019],[.57,.009],[.591,.002],[.604,-.011]]),'#aa8661',hat);
    peg(.033,hat,.315,.075,.304);
  }else if(outfit.hat==='cap'){
    const cap=place(part(lathe([[.005,.29],[.18,.295],[.30,.23],[.388,.145],[.373,.065],[.316,.016],[.31,-.012],[.27,-.015]]),dye.color,head),0,brow+.006,0);
    cap.rotation.z=-.11;cap.scale.set(1.43,1.06,1.4);
    // A short, curved leather peak makes the cap legible in the overhead view.
    const brim=part(volumeShape([[-.258,0],[-.289,.109],[-.188,.207],[0,.259],[.175,.229],[.28,.147],[.252,0]],.023,.012),'#564438',cap);
    brim.rotation.x=Math.PI*.5;brim.position.set(0,.045,.235);
    part(lathe([[.317,.046],[.32,.017],[.305,-.004]]),'#765e47',cap);
    part(ribbon([[-.257,.134,0],[-.202,.226,0],[-.118,.282,0],[0,.296,0],[.126,.279,0],[.219,.209,0],[.269,.129,0]],.008),dark,cap);
    peg(.033,cap,0,.286,0);
  }
  if(outfit.kit==='roll'){
    const back=new T.Group();back.userData.wardrobePart='kit';frame.add(back);back.position.set(.13,-.075,-.329);back.rotation.z=-.77;
    const roll=part(lathe([[.001,.358],[.109,.358],[.125,.327],[.12,-.32],[.103,-.345],[.001,-.345]],14),'#e4cfa2',back);
    for(const y of [-.198,.185]){
      place(part(lathe([[.127,.038],[.132,.028],[.132,-.028],[.124,-.041]],14),'#80573a',roll),0,y,0);
      const keeper=part(new T.TorusGeometry(.042,.007,5,12),dye.trim,roll,.44);
      keeper.position.set(.018,y,.133);keeper.scale.y=.75;
    }
    place(part(lathe([[.001,.03],[.077,.027],[.08,0],[.001,-.005]],16),'#967c54',roll),0,.347,0);
    part(ribbon([[.225,.218,-.12],[.267,.207,.096],[.09,.045,.31],[-.235,-.22,.23],[-.3,-.246,-.147]],.026),'#795439',frame);
  }else{
    part(ribbon([[.255,.203,-.16],[.255,.232,.05],[.149,.15,.235],[-.035,-.007,.334],[-.291,-.22,.237],[-.347,-.245,.02]],.03),'#6c4937',frame);
    const bag=new T.Group();bag.userData.wardrobePart='kit';frame.add(bag);bag.position.set(-.28,-.223,.234);bag.rotation.z=-.13;
    if(outfit.kit==='folio'){
      part(volumeShape([[-.17,.19],[.152,.19],[.171,.151],[.17,-.169],[-.17,-.157]],.105),'#794a35',bag);
      place(part(new T.BoxGeometry(.269,.303,.025),'#ddc798',bag),0,.01,.108);
      place(part(new T.BoxGeometry(.328,.343,.028),'#894d39',bag),.001,.012,.131);
      place(part(new T.BoxGeometry(.048,.355,.024),'#684430',bag),.056,.012,.149);
      peg(.025,bag,.055,.052,.17);
      for(const y of [-.101,.115]){
        part(ribbon([[-.12,y,.151],[-.037,y,.153],[.119,y,.152]],.007),dye.trim,bag);
        for(const x of [-.132,.137])peg(.018,bag,x,y,.156);
      }
    }else{
      part(volumeShape([[-.207,.095],[-.185,-.13],[-.11,-.17],[.147,-.16],[.192,-.08],[.187,.102]],.12),'#79563b',bag);
      for(let i=0;i<3;i++){
        const vial=place(part(lathe([[.001,.135],[.033,.135],[.03,.08],[.053,.047],[.053,-.076],[.018,-.087]],10),['#b68845','#78968c','#bc6d4f'][i],bag,.36),(i-1)*.113,.042,.146);
        place(part(lathe([[.001,.03],[.032,.03],[.031,-.005]],8),'#a68355',vial),0,.131,0);
      }
      const brace=part(ribbon([[-.182,.012,.171],[-.116,-.007,.204],[0,-.026,.214],[.117,-.003,.206],[.181,.015,.173]],.024),'#b08457',bag);
      brace.rotation.x=.03;
      for(const x of [-.143,.143])peg(.019,bag,x,-.004,.207);
    }
  }
}
