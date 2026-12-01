// GRG-R0008: image-free architectural material field. Inspired by old Gringotts and Belowroads Penumbra Pass.
// Coordinates are metres, not primitive UVs. Instancing is explicitly respected.
import * as THREE from "three";
export const depthUniform={value:1};
const field=`
varying vec3 grgWorld;
uniform float grgDepth;
float grgHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float grgNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(grgHash(i),grgHash(i+vec3(1,0,0)),f.x),mix(grgHash(i+vec3(0,1,0)),grgHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(grgHash(i+vec3(0,0,1)),grgHash(i+vec3(1,0,1)),f.x),mix(grgHash(i+vec3(0,1,1)),grgHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float grgFB(vec3 p){return .57*grgNoise(p)+.29*grgNoise(p*2.03)+.14*grgNoise(p*4.11);}
vec4 grgSurface(vec3 p,int kind){
 float footprint=max(length(dFdx(p)),length(dFdy(p)));
 float fine=1.-smoothstep(.014,.11,footprint);
 vec3 n=abs(normalize(cross(dFdx(p),dFdy(p))+vec3(1e-8)));
 vec2 q=n.y>max(n.x,n.z)?p.xz:(n.x>n.z?p.zy:p.xy);
 float broad=grgFB(p*.8),micro=mix(.5,grgNoise(p*23.),fine),tone=1.,h=0.,rough=1.;
 if(kind==0){ // sandstone ashlar, staggered masonry joints and tool marks
   vec2 c=q/vec2(1.5,.72);c.x+=mod(floor(c.y),2.)*.5;vec2 uv=fract(c);
   float edge=min(min(uv.x,1.-uv.x)*1.5,min(uv.y,1.-uv.y)*.72);
   float joint=1.-smoothstep(.012,.045,edge);float cell=grgHash(vec3(floor(c),3.));
   tone=.88+.22*cell+.13*(broad-.5)-.32*joint+.06*(micro-.5);
   h=.022*(1.-joint)+.010*broad+.004*micro;rough=.96;
 }else if(kind==1){ // pale and green marble, warped veins within veins
   float stream=p.x*1.32+p.z*.57+p.y*.34+2.1*sin(p.x*.89+sin(p.z*1.17+p.y*.3))+ .55*sin(p.z*2.1-p.y*.61);
   float vein=pow(1.-abs(sin(stream*2.8)),12.),curl=pow(1.-abs(sin(stream*.93)),6.);
   tone=.94+.12*broad-.32*vein-.16*curl+.045*(micro-.5);h=.005*(broad+.35*vein);rough=.68;
 }else if(kind==2){ // marble floor, alternating polished tiles and gilt inset diamonds
   vec2 c=p.xz/1.45,uv=fract(c)-.5;float joint=smoothstep(.465,.49,max(abs(uv.x),abs(uv.y)));
   float inlay=1.-smoothstep(.008,.025,abs(abs(uv.x)+abs(uv.y)-.34));
   tone=.82+.24*grgHash(vec3(floor(c),4.))+.12*broad-.35*joint+.20*inlay;h=.009*(1.-joint)+.003*broad;rough=.73;
 }else if(kind==3){ // aged mahogany grain, pores, figured wood
   float grain=sin(q.x*36.+3.*sin(q.y*1.7)+5.*grgFB(p*2.1));
   tone=.90+.15*broad+.13*grain*fine+.07*sin(q.x*7.+q.y*.6);h=.003*grain*fine+.003*broad;rough=.83;
 }else if(kind==4){ // satin brass with patina and machining, no glitter animation
   float scratch=sin(q.x*72.+2.*sin(q.y*3.))*fine;
   tone=.86+.25*broad+.045*scratch;h=.0018*scratch+.003*broad;rough=.72+.25*broad;
 }else{ // iron/obsidian, sparse mineral relief and coursed cuts
   float seam=pow(abs(sin(q.y*4.3+.16*sin(q.x*1.1))),24.);
   tone=.84+.23*broad+.07*(micro-.5)-.15*seam;h=.012*broad+.004*micro-.006*seam;rough=.85;
 }
 return vec4(clamp(tone,.40,1.35),h,rough,broad);
}
`;
export function enrich(material,kind){
 material.onBeforeCompile=shader=>{
  shader.uniforms.grgDepth=depthUniform;
  shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 grgWorld;").replace("#include <begin_vertex>",`#include <begin_vertex>
  vec4 grgP=vec4(transformed,1.);
  #ifdef USE_INSTANCING
  grgP=instanceMatrix*grgP;
  #endif
  grgWorld=(modelMatrix*grgP).xyz;`);
  shader.fragmentShader=shader.fragmentShader.replace("#include <common>","#include <common>\n"+field).replace("#include <color_fragment>",`#include <color_fragment>
  vec4 grgS=grgSurface(grgWorld,${kind});
  diffuseColor.rgb *= mix(1.,grgS.x,grgDepth);
  `).replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor *= mix(1.,grgS.z,grgDepth);").replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
  vec3 grgDx=dFdx(-vViewPosition),grgDy=dFdy(-vViewPosition);
  vec3 grgR1=cross(grgDy,normal),grgR2=cross(normal,grgDx);
  float grgDet=dot(grgDx,grgR1);
  vec3 grgPerturb=normalize(abs(grgDet)*normal-sign(grgDet)*(dFdx(grgS.y)*grgR1+dFdy(grgS.y)*grgR2)+normal*1e-8);
  normal=normalize(mix(normal,grgPerturb,.48*grgDepth));`);
 };
 material.customProgramCacheKey=()=> "grg-depth-r8-"+kind;
 return material;
}
