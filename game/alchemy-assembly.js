import * as T from 'three';
import {rng} from './art/atelier.js';
import './alchemy-assembly.css';

const names = {stand:'Clamp stand',flask:'Round-bottom flask',condenser:'Condenser','separating-funnel':'Separating funnel',receiver:'Receiving flask'};
const sets = {reaction:['stand','flask','condenser'], separation:['stand','separating-funnel','receiver']};
let studio, releaseTimer, unavailable=false;

function glassMaterial(tint, bodyOpacity) {
  // Window bars reflected around the curve give colourless glass a silhouette
  // without sampling the scene or redrawing the village for refraction.
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.FrontSide,
    uniforms:{tint:{value:new T.Color(tint)},bodyOpacity:{value:bodyOpacity},fillHeight:{value:1000}},
    vertexShader:`varying float localY; varying vec3 nWorld; varying vec3 pWorld;
      void main(){ vec4 p=modelMatrix*vec4(position,1.); pWorld=p.xyz; localY=position.y;
        nWorld=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader:`varying float localY; uniform float fillHeight; uniform vec3 tint; uniform float bodyOpacity; varying vec3 nWorld; varying vec3 pWorld;
      void main(){ if(localY>fillHeight)discard; vec3 v=normalize(cameraPosition-pWorld);
        vec3 n=normalize(nWorld); float facing=abs(dot(n,v)); float rim=pow(1.-facing,2.);
        vec3 r=reflect(-v,n);
        float windowX=smoothstep(.02,.11,r.x+.67)*(1.-smoothstep(.35,.45,r.x+.67));
        float paneY=smoothstep(-.32,-.14,r.y)*(1.-smoothstep(.68,.82,r.y));
        float mullion=smoothstep(.012,.035,abs(r.x+.46))*smoothstep(.018,.046,abs(r.y-.16));
        float window=windowX*paneY*mullion*smoothstep(.01,.16,r.z);
        float strip=1.-smoothstep(.008,.052,abs(r.x-.5));
        strip*=smoothstep(-.48,-.15,r.y)*smoothstep(.12,.35,r.z);
        vec3 color=mix(tint,vec3(.16,.32,.30),rim*.6);
        color=mix(color,vec3(1.,.97,.84),max(window*.92,strip*.8));
        gl_FragColor=vec4(color,clamp(bodyOpacity+.42*rim+.56*window+.48*strip,0.,.94));
        #include <colorspace_fragment>
      }`
  });
}

export function makeStudio() {
  const canvas=document.createElement('canvas'), options={antialias:true,alpha:true,powerPreference:'low-power'};
  const context=canvas.getContext('webgl2',options);
  if(!context)return null;
  const renderer=new T.WebGLRenderer({canvas,context,...options});
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.03;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(28,1,.05,40);
  const tools={}, thumbs={}, materials=new Set(), geometries=new Set(), textures=new Set();
  const track=m=>(materials.add(m),m);
  const matte=(color,roughness=.72,metalness=0)=>track(new T.MeshStandardMaterial({color,roughness,metalness}));
  const glass=track(glassMaterial(0xc5d9d0,.085)), liquid=track(glassMaterial(0xadc7bd,.45));
  const wet=track(glassMaterial(0xc4e0d9,.56)), frost=matte(0xb0c3ac,.48);
  const iron=matte(0x415752,.48,.34),edge=matte(0x79847a,.35,.49),brass=matte(0xcfac70,.35,.50);
  const dark=matte(0x474c40),cork=matte(0x987147),clay=matte(0xb17e54),linen=matte(0xe2cfaa);
  const timber=matte(0xa47950),green=matte(0x627265),stone=matte(0xb8c8b8);
  function mesh(group,geo,mat,x=0,y=0,z=0){
    geometries.add(geo);const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=!mat.transparent;o.receiveShadow=!mat.transparent;group.add(o);return o;
  }
  const unit=new T.BoxGeometry();
  function box(p,x,y,z,w,h,d,m) { const o=mesh(p,unit,m,x,y,z);o.scale.set(w,h,d);return o; }
  function turned(p,points,m,x=0,y=0,z=0,n=36){
    return mesh(p,new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),n),m,x,y,z);
  }
  function vessel(p,profile){
    const last=profile.at(-1);const bore=profile.slice().reverse().map(([r,h])=>[Math.max(.001,r-.014),h+(h<last[1]-.045?.015:0)]);
    return turned(p,[...profile,...bore],glass);
  }
  function rod(p,a,b,r,m,r2=r,n=12) {
    const start=new T.Vector3(...a),end=new T.Vector3(...b),v=end.clone().sub(start);
    const o=mesh(p,new T.CylinderGeometry(r2,r,v.length(),n),m);
    o.position.copy(start).lerp(end,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;
  }
  function loop(p,x,y,z,r,thickness,m,arc=Math.PI*2,begin=0){
    const coords=Array.from({length:33},(_,i)=>new T.Vector3(x+r*Math.sin(begin+arc*i/32),y,z+r*Math.cos(begin+arc*i/32)));
    return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(coords),32,thickness,6,false),m);
  }
  function round(p,x,y,z,rx,ry,rz,m) {
    const o=mesh(p,new T.SphereGeometry(1,20,12),m,x,y,z);o.scale.set(rx,ry,rz);return o;
  }
  // A clipped inner wall and a moving circular meniscus follow the vessel's
  // profile. Only a height uniform and two transforms change as liquid moves.
  function fillVessel(profile) {
    const group=new T.Group(),surface=track(glassMaterial(0xb2cbc3,.42));
    const inner=profile.map(([r,y])=>[Math.max(.001,r-.024),y+.014]);
    turned(group,inner,surface);
    const cap=mesh(group,new T.CircleGeometry(1,36),liquid);cap.rotation.x=-Math.PI/2;
    const lip=loop(group,0,0,0,1,.010,wet);
    function level(height){
      const i=inner.findIndex(([,y])=>y>=height);
      group.visible=i>0;
      if(i<=0)return;
      const [r,y]=inner[i-1],[nextR,nextY]=inner[i];
      const radius=r+(nextR-r)*(height-y)/(nextY-y);
      surface.uniforms.fillHeight.value=height;
      cap.position.y=height;cap.scale.setScalar(radius);
      lip.position.y=height+.002;lip.scale.set(radius,.62,radius);
    }
    return {group,level};
  }
  const flaskProfile=[[.01,.03],[.12,.046],[.245,.098],[.375,.205],[.443,.325],[.464,.452],[.447,.58],[.397,.694],[.295,.795],[.20,.858],[.116,.918],[.105,.965],[.105,1.177],[.13,1.19],[.133,1.218],[.118,1.233]];
  const receiverProfile=[[.014,.018],[.305,.018],[.348,.048],[.344,.089],[.286,.238],[.187,.429],[.113,.54],[.102,.598],[.106,.743],[.13,.761],[.131,.784],[.115,.798]];
  const pearProfile=[[.034,0],[.048,.069],[.08,.136],[.15,.225],[.235,.357],[.318,.515],[.356,.663],[.337,.781],[.276,.884],[.181,.958],[.105,1.011],[.099,1.118],[.13,1.136],[.132,1.164],[.111,1.174]];
  function buildPart(id){
    const g=new T.Group();
    if(id==='stand'){
      // Chamfered cast-iron shoe, a turned foot and a flat spot for the vessel.
      const outline=new T.Shape();outline.moveTo(-.91,-.30);outline.lineTo(-.81,-.43);outline.lineTo(.42,-.43);outline.lineTo(.55,-.28);outline.lineTo(.55,.27);outline.lineTo(.43,.39);outline.lineTo(-.81,.39);outline.lineTo(-.91,.28);outline.closePath();
      const foot=mesh(g,new T.ExtrudeGeometry(outline,{depth:.065,bevelEnabled:true,bevelSize:.026,bevelThickness:.018,bevelSegments:2}),iron,0,.10,0);
      foot.rotation.x=-Math.PI/2;
      for(const x of [-.71,.34]) for(const z of [-.25,.25]){
        round(g,x,.045,z,.08,.044,.08,dark);
        turned(g,[[.037,0],[.035,.004],[.027,.009]],edge,x,.182,z);
        box(g,x,.191,z,.035,.003,.004,dark).rotation.y=.3;
      }
      turned(g,[[.135,0],[.134,.045],[.096,.062],[.079,.12],[.055,.15]],brass,-.66,.17,0);
      rod(g,[-.66,.22,0],[-.66,2.92,0],.041,edge);
      turned(g,[[.04,0],[.052,.02],[.048,.045],[.03,.057]],brass,-.66,2.91,0);
    } else if(id==='flask') {
      vessel(g,flaskProfile);loop(g,0,1.208,0,.126,.014,wet);
    } else if(id==='receiver'){
      vessel(g,receiverProfile);loop(g,0,.773,0,.127,.013,wet);
      for(let i=0;i<3;i++) {
        const h=.165+i*.06,rad=.344-(h-.089)*.44;
        loop(g,0,h,0,rad+.002,.008,linen,i===1?.32:.58,-.04);
      }
    } else if(id==='condenser'){
      // A straight-through inner tube remains open inside the sealed cooling jacket.
      vessel(g,[[.078,0],[.102,.14],[.09,.19],[.084,.23],[.083,1.29],[.093,1.36],[.099,1.47],[.118,1.486],[.119,1.51],[.104,1.525]]);
      const jacket=[[.09,.202],[.132,.226],[.182,.265],[.196,.302],[.196,1.192],[.186,1.239],[.151,1.269],[.092,1.29]];
      turned(g,jacket,glass);loop(g,0,.295,0,.194,.013,wet);loop(g,0,1.204,0,.193,.012,wet);
      loop(g,0,1.499,0,.114,.014,wet);
      for(const [h,side] of [[.37,1],[1.13,-1]]){
        const stalk=rod(g,[side*.168,h,0],[side*.384,h+.095,0],.046,glass,.039,20);
        for(const k of [.75,.91]){const L=.216*k;
          const lip=loop(g,side*(.168+L),h+.095*k,0,.044,.008,wet);
          // Rotate this rim around its own centre into the side-arm plane.
          lip.geometry.translate(-side*(.168+L),-(h+.095*k),0);
          lip.position.set(side*(.168+L),h+.095*k,0);lip.quaternion.copy(stalk.quaternion);
        }
      }
    } else {
      vessel(g,pearProfile);loop(g,0,1.148,0,.128,.014,wet);
      const stopper=new T.Group();g.add(stopper);stopper.name='funnel-stopper';stopper.position.y=1.082;
      turned(stopper,[[.066,0],[.078,.10],[.106,.131],[.083,.165],[.088,.194],[.082,.211]],frost);
      round(stopper,0,.208,0,.108,.082,.075,wet);
      rod(g,[0,-.44,0],[0,-.045,0],.024,glass,.044,24);rod(g,[0,-.07,0],[0,.015,0],.053,wet,.062,24);
      rod(g,[-.113,-.061,0],[.13,-.061,0],.06,frost,.051,20);
      rod(g,[.13,-.061,0],[.177,-.061,0],.046,brass);
      const valve=box(g,.173,-.061,0,.047,.182,.051,iron);valve.name='stopcock';valve.rotation.x=.49;
    }
    return g;
  }
  for(const id of Object.keys(names)) tools[id]=buildPart(id);
  function clamp(parent,h,r) {
    const p=new T.Group();parent.add(p);
    rod(p,[-.67,h,-.014],[-r-.04,h,-.014],.031,brass);
    rod(p,[-.66,h-.065,0],[-.66,h+.065,0],.073,iron);
    rod(p,[-.65,h,.051],[-.65,h,.13],.025,brass);round(p,-.65,h,.145,.068,.03,.026,dark);
    for(const side of [-1,1]){
      const pts=[[-r-.078,h,-.012],[-r*.78,h,side*r*.75],[-r*.10,h,side*(r+.025)],[r*.34,h,side*r*.95]];
      const line=pts.map(v=>new T.Vector3(...v));
      mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(line),10,.022,6,false),brass);
      round(p,r*.28,h,side*(r+.018),.057,.032,.028,iron);
    }
    return p;
  }
  function lighting(s,shadowed=false){
    s.add(new T.HemisphereLight(0xfff5df,0x737f70,1.18));
    const sun=new T.DirectionalLight(0xffedc8,2.42);sun.position.set(-4,6,3);s.add(sun);
    if(shadowed){
      sun.castShadow=true;sun.shadow.mapSize.set(512,512);sun.shadow.bias=-.0006;sun.shadow.normalBias=.012;
      Object.assign(sun.shadow.camera,{left:-3.5,right:3.5,top:3.6,bottom:-2.6,near:.1,far:16});
    }
    const sky=new T.DirectionalLight(0xa7d5d8,1.05);sky.position.set(3,3,-2);s.add(sky);
  }
  function wood(){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=192;
    const c=canvas.getContext('2d'),r=rng(4371);
    c.fillStyle='#bc936a';c.fillRect(0,0,512,192);
    for(let y=0;y<192;y+=48){
      c.fillStyle=['#af815c','#c39a73','#bd8e62','#b78962'][y/48];c.fillRect(0,y,512,48);
      c.fillStyle='#876244';c.fillRect(0,y+47,512,1);
      for(let i=0;i<55;i++){
        const yy=y+2+r()*45,x=r()*525-40,len=16+r()*159;
        c.beginPath();c.moveTo(x,yy);c.bezierCurveTo(x+len*.3,yy-1.8,x+len*.65,yy+1.8,x+len,yy);
        c.strokeStyle=r()>.5?'#76553738':'#f9d19e62';c.lineWidth=.4+r()*.65;c.stroke();
      }
    }
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(1.55,1.3);textures.add(tex);return tex;
  }
  function shadow(p,x,z,w,d,alpha){
    const c=document.createElement('canvas');c.width=c.height=64;
    const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(32,32,0,32,32,30);
    grad.addColorStop(0,'rgba(39,45,34,1)');grad.addColorStop(.5,'rgba(48,46,34,.5)');grad.addColorStop(1,'rgba(48,46,34,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;textures.add(tex);
    const plane=mesh(p,new T.PlaneGeometry(w,d),track(new T.MeshBasicMaterial({map:tex,transparent:true,opacity:alpha,depthWrite:false})),x,.011,z);
    plane.rotation.x=-Math.PI/2;
  }
  function backdrop(){
    const g=new T.Group();scene.add(g);scene.background=new T.Color(0xc7c8b2);
    box(g,0,-.10,0,17,.18,6.1,track(new T.MeshStandardMaterial({roughness:.8,map:wood()})));
    // Keep the village visible through an open reveal, as at Mara’s blending bench.
    // The houses and cypresses keep their parallax when the player turns the rig.
    const frame=matte(0x657b6b),glasslight=matte(0xaeb8a2),wx=-2.93;
    const left=wx-1.34,right=wx+1.34;
    box(g,(left-9)/2,3,-2.09,left+9,8,.30,stone);
    box(g,(right+9)/2,3,-2.09,9-right,8,.30,stone);
    box(g,wx,.46,-2.09,2.68,1.76,.30,stone);
    box(g,wx,5.64,-2.09,2.68,3.5,.30,stone);
    const plaster=document.createElement('canvas');plaster.width=plaster.height=144;
    const c=plaster.getContext('2d'),random=rng(189);
    c.fillStyle='#ffffff';c.fillRect(0,0,144,144);
    for(let i=0;i<2100;i++){c.fillStyle=i%2?'#586b5d08':'#b0ad820c';c.fillRect(random()*144,random()*144,1+random()*2,1+random()*1.5);}
    const grain=new T.CanvasTexture(plaster);grain.colorSpace=T.SRGBColorSpace;grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(3,2);textures.add(grain);stone.map=grain;
    const sky=track(new T.MeshBasicMaterial({color:0xdbe9df})),hill=matte(0x93ac97),cypress=matte(0x718d77),terracotta=matte(0xb47b58),facade=matte(0xe2cda8);
    box(g,-4.3,2,-8.7,13,9,.1,sky);
    round(g,-5,1.10,-7.9,5.3,.85,.66,hill);
    for(const [x,y,w,h] of [[-5.8,1.5,1.30,1.16],[-4.45,1.42,1.15,1.37],[-3.21,1.30,.9,1.06]]){
      box(g,x,y,-6.25,w,h,.85,facade);
      const roof=mesh(g,new T.ConeGeometry(1,.53,4),terracotta,x,y+h*.5+.20,-6.25);
      roof.rotation.y=Math.PI/4;roof.scale.set(w*.83,1,.79);
      box(g,x+w*.23,y+h*.5+.28,-6.25,.11,.48,.12,facade);
      for(const offset of [-.24,.24])box(g,x+w*offset,y+.08,-5.81,.105,.21,.032,frame);
    }
    for(const [x,y,h] of [[-5.25,2.0,.86],[-5.47,1.81,.67],[-3.48,1.69,.75]])round(g,x,y,-5.61,.14,h,.13,cypress);
    for(const x of [wx-1.34,wx,wx+1.34]) {
      box(g,x,2.61,-1.82,.073,2.59,.14,frame);
      box(g,x+.034,2.61,-1.74,.018,2.48,.024,glasslight);
    }
    for(const y of [1.34,2.66,3.89])box(g,wx,y,-1.82,2.78,.07,.14,frame);
    box(g,wx,1.28,-1.77,2.9,.113,.31,timber);
    // Low painted wainscot and the slender cabinet jamb leave a quiet field behind the apparatus.
    box(g,0,.48,-1.91,14,1.03,.1,green);box(g,0,1.021,-1.84,14,.069,.11,frame);
    for(let i=-5;i<=5;i++)box(g,i*.79,.49,-1.84,.036,.99,.045,frame);
    box(g,2.98,1.09,-1.885,2.04,2.18,.20,green);
    box(g,2.98,2.19,-1.817,2.10,.064,.26,timber);
    for(const x of [2.32,2.98,3.64])for(const y of [.35,.87,1.39,1.91]){
      box(g,x,y,-1.759,.622,.46,.092,frame);
      box(g,x,y+.021,-1.706,.155,.051,.016,brass);
      box(g,x,y+.023,-1.694,.113,.029,.008,linen);
      round(g,x,y-.047,-1.689,.027,.026,.027,timber);
    }
    // A small set of reserve bottles gives the bench scale.
    for(const [x,s,m] of [[1.47,.70,green],[1.84,.62,clay],[-1.82,.54,clay]]){
      const bottle=new T.Group();bottle.position.set(x,.018,-1.42);bottle.scale.setScalar(s);g.add(bottle);
      turned(bottle,[[.035,0],[.18,.017],[.186,.044],[.186,.53],[.167,.57],[.09,.62],[.088,.72],[.10,.73],[.10,.755]],m);
      turned(bottle,[[.085,0],[.09,.09]],cork,0,.74,0);
      box(bottle,0,.31,.179,.19,.12,.012,linen);box(bottle,0,.328,.187,.11,.008,.004,iron);
    }
    shadow(g,-.04,.01,2.2,1.34,.54);shadow(g,1.43,-1.4,1.7,.77,.40);
    // A cork nest supports a round vessel before its neck has been clamped.
    turned(g,[[.24,0],[.256,.038],[.223,.07],[.178,.082],[.15,.04]],cork,0,.011,0);
    // A folded worksheet and ruled wooden measuring stick lie on the bench.
    const note=new T.Group();note.position.set(1.02,.02,.41);note.rotation.y=-.23;g.add(note);
    box(note,0,0,0,.67,.012,.52,linen);
    for(let i=0;i<4;i++)box(note,-.04,.009,-.12+i*.057,.44-(i%3)*.062,.003,.006,green);
    const rule=new T.Group();rule.position.set(-1.15,.021,.48);rule.rotation.y=-.45;g.add(rule);
    box(rule,0,0,0,.90,.031,.094,timber);
    for(let i=0;i<=16;i++)box(rule,-.39+i*.047,.018,.015,.008,.003,i%4===0?.055:.032,dark);
  }
  lighting(scene,true);backdrop();
  // Coolant lines plug into the jacket arms and continue to the bench fittings.
  const hoseRig=new T.Group(),hoseMat=matte(0x547c74,.44),grommet=matte(0x81745a,.55,.25);
  for(const [x,y,z] of [[1.13,.13,-.61],[-1.27,.13,-.85]]){
    turned(scene,[[.091,0],[.088,.106],[.057,.142]],grommet,x,.012,z);
    loop(scene,x,y,z,.06,.016,brass);
  }
  const paths=[
    [[.36,1.806,0],[.49,1.84,-.01],[.64,1.56,-.07],[.70,.68,-.22],[.90,.34,-.49],[1.13,.15,-.61]],
    [[-.36,2.575,0],[-.58,2.62,-.05],[-.85,2.43,-.22],[-1.01,1.70,-.43],[-1.08,.70,-.64],[-1.27,.15,-.85]]
  ];
  for(const line of paths)mesh(hoseRig,new T.TubeGeometry(new T.CatmullRomCurve3(line.map(v=>new T.Vector3(...v))),35,.029,8,false),hoseMat);

  const rig=new T.Group();scene.add(rig);
  const clampParts={reaction:new T.Group(),separation:new T.Group()};
  clamp(clampParts.reaction,1.275,.113);
  const jacketClamp=clamp(clampParts.reaction,2.15,.194);
  clamp(clampParts.separation,2.55,.112);
  const reserveProfile=[[.01,.018],[.23,.018],[.25,.046],[.261,.42],[.28,.448],[.277,.466],[.265,.469]];
  const receiverRail=new T.Group();
  // Side landings meet the iron foot at the same height so both receivers
  // remain supported as the filled beaker is moved clear of the tap.
  for(const [x,w] of [[-1.17,.52],[.9,.71]]){
    box(receiverRail,x,.081,0,w,.148,.56,timber);
    box(receiverRail,x,.163,0,w,.018,.56,cork);
  }
  const reserve=new T.Group();vessel(reserve,reserveProfile);loop(reserve,0,.448,0,.275,.012,wet);
  for(const h of [.12,.21,.30])loop(reserve,0,h,0,.251+(h-.1)*.027,.006,frost,.48,.12);
  const fills={flask:fillVessel(flaskProfile),receiver:fillVessel(receiverProfile),
    funnel:fillVessel(pearProfile),reserve:fillVessel(reserveProfile)};
  reserve.add(fills.reserve.group);
  const interfaceRing=loop(new T.Group(),0,0,0,1,.014,wet);
  function funnelRadius(height){
    const i=pearProfile.findIndex(([,y])=>y>=height);
    if(i<=0)return .01;
    const [r,y]=pearProfile[i-1],[r2,y2]=pearProfile[i];
    return Math.max(.012,r+(r2-r)*(height-y)/(y2-y)-.024);
  }
  const drops=new T.Group();
  for(let i=0;i<5;i++)round(drops,0,0,0,.032,.052,.032,wet);
  let moving=null, slots=[];
  function setup(parts,process,running) {
    rig.clear();slots=[];moving=null;renderer.shadowMap.needsUpdate=true;
    const mounted=new Set(parts),sep=process==='separation';
    const stopper=tools['separating-funnel'].getObjectByName('funnel-stopper');
    stopper.position.set(0,1.082,0);stopper.rotation.z=0;
    tools['separating-funnel'].getObjectByName('stopcock').rotation.x=.49;
    const show=(o,x=0,y=0,z=0)=>{o.position.set(x,y,z);o.rotation.set(0,0,0);o.scale.setScalar(1);rig.add(o);return o;};
    if(mounted.has('stand'))show(tools.stand);
    const own=sets[sep?'separation':'reaction'];
    for(const id of parts.filter(id=>id!=='stand'&&tools[id])){
      const required=own.includes(id),supported=mounted.has('stand');
      if(required&&id==='flask'){
        show(tools[id],0,supported?.17:.055);
      } else if(required&&id==='receiver')show(tools[id],0,supported?.175:.014);
      else if(required&&id==='condenser'&&supported&&mounted.has('flask'))show(tools[id],0,1.35);
      else if(required&&id==='separating-funnel'&&supported)show(tools[id],0,1.49);
      else {
        // An unattached long glass piece rests on the bench until it has support.
        const o=show(tools[id]);o.rotation.z=-Math.PI*.473;
        const bounds=new T.Box3().setFromObject(o),index=slots.length;
        o.position.set(1.05-(bounds.max.x+bounds.min.x)/2,.017-bounds.min.y,.08-index*.30);slots.push(id);
      }
    }
    if(!sep&&mounted.has('stand')&&mounted.has('condenser')&&mounted.has('flask'))show(hoseRig);
    if(mounted.has('stand')){
      const clamps=clampParts[sep?'separation':'reaction'];
      if(sep&&mounted.has('separating-funnel'))show(clamps);
      if(!sep&&mounted.has('flask')){
        show(clamps);
        jacketClamp.visible=mounted.has('condenser');
      }
    }
    if(running){
      if(sep&&mounted.has('receiver')&&mounted.has('separating-funnel')){
        show(fills.funnel.group,0,1.49);show(fills.receiver.group,0,.175);show(receiverRail);show(reserve);
        show(interfaceRing);
        // Unstopper the top while the lower layer drains. The plug rests on the bench.
        stopper.position.set(.70,-1.402,.04);stopper.rotation.z=-Math.PI/2;
        show(drops);moving={sep:true};
      }else if(!sep&&mounted.has('flask')&&mounted.has('condenser')){
        show(fills.flask.group,0,.17);fills.flask.level(.46);show(drops);moving={sep:false};
      }
    }
  }
  function tick(t) {
    if(!moving)return;
    const p=Math.min(1,t/3.8),sep=moving.sep;
    const clamp01=n=>Math.max(0,Math.min(1,n));
    const lower=clamp01(p/.37), swap=clamp01((p-.37)/.22),upper=clamp01((p-.59)/.39);
    const valve=sep?((lower>0&&lower<1)||(upper>0&&upper<1)):p<1;
    drops.visible=valve;
    for(const [i,drop] of drops.children.entries()){
      const phase=(t*(sep?1.9:.82)+i/5)%1;
      drop.position.set(sep?0:Math.sin(i*2.2)*.045,sep?1.04-(lower<1?.76:.44)*phase:2.61-1.56*phase,0);
      drop.scale.set(sep?.022:.014,sep?.039:.029,sep?.022:.014);
    }
    if(sep){
      // The dense aqueous fraction goes to the retained-fraction beaker.
      // Close the tap, exchange receivers, then collect the ester-rich assay.
      const ease=swap*swap*(3-2*swap);
      const head=1-lower*.26-upper*.74;
      const neck=tools['separating-funnel'];
      neck.getObjectByName('stopcock').rotation.x=.49+Math.PI/2*(valve?1:0);
      reserve.position.set(-.88*ease,.185,.12*Math.sin(Math.PI*ease));
      const flask=tools.receiver;
      flask.position.set(.85*(1-ease),.175,-.21*(1-ease));
      fills.receiver.group.position.copy(flask.position);
      fills.funnel.level(.019+head*.70);fills.reserve.level(.031+.279*lower);
      fills.receiver.level(.022+.24*upper);
      const boundary=.455*(1-lower);
      interfaceRing.visible=boundary>.04;
      interfaceRing.position.y=1.49+boundary;
      const r=funnelRadius(boundary);interfaceRing.scale.set(r,.65,r);
    }

  }
  function miniature(id){
    if(thumbs[id])return thumbs[id];
    const small=new T.Scene();lighting(small);const o=tools[id].clone(true);
    o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.setScalar(1);small.add(o);
    const bounds=new T.Box3().setFromObject(o),c=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
    const h=Math.max(size.y,size.x*.71)*.58;
    const cam=new T.OrthographicCamera(-h*1.38,h*1.38,h,-h,.01,16);
    cam.position.copy(c).add(new T.Vector3(.63,.33,4));cam.lookAt(c);
    renderer.setSize(96,70,false);renderer.setClearColor(0xf5eddb,1);renderer.render(small,cam);
    return thumbs[id]=renderer.domElement.toDataURL('image/png');
  }
  function draw(width,height,azimuth,pitch){
    if(renderer.domElement.width!==width||renderer.domElement.height!==height)renderer.setSize(width,height,false);
    const aspect=width/height,dist=Math.max(6.9,5.65/aspect),look=new T.Vector3(-.14,1.45,0);
    camera.aspect=aspect;camera.updateProjectionMatrix();
    camera.position.set(look.x+Math.sin(azimuth)*dist*Math.cos(pitch),look.y+Math.sin(pitch)*dist,Math.cos(azimuth)*dist*Math.cos(pitch));
    camera.lookAt(look);renderer.render(scene,camera);
  }
  function dispose(){
    scene.traverse(o=>{if(o.isLight&&o.shadow)o.shadow.dispose();});
    for(const x of geometries)x.dispose();for(const x of materials)x.dispose();for(const x of textures)x.dispose();
    renderer.dispose();renderer.forceContextLoss();
  }
  return {canvas:renderer.domElement,scene,renderer,setup,tick,draw,miniature,dispose,angle:.14,pitch:.14};
}

export function mountAssembly(stage,{parts=[],stock={},process='esterification',running=false,sample=false,onFit}={}) {
  if(!stage || unavailable || typeof WebGL2RenderingContext==='undefined')return ()=>{};
  clearTimeout(releaseTimer);
  try{studio??=makeStudio();}catch{return ()=>{};}
  if(!studio){unavailable=true;return ()=>{};}
  const view=studio,ctrl=new AbortController(),opts={signal:ctrl.signal};
  const panel=document.createElement('div');panel.className='assembly-scene';
  const viewport=document.createElement('div');viewport.className='assembly-viewport';viewport.tabIndex=0;
  viewport.setAttribute('role','group');viewport.setAttribute('aria-label','Three-dimensional apparatus. Drag to turn, or use the arrow keys.');
  const tray=document.createElement('div');tray.className='assembly-tray';tray.setAttribute('aria-label','Glassware tray');
  panel.append(viewport);stage.prepend(panel);stage.classList.add('has-assembly-scene');
  const canvas=view.canvas;viewport.append(canvas);canvas.setAttribute('aria-hidden','true');
  const processId=typeof process==='string'?process:process.id;
  const offered=Object.keys(names).filter(id=>stock[id]>0&&!parts.includes(id));
  const spec=sets[processId==='separation'?'separation':'reaction'];
  offered.sort((a,b)=>Number(spec.includes(b))-Number(spec.includes(a)));
  if(offered.length&&onFit&&!running){
    panel.append(tray);
    for(const id of offered){
      const b=document.createElement('button');b.className='assembly-piece';b.type='button';b.dataset.fit=id;
      b.setAttribute('aria-label','Fit '+names[id]);b.title='Fit '+names[id];
      const img=document.createElement('img');img.src=view.miniature(id);img.alt='';img.draggable=false;
      const name=document.createElement('span');name.textContent=names[id];b.append(img,name);tray.append(b);
    }
  }
  view.setup(parts,processId,Boolean(running||sample));
  let drag=null,disposed=false,frame=0,width=0,height=0,held=null,swallowClick=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const age=Number.isFinite(running?.startedAt)?Math.max(0,Date.now()-running.startedAt):0;
  const start=performance.now()-age,elapsed=()=>Math.max(0,(performance.now()-start)/1000);
  const draw=()=>{
    frame=0;if(disposed||!width||!height)return;
    view.tick(running?(reduced?4.5:elapsed()):sample?4:0);
    view.draw(width,height,view.angle,view.pitch);
    if(running&&!reduced&&elapsed()<3.9)frame=requestAnimationFrame(draw);
  };
  const queue=()=>{if(!frame&&!disposed)frame=requestAnimationFrame(draw);};
  const size=()=>{
    const rect=viewport.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,1.5);
    width=Math.max(1,Math.round(rect.width*ratio));height=Math.max(1,Math.round(rect.height*ratio));queue();
  };
  const observer=new ResizeObserver(size);observer.observe(viewport);size();
  const bound=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  viewport.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle:view.angle,pitch:view.pitch};
    viewport.setPointerCapture(e.pointerId);viewport.classList.add('turning');
  },opts);
  viewport.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    view.angle=bound(drag.angle-(e.clientX-drag.x)*.006,-.6,.62);
    view.pitch=bound(drag.pitch+(e.clientY-drag.y)*.004,.04,.33);queue();
  },opts);
  const finishTurn=()=>{drag=null;viewport.classList.remove('turning');};
  viewport.addEventListener('pointerup',finishTurn,opts);viewport.addEventListener('pointercancel',finishTurn,opts);
  viewport.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    if(e.key==='Home'){view.angle=.14;view.pitch=.14;}
    else if(e.key==='ArrowLeft'||e.key==='ArrowRight')view.angle=bound(view.angle+(e.key==='ArrowLeft'?-.11:.11),-.6,.62);
    else view.pitch=bound(view.pitch+(e.key==='ArrowUp'?.055:-.055),.04,.33);
    queue();
  },opts);
  tray.addEventListener('click',e=>{
    const b=e.target.closest('[data-fit]');if(!b)return;
    if(swallowClick){swallowClick=false;return;}
    onFit(b.dataset.fit);
  },opts);
  tray.addEventListener('pointerdown',e=>{
    const b=e.target.closest('[data-fit]');if(!b||e.button!==0)return;
    swallowClick=false;held={id:e.pointerId,b,x:e.clientX,y:e.clientY,dragged:false};
    b.setPointerCapture(e.pointerId);
  },opts);
  tray.addEventListener('pointermove',e=>{
    if(!held||held.id!==e.pointerId)return;
    const dx=e.clientX-held.x,dy=e.clientY-held.y;
    if(Math.hypot(dx,dy)>7)held.dragged=true;
    if(held.dragged){
      held.b.style.transform='translate('+dx+'px,'+dy+'px)';held.b.classList.add('lifting');
      const r=viewport.getBoundingClientRect();
      viewport.classList.toggle('accepting',e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom);
    }
  },opts);
  function drop(e){
    if(!held||held.id!==e.pointerId)return;
    const {b,dragged}=held;held=null;b.style.transform='';b.classList.remove('lifting');viewport.classList.remove('accepting');
    if(!dragged)return;
    swallowClick=true;const r=viewport.getBoundingClientRect();
    if(e.type==='pointerup'&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)onFit(b.dataset.fit);
  }
  tray.addEventListener('pointerup',drop,opts);tray.addEventListener('pointercancel',drop,opts);
  function cleanup(){
    if(disposed)return;disposed=true;observer.disconnect();ctrl.abort();cancelAnimationFrame(frame);
    panel.remove();stage.classList.remove('has-assembly-scene');
    releaseTimer=setTimeout(()=>{if(studio===view){view.dispose();studio=null;}},8000);
  }
  canvas.addEventListener('webglcontextlost',()=>{unavailable=true;cleanup();},opts);
  return cleanup;
}
