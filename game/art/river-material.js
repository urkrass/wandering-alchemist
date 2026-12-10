import * as T from 'three';

export const riverStyle=Object.freeze({
  flowSpeed:1.28,
  turbulence:1,
  foam:.94,
  glints:.72,
  caustics:.48,
  lift:.062,
  rippleScales:Object.freeze([1,1,1]),
  palette:Object.freeze({
    deep:0x23595d, current:0x3b7e77, shallow:0x83a58b, pool:0x2f685f,
    aerated:0x8cb4a5, foam:0xdce6cd, glint:0xc9dcc1
  })
});

const interpolants=`
  varying vec2 riverUv;
  varying vec4 riverHydraulics;
  varying vec4 riverRock;
  varying vec2 riverDownstream;
  varying float riverDistance;
`;

const clock=`
  uniform float uCurrent;
  uniform float uRiverSpeed;
  uniform float uRiverTurbulence;
`;

const functions=`
  float riverHash(vec2 p) {
    vec3 v=fract(vec3(p.xyx)*.1031+.017);
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }

  float riverNoise(vec2 p) {
    vec2 i=floor(p), f=fract(p);
    vec2 t=f*f*(3.-2.*f);
    return mix(
      mix(riverHash(i),riverHash(i+vec2(1.,0.)),t.x),
      mix(riverHash(i+vec2(0.,1.)),riverHash(i+vec2(1.,1.)),t.x),t.y);
  }

  // Offset each lane independently. The taper covers cell edges before the
  // next crest is born, so the phase break cannot show as a marching seam.
  float riverThreads(vec2 p,float thickness,float seed) {
    float lane=floor(p.y);
    vec2 track=p+vec2(riverHash(vec2(lane,seed))*.92,0.);
    vec2 cell=floor(track), spot=fract(track)-.5;
    float shape=riverHash(cell+vec2(seed,seed*.37));
    spot.y-=(shape-.5)*.34*spot.x + (shape-.5)*.21;
    float fore=abs(spot.x)/mix(.18,.49,riverHash(cell+8.13));
    float wake=1.-smoothstep(.38,1.,fore);
    float width=thickness*mix(.42,1.,shape)*mix(.5,1.,wake);
    float footprint=clamp(fwidth(p.y)*.58,.006,.29);
    float mark=1.-smoothstep(max(0.,width-footprint),width+footprint,abs(spot.y));
    return mark*wake*smoothstep(.36,.83,shape)*min(1.,width/max(footprint,.001));
  }

  float riverResolve(float phase) {
    return 1.-smoothstep(.75,2.75,fwidth(phase));
  }
`;

