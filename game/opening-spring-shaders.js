/* Shaders for the opening miniature. Material IDs travel with the mesh vertices. */

export const sceneVertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 a;
layout(location=1) in vec3 b;
layout(location=2) in vec4 c;
layout(location=3) in vec2 iuv;
uniform mat4 vp, model, lightVP;
out vec3 pos, normal;
out vec4 pigment, sp;
out vec2 uv;
void main(){
 vec4 w=model*vec4(a,1.);
 pos=w.xyz;
 normal=mat3(model)*b;
 pigment=c; uv=iuv;
 sp=lightVP*w; gl_Position=vp*w;
}`;

export const sceneFragment = `#version 300 es
precision highp float;
in vec3 pos,normal;
in vec4 pigment,sp;
in vec2 uv;
uniform sampler2D shade, letters;
uniform vec3 eye, sun, lamp, feet;
uniform float t, shot, charge;
out vec4 rgba;
float hash(vec3 a){return fract(sin(dot(a,vec3(27.271,93.17,17.83)))*17431.37);}
float noise(vec3 a){
 vec3 i=floor(a),f=fract(a); f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+1.),f.x),f.y),f.z);
}
float shadow(){
 vec3 s=(sp.xyz/sp.w)*.5+.5;
 if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)return 1.;
 vec2 d=vec2(.00112);
 float z=s.z-.0010;
 return .25*(step(z,texture(shade,s.xy+d*vec2(-.46,-.39)).r)+step(z,texture(shade,s.xy+d*vec2(.52,-.48)).r)+
 step(z,texture(shade,s.xy+d*vec2(-.42,.46)).r)+step(z,texture(shade,s.xy+d*vec2(.44,.51)).r));
}
void main(){
 vec3 n=normalize(normal); if(!gl_FrontFacing)n=-n;
 vec3 v=normalize(eye-pos);
 float type=floor(pigment.a+.5);
 float facing=max(.05,dot(n,v));
 float light=max(0.,dot(n,sun))*shadow();
 float top=.5+.5*n.z;
 vec3 albedo=pigment.rgb;
 float broad=noise(pos*6.7), fine=hash(pos*140.);
 if(type==1.){
  albedo*=.86+.15*broad+.047*fine;
  albedo*=mix(.78,1.06,clamp(pos.z*.8+.26,0.,1.));
 }
 vec3 amb=mix(vec3(.43,.43,.47),vec3(.48,.58,.69),top);
 vec3 c=albedo*(amb+.92*light*vec3(1.,.82,.58));
 float ds=length((pos-feet).xy*vec2(1.3,1.));
 if(pos.z<.09 || (shot==2. && pos.z<=feet.z))c*=.53+.47*smoothstep(.035,.38,ds);
 if(type==2.) c=albedo*1.25+vec3(.27,.075,.007);
 if(type==3.){
   float shutter=.88+.12*sin(33.*pos.z+2.*pos.y);
   c=c*.70+max(albedo-vec3(.40,.35,.32),0.)*.79*shutter;
 }
 if(type==4.||type==5.){
   float shine=pow(max(0.,dot(normalize(sun+v),n)),type==5.?28.:14.);
   c+=shine*vec3(.71,.53,.35)*(type==5.?.83:.31);
 }
 if(type==6.){
  float f1=sin(16.5*pos.x + 33.*pos.y+1.35*t+sin(pos.x*8.1+t));
  float f2=sin(34.4*pos.y-11.*pos.x+1.15*t+sin(pos.y*3.5));
  float a=noise(vec3(pos.xy*vec2(2.4,6.8),t*.35));
  float r=pow(max(0.,(f1*.61+f2*.39)),5.5);
  c=vec3(.09,.20,.24)+vec3(.11,.15,.17)*a+vec3(.18,.25,.27)*r;
  float gold=exp(-abs(abs(pos.x)-2.37)*1.65);
  float wobble=.5+.5*sin(pos.y*15.+t*2.8+pos.x*26.);
  float strip=shot==1.?smoothstep(-6.25,-5.5,pos.y)*(1.-smoothstep(-6.2+clamp((t-4.)/2.85,0.,1.)*10.2,-5.8+clamp((t-4.)/2.85,0.,1.)*10.2,pos.y)):.27;
  c+=vec3(.35,.16,.041)*gold*wobble*wobble*strip;
  c*=.67+.33*smoothstep(0.,.44,2.65-abs(pos.x));
 }
 if(type==7.){
  float fr=pow(1.-facing,2.3);
  float mirror=pow(max(0.,dot(normalize(v+sun),n)),27.);
  float height=pos.z-lamp.z;
  float liquid=(1.-smoothstep(.003,.023,height))*smoothstep(-.188,-.127,height);
  float glint=pow(max(0.,cos(atan(n.y,n.x)*4.2+.7)),17.);
  vec3 dormant=vec3(.30,.17,.081);
  vec3 lit=vec3(.82,.40,.095)+vec3(.50,.20,.045)*facing;
  c=mix(vec3(.20,.27,.27),mix(dormant,lit,charge),liquid);
  c+=fr*vec3(.30,.35,.37)+mirror*vec3(.82,.68,.44)+glint*vec3(.21,.18,.11);
 }
 if(type==8.) {
  float glyph=texture(letters,uv).a;
  vec3 paint=vec3(.29,.25,.177)+glyph*vec3(.53,.44,.285);
  c=mix(vec3(.165,.15,.112)*(0.86+.16*broad+.035*fine),paint,glyph);
 }
 if(type==9.) c=albedo*.24;
 if(shot>=2. && type!=7. &&type!=8.&&type!=9.){
  float d=length(pos-lamp);
  c+=albedo*vec3(1.,.54,.19)*(.10/(.13+d*d))*(shot==2. ? charge : smoothstep(9.15,10.1,t));
 }
 float dist=distance(eye,pos);
 float fog=smoothstep(13.,60.,dist)*.31;
 c=mix(c,vec3(.30,.35,.39),fog);
 if(shot<2. && type!=2.)c*=vec3(.85,.91,1.05);
 rgba=vec4(clamp(c,0.,1.),1.);
}`;

export const depthFragment = `#version 300 es
precision highp float;
void main(){}
`;

export const focusVertex = `#version 300 es
out vec2 uv;
void main(){
 vec2 base=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 uv=base;
 gl_Position=vec4(2.*base-1.,0.,1.);
}`;

export const focusFragment = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D frame;
uniform float center,width,amp;
uniform vec2 res;
out vec4 rgba;
void main(){
 float dy=uv.y-center;
 float s=amp*pow(clamp((abs(dy)-width)/.51,0.,1.),1.32);
 vec3 c=texture(frame,uv).rgb*.17;
 for(int i=0;i<12;++i){
  float r=sqrt((float(i)+.6)/12.);
  float angle=float(i)*2.399963;
  vec2 d=vec2(cos(angle),sin(angle))*s*r/res;
  c+=texture(frame,uv+d).rgb*(.83/12.);
 }
 float vig=1.-.23*pow(length((uv-.5)*vec2(1.35,1.30)),1.8);
 c=pow(clamp(c*vig*1.13,0.,1.),vec3(.87));
 rgba=vec4(c,1.);
}`;
