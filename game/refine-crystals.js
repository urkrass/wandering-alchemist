import * as T from 'three';
import {Atelier,rng} from './art/atelier.js';

const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
const pulse=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d));
const tau=Math.PI*2;
const cream=0xf7e6c3,teal=0x1b6668,ink=0x153f46,brass=0xd49a49,gold=0xffd68b;
const saltColours=[0xf9eadd,0xffccb0,0xffede2,0xecac8c,0xffe0b9];
const pure=[0xe5f1f7,0xd1e4ef,0xfff8e7,0xf8f5f3,0xe4eef2];
const chalkColours=[0xf6e3b7,0xfff4d9,0xd9be8d,0xf0d6aa,0xfaf2dd];

// Both techniques use the same stoneware jug and enamel ware, but the solids,
// liquid and glass occupy different volumes in each apparatus.
export function buildCrystals(parent,id){
  const salt=id==='salt',random=rng(8805);
  const stage=new T.Group();
  stage.rotation.y=.30;
  parent.add(stage);
  const enamel=new T.MeshStandardMaterial({vertexColors:true,roughness:.44,side:T.DoubleSide});
  const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.24,side:T.DoubleSide});
  const glass=new T.MeshStandardMaterial({color:0x9ddbd7,transparent:true,opacity:.19,depthWrite:false,roughness:.15,side:T.DoubleSide});
  const shine=new T.MeshBasicMaterial({color:0xfffef2,transparent:true,opacity:.78,depthWrite:false});
  const fluid=new T.MeshStandardMaterial({color:0x79cfd2,transparent:true,opacity:.58,depthWrite:false,roughness:.29});
  const shadow=new T.MeshBasicMaterial({color:0x392821,transparent:true,opacity:.17,depthWrite:false});
  const rock=salt?new T.BoxGeometry():new T.DodecahedronGeometry();
  const unitDrop=new T.IcosahedronGeometry(1,1);
  const colour=hex=>new T.MeshStandardMaterial({color:hex,roughness:.48});
  const jetMaterial=colour(salt?0xc6a16a:0x9de0d4),mud=new T.Color(0xaa8650);
  const workshop=()=>new Atelier({matte:enamel,metal});
  function group(x=0,y=0,z=0){
    const g=new T.Group();stage.add(g);g.position.set(x,y,z);return g;
  }
  function mesh(p,g,m,x,y,z){
    const o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);
    o.castShadow=o.receiveShadow=!m.transparent;
    if(m===shine)o.renderOrder=5;
    if(m===glass)o.renderOrder=3;
    if(m===fluid)o.renderOrder=1;
    return o;
  }
  function turn(p,points,m,x=0,y=0,z=0){
    return mesh(p,new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),36),m,x,y,z);
  }
  function ring(p,y,r,w,m){
    const o=mesh(p,new T.TorusGeometry(r,w,6,42),m,0,y,0);
    o.rotation.x=Math.PI/2;
    return o;
  }
  function foot(p,r){
    const contact=mesh(p,new T.CircleGeometry(r,32),shadow,0,.008,0);
    contact.rotation.x=-Math.PI/2;
    return contact;
  }
  function bowl(p,r){
    const b=workshop();
    foot(p,r*.87);
    b.cyl(0,.068,0,r*.74,r*.73,.12,ink,32);
    b.cyl(0,.117,0,r*.78,r*.75,.035,brass,32,'metal');
    b.cyl(0,.146,0,r*.81,r*.78,.04,cream,32);
    b.bake(p);
    turn(p,[[r*.72,.12],[r,.32],[r,.36],[r*.95,.36],[r*.77,.17],[0,.17]],colour(cream));
    ring(p,.308,r*.983,.026,colour(teal));
    ring(p,.358,r*.977,.023,colour(brass));
  }
  function piece(builder,x,y,z,s,refined=false){
    const q=new T.Quaternion().setFromEuler(new T.Euler(.5*(random()-.5),random()*2,.7*(random()-.5)));
    const scale=s*(salt?1:.62),palette=refined?pure:salt?saltColours:chalkColours;
    builder.geometry(rock,x,y,z,scale,scale*(salt?1:.6+random()*.48),scale,q,palette[Math.floor(random()*palette.length)]);
  }
  function pile(p,size,n){
    const b=workshop();
    for(let i=0;i<n;i++){
      const f=i/n,theta=2.4*i,r=Math.sqrt(1-f)*size*.69,s=size*(.23+.27*random());
      piece(b,Math.cos(theta)*r,.16+s*.42+f*.34*size,Math.sin(theta)*r,s);
    }
    return b.bake(p);
  }
  // Keep a reference sample on the bench throughout the experiment.
  const reference=group(1.83,0,.39);
  bowl(reference,.77);
  pile(reference,.83,18);
  const crumbs=workshop();
  for(let i=0;i<12;i++){
    const a=.28+random()*2.12,r=.78+random()*.31,s=.045+random()*.12;
    piece(crumbs,1.82+Math.cos(a)*r,.45*s,.38+Math.sin(a)*r,s);
  }
  crumbs.bake(stage);

  const vessel=group(.04,0,.03),base=workshop();
  const bowlRadius=1.05;
  let sediment,filter,stand,mainChips;
  if(salt){
    bowl(vessel,bowlRadius);
    // The paper stays in the brass hoop while filtrate falls into the dish.
    stand=group(.92,0,-.86);
    const b=workshop();
    foot(stand,.52);
    b.cyl(0,.07,0,.45,.5,.125,ink,28);
    b.cyl(0,.15,0,.36,.43,.075,teal,28);
    b.cyl(0,.21,0,.19,.3,.08,brass,24,'metal');
    b.cyl(0,1.35,0,.052,.06,2.32,brass,18,'metal');
    for(const h of [.27,.42,1.92,2.29,2.47])b.cyl(0,h,0,.088,.088,.068,gold,18,'metal');
    b.spindle(0,2.56,0,.108,.128,.108,brass,1,'metal');
    b.cyl(0,2.01,0,.11,.11,.14,ink,16);
    b.beam([0,2.02,0],[-.41,2.02,.4],.11,.11,brass,true,'metal');
    b.beam([0,2.02,0],[.16,2.02,.17],.085,.085,brass,true,'metal');
    b.spindle(.16,2.02,.17,.11,.075,.12,teal,1);
    b.bake(stand);
    filter=group(.04,0,.03);
    turn(filter,[[.058,1.05],[.08,1.44],[.88,2.14],[.89,2.20]],glass);
    ring(filter,2.19,.884,.027,shine);
    ring(filter,2.015,.755,.045,colour(brass));
    ring(filter,1.07,.069,.016,shine);
    const paper=workshop();
    for(let i=0;i<32;i++){
      const point=j=>{const a=tau*j/32,r=j%2?.82:.73;return [r*Math.cos(a),2.26,r*Math.sin(a)];};
      paper.face([[0,1.52,0],point(i),point(i+1)],i%2?0xe9dabb:0xfff5da);
    }
    paper.bake(filter);
    sediment=mesh(filter,new T.CylinderGeometry(.56,.06,.52,28),colour(0xb8814a),0,1.827,0);
    const grit=workshop();
    for(let i=0;i<55;i++){
      const a=random()*tau,r=Math.sqrt(random())*.55;
      grit.spindle(r*Math.cos(a),.26+.05*random(),r*Math.sin(a),.066,.05,.067,i%2?0xe5ad68:0x865333);
    }
    grit.bake(sediment);
  }else{
    foot(vessel,1.12);
    base.cyl(0,.066,0,1.05,1.1,.125,ink,42);
    base.cyl(0,.145,0,1.04,1.06,.05,brass,42,'metal');
    base.cyl(0,.187,0,.99,1.04,.052,teal,42);
    base.cyl(0,.216,0,.918,.935,.03,0x30585a,42);
    base.bake(vessel);
    turn(vessel,[[0,.247],[.82,.247],[.888,.29],[.9,.38],[.9,1.79],[.938,1.845],[.93,1.87]],glass);
    ring(vessel,1.86,.934,.028,shine);
    ring(vessel,.315,.884,.018,shine);
    const marks=workshop();
    for(let i=0;i<10;i++){
      const a=.85,l=i%3===0?.24:.12;
      marks.box(.9*Math.sin(a),.53+.12*i,.9*Math.cos(a),l,.025,.02,cream,0,a);
    }
    marks.bake(vessel,false);
    for(const [a,y,h,r] of [[-.57,1.32,.77,.028],[-.57,.78,.12,.027],[-.39,1.52,.31,.014],[1.39,1.41,.48,.013]]){
      mesh(vessel,new T.CylinderGeometry(r,r,h,6),shine,.903*Math.sin(a),y,.903*Math.cos(a));
    }
  }

  const source=group();
  // The jug pivots around its lip, keeping the falling stream attached.
  const jug=new T.Group();source.add(jug);jug.position.set(-.235,-1.5,0);
  turn(jug,[[0,.024],[.4,.024],[.46,.12],[.49,.75],[.44,.96],[.25,1.13],[.205,1.28],[.205,1.46],[.243,1.5],[.19,1.51],[.177,1.4]],colour(teal));
  const trim=workshop();
  for(const [h,r,w,c] of [[.12,.46,.065,ink],[.18,.472,.04,brass],[.8,.484,.033,gold],[.91,.467,.048,brass],[1.22,.226,.06,ink],[1.45,.247,.072,brass]]){
    trim.cyl(0,h,0,r,r,w,c,32,'metal');
  }
  trim.cyl(0,1.484,0,.181,.181,.01,ink,24);
  trim.box(.08,.49,.469,.389,.389,.038,brass,0,.15,Math.PI/4,'metal');
  trim.box(.085,.49,.492,.327,.327,.028,cream,0,.15,Math.PI/4);
  trim.spindle(.087,.467,.521,.08,.088,.027,teal,1);
  trim.cyl(.087,.571,.521,.004,.069,.113,teal,12);
  trim.bake(jug);
  const handle=mesh(jug,new T.TorusGeometry(.266,.052,8,28),colour(brass),-.458,.856,0);
  handle.scale.y=1.24;
  const jugShade=foot(group(-1.79,0,-.13),.57);
  const pestle=group();
  if(!salt){
    turn(pestle,[[0,0],[.16,.02],[.23,.115],[.23,.32],[.15,.53],[.118,1.67],[.16,1.81],[.143,1.9],[0,1.92]],colour(0xe7d9c3));
    ring(pestle,1.54,.123,.03,colour(brass));
  }
  const liquidLevel=salt?.195:.28;
  const liquid=mesh(vessel,new T.CylinderGeometry(salt?.91:.878,salt?.82:.878,1,40),fluid,0,0,0);
  const glint=ring(vessel,0,salt?.91:.878,.013,shine);
  mainChips=group(.04,liquidLevel,.03);
  // Grow or consume the grains at fixed nucleation sites.
  const chips=[];
  for(let i=0;i<18;i++){
    const a=i*2.4,f=i/18,r=Math.sqrt(1-f)*.64,s=.28+.25*random();
    const b=workshop();
    piece(b,0,0,0,s,salt);
    const obj=b.bake(mainChips);
    obj.position.set(r*Math.cos(a),0,r*Math.sin(a));
    chips.push({obj,h:s*.42+f*(salt?.36:.47),lag:random()*.12});
  }
  // A polished facet catches light when it rotates into view.
  const flare=new T.MeshBasicMaterial({color:0xfff8d9});
  const spark=group(1.87,.84,.37);
  const axis=new T.OctahedronGeometry(.09);
  mesh(spark,axis,flare,0,0,0).scale.set(.26,1.5,.26);
  mesh(spark,axis,flare,0,0,0).scale.set(1.15,.22,.22);
  const seedSalt=group(.04,1.6,.03);
  if(salt){
    const grains=workshop();
    for(let i=0;i<15;i++)piece(grains,.72*(random()-.5),.55+.18*random(),.6*(random()-.5),.09+random()*.115);
    grains.bake(seedSalt);
  }
  rock.dispose();
  const spill=group(.19,.024,1.21);
  const puddle=mesh(spill,unitDrop,colour(0x647573),0,0,0);
  puddle.scale.set(.85,.022,.37);
  const scatter=new T.InstancedMesh(unitDrop,colour(0xa58c62),22);
  scatter.frustumCulled=false;
  stage.add(scatter);
  const debris=workshop();
  for(let i=0;i<17;i++){
    const x=(random()-.5)*1.9,z=(random()-.5)*.88;
    debris.spindle(x,.023,z,.038+random()*.1,.036,.088,i%2?0xeacda3:0x77542b);
  }
  debris.bake(spill,false);
  const jet=mesh(stage,new T.CylinderGeometry(.052,.039,1,10),jetMaterial,0,0,0);
  const drops=new T.InstancedMesh(unitDrop,salt?colour(0x8fe0e8):shine,salt?8:48);
  drops.frustumCulled=false;drops.renderOrder=4;
  stage.add(drops);
  const pose=new T.Object3D();
  const seeds=Array.from({length:drops.count},()=>({x:random(),y:random(),z:random()}));
  const arcs=Array.from({length:scatter.count},()=>({start:.54+.183*random(),x:random()-.5,z:random()-.5}));
  const ripple=ring(vessel,0,.4,.016,shine);
  function update(t,outcome,choice,time){
    const idle=outcome==='idle',ok=outcome==='success',saved=outcome==='saved';
    const failed=outcome==='ruined',dry=!idle&&choice===(salt?1:0);
    const lift=pulse(t,0,.152,.46,.675),pour=pulse(t,.127,.251,.378,.53);
    const flow=pulse(t,.235,.26,.402,.459),added=ease(t,.245,.486);
    const recovery=saved?ease(t,.65,.937):0;
    const loss=failed?ease(t,.57,.84):0;
    const fizz=pulse(t,.264,.36,.72,.92);
    const dryChalk=dry&&!salt;
    const height=salt?2.48:2.25;
    const pourX=-1.555+Math.sin(pour*1.57)*1.32, pourY=1.5+lift*(height-1.5), pourZ=-.13+lift*.16;
    source.position.set(pourX,pourY,pourZ);
    source.rotation.z=-1.68*pour;
    if(dryChalk){source.position.set(-1.555,1.5,-.13);source.rotation.z=0;}
    jugShade.visible=dryChalk||lift<.05;
    if(!salt){
      pestle.visible=dryChalk&&t>0&&t<.84;
      const mill=pulse(t,.045,.24,.59,.84);
      pestle.position.set(.27*Math.cos(34*t),4.5*(1-mill)+mill*(.55+.28*Math.abs(Math.sin(31*t))),.25*Math.sin(34*t));
      pestle.rotation.z=.29*Math.cos(34*t);
    }
    const start=salt?.298:.256;
    const filling=ease(t,start,.59);
    const level=(dry?0:filling)*(salt?.142:1.024)*(1-loss)*(1-recovery)*(ok&&salt?1-ease(t,.55,.88):1);
    const top=liquidLevel+level;
    liquid.visible=glint.visible=level>.005;
    liquid.scale.y=Math.max(.001,level);liquid.position.y=liquidLevel+level/2;glint.position.y=top;
    fluid.color.setHex(0x87d3d2).lerp(mud,loss);
    const impact=salt?1.62+.5*added:top+.06;
    jet.visible=flow>.001&&!dryChalk;
    jet.position.set(pourX,(pourY+impact)/2,pourZ);
    jet.scale.set(flow,Math.max(.01,pourY-impact),flow);
    seedSalt.visible=salt&&dry&&added>0&&recovery<1;
    if(seedSalt.visible)seedSalt.scale.setScalar(added*(1-recovery));
    if(salt){
      sediment.visible=added>.009&&recovery<1;
      sediment.scale.setScalar(Math.max(.001,added*(1-recovery)));
      sediment.position.y=1.566+sediment.scale.y*.266;
    }
    const turnOver=(failed?1:saved?.49:0)*pulse(t,.45,.63,.75,.94);
    const leakingFilter=salt&&dry;
    vessel.rotation.x=.34*turnOver;vessel.position.y=.34*turnOver;
    scatter.visible=failed&&t>.535&&t<.917;
    if(scatter.visible){
      // Granules fan out as they clear the lip, then fall onto the table.
      scatter.material.color.setHex(dry?0xe3bd86:0x79958a);
      const fromY=leakingFilter?2.24:salt?.4:1.75;
      for(let i=0;i<arcs.length;i++){
        const a=arcs[i],u=Math.min(1,Math.max(0,(t-a.start)/.179));
        pose.position.set(.04+a.x*(.23+1.44*u),fromY*(1-u*u)+.27*u*(1-u),.62+.62*u+a.z*.54);
        pose.scale.setScalar((.045+.055*(a.x+.5))*Math.sin(Math.PI*u)**.35);
        pose.updateMatrix();scatter.setMatrixAt(i,pose.matrix);
      }
      scatter.instanceMatrix.needsUpdate=true;
    }
    spill.visible=loss>.008;spill.scale.setScalar(loss);
    if(!salt){
      mainChips.rotation.x=vessel.rotation.x;
      mainChips.position.y=liquidLevel+vessel.position.y;
    }
    for(const {obj,h,lag} of chips){
      const amount=salt?(ok?ease(t,.56+lag,.877+lag):0):ok?1-ease(t,.29+lag,.775+lag):1-loss;
      obj.visible=amount>.003;
      obj.scale.setScalar(Math.max(.001,amount));
      obj.position.y=h*amount+(!salt&&!ok&&dry?.09*Math.sin(42*t+h*11)*fizz:0);
    }
    const strength=salt?(dry?0:pulse(t,.29,.35,.54,.675)):ok?fizz:dry?.33*pulse(t,.265,.36,.54,.61):0;
    drops.visible=strength>.003;
    if(drops.visible){
      for(let i=0;i<seeds.length;i++){
        const seed=seeds[i],p=(t*(salt?12:4.8+seed.y*3)+seed.z)%1;
        const a=seed.x*tau+2*p,r=Math.sqrt(seed.y)*.667;
        const s=strength*(salt?.064:.027+seed.x*.044)*Math.sin(Math.PI*p)**.4;
        if(salt){
          pose.position.set(.04,1.063-(1.063-top)*p*p,.03);
          pose.scale.set(s,1.5*s,s);
        }else{
          pose.position.set(.04+r*Math.cos(a),.48+p*(top+.98+seed.x*.39),r*Math.sin(a));
          pose.scale.setScalar(s);
        }
        pose.updateMatrix();drops.setMatrixAt(i,pose.matrix);
      }
      drops.instanceMatrix.needsUpdate=true;
    }
    const phase=(5*t)%1;
    ripple.visible=level>.01&&strength>.15&&phase<.93;
    ripple.scale.setScalar(.2+phase*1.63);
    ripple.position.y=top+.014;
    // Slow, grazing reflections across polished surfaces while awaiting input.
    shine.opacity=.72+.1*Math.sin(time*1.65);
    const flash=idle?Math.max(0,Math.sin(time*1.8))**9:ok?pulse(t,.85,.94,.96,1):0;
    spark.visible=flash>.005;
    spark.position.set(ok&&salt?.33:1.87,ok&&salt?.89:.84,.37);
    spark.scale.setScalar(flash);
  }
  update(0,'idle',null,0);
  return update;
}
