// Software-rendered browsers use colour and depth plates baked from the same original
// village geometry. Orthographic camera translation permits exact screen reprojection.
// Actors, workshop contents, the river and ceremony continue to render in real time.
import * as T from 'three';

const maps={
  village:{
    color:new URL('./plates/village-image.webp',import.meta.url).href,
    depth:new URL('./plates/village-depth.webp',import.meta.url).href,
    x:0,z:0,halfWidth:52,halfHeight:40
  },
  workshop:{
    color:new URL('./plates/workshop-image.webp',import.meta.url).href,
    depth:new URL('./plates/workshop-depth.webp',import.meta.url).href,
    x:-9.2,z:-1.8,halfWidth:22,halfHeight:15
  }
};

export function sceneryCache(renderer,scene,camera,heroCenter){
  const loader=new T.TextureLoader(),loaded={};
  const ready=Promise.all(Object.entries(maps).map(async ([name,map])=>{
    const [image,depth]=await Promise.all([loader.loadAsync(map.color),loader.loadAsync(map.depth)]);
    image.colorSpace=T.NoColorSpace;image.generateMipmaps=false;image.minFilter=T.LinearFilter;
    depth.colorSpace=T.NoColorSpace;depth.minFilter=depth.magFilter=T.NearestFilter;depth.generateMipmaps=false;
    loaded[name]={...map,image,depth};
  }));
  const plain=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const vars={image:{value:null},depth:{value:null},slide:{value:new T.Vector2()},scale:{value:new T.Vector2()},
    depthOffset:{value:0},hero:{value:new T.Vector3()},focusExtent:{value:new T.Vector2()}};
  const material=new T.ShaderMaterial({depthWrite:true,depthTest:true,uniforms:vars,toneMapped:false,
    vertexShader:'varying vec2 uvScreen;void main(){uvScreen=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 uvScreen;uniform sampler2D image;uniform sampler2D depth;
      uniform vec2 slide;uniform vec2 scale;uniform float depthOffset;uniform vec3 hero;uniform vec2 focusExtent;
      void main(){
        vec2 p=(uvScreen-.5)*scale+.5+slide;
        vec2 packedDepth=texture2D(depth,p).rg;
        float z=dot(packedDepth,vec2(65280./65535.,255./65535.))+depthOffset;
        vec2 rel=(uvScreen-hero.xy)/focusExtent;
        if(dot(rel,rel)<1. && z<hero.z-.0025)z=hero.z+.012;
        gl_FragDepth=clamp(z,0.,1.);
        gl_FragColor=vec4(texture2D(image,p).rgb,1.);
      }`});
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material);mesh.frustumCulled=false;plain.add(mesh);
  const d=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),forward=new T.Vector3();
  const offset=new T.Vector3(10.8,22.8,15.9);const back=offset.clone().normalize().multiplyScalar(65).add(offset);
  return {
    ready,
    render(inside){
      const plate=loaded[inside?'workshop':'village'];
      if(!plate){renderer.clear();return;}
      d.set(plate.x,.28,plate.z).add(back).multiplyScalar(-1).add(camera.position);
      right.setFromMatrixColumn(camera.matrixWorld,0);up.setFromMatrixColumn(camera.matrixWorld,1);camera.getWorldDirection(forward);
      vars.image.value=plate.image;vars.depth.value=plate.depth;
      vars.slide.value.set(d.dot(right)/(2*plate.halfWidth),d.dot(up)/(2*plate.halfHeight));
      vars.scale.value.set(camera.right/(plate.halfWidth*camera.zoom),camera.top/(plate.halfHeight*camera.zoom));
      vars.depthOffset.value=-d.dot(forward)/(camera.far-camera.near);
      vars.hero.value.copy(heroCenter.value).project(camera).multiplyScalar(.5).addScalar(.5);
      vars.focusExtent.value.set(.68*camera.zoom/(camera.right*2),camera.zoom/(camera.top*2));
      renderer.render(plain,ortho);
      const bg=scene.background;scene.background=null;renderer.autoClear=false;
      renderer.render(scene,camera);renderer.autoClear=true;scene.background=bg;
    },
    dispose(){for(const p of Object.values(loaded)){p.image.dispose();p.depth.dispose();}material.dispose();mesh.geometry.dispose();}
  };
}