function surface(compact){
  return `
    float shallow=clamp(riverHydraulics.y,0.,1.);
    float turbulence=clamp(riverHydraulics.z*uRiverTurbulence,0.,1.);
    float shelter=clamp(max(riverHydraulics.w,riverRock.w),0.,1.);
    float pulse=uCurrent*uRiverSpeed;
    // riverDistance integrates 1/velocity from the source. Translating noise
    // here speeds it up in constrictions without finite-period texture resets.
    float downstream=mix(riverDistance,riverUv.x,.13)+pulse;
    float crossFlow=riverUv.y+riverRock.z;
    float tide=riverNoise(vec2(downstream*.22,riverUv.y*.68)*uRiverRipples.x+12.17);
    crossFlow+=.18*(tide-.5)+shelter*.10*sin(riverUv.x*2.7+pulse*.79);
    float winding=riverNoise(vec2(downstream*.49,crossFlow*1.58)+4.43);
    float strokes=crossFlow+.17*(winding-.5);
    vec2 drift=vec2(downstream,strokes);
    float ripplePhase=(drift.y*13.1+winding*4.3+tide*2.2)*uRiverRipples.y;
    float ripple=sin(ripplePhase)*riverResolve(ripplePhase)*(.35+.65*winding);
    float swellPhase=(downstream*1.62+strokes*4.38+tide*5.2)*uRiverRipples.y;
    float swell=sin(swellPhase)*riverResolve(swellPhase);
    ${compact?`
    float fine=0.;
    float stitch=riverThreads(drift*vec2(.82,3.49)+3.21,.24,11.4);
    float thread=stitch;
    float bankVariation=.61*winding+.39*tide;
    float caustic=(.5+.5*swell)*(.5+.5*ripple)*.36;
    `:`
    float swiftPhase=(downstream*7.45-strokes*28.8+winding*4.9)*uRiverRipples.z;
    float fine=sin(swiftPhase)*riverResolve(swiftPhase);
    float stitch=riverThreads(drift*vec2(1.25,4.82)+3.21,.25,11.4);
    float thread=riverThreads(drift*vec2(.64,3.15)+vec2(19.4,7.3),.24,3.2);
    float bankVariation=riverNoise(vec2(downstream*1.15,riverUv.y*1.15)+17.92);
    float causticPhase=(riverUv.x*8.38+riverUv.y*12.92+pulse*.67+tide*5.4);
    float caustic=(1.-smoothstep(.025,.27,abs(sin(causticPhase))))*riverResolve(causticPhase);
    `}
    float currentLane=smoothstep(.48,1.56,riverHydraulics.x)*(1.-shelter*.67);
    float driftFoam=thread*smoothstep(.27,.72,tide+.17*winding);
    float brokenWake=riverRock.y*stitch*(.32+.68*tide);
    // The bank band follows authored depth, not the outside of the mesh.
    float bankLane=smoothstep(.60,.90,shallow)*(1.-smoothstep(.955,1.,shallow));
    float strand=smoothstep(.47,.77,bankVariation);
    float bankFoam=bankLane*strand*(.2+.8*stitch);
    float cap=smoothstep(.08,.78,riverRock.x)*(.86+.14*swell)*(.89+.11*ripple);
    float rapidFoam=smoothstep(.24,.86,turbulence)*stitch*(.46+.54*winding);
    float foam=clamp(uRiverFoam*(driftFoam*(.031+.135*currentLane)+bankFoam*.34
      +cap*.82+brokenWake*.62+rapidFoam*.55),0.,.86);
    float waterBody=clamp(.11+.71*tide+.12*swell+.08*ripple,0.,1.);
    vec3 stream=mix(uRiverDeep,uRiverCurrent,waterBody);
    stream=mix(stream,uRiverPool,shelter*.46);
    float shoal=smoothstep(.17,1.,shallow);
    stream=mix(stream,uRiverShallow,shoal*(.73+tide*.24));
    float bedPrint=caustic*shoal*(1.-turbulence)*uRiverCaustics;
    stream=mix(stream,uRiverGlint,bedPrint*.18);
    stream=mix(stream,uRiverAerated,(turbulence*.12+riverRock.x*.23)*(.55+.45*tide));
    vec3 eyeRay=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
    vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
    float fringe=pow(1.-clamp(dot(eyeRay,up),0.,1.),3.);
    float reflections=clamp(smoothstep(.3,.94,ripple+.20*fine)
      *(driftFoam*.46+stitch*.54)*(.30+.70*currentLane)+fringe*.34,0.,1.);
    stream=mix(stream,uRiverGlint,reflections*uRiverGlints*.37);
    diffuseColor.rgb=mix(stream,uRiverFoamTint,foam)*(1.-riverRock.w*.13);
  `;
}

// In the baked software scene the dry plate supplies the world shadows and
// the river field approximates shelter. Skip normal and light evaluation on
// the live water in that mode while keeping the same depth-writing draw.
const plateSurface=`
  float shallow=riverHydraulics.y;
  float rough=clamp(riverHydraulics.z*uRiverTurbulence,0.,1.);
  float shelter=max(riverHydraulics.w,riverRock.w);
  float flow=mix(riverDistance,riverUv.x,.13)+uCurrent*uRiverSpeed;
  float crossFlow=riverUv.y+riverRock.z;
  float broad=.5+.5*sin((flow*.67+crossFlow*1.32)*uRiverRipples.x);
  float ease=.5+.5*sin(flow*.97-crossFlow*1.48+broad*1.73);
  float lane=(crossFlow*10.8+broad*2.4+ease*2.15)*uRiverRipples.y;
  float crest=smoothstep(.64,.98,sin(lane))*(1.-smoothstep(.77,2.7,fwidth(lane)));
  float pocket=.5+.5*sin(flow*3.67+crossFlow*4.24+ease*2.2);
  float span=smoothstep(.57,.91,pocket)*(.35+.65*ease);
  float strokes=crest*span;
  float bank=smoothstep(.60,.91,shallow)*(1.-smoothstep(.955,1.,shallow));
  float bow=smoothstep(.08,.78,riverRock.x)*(.87+.13*broad);
  float foam=uRiverFoam*(bow*.77+riverRock.y*span*.39+bank*strokes*.34+
    strokes*(.09+.33*rough*rough)*(1.-.55*shelter));
  vec3 body=mix(uRiverDeep,uRiverCurrent,.17+.62*broad+.13*ease);
  body=mix(body,uRiverPool,shelter*.43);
  float shoal=smoothstep(.17,1.,shallow);
  body=mix(body,uRiverShallow,shoal*(.75+.20*broad));
  body=mix(body,uRiverAerated,(rough*.12+riverRock.x*.23)*(.54+.46*broad));
  body=mix(body,uRiverGlint,strokes*(.095*uRiverGlints+shoal*.06*uRiverCaustics));
  diffuseColor.rgb=mix(body,uRiverFoamTint,min(.78,foam))*(1.23-riverRock.w*.18);
`;

