import * as T from 'three';
import {rng} from './art/atelier.js';
import './alchemy-assembly.css';

const names = {stand:'Clamp stand',flask:'Round-bottom flask',condenser:'Condenser','separating-funnel':'Separating funnel',receiver:'Receiving flask'};
const sets = {reaction:['stand','flask','condenser'], separation:['stand','separating-funnel','receiver']};
let studio, releaseTimer;

function glassMaterial(tint, bodyOpacity) {
  // Window bars reflected around the curve give colourless glass a silhouette
  // without sampling the scene or redrawing the village for refraction.
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.FrontSide,
    uniforms:{tint:{value:new T.Color(tint)},bodyOpacity:{value:bodyOpacity}},
    vertexShader:`varying vec3 nWorld; varying vec3 pWorld;
      void main(){ vec4 p=modelMatrix*vec4(position,1.); pWorld=p.xyz;
        nWorld=normalize(mat3(viewMatrix)*mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader:`uniform vec3 tint; uniform float bodyOpacity; varying vec3 nWorld; varying vec3 pWorld;
      void main(){ vec3 v=normalize((viewMatrix*vec4(cameraPosition-pWorld,0.)).xyz);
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

function makeStudio() {
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.03;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(28,1,.05,40);
  const tools={}, thumbs={}, materials=new Set(), geometries=new Set(), textures=new Set();
  const track=m=>(materials.add(m),m);
  const matte=(color,roughness=.72,metalness=0)=>track(new T.MeshStandardMaterial({color,roughness,metalness}));
  const glass=track(glassMaterial(0xb5d5cc,.14)), liquid=track(glassMaterial(0xadc7bd,.45));
  const wet=track(glassMaterial(0xc4e0d9,.56)), frost=matte(0xb0c3ac,.48);
  const iron=matte(0x415752,.48,.34),edge=matte(0x79847a,.35,.49),brass=matte(0xcfac70,.35,.50);
  const dark=matte(0x474c40),cork=matte(0x987147),clay=matte(0xb17e54),linen=matte(0xe2cfaa);
  const timber=matte(0xa47950),green=matte(0x627265),stone=matte(0xdbd6bd);
  function mesh(group,geo,mat,x=0,y=0,z=0){
    geometries.add(geo);const o=new T.Mesh(geo,mat);o.position.set(x,y,z);group.add(o);return o;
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
  function profileLiquid(group,profile,top,mat){
    const shape=profile.filter(([,h])=>h<top);
    const i=profile.findIndex(([,h])=>h>=top);
    if(i<1||!shape.length)return;
    const [r1,y1]=profile[i-1],[r2,y2]=profile[i],r=r1+(r2-r1)*(top-y1)/(y2-y1)-.026;
    turned(group,[...shape.map(([a,b])=>[Math.max(.002,a-.026),b+.019]),[r,top+.005],[r*.89,top-.009],[.001,top-.009]],mat);
    loop(group,0,top,0,r,.007,wet);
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
      for(const x of [-.71,.34]) for(const z of [-.25,.25])round(g,x,.045,z,.08,.044,.08,dark);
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
      turned(g,[[.066,0],[.078,.10],[.106,.131],[.083,.165],[.088,.194],[.082,.211]],frost,0,1.082,0);
      round(g,0,1.29,0,.108,.082,.075,wet);
      rod(g,[0,-.44,0],[0,-.045,0],.024,glass,.044,24);rod(g,[0,-.07,0],[0,.015,0],.053,wet,.062,24);
      rod(g,[-.113,-.061,0],[.13,-.061,0],.06,frost,.051,20);
      rod(g,[.13,-.061,0],[.177,-.061,0],.046,brass);
      box(g,.173,-.061,0,.047,.182,.051,iron).rotation.x=.49;
    }
    return g;
  }
  for(const id of Object.keys(names)) tools[id]=buildPart(id);
  function clamp(p,h,r) {
    rod(p,[-.67,h,-.014],[-r-.04,h,-.014],.031,brass);
    rod(p,[-.66,h-.065,0],[-.66,h+.065,0],.073,iron);
    rod(p,[-.65,h,.051],[-.65,h,.13],.025,brass);round(p,-.65,h,.145,.068,.03,.026,dark);
    for(const side of [-1,1]){
      const pts=[[-r-.078,h,-.012],[-r*.78,h,side*r*.75],[-r*.10,h,side*(r+.025)],[r*.34,h,side*r*.95]];
      const line=pts.map(v=>new T.Vector3(...v));
      mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(line),10,.022,6,false),brass);
      round(p,r*.28,h,side*(r+.018),.057,.032,.028,iron);
    }
  }
  function lighting(s){
    s.add(new T.HemisphereLight(0xfff3d7,0x7c8476,1.55));
    const sun=new T.DirectionalLight(0xffedc8,2.25);sun.position.set(-4,6,3);s.add(sun);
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
    box(g,0,-.10,.20,11,.18,4.4,track(new T.MeshStandardMaterial({roughness:.8,map:wood()})));
    box(g,0,2.4,-2.09,15,5,.22,stone);
    // A deep window reveal has an actual view past the glass, not a flat decal.
    const sky=matte(0xc3d5bf),hill=matte(0x98afa0),far=matte(0xb4bd9c),frame=matte(0x819181);
    box(g,-2.52,2.61,-1.94,2.74,2.50,.06,sky);
    for(const [x,y,size,m] of [[-3.2,1.51,.98,far],[-2.4,1.4,.70,hill],[-1.93,1.44,.80,far]]){
      round(g,x,y,-1.865,size,.52,.048,m);
    }
    for(const x of [-3.86,-2.54,-1.18])box(g,x,2.61,-1.79,.085,2.61,.13,frame);
    for(const y of [1.34,2.66,3.89])box(g,-2.53,y,-1.79,2.79,.083,.13,frame);
    box(g,-2.53,1.28,-1.77,2.9,.113,.31,timber);
    // Low painted wainscot and the slender cabinet jamb leave a quiet field behind the apparatus.
    box(g,0,.48,-1.91,14,1.03,.1,green);box(g,0,1.021,-1.84,14,.069,.11,frame);
    for(let i=-5;i<=5;i++)box(g,i*.79,.49,-1.84,.036,.99,.045,frame);
    for(const x of [2.15,2.76,3.37]) {
      box(g,x,1.82,-1.75,.586,.375,.21,frame);
      box(g,x,1.831,-1.637,.19,.063,.018,brass);
      box(g,x,1.835,-1.624,.142,.031,.009,linen);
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
  lighting(scene);backdrop();
  const rig=new T.Group();scene.add(rig);
  const clampParts={reaction:new T.Group(),separation:new T.Group()};
  clamp(clampParts.reaction,1.275,.113);clamp(clampParts.reaction,2.15,.194);
  clamp(clampParts.separation,2.55,.112);
  const fluidParts={flask:new T.Group(),receiver:new T.Group(),funnel:new T.Group()};
  profileLiquid(fluidParts.flask,flaskProfile,.46,liquid);
  profileLiquid(fluidParts.receiver,receiverProfile,.25,liquid);
  profileLiquid(fluidParts.funnel,pearProfile,.72,liquid);
  // A narrow meniscus separates the two transparent phases.
  loop(fluidParts.funnel,0,.48,0,.277,.008,wet);
  const drops=new T.Group();
  for(let i=0;i<5;i++)round(drops,0,0,0,.032,.052,.032,wet);
  let moving=null, slots=[];
  function setup(parts,process,running) {
    rig.clear();slots=[];moving=null;
    const mounted=new Set(parts),sep=process==='separation';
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
    if(mounted.has('stand')){
      const clamps=clampParts[sep?'separation':'reaction'];
      if(sep&&mounted.has('separating-funnel'))show(clamps);
      if(!sep&&mounted.has('flask')){
        show(clamps);
        // Each jaw assembly consists of seven mesh groups.
        for(let i=0;i<clamps.children.length;i++)clamps.children[i].visible=i<clamps.children.length/2||mounted.has('condenser');
      }
    }
    if(running){
      if(sep&&mounted.has('receiver')&&mounted.has('separating-funnel')){
        show(fluidParts.funnel,0,1.49);show(fluidParts.receiver,0,.175);
        show(drops);moving={sep:true};
      }else if(!sep&&mounted.has('flask')&&mounted.has('condenser')){
        show(fluidParts.flask,0,.17);show(drops);moving={sep:false};
      }
    }
  }
  function tick(t) {
    if(!moving)return;
    const p=Math.min(1,t/3.2),sep=moving.sep;
    drops.visible=t<3.15;
    for(const [i,drop] of drops.children.entries()){
      const phase=(t*(sep?1.6:.82)+i/5)%1;
      drop.position.set(sep?0:Math.sin(i*2.2)*.045,sep?1.04-.56*phase:2.61-1.56*phase,.0);
      drop.scale.set(sep?.022:.014,sep?.039:.029,sep?.022:.014);
    }
    if(sep) {
      // Keep the vessel's floor fixed. A rising meniscus catches the window light.
      fluidParts.receiver.scale.y=.56+.44*p;
      fluidParts.funnel.scale.y=1-.17*p;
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
    renderer.setSize(width,height,false);
    const aspect=width/height,dist=Math.max(6.9,5.65/aspect),look=new T.Vector3(-.14,1.45,0);
    camera.aspect=aspect;camera.updateProjectionMatrix();
    camera.position.set(look.x+Math.sin(azimuth)*dist*Math.cos(pitch),look.y+Math.sin(pitch)*dist,Math.cos(azimuth)*dist*Math.cos(pitch));
    camera.lookAt(look);renderer.render(scene,camera);
  }
  function dispose(){
    for(const x of geometries)x.dispose();for(const x of materials)x.dispose();for(const x of textures)x.dispose();
    renderer.dispose();renderer.forceContextLoss();
  }
  return {canvas:renderer.domElement,setup,tick,draw,miniature,dispose,angle:.14,pitch:.14};
}

export function mountAssembly(stage,{parts=[],stock={},process='esterification',running=false,onFit}={}) {
  if(!stage || typeof WebGL2RenderingContext==='undefined')return ()=>{};
  clearTimeout(releaseTimer);
  try{studio??=makeStudio();}catch{return ()=>{};}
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
  view.setup(parts,processId,running);
  let drag=null,disposed=false,frame=0,width=0,height=0,held=null,swallowClick=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const age=Number.isFinite(running?.startedAt)?Math.max(0,Date.now()-running.startedAt):0;
  const start=performance.now()-age,elapsed=()=>Math.max(0,(performance.now()-start)/1000);
  const draw=()=>{
    frame=0;if(disposed||!width||!height)return;
    view.tick(running?(reduced?4:elapsed()):0);
    view.draw(width,height,view.angle,view.pitch);
    if(running&&!reduced&&elapsed()<3.3)frame=requestAnimationFrame(draw);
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
      viewport.classList.toggle('accepting',viewport.contains(document.elementFromPoint(e.clientX,e.clientY))||
        (e.clientY<viewport.getBoundingClientRect().bottom&&e.clientY>viewport.getBoundingClientRect().top));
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
  return ()=>{
    if(disposed)return;disposed=true;observer.disconnect();ctrl.abort();cancelAnimationFrame(frame);
    panel.remove();stage.classList.remove('has-assembly-scene');
    releaseTimer=setTimeout(()=>{if(studio===view){view.dispose();studio=null;}},8000);
  };
}
