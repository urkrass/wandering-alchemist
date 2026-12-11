import * as T from 'three';

const tau=Math.PI*2;
const impactCount=12,trianglesPerImpact=144;
const lifetime={staff:380,blade:350,maul:520,splash:355};
const markerLife=590,markerWidth=1.16,markerHeight=.66,markerLimit=4;
const markerColors={2:'#fff5df',3:'#ffe3ab',4:'#edbf86'};
const ink=css=>({css,rgb:new T.Color(css)});
const ivory=ink('#ffedb3'),straw=ink('#db9343'),wood=ink('#a36236');
const mint=ink('#b6efda'),copper=ink('#e7a279'),cream=ink('#fff5dc');
const dust=ink('#d4ae7a'),sand=ink('#eed3a1'),clay=ink('#8b6548');

function markerPicture(count){
  const canvas=document.createElement('canvas');canvas.width=112;canvas.height=64;
  const pen=canvas.getContext('2d');
  pen.font='bold 48px Georgia, serif';pen.textAlign='center';pen.textBaseline='middle';
  pen.lineJoin='round';pen.lineWidth=7;pen.strokeStyle='#15383c';pen.fillStyle=markerColors[count];
  const sign='×'+count;
  pen.strokeText(sign,56,34);pen.fillText(sign,56,34);
  return canvas;
}

