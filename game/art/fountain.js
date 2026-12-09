import * as T from 'three';

export const fountainCenter = {x:1.1,z:-1.57};
const basinY = .54, bowlY = 1.326;
const spokes = [0, Math.PI/2, Math.PI, Math.PI*1.5];
export const fountainStreams = spokes.flatMap((angle,index)=>[
  {angle,phase:index*.27,radius:.023,upper:false},
  {angle:angle+.48,phase:index*.19,radius:.014,upper:true}
]);
export const fountainImpacts = fountainStreams.map(stream=>{
  const radius=stream.upper?.325:.70;
  return {x:fountainCenter.x+Math.cos(stream.angle)*radius,y:stream.upper?bowlY:basinY,
    z:fountainCenter.z+Math.sin(stream.angle)*radius,upper:stream.upper,phase:stream.phase};
});

export function streamPoint(stream,t,point){
  const distance = stream.upper ? .073+.252*t : .39+.31*t;
  const height = stream.upper ? 1.57+.49*t-.734*t*t : 1.28+.21*t-.95*t*t;
  return point.set(fountainCenter.x+Math.cos(stream.angle)*distance,height,
    fountainCenter.z+Math.sin(stream.angle)*distance);
}

function basinSurface(radius,height,upper,time,cached){
  const geometry = new T.CircleGeometry(radius,64);
  geometry.rotateX(-Math.PI/2);
  const material = new T.ShaderMaterial({
    uniforms:{time,upper:{value:upper?1:0}},
    defines:cached?{DEPTH_PLATE:1}:{},
    vertexShader:`
      varying vec2 local;
      void main(){
        local=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 local;
      uniform float time;
      uniform int upper;
      void main(){
        vec2 p=local;
        float r=length(p);
        float bend=sin(p.y*10.+time*.84)*.52+sin(p.x*8.-time*.61)*.24;
        float crest=sin(p.x*13.+p.y*17.+bend+time*1.5);
        float swell=sin(p.y*8.-p.x*7.+time*.85);
        float shimmer=smoothstep(.85,1.,crest)*smoothstep(.24,.91,sin(p.y*15.-p.x*16.-time*.9));
        float stoneReflection=smoothstep(.56,.96,r)*(.46+.54*sin(atan(p.y,p.x)*2.-.45));
        float depth=clamp(.44+.20*swell+.14*crest+.12*stoneReflection,0.,1.);
        vec3 water=mix(vec3(.028,.22,.21),vec3(.14,.41,.38),depth);
        if(upper==1)water+=vec3(.016,.035,.026);
        water=mix(water,vec3(.73,.88,.78),.38*shimmer+.19*stoneReflection);
        gl_FragColor=vec4(water,1.);
        #ifdef DEPTH_PLATE
          // A nearest-neighbour depth texel covers part of the sloping
          // projection of the water plane. Keep the live surface in front.
          gl_FragDepth=gl_FragCoord.z-.00029;
        #endif
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const surface=new T.Mesh(geometry,material);
  surface.position.set(fountainCenter.x,height,fountainCenter.z);
  return surface;
}

class FountainCurve extends T.Curve {
  constructor(stream){super();this.stream=stream;}
  getPoint(t,point=new T.Vector3()){return streamPoint(this.stream,t,point);}
}

export function makeFountainWater({cached=false}={}){
  const group=new T.Group(),time={value:0};
  group.add(basinSurface(.932,basinY,false,time,cached),basinSurface(.39,bowlY,true,time,cached));
  fountainStreams.forEach((stream,index)=>{
    const jet=new T.Mesh(new T.TubeGeometry(new FountainCurve(stream),24,stream.radius,6),new T.ShaderMaterial({
      uniforms:{time,phase:{value:stream.phase}},
      vertexShader:`
        varying vec2 along;
        varying vec3 across;
        void main(){
          along=uv;across=normalize(normalMatrix*normal);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform float time;
        uniform float phase;
        varying vec2 along;
        varying vec3 across;
        void main(){
          float bead=.5+.5*sin(along.x*43.-time*13.+phase*7.+sin(along.x*12.)*.4);
          vec3 light=normalize(vec3(-.56,.48,.73));
          float highlight=pow(max(0.,dot(normalize(across),light)),3.);
          vec3 water=mix(vec3(.16,.40,.39),vec3(.77,.94,.87),
            clamp(highlight*.78+bead*.33,0.,1.));
          gl_FragColor=vec4(water,.83+highlight*.13);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,transparent:true,depthWrite:false
    }));
    jet.renderOrder=3+index*.01;
    group.add(jet);
  });

  const circles=[],spray=[];
  const ring=new T.RingGeometry(.89,1,24);ring.rotateX(-Math.PI/2);
  const bead=new T.SphereGeometry(.012,5,4);
  for(const impact of fountainImpacts){
    for(let i=0;i<2;i++){
      const ripple=new T.Mesh(ring,new T.MeshBasicMaterial({color:0xc7eddb,transparent:true,depthWrite:false,toneMapped:false}));
      ripple.position.set(impact.x,impact.y+.006+i*.001,impact.z);
      ripple.renderOrder=2;
      group.add(ripple);
      circles.push({ripple,impact,phase:i*.5});
    }
    for(let i=0;i<3;i++){
      const drop=new T.Mesh(bead,new T.MeshBasicMaterial({color:0xe1f3e8,transparent:true,depthWrite:false,toneMapped:false}));
      drop.renderOrder=4;
      group.add(drop);
      spray.push({drop,impact,phase:i/3,angle:i*2.4});
    }
  }
  return {group,update(seconds){
    time.value=seconds;
    for(const {ripple,impact,phase} of circles){
      const t=(seconds*(impact.upper?1.05:.81)+impact.phase+phase)%1;
      const size=.021+t*(impact.upper?.052:.155);
      ripple.scale.setScalar(size);
      ripple.material.opacity=.52*(1-t)*Math.min(1,t*10);
    }
    for(const {drop,impact,phase,angle} of spray){
      const t=(seconds*(impact.upper?1.60:1.32)+impact.phase+phase)%1;
      const r=t*(impact.upper?.045:.1),rise=4*t*(1-t)*(impact.upper?.045:.097);
      drop.position.set(impact.x+Math.cos(angle)*r,impact.y+.008+rise,impact.z+Math.sin(angle)*r);
      drop.material.opacity=.78*(1-t);
    }
  }};
}
