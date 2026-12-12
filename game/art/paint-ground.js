// The survey is in metres. A high-resolution colour map keeps the paving joints
// and planted margins aligned across the live mesh and both orthographic plates.
import {yard} from '../../shared/combat.js';
import {rng} from './atelier.js';
import {HOUSES,TREES} from '../../shared/terrain.js';
import {ROADS,radii,curb} from './street-plan.js';

const bound=38,resolution=2048,scale=resolution/(bound*2);
const tau=Math.PI*2;

function paving(context){
  const tile=document.createElement('canvas');
  tile.width=96;tile.height=64;
  const pen=tile.getContext('2d'),tones=['#e1ded0','#dcded1','#e4e2d5','#dfdfcf','#d8dcd0','#e4e0d0'];
  pen.fillStyle='#c0c6b9';pen.fillRect(0,0,96,64);
  for(let row=0;row<4;row++)for(let i=-1;i<4;i++){
    const x=i*32+(row%2)*16,y=row*16;
    pen.fillStyle=tones[(row*3+i+8)%tones.length];
    pen.beginPath();pen.roundRect(x+.55,y+.56,31,14.95,1.55);pen.fill();
    pen.fillStyle='#eeede0';pen.fillRect(x+2.3,y+.55,27.1,.65);
  }
  const pattern=context.createPattern(tile,'repeat');
  pattern.setTransform(new DOMMatrix().scale(1/scale));
  return pattern;
}

function streets(g){
  const stone=paving(g);
  function lanes(extra,ink){
    g.lineCap='round';g.lineJoin='round';g.strokeStyle=ink;
    ROADS.forEach((path,i)=>{
      g.beginPath();g.moveTo(...path[0]);
      for(const p of path.slice(1))g.lineTo(...p);
      g.lineWidth=radii[i]*2+extra;g.stroke();
    });
  }
  lanes(2*curb,'#71ab8c');lanes(.15,'#b7c2ae');lanes(.07,'#eff0df');lanes(0,stone);
}

function square(g){
  const x=1.1,z=-1.57;
  // The limestone rings encircle the fountain, with staggered radial joints.
  g.save();g.translate(x,z);g.scale(1,.94);
  g.fillStyle='#94aaa0';g.beginPath();g.arc(0,0,3.42,0,tau);g.fill();
  const radii=[3.35,3.11,2.45,1.85,1.48,1.17];
  const courses=['#c1cbbb','#e2e3d6','#daded2','#e5e5d8','#66999a','#e6e7d9'];
  for(let k=0;k<radii.length;k++){
    const outer=radii[k],inner=radii[k+1]||0;
    g.fillStyle=courses[k];g.beginPath();g.arc(0,0,outer,0,tau);g.fill();
    const n=k===0?40:24;
    g.strokeStyle=k===4?'#b5d1c2':'#b1bcb0';g.lineWidth=.027;
    for(let i=0;i<n;i++){
      const a=(i+(k%2)*.5)*tau/n,dx=Math.cos(a),dz=Math.sin(a);
      g.beginPath();g.moveTo(dx*inner,dz*inner);g.lineTo(dx*outer,dz*outer);g.stroke();
    }
  }
  g.restore();
}

// The yard sits at the gate. A worn circle of sand and a faded flower
// in chalk give it a place in the square even while the bell is silent.
function trainingCourt(g){
  const r=rng(53),radius=yard.radius;
  g.save();g.translate(yard.x,yard.z);
  g.beginPath();g.arc(0,0,radius,0,tau);g.clip();
  const sand=g.createRadialGradient(.24,-.15,.3,0,0,radius);
  sand.addColorStop(0,'#dfc698');sand.addColorStop(.78,'#d4bc8e');sand.addColorStop(1,'#bfaa83');
  g.fillStyle=sand;g.fillRect(-radius,-radius,2*radius,2*radius);
  for(let i=0;i<690;i++){
    const a=tau*r(),d=radius*Math.sqrt(r());
    g.fillStyle=i%3?'#8e73432a':'#ffffd457';
    g.beginPath();g.ellipse(d*Math.cos(a),d*Math.sin(a),.023+r()*.06,.025,a,0,tau);g.fill();
  }
  g.strokeStyle='#fff1c6cd';g.lineWidth=.055;
  for(const d of [.26,1.43,2.94]){
    g.beginPath();g.arc(0,0,d,0,tau);g.stroke();
  }
  g.fillStyle='#ffefd067';
  for(let i=0;i<8;i++){
    g.rotate(tau/8);
    g.beginPath();g.moveTo(0,.37);g.quadraticCurveTo(.52,.81,0,1.29);g.quadraticCurveTo(-.52,.81,0,.37);
    g.fill();g.stroke();
    g.beginPath();g.arc(0,2.94,.115,0,tau);g.fill();
  }
  g.restore();
}

export function paintGround(){
  const can=document.createElement('canvas');can.width=can.height=resolution;
  const g=can.getContext('2d'),r=rng(2759);
  g.setTransform(scale,0,0,scale,bound*scale,bound*scale);
  const field=g.createLinearGradient(-32,-14,29,25);
  field.addColorStop(0,'#87b498');field.addColorStop(.52,'#9cbf95');field.addColorStop(1,'#89b093');
  g.fillStyle=field;g.fillRect(-bound,-bound,2*bound,2*bound);
  // Low-contrast bands give the clipped lawns a mowing direction. Planting beds
  // are grouped along house foundations and beneath the canopies.
  g.save();g.rotate(-.39);
  g.fillStyle='rgba(213,235,202,.075)';
  for(let x=-60;x<60;x+=2.7)g.fillRect(x,-60,1.32,120);
  g.restore();
  for(const h of HOUSES){
    g.save();g.translate(h.x,h.z);g.rotate(-h.r);g.fillStyle='#82ac89';
    g.beginPath();g.roundRect(-h.w/2-.65,-h.d/2-.55,h.w+1.3,h.d+1.1,.65);g.fill();
    g.shadowColor='rgba(42,66,62,.32)';g.shadowBlur=10;g.fillStyle='#aebca9';g.beginPath();g.roundRect(-h.w/2-.21,-h.d/2-.24,h.w+.42,h.d+.48,.28);g.fill();g.restore();
  }
  for(const [x,z,s] of TREES){
    g.fillStyle='#82ab8d';g.beginPath();g.ellipse(x,z,1.38*s,1.24*s,r()*.6,0,tau);g.fill();
    g.fillStyle='#89b28e';g.beginPath();g.ellipse(x,z,.99*s,.83*s,r()*.5,0,tau);g.fill();
  }
  streets(g);square(g);trainingCourt(g);
  // Three lanes surround a little planted island at the south entrance.
  // The others hold simple stone thresholds. Both are low enough to walk over.
  const island=[[1.92,3.52],[3.64,5.19],[1.51,5.87]];
  g.fillStyle='#74977f';g.beginPath();g.moveTo(...island[0]);
  for(const p of island.slice(1))g.lineTo(...p);
  g.closePath();g.fill();
  g.fillStyle='#749b82';g.lineWidth=.07;g.strokeStyle='#aab6a0';g.stroke();
  for(const [x,z,len] of [[-1.75,1.08,.90],[5.04,2.81,1.05],[-11.56,4.82,1.07]]){
    g.save();g.translate(x,z);g.rotate(-.4);g.fillStyle='#d0d6c8';
    g.beginPath();g.roundRect(-len*.5,-.13,len,.26,.10);g.fill();g.restore();
  }
  return can;
}
