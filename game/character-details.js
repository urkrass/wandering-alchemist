import * as T from 'three';

const uniform={
  perfumer:{felt:'#856c56',band:'#365d5a',apron:'#c19a73',edge:'#7f5746',brim:.53,height:.85,hatY:.758},
  gardener:{felt:'#bd9650',band:'#775474',apron:'#657057',edge:'#c4a87d',brim:.63,height:.89,hatY:.752},
  ferryman:{felt:'#3a556b',band:'#63787f',apron:'#547279',edge:'#ac956d',brim:.49,height:.95,hatY:.754},
};

const lathe=points=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),24);
const cord=(points,radius)=>{
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  return new T.TubeGeometry(path,Math.max(10,2*points.length),radius,5);
};
const cup=(w,h,corner)=>{
  const s=new T.Shape();
  s.moveTo(-w/2,h/2);s.lineTo(-w/2+corner,-h/2+corner);
  s.quadraticCurveTo(0,-h/2,w/2-corner,-h/2+corner);
  s.lineTo(w/2,h/2);s.closePath();
  return new T.ShapeGeometry(s);
};
export function dressVillager(model,role,extras){
  const palette=uniform[role],head=model.getObjectByName('head'),chest=model.getObjectByName('chest');
  if(!palette||!head||!chest)return;
  function add(parent,geometry,color,position=[0,0,0],metalness=0){
    const material=new T.MeshStandardMaterial({color,roughness:metalness?.46:.86,metalness,side:T.DoubleSide});
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(...position);
    mesh.castShadow=true;
    mesh.receiveShadow=true;
    parent.add(mesh);
    extras.push(mesh);
    return mesh;
  }
  const hat=add(head,lathe([[.002,.31],[.25,.325],[.33,.275],[.377,.11],[.388,.051],
    [palette.brim*.87,.017],[palette.brim,-.012],[palette.brim*.985,-.036],[.359,-.016]]),palette.felt,[0,palette.hatY,.014]);
  hat.scale.set(1.15,palette.height,1.10);
  hat.rotation.z=role==='ferryman'?-.08:.055;
  add(hat,lathe([[.383,.123],[.387,.105],[.397,.052],[.397,.040]]),palette.band);
  add(hat,lathe([[palette.brim*.875,.017],[palette.brim*.932,.005],[palette.brim*.938,-.003]]),palette.edge);
  if(role==='gardener'){
    // Lavender sprig caught underneath the ribbon.
    const stem=[[.30,.073,.271],[.39,.15,.225],[.46,.23,.196],[.51,.31,.17]];
    add(hat,cord(stem,.017),'#687451');
    for(const [x,y,z] of stem.slice(1)){
      for(const side of [-1,1]){
        const flower=add(hat,new T.IcosahedronGeometry(.035,1),'#9477a4',[x+side*.025,y+.018,z+.01]);
        flower.scale.set(1,1.34,.8);
      }
    }
  }else{
    const keeper=add(hat,new T.BoxGeometry(.102,.068,.019),palette.edge,[.246,.083,.313],.38);
    keeper.rotation.y=.58;
  }

  const apron=add(chest,cup(.442,.558,.10),palette.apron,[0,-.08,.337]);
  apron.rotation.x=-.17;
  add(apron,cord([[-.208,.24,.006],[-.176,-.176,.009],[-.074,-.239,.012],[.075,-.241,.012],[.176,-.176,.009],[.208,.24,.006]],.013),palette.edge);
  add(chest,cord([[-.164,.145,.33],[-.215,.222,.269],[-.177,.253,.193]],.021),palette.edge);
  add(chest,cord([[.164,.145,.33],[.215,.222,.269],[.177,.253,.193]],.021),palette.edge);
  const pocket=add(apron,cup(.239,.192,.039),palette.edge,[0,-.072,.018]);
  add(pocket,new T.BoxGeometry(.237,.033,.027),palette.apron,[0,.087,.007]);
  if(role==='perfumer'){
    // Small filled bottles repeat the warm colours of Mara's blending bench.
    for(const [i,color] of ['#c38451','#719779','#baa56d'].entries()){
      const x=(i-1)*.077,y=.063+(i%2)*.027;
      const bottle=add(apron,lathe([[.001,0],[.038,0],[.038,.084],[.024,.104],[.021,.126]]),color,[x,y,.052],.08);
      add(bottle,new T.CylinderGeometry(.022,.023,.031,9),'#895c45',[0,.136,0]);
    }
    add(chest,new T.IcosahedronGeometry(.049,1),'#c89f56',[.21,.165,.356],.37);
  }else if(role==='gardener'){
    const stems=add(apron,cord([[-.12,-.045,.067],[-.093,.083,.069],[-.098,.191,.061]],.012),'#8b9c61');
    for(let j=0;j<4;j++)add(stems,new T.IcosahedronGeometry(.031,1),j%2?'#b19abd':'#846798',[-.115+j*.017,.124+j*.03,.072]);
  }else{
    const rope=add(chest,cord([[-.18,.155,.349],[-.257,.024,.334],[-.235,-.17,.362],[-.101,-.211,.401],[-.053,-.083,.407],[-.113,.025,.398],[-.216,.004,.365],[-.242,-.108,.376],[-.152,-.177,.408]],.021),'#ccad7f');
    rope.rotation.z=-.1;
    add(apron,new T.BoxGeometry(.19,.057,.025),'#d0b882',[.012,.123,.035],.37);
  }
}
