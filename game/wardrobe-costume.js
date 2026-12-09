import * as T from 'three';

export const livery={
  petrol:{color:'#326763',trim:'#63867a'},madder:{color:'#984e43',trim:'#ad7564'},lichen:{color:'#7d8156',trim:'#97966a'}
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
    const thread=3*Math.sin(x*2.1+y*.11)+2*Math.sin(y*2.07-x*.08);
    const value=238+thread+9*(fleck-.45)+3*Math.sin(x*.15+y*.21);
    const i=(y*c.width+x)*4;pixels.data.set([value+3,value+1,value-3,255],i);
  }
  context.putImageData(pixels,0,0);
  clothMap=new T.CanvasTexture(c);clothMap.colorSpace=T.SRGBColorSpace;clothMap.anisotropy=4;clothMap.flipY=false;return clothMap;
}

function lathe(profile,segments=32){
  return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments);
}
function ribbon(points,width){
  return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),Math.max(12,points.length*2),width,5,false);
}
function shoulderStrap(points){
  const path=new T.CatmullRomCurve3(points.map(point=>new T.Vector3(...point)));
  const segments=30;
  const section=[[.032,0],[.028,.011],[-.028,.011],[-.032,0],[-.028,-.010],[.028,-.010]];
  const vertices=[],indices=[];
  for(let i=0;i<=segments;i++){
    const t=i/segments,center=path.getPointAt(t);
    const along=path.getTangentAt(t),across=new T.Vector3(-along.y,along.x,0).normalize();
    const outward=new T.Vector3().crossVectors(along,across);
    for(const [x,y] of section){
      vertices.push(...center.clone().addScaledVector(across,x).addScaledVector(outward,y).toArray());
    }
    if(i)for(let j=0;j<section.length;j++){
      const a=(i-1)*section.length+j,b=(i-1)*section.length+(j+1)%section.length;
      indices.push(a,b,a+section.length,b,b+section.length,a+section.length);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return geometry;
}
function leafShape(){
  const s=new T.Shape().moveTo(0,0).quadraticCurveTo(-.055,.065,.05,.19).quadraticCurveTo(.105,.1,0,0);
  return new T.ShapeGeometry(s);
}
// Curve the shoulder into the standing neck and let two long folds run down
// the back. The return on the facing gives the cloth a visible edge thickness.
function capelet(){
  const pts=[],uvs=[],indices=[],rows=13,cols=44;
  const profile=new T.CatmullRomCurve3([
    [.185,.146,.264],[.215,.169,.197],[.313,.228,.171],
    [.405,.286,.088],[.438,.311,-.06],[.426,.304,-.237]
  ].map(p=>new T.Vector3(...p)));
  const surface=(u,v)=>{
    const [rx,rz,y]=profile.getPoint(v).toArray();
    const opening=.24+.28*v*v;
    const a=opening+(Math.PI*2-2*opening)*u;
    const ripple=(.019*Math.sin(5*a-.47*v)+.012*Math.sin(8*a+.4))*v*v;
    const drop=.06*(1-Math.cos(a))*v*v;
    return [(rx+ripple)*Math.sin(a),y-drop-.011*Math.sin(4*a)*v,(rz+ripple)*Math.cos(a)];
  };
  for(let j=0;j<=rows;j++){
    for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows;
      pts.push(...surface(u,v));uvs.push(u,v);
      if(i&&j){
        const n=j*(cols+1)+i;
        indices.push(n-cols-2,n-1,n,n-cols-2,n,n-cols-1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  const face=[
    ...Array.from({length:rows+1},(_,i)=>surface(0,i/rows)),
    ...Array.from({length:cols},(_,i)=>surface((i+1)/cols,1)),
    ...Array.from({length:rows},(_,i)=>surface(1,1-(i+1)/rows))
  ];
  return {geo,face};
}
function roundedBook(){
  const s=new T.Shape();
  s.moveTo(-.151,.158);
  s.quadraticCurveTo(-.175,.156,-.175,.130);
  s.lineTo(-.175,-.136);s.quadraticCurveTo(-.174,-.164,-.147,-.166);
  s.lineTo(.143,-.166);s.quadraticCurveTo(.173,-.166,.173,-.143);
  s.lineTo(.173,.124);s.quadraticCurveTo(.171,.153,.144,.156);
  s.quadraticCurveTo(.009,.165,-.151,.158);
  return new T.ExtrudeGeometry(s,{depth:.014,bevelSize:.010,bevelThickness:.010,bevelSegments:3,curveSegments:6});
}
function volumeShape(points,depth,bevel=.012){
  const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
  return new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3});
}
export function dressTraveller(model,outfit,extras){
  const head=model.getObjectByName('head'),chest=model.getObjectByName('chest');
  if(!head||!chest)return;
  const dye=livery[outfit.coat];
  const dark=new T.Color(dye.color).multiplyScalar(.69);
  const leather='#594234', keeper='#a48d65';
  function part(geometry,color,parent,roughness=.87){
    const material=new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide,metalness:roughness<.5?.32:0});
    const o=new T.Mesh(geometry,material);o.castShadow=true;o.receiveShadow=true;parent.add(o);extras.push(o);return o;
  }
  const peg=(r,parent,x,y,z,color=dye.trim)=>{const p=part(new T.SphereGeometry(r,12,6),color,parent,.62);p.position.set(x,y,z);return p;};
  const place=(o,x,y,z)=>{o.position.set(x,y,z);return o;};
  const frame=new T.Group();frame.scale.set(1.13,1.13,1.12);chest.add(frame);
  const originalMaterials=new Map();
  model.traverse(o=>{
    if(!o.isMesh)return;
    if(/_Cape$/.test(o.name)){
      const m=o.material.clone();
      m.map=wool();m.color.set(dye.color);m.roughness=.93;
      o.material=m;extras.push({material:m});
      return;
    }
    if(!originalMaterials.has(o.material)){
      const m=o.material.clone();
      m.roughness=.82;
      originalMaterials.set(o.material,m);
      extras.push({material:m});
    }
    o.material=originalMaterials.get(o.material);
  });
  const cloth=capelet();
  const mantle=part(cloth.geo,dye.color,frame,.93);
  mantle.material.map=wool();
  mantle.material.bumpMap=wool();
  mantle.material.bumpScale=.027;
  part(ribbon(cloth.face,.009),dark,frame);
  // A flat leather tab fixes one side to the other. The toggle sits in its recess.
  const fastening=part(volumeShape([[-.064,.016],[-.041,.033],[.039,.028],[.068,.009],[.052,-.017],[-.046,-.020]],.012,.009),leather,frame);
  fastening.position.set(.013,.163,.224);
  fastening.rotation.z=-.13;
  const toggle=part(new T.CapsuleGeometry(.012,.038,3,8),keeper,fastening,.63);
  toggle.position.set(.019,.005,.016);toggle.rotation.z=-1.24;
  // The posed GLTF heads reach y=.945–.961 in head-bone space.
  const brow=outfit.character==='archivist'?.685:.67;
  if(outfit.hat==='field'){
    const hat=place(part(lathe([[.005,.303],[.204,.324],[.309,.281],[.406,.146],[.440,.066],[.512,.037],[.550,.025],[.589,.007],[.613,-.013],[.608,-.032],[.56,-.044],[.46,-.035],[.32,-.011]]),'#796243',head,.95),0,brow,0);
    hat.rotation.z=.063;hat.scale.set(1.24,1.04,1.17);
    const band=part(lathe([[.424,.094],[.437,.068],[.447,.054],[.445,.047]]),dark,hat,.95);
    band.material.map=wool();
    place(part(leafShape(),'#a58453',band,.92),.355,.073,.235).rotation.z=-.62;
  }else if(outfit.hat==='cap'){
    const cap=place(part(lathe([[.005,.29],[.18,.295],[.30,.23],[.388,.145],[.373,.065],[.316,.016],[.31,-.012],[.27,-.015]]),dye.color,head),0,brow+.006,0);
    cap.rotation.z=-.11;cap.scale.set(1.43,1.06,1.4);
    // A short, curved leather peak makes the cap legible in the overhead view.
    const brim=part(volumeShape([[-.258,0],[-.289,.109],[-.188,.207],[0,.259],[.175,.229],[.28,.147],[.252,0]],.023,.012),'#564438',cap);
    brim.rotation.x=Math.PI*.5;brim.position.set(0,.045,.235);
    part(lathe([[.317,.046],[.32,.017],[.305,-.004]]),'#765e47',cap);
    part(ribbon([[-.257,.134,0],[-.202,.226,0],[-.118,.282,0],[0,.296,0],[.126,.279,0],[.219,.209,0],[.269,.129,0]],.008),dark,cap);
    place(part(new T.SphereGeometry(.027,12,6),dark,cap,.87),0,.283,0).scale.y=.61;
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
    part(shoulderStrap([[.225,.218,-.12],[.267,.207,.096],[.09,.045,.31],[-.235,-.22,.23],[-.3,-.246,-.147]]),leather,frame,.81);
  }else{
    part(shoulderStrap([[.255,.203,-.16],[.249,.204,.066],[.152,.135,.259],[-.039,-.014,.333],[-.287,-.204,.260],[-.347,-.245,.02]]),leather,frame,.81);
    const bag=new T.Group();bag.userData.wardrobePart='kit';frame.add(bag);bag.position.set(-.282,-.224,.242);bag.rotation.set(.06,-.13,-.13);
    if(outfit.kit==='folio'){
      const cover='#75483b',page='#c9b28b',spine='#54382f';
      part(roundedBook(),cover,bag,.78);
      place(part(roundedBook(),cover,bag,.78),0,0,.095);
      place(part(volumeShape([[-.153,.137],[.151,.137],[.154,-.135],[-.151,-.143]],.071,.006),page,bag,.91),0,0,.021);
      place(part(volumeShape([[-.169,.154],[-.113,.150],[-.113,-.152],[-.169,-.157]],.108,.011),spine,bag,.81),0,0,.005);
      for(const y of [.125,-.129]){
        part(ribbon([[-.117,y,.117],[-.057,y-.004,.119],[.125,y-.004,.122]],.0037),'#906553',bag,.88);
      }
      const wrap=place(part(volumeShape([[.066,.146],[.106,.146],[.106,-.152],[.066,-.152]],.009,.006),leather,bag,.75),0,0,.120);
      place(part(new T.SphereGeometry(.014,10,6),keeper,wrap,.58),.084,.019,.014).scale.z=.56;
    }else{
      part(volumeShape([[-.207,.095],[-.185,-.13],[-.11,-.17],[.147,-.16],[.192,-.08],[.187,.102]],.12),'#79563b',bag);
      for(let i=0;i<3;i++){
        const vial=place(part(lathe([[.001,.135],[.033,.135],[.03,.08],[.053,.047],[.053,-.076],[.018,-.087]],10),['#b68845','#78968c','#bc6d4f'][i],bag,.36),(i-1)*.113,.042,.146);
        place(part(lathe([[.001,.03],[.032,.03],[.031,-.005]],8),'#a68355',vial),0,.131,0);
      }
      const brace=part(ribbon([[-.182,.012,.171],[-.116,-.007,.204],[0,-.026,.214],[.117,-.003,.206],[.181,.015,.173]],.021),'#926744',bag,.91);
      brace.rotation.x=.03;
      for(const x of [-.143,.143])peg(.013,bag,x,-.004,.207,keeper);
    }
  }
}
