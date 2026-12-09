// Source of the baked 2,048 px village ground illustration. Run paintGround() in a browser to regenerate.
import {rng} from './atelier.js';
import {HOUSES,TREES} from '../../shared/terrain.js';
import {ROADS} from './street-plan.js';
const sizes=[1.42,1.24,1.08,.89,1.0,1.31,.91,.90,1.43,.99];
const bound=38, textureSize=2048, scale=textureSize/(bound*2);
function coord(v){return (v+bound)*scale;}
function colorRamp(rand,base,range){const jitter=(rand()-.5)*range;return 'rgb('+base.map(v=>Math.round(v+jitter)).join(',')+')';}
export function paintGround(){
  const can=document.createElement('canvas');can.width=can.height=textureSize;
  const ctx=can.getContext('2d'),random=rng(27012);
  ctx.fillStyle='#818e6c';ctx.fillRect(0,0,can.width,can.height);
  for(const [n,sz,opacity] of [[720,75,.10],[4000,18,.13],[16000,4,.14]]){
    ctx.globalAlpha=opacity;
    for(let i=0;i<n;i++){
      ctx.fillStyle=random()<.42?'#4e7164':random()<.6?'#93a174':'#b7a278';let x=random()*textureSize,y=random()*textureSize,s=sz*(.22+random());
      ctx.beginPath();ctx.ellipse(x,y,s*1.5,s*.7,random()*3.2,0,7);ctx.fill();
    }
  }
  ctx.globalAlpha=1;
  // A worn jointed square interrupts the winding mixed-gravel streets.
  ctx.fillStyle='#a4967a';ctx.beginPath();ctx.ellipse(coord(.7),coord(.5),scale*4.3,scale*3.5,-.35,0,7);ctx.fill();
  const drawRoad=(pts,width,col)=>{
    ctx.beginPath();ctx.moveTo(coord(pts[0][0]),coord(pts[0][1]));
    for(let j=1;j<pts.length;j++)ctx.lineTo(coord(pts[j][0]),coord(pts[j][1]));
    ctx.strokeStyle=col;ctx.lineWidth=width*scale;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();
  };
  ROADS.forEach((p,i)=>drawRoad(p,sizes[i]*2.55,'#a7a07d'));
  ROADS.forEach((p,i)=>drawRoad(p,sizes[i]*2.28,'#b5a383'));
  ROADS.forEach((p,i)=>drawRoad(p,sizes[i]*2.0,'#bba98b'));
  function roadDist(x,z){
    if(((x-.7)/4.05)**2+((z-.5)/3.25)**2<1) return 0;
    let best=6;
    for(let i=0;i<ROADS.length;i++)for(let j=1;j<ROADS[i].length;j++){
      const [ax,az]=ROADS[i][j-1],[bx,bz]=ROADS[i][j],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
      best=Math.min(best,Math.hypot(x-ax-dx*t,z-az-dz*t)/sizes[i]);
    }return best;
  }
  for(let i=0;i<ROADS.length;i++)for(let j=1;j<ROADS[i].length;j++){
    const a=ROADS[i][j-1],b=ROADS[i][j],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    for(let k=0;k<len*11;k++){
      const t=random(),d=(random()<.5?-1:1)*(1.03+random()*.35)*sizes[i],x=a[0]+dx*t-dz/len*d,z=a[1]+dz*t+dx/len*d;
      ctx.fillStyle=random()<.58?'rgba(121,137,99,.39)':'rgba(165,158,119,.53)';
      ctx.beginPath();ctx.ellipse(coord(x),coord(z),2+random()*6,1.7+random()*4,random()*3,0,7);ctx.fill();
    }
  }
  // Registered voussoir-like stones, with incomplete courses at road margins and exposed silt.
  for(let j=0;j<235;j++)for(let i=0;i<185;i++){
    const x=(i+j%2*.52)*.388-35.6+(random()-.5)*.085,z=j*.29-34+(random()-.5)*.081;
    const dist=roadDist(x,z);if(dist>.98+random()*.24 || random()<(dist>.8?.47:.115))continue;
    const cx=coord(x),cz=coord(z),w=(.28+random()*.15)*scale,h=(.16+random()*.12)*scale;
    const pts=[[-.50,-.25],[-.35,-.53],[.29,-.48],[.50,-.18],[.46,.29],[.25,.51],[-.35,.46],[-.50,.19]].map(([a,b])=>[cx+a*w,cz+b*h]);
    ctx.fillStyle=colorRamp(random,[160,149,130],25);ctx.beginPath();pts.forEach(([a,b],k)=>k?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.fill();
    ctx.fillStyle=colorRamp(random,random()<.3?[174,162,140]:[192,180,155],26);ctx.beginPath();pts.forEach(([a,b],k)=>k?ctx.lineTo(a,b-1.3):ctx.moveTo(a,b-1.3));ctx.closePath();ctx.fill();
    ctx.strokeStyle='rgba(242,223,188,.35)';ctx.lineWidth=.84;ctx.beginPath();ctx.moveTo(pts[0][0]+.5,pts[0][1]-1);ctx.lineTo(pts[1][0],pts[1][1]-1);ctx.lineTo(pts[2][0],pts[2][1]-1);ctx.stroke();
  }
  // Dry-stipple brushwork, leaves and short grass catch light at close range.
  for(let i=0;i<112000;i++){
    const x=random()*textureSize,y=random()*textureSize;
    ctx.fillStyle=random()<.52?'rgba(79,83,61,.16)':'rgba(240,218,169,.23)';
    ctx.fillRect(x,y,.55+random()*3.4,.5+random()*1.6);
  }
  for(const [x,z,s] of TREES){
    for(let j=0;j<70;j++){const a=random()*Math.PI*2, r=(.4+random()*2.6)*s;
      ctx.fillStyle=random()<.6?'rgba(131,108,62,.35)':'rgba(183,157,84,.45)';ctx.fillRect(coord(x+Math.cos(a)*r),coord(z+Math.sin(a)*r),2.6,1.5);}
  }
  for(const h of HOUSES){
    ctx.save();ctx.translate(coord(h.x),coord(h.z));ctx.rotate(-h.r);
    ctx.shadowColor='rgba(70,58,46,.45)';ctx.shadowBlur=8;ctx.fillStyle='#85775e';ctx.fillRect(-h.w*scale/2,-h.d*scale/2,h.w*scale,h.d*scale);ctx.restore();
  }
  return can;
}
