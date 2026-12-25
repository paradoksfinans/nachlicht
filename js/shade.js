// Gemeinsame Uniforms, Himmel und Material-Erweiterungen
import * as THREE from 'three';
import { SIZE } from './world.js';

const V3 = (...a) => ({ value: new THREE.Vector3(...a) }), F = v => ({ value: v });
export const U = {
  uTime: F(0), uSun: V3(0, 1, 0), uMoon: V3(0, -1, 0), uSunCol: V3(1, 1, 1), uZen: V3(), uHor: V3(), uGlow: V3(), uMoonGlow: V3(),
  uNight: F(0), uCloud: F(.4), uAurora: F(0), uRainbow: F(0), uFlash: F(0), uWet: F(0), uWind: F(1),
  uLife: F(null), uHT: F(null), uBio: F(null), uNoise: F(null), uPlayer: V3(), uCam: V3(), uSunVis: F(1),
};
export const HEAD = /* glsl */`
uniform float uTime,uNight,uCloud,uAurora,uRainbow,uFlash,uWet,uWind,uSunVis; uniform vec3 uSun,uMoon,uSunCol,uZen,uHor,uGlow,uMoonGlow,uPlayer,uCam;
uniform sampler2D uLife,uHT,uBio,uNoise;
#define WUV(p) ((p)/${SIZE.toFixed(1)}+.5)
float lifeAt(vec2 p){return texture2D(uLife,WUV(p)).r;}
float hash1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
`;
export const SKY = /* glsl */`
vec3 skyBase(vec3 d){
  float h=max(d.y,0.),t=pow(1.-h,4.);
  vec3 c=mix(uZen,uHor,t);
  float s=max(dot(d,uSun),0.),m=max(dot(d,uMoon),0.);
  c+=uGlow*(pow(s,5.)*.35*(t*.75+.25)+pow(s,40.)*.45);
  c+=uMoonGlow*(pow(m,24.)*.35+pow(m,300.)*.5);
  return c+uFlash*vec3(.5,.55,.75);
}
vec4 clouds(vec3 d){
  if(d.y<.015) return vec4(0.);
  vec2 p=d.xz/(d.y+.16)*.085+uTime*vec2(.0011,.0006);
  float n=texture2D(uNoise,p).r*.62+texture2D(uNoise,p*2.7+.3+uTime*.0007).r*.27+texture2D(uNoise,p*7.1).b*.13;
  float lo=mix(.62,.30,uCloud),a=smoothstep(lo,lo+.22,n);
  vec2 q=p+normalize(uSun.xz+.001)*.022*(1.2-abs(uSun.y));
  float n2=texture2D(uNoise,q).r*.66+texture2D(uNoise,q*2.7+.3+uTime*.0007).r*.3;
  float lit=clamp(.55+(n-n2)*3.2,0.,1.)*mix(1.,.45,a*uCloud);
  float s=max(dot(d,uSun),0.);
  vec3 c=mix(uHor*.55+uZen*.35,uSunCol*.42*uSunVis+uHor*.75,lit)*mix(1.,.55,uCloud*uCloud);
  c+=uGlow*pow(s,10.)*(1.-a)*1.6+uFlash*.8;
  return vec4(c,a*smoothstep(.015,.16,d.y)*.94);
}`;