export function createRiverMaterial({compact=false,plateLighting=false,profile=riverStyle}={}){
  const style={...riverStyle,...profile};
  const palette={...riverStyle.palette,...profile.palette};
  const material=plateLighting
    ? new T.MeshBasicMaterial({color:0xffffff})
    : new T.MeshStandardMaterial({color:0xffffff,roughness:.59,metalness:.024});
  material.name='River surface';
  material.uniforms={
    uCurrent:{value:0},
    uRiverSpeed:{value:style.flowSpeed},
    uRiverTurbulence:{value:style.turbulence},
    uRiverFoam:{value:style.foam},
    uRiverGlints:{value:style.glints},
    uRiverCaustics:{value:style.caustics},
    uRiverLift:{value:style.lift},
    uRiverRipples:{value:new T.Vector3(...style.rippleScales)},
    uRiverDeep:{value:new T.Color(palette.deep)},
    uRiverCurrent:{value:new T.Color(palette.current)},
    uRiverShallow:{value:new T.Color(palette.shallow)},
    uRiverPool:{value:new T.Color(palette.pool)},
    uRiverAerated:{value:new T.Color(palette.aerated)},
    uRiverFoamTint:{value:new T.Color(palette.foam)},
    uRiverGlint:{value:new T.Color(palette.glint)}
  };
  material.customProgramCacheKey=()=>plateLighting?'river-plate':compact?'river-compact':'river-full';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,material.uniforms);
    shader.vertexShader=interpolants+clock+`
      attribute vec4 riverFlow;
      attribute vec4 riverObstacle;
      attribute vec2 riverDirection;
      attribute float riverTravel;
      uniform float uRiverLift;
    `+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      riverUv=uv;
      riverHydraulics=riverFlow;
      riverRock=riverObstacle;
      riverDownstream=riverDirection;
      riverDistance=riverTravel;
      float inland=1.-smoothstep(.46,.95,riverFlow.y);
      float lifted=riverObstacle.x${compact||plateLighting?'':'+riverFlow.z*.33*uRiverTurbulence*sin(riverTravel*4.4+uv.y*3.6+uCurrent*uRiverSpeed*4.4)'};
      transformed.y+=uRiverLift*lifted*inland;
    `);
    shader.fragmentShader=interpolants+clock+`
      uniform float uRiverFoam;
      uniform float uRiverGlints;
      uniform float uRiverCaustics;
      uniform vec3 uRiverRipples;
      uniform vec3 uRiverDeep;
      uniform vec3 uRiverCurrent;
      uniform vec3 uRiverShallow;
      uniform vec3 uRiverPool;
      uniform vec3 uRiverAerated;
      uniform vec3 uRiverFoamTint;
      uniform vec3 uRiverGlint;
    `+(plateLighting?'':functions)+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+(plateLighting?plateSurface:surface(compact)));
    if(!plateLighting)shader.fragmentShader=shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.19*turbulence-.12*shelter+.23*foam,.33,.93);
      `)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec3 streamwise=normalize((viewMatrix*vec4(riverDownstream.x,0.,riverDownstream.y,0.)).xyz);
        vec3 crosswise=normalize(cross(normal,streamwise));
        float slope=(.040*swell+.018*fine+.034*riverRock.x)*(1.+turbulence*.43);
        float lateral=(.074*ripple+.036*fine)*(1.+turbulence*.48-shelter*.48);
        normal=normalize(normal+slope*streamwise+lateral*crosswise);
      `);
  };
  return material;
}