export function createHitEffects(world,parent,particles){
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const right=new T.Vector3(),up=new T.Vector3(),front=new T.Vector3(),anchor=new T.Vector3();
  const points=Array.from({length:4},()=>new T.Vector3());
  const vertexCount=impactCount*trianglesPerImpact*3;
  const position=new T.BufferAttribute(new Float32Array(vertexCount*3),3).setUsage(T.DynamicDrawUsage);
  const tint=new T.BufferAttribute(new Float32Array(vertexCount*4),4).setUsage(T.DynamicDrawUsage);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',position);geometry.setAttribute('color',tint);
  const layer=new T.Group();layer.name='sparring-impact-view';parent.add(layer);
  const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true,toneMapped:false});
  const mesh=new T.Mesh(geometry,material);
  mesh.renderOrder=7;mesh.frustumCulled=false;mesh.visible=false;layer.add(mesh);
  const paints=[],markers=[];
  const pictures=new Map(),markedTargets=new Set();
  const contacts=particles?new Map():null;
  let vertices=0,visibleMarkers=0;

  function pictureFor(count){
    if(!pictures.has(count)){
      const canvas=markerPicture(count);
      const texture=world.compatibility?null:new T.CanvasTexture(canvas);
      if(texture)texture.colorSpace=T.SRGBColorSpace;
      pictures.set(count,{canvas,texture});
    }
    return pictures.get(count);
  }
  function updateMarkers(events,now,fighter){
    visibleMarkers=0;markedTargets.clear();
    for(let i=events.length-1;i>=0&&visibleMarkers<markerLimit;i--){
      const event=events[i],age=now-event.at,count=event.combo;
      if(age>=markerLife)break;
      if(age<0||(fighter&&event.fighter!==fighter)||!Number.isInteger(count)||count<2||count>4||markedTargets.has(event.target))continue;
      markedTargets.add(event.target);
      const picture=pictureFor(count);
      let marker=markers[visibleMarkers];
      if(!marker){
        marker={};markers.push(marker);
        if(picture.texture){
          marker.sprite=new T.Sprite(new T.SpriteMaterial({map:picture.texture,transparent:true,depthWrite:false,toneMapped:false}));
          marker.sprite.name='sparring-combo-marker';marker.sprite.renderOrder=8;layer.add(marker.sprite);
        }
      }
      const ageRatio=age/markerLife;
      const rise=reduce.matches?0:.47*(1-(1-ageRatio)**2);
      marker.canvas=picture.canvas;marker.x=event.x;marker.z=event.z;
      marker.y=world.groundAt(event.x,event.z)+2.48+rise;
      marker.opacity=1-Math.max(0,(ageRatio-.58)/.42);
      if(marker.sprite){
        marker.sprite.material.map=picture.texture;marker.sprite.material.opacity=marker.opacity;
        marker.sprite.position.set(marker.x,marker.y,marker.z);
        marker.sprite.scale.set(markerWidth,markerHeight,1);marker.sprite.visible=true;
      }
      visibleMarkers++;
    }
    for(let i=visibleMarkers;i<markers.length;i++)if(markers[i].sprite)markers[i].sprite.visible=false;
  }

  function at(x,y,z,depth=0){anchor.set(x,y,z).addScaledVector(front,depth);}
  function point(index,x,y){
    return points[index].copy(anchor).addScaledVector(right,x).addScaledVector(up,y);
  }
  function triangle(a,b,c,color,opacity){
    if(opacity<.012||vertices>=vertexCount)return;
    if(world.compatibility)paints[vertices/3]=color.css;
    const {r,g,b:blue}=color.rgb;
    position.setXYZ(vertices,a.x,a.y,a.z);tint.setXYZW(vertices++,r,g,blue,opacity);
    position.setXYZ(vertices,b.x,b.y,b.z);tint.setXYZW(vertices++,r,g,blue,opacity);
    position.setXYZ(vertices,c.x,c.y,c.z);tint.setXYZW(vertices++,r,g,blue,opacity);
  }
  function splinter(x,y,angle,length,width,color,opacity){
    const dx=Math.cos(angle),dy=Math.sin(angle),px=-dy*width,py=dx*width;
    const a=point(0,x,y),b=point(1,x+dx*length*.34+px,y+dy*length*.34+py);
    const c=point(2,x+dx*length,y+dy*length),d=point(3,x+dx*length*.34-px,y+dy*length*.34-py);
    triangle(a,b,c,color,opacity);triangle(a,c,d,color,opacity);
  }
  function puff(radius,angle,color,opacity){
    const center=point(0,0,0);
    for(let i=0;i<6;i++){
      const a=angle+i*tau/6,b=a+tau/6;
      triangle(center,point(1,radius*Math.cos(a),.66*radius*Math.sin(a)),
        point(2,radius*Math.cos(b),.66*radius*Math.sin(b)),color,opacity);
    }
  }
  function sweep(x,y,angle,span,bend,width,color,opacity){
    const dx=Math.cos(angle),dy=Math.sin(angle);
    function edge(index,t,side){
      const length=(t-.5)*span,offset=Math.sin(t*Math.PI)*(bend+width*side);
      return point(index,x+dx*length-dy*offset,y+dy*length+dx*offset);
    }
    for(let i=0;i<6;i++){
      const t=i/6,next=(i+1)/6;
      const a=edge(0,t,-1),b=edge(1,t,1),c=edge(2,next,1),d=edge(3,next,-1);
      triangle(a,b,c,color,opacity);triangle(a,c,d,color,opacity);
    }
  }
  function staff(t,travel,finisher,turn,burst){
    const fade=(1-t)**1.6,reach=finisher?1.23:1;
    sweep(.17*turn*travel,.04,-.08*turn,.87*reach*(1+.26*travel),.12*turn,.046,ivory,fade*.84);
    if(burst)return;
    for(let i=0;i<7;i++){
      const angle=(i%2?Math.PI:0)+.38+(i-3)*.37;
      const gap=(.12+(i%3)*.11+travel*(.23+(i%4)*.15))*reach;
      const x=Math.cos(angle)*gap*turn,y=Math.sin(angle)*gap-.21*travel*travel;
      splinter(x,y,turn>0?angle:Math.PI-angle,(.10+(i%3)*.075)*reach,.034,i%3===0?ivory:i%3===1?straw:wood,fade);
    }
  }
  function blade(t,travel,step,turn,burst){
    const fade=(1-t)**1.8,angle=(step===0?-.79:step===1?.85:.15)*turn;
    const span=(step===2?1.49:1.20)*(1+.20*travel);
    sweep(.09*turn*travel,.045,angle,span,.14*turn,.068,mint,fade*.96);
    sweep(.09*turn*travel,.071,angle,span*.90,.13*turn,.026,cream,fade*.94);
    if(burst)return;
    sweep(-.068*turn,-.155,angle,span*.68,.087*turn,.025,copper,fade*.92);
    for(let i=0;i<5;i++){
      const a=angle+Math.PI*.54+i*.69,gap=.23+travel*(.29+(i%3)*.15);
      splinter(Math.cos(a)*gap,Math.sin(a)*gap,a,.10+(i%2)*.12,.018,i%2?mint:cream,fade*.95);
    }
  }
  function maul(event,ground,t,travel,splash){
    const fade=(1-t)**1.3,finisher=event.step===2,scale=(splash?.66:finisher?1.2:1);
    for(let i=0;i<(splash?4:8);i++){
      const angle=event.facing+i*tau/8+(i%2)*.23;
      const gap=(.13+travel*(.63+.08*(i%3)))*scale;
      at(event.x+Math.sin(angle)*gap,ground+.16+(.11+(i%3)*.045)*travel,event.z+Math.cos(angle)*gap,.05);
      const size=(.17+.074*(i%3)+.22*travel)*scale;
      puff(size,angle,dust,fade*.32);puff(size*.67,angle,sand,fade*.22);
    }
    at(event.x,ground+(splash?.39:.56),event.z,.59);
    for(let i=0;i<(splash?3:7);i++){
      const angle=.19+i*.89,gap=(.13+(i%3)*.071+(.42+(i%2)*.13)*travel)*scale;
      splinter(Math.cos(angle)*gap,Math.sin(angle)*gap+.17*travel-.32*travel**2,angle+.23*travel,
        (.19+(i%3)*.095)*scale,.06*scale,i%3===0?clay:i%3===1?ivory:straw,fade);
    }
    if(!splash&&t<.50){
      const core=(finisher?.46:.34)*(1+.35*travel),sharp=1-t/.50;
      for(let i=0;i<5;i++)splinter(0,0,i*tau/5+.20,core,.072,sand,sharp*.92);
    }
  }

  function playContact(event,ground,age){
    if(!contacts)return false;
    const {at,weapon,step,fighter,target,x,z,facing,kind}=event;
    const key=fighter+':'+at+':'+target;
    if(!contacts.has(key)){
      const heavy=weapon==='maul';
      const advance=heavy?.21:.63;
      const height=heavy?.16:.79;
      const scale=kind==='splash'?.63:step===3?1.15:1;
      const played=age<=225&&particles.play(weapon,x+front.x*advance,ground+height,z+front.z*advance,{facing,scale});
      contacts.set(key,{at,played});
    }
    return contacts.get(key).played;
  }

  return {update(state,now,fighter){
    vertices=0;
    if(contacts?.size)for(const [key,{at}] of contacts)if(now-at>=520)contacts.delete(key);
    for(let i=(state.impacts?.length??0)-1,visible=0;i>=0&&visible<impactCount;i--){
      const event=state.impacts[i],splash=event.kind==='splash';
      const age=now-event.at,duration=lifetime[splash?'splash':event.weapon];
      if(!duration||age<0||age>=duration)continue;
      if(!visible){
        right.setFromMatrixColumn(world.camera.matrixWorld,0).normalize();
        up.setFromMatrixColumn(world.camera.matrixWorld,1).normalize();
        front.crossVectors(right,up);
      }
      visible++;
      const t=age/duration,travel=reduce.matches?.23:1-(1-t)**2;
      const ground=world.groundAt(event.x,event.z);
      const turn=(Math.sin(event.facing)*right.x+Math.cos(event.facing)*right.z>=0?1:-1);
      const burst=playContact(event,ground,age);
      if(event.weapon==='maul'){if(!burst)maul(event,ground,t,travel,splash);continue;}
      at(event.x,ground+.79,event.z,.63);
      if(event.weapon==='staff')staff(t,travel,event.step===2,event.step===1?-turn:turn,burst);
      else blade(t,travel,event.step,turn,burst);
    }
    mesh.visible=!world.compatibility&&vertices>0;
    if(mesh.visible){
      geometry.setDrawRange(0,vertices);
      position.clearUpdateRanges();position.addUpdateRange(0,vertices*3);position.needsUpdate=true;
      tint.clearUpdateRanges();tint.addUpdateRange(0,vertices*4);tint.needsUpdate=true;
    }
    updateMarkers(state.impacts??[],now,fighter);
  },draw(ctx,screen,ppm){
    const xyz=position.array,rgba=tint.array;
    for(let i=0;i<vertices;i+=3){
      const j=i*3;
      const a=screen(xyz[j],xyz[j+1],xyz[j+2]);
      const b=screen(xyz[j+3],xyz[j+4],xyz[j+5]);
      const c=screen(xyz[j+6],xyz[j+7],xyz[j+8]);
      ctx.globalAlpha=rgba[i*4+3];ctx.fillStyle=paints[i/3];
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.fill();
    }
    const width=markerWidth*ppm,height=markerHeight*ppm;
    for(let i=0;i<visibleMarkers;i++){
      const marker=markers[i],point=screen(marker.x,marker.y,marker.z);
      ctx.globalAlpha=marker.opacity;ctx.drawImage(marker.canvas,point.x-width*.5,point.y-height*.5,width,height);
    }
    ctx.globalAlpha=1;
  },dispose(){
    for(const {texture} of pictures.values())texture?.dispose();
    for(const {sprite} of markers)sprite?.material.dispose();
    layer.removeFromParent();geometry.dispose();material.dispose();
  }};
}