const NOISE3 = /* glsl */`
vec3 tri(vec3 p,vec3 n,float s){ vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z; return (texture2D(uNoise,p.zy*s)*w.x+texture2D(uNoise,p.xz*s)*w.y+texture2D(uNoise,p.xy*s)*w.z).rgb;}
// Gradient des Rauschens in Weltachsen, für saubere Oberflächennormalen
vec3 triG(vec3 p,vec3 n,float s){ vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z; const vec2 e=vec2(1.5/256.,0.); vec2 a=p.zy*s,b=p.xz*s,c=p.xy*s;
  float A=texture2D(uNoise,a).r,B=texture2D(uNoise,b).r,C=texture2D(uNoise,c).r;
  return vec3(0.,texture2D(uNoise,a+e.yx).r-A,texture2D(uNoise,a+e.xy).r-A)*w.x+vec3(texture2D(uNoise,b+e.xy).r-B,0.,texture2D(uNoise,b+e.yx).r-B)*w.y+vec3(texture2D(uNoise,c+e.xy).r-C,texture2D(uNoise,c+e.yx).r-C,0.)*w.z; }
vec3 rough(vec3 vn,vec3 g,vec3 wn,float k){ g-=wn*dot(g,wn); return normalize(vn-mat3(viewMatrix)*g*k); }
`;
let pid = 0;
// Hängt eigenen Code in die Standardmaterialien ein
export function patch(mat, o) {
  const id = 'nl' + (o.id || pid++);
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD + 'varying vec3 vW;varying vec3 vWN;varying float vI;\n' + (o.vHead || ''))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (o.vNormal || ''))
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 iPos=modelMatrix[3].xyz; vI=0.;
        #ifdef USE_INSTANCING
        iPos=(modelMatrix*instanceMatrix[3]).xyz; vI=fract(sin(dot(iPos.xz,vec2(1.31,7.77)))*431.5);
        #endif
        ${o.vPos || ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 w=vec4(transformed,1.); vec3 wn=vec3(0.,1.,0.);
        ${o.depth ? '' : 'wn=objectNormal;'}
        #ifdef USE_INSTANCING
        w=instanceMatrix*w; wn=mat3(instanceMatrix)*wn;
        #endif
        vW=(modelMatrix*w).xyz; vWN=normalize(mat3(modelMatrix)*wn); }`);
    if (!o.depth) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD + NOISE3 + 'varying vec3 vW;varying vec3 vWN;varying float vI;\n' + (o.fHead || ''))
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (o.fColor || ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (o.fRough || ''))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (o.fNormal || ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (o.fEmit || ''))
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + (o.fLight || ''));
  };
  mat.customProgramCacheKey = () => id; return mat;
}
// Bleiche: tote Gegenden verlieren die Farbe
export const BLEACH = /* glsl */`{ float lf=smoothstep(.1,.9,lifeAt(vW.xz)+texture2D(uNoise,vW.xz*.05).r*.3-.15); float g=dot(diffuseColor.rgb,vec3(.3,.55,.15));
  diffuseColor.rgb=mix(vec3(pow(g,.6)*.72+.07),diffuseColor.rgb,lf); }`;

// ---------- Geometrie-Baukasten ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
export const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)).clone(), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
export class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; }
  add(geo, m, color = 0xffffff, glow = 0, fn) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (m) g.applyMatrix4(m);
    if (fn) { const a = g.attributes.position; const v = new THREE.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); fn(v); a.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); }
    const c = new THREE.Color(color), a = g.attributes.position, b = g.attributes.normal;
    for (let i = 0; i < a.count; i++) { this.p.push(a.getX(i), a.getY(i), a.getZ(i)); this.n.push(b.getX(i), b.getY(i), b.getZ(i)); this.c.push(c.r, c.g, c.b); this.g.push(glow); }
    return this;
  }
  // Rohr entlang von Punkten
  tube(pts, r0, r1, color, seg = 7, glow = 0) {
    const cur = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n = Math.max(4, pts.length * 3), g = new THREE.TubeGeometry(cur, n, 1, seg, false), a = g.attributes.position;
    for (let i = 0; i <= n; i++) { const c = cur.getPointAt(i / n), r = r0 + (r1 - r0) * i / n; for (let j = 0; j <= seg; j++) { const k = i * (seg + 1) + j; a.setXYZ(k, c.x + (a.getX(k) - c.x) * r, c.y + (a.getY(k) - c.y) * r, c.z + (a.getZ(k) - c.z) * r); } }
    return this.add(g, null, color, glow);
  }
  geo() {
    const g = new THREE.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
    A('position', this.p, 3); A('normal', this.n, 3); A('color', this.c, 3); A('glow', this.g, 1); g.computeBoundingSphere(); return g;
  }
}
const PROP = {
  vHead: 'attribute float glow; varying float vG;', vPos: 'vG=glow;', fHead: 'varying float vG; uniform float uFill; uniform vec3 uTint; uniform float uPulse;',
  fColor: `vec3 tn=tri(vW,normalize(vWN),.22); vec3 tn2=tri(vW,normalize(vWN),1.1); diffuseColor.rgb*=1.0+tn.r*.6+(tn2.b-.5)*.5;
    float moss=smoothstep(.5,.95,vWN.y)*smoothstep(.45,.6,tn.r)*uMoss; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.19,.05),moss*.7);
    ${BLEACH}
    diffuseColor.rgb*=1.-uWet*.35;`,
  fRough: 'roughnessFactor=mix(roughnessFactor,.35,uWet*.6);',
  fNormal: '{ vec3 wn=normalize(vWN); normal=rough(normal,triG(vW,wn,.33)*5.+triG(vW,wn,1.3)*3.5*smoothstep(30.,4.,distance(vW,cameraPosition)),wn,1.); }',
  fEmit: 'totalEmissiveRadiance+=vColor.rgb*vG*uPulse*(.8+.2*sin(uTime*2.+vW.x+vW.z));',
};
export function propMat(o = {}) {
  const u = { uPulse: F(o.pulse ?? 1), uFill: F(0), uTint: V3(1, 1, 1), uMoss: F(o.moss ?? 0) };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? .9, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide, flatShading: !!o.flat });
  patch(m, { ...PROP, id: 'prop' + (o.keep ? 'k' : ''), fHead: PROP.fHead + 'uniform float uMoss;', fColor: o.keep ? PROP.fColor.replace(BLEACH, '') : PROP.fColor, uniforms: u });
  m.userData.u = u; return m;
}
export function creatureMat() {
  const u = { uPulse: F(1), uFill: F(0), uTint: V3(1, 0, 0), uMoss: F(0) };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38 });
  patch(m, { ...PROP, id: 'creature', uniforms: u,
    fColor: `vec3 tn=tri(vW,normalize(vWN),.5); vec3 tn2=tn; diffuseColor.rgb*=.93+tn.r*.1; float ff=smoothstep(0.,.25,uFill*1.3-tn.r*.35-.05*sin(vW.y*6.)); diffuseColor.rgb=mix(diffuseColor.rgb*.85,uTint*(.35+tn.r*.8),ff*(1.-vG));`,
    fRough: '', fNormal: '',
    fEmit: `float fr=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),2.5); totalEmissiveRadiance+=uTint*(vG*3.+fr*(.25+uNight*.5)*uPulse);` });
  m.userData.u = u; return m;
}
// Gestern-Licht: Geister aus Licht
export function ghostMat(col = 0xffc46b) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uC: { value: new THREE.Color(col) }, uA: F(1) },
    vertexShader: HEAD + `varying vec3 vN,vV,vP; void main(){ vec3 p=position; p.x+=sin(uTime*1.6+p.y*3.)*.03*(1.7-p.y); vP=(modelMatrix*vec4(p,1.)).xyz; vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-vP); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    fragmentShader: HEAD + `uniform vec3 uC;uniform float uA;varying vec3 vN,vV,vP; void main(){ float f=pow(1.-abs(dot(normalize(vN),vV)),1.6);
      float n=texture2D(uNoise,vec2(vP.x+vP.z,vP.y*1.3-uTime*.12)*.55).r; float d=smoothstep(.28,.6,n+uA*.35);
      gl_FragColor=vec4(uC*(f*2.6+.22+pow(n,4.)*2.)*d*uA*1.3,1.); }` });
}
