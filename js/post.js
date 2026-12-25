// Nachbearbeitung: Umgebungsverdeckung, Nebel, Lichtstrahlen, Überstrahlung und der Verlust der Farben
import * as THREE from 'three';
import { U, HEAD, SKY } from './shade.js';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(r, q) {
    this.r = r; this.q = q; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad);
    const M = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false }), T = () => ({ value: null }), F = v => ({ value: v });
    const cu = this.cu = { tC: T(), tD: T(), tAO: T(), uIP: { value: new THREE.Matrix4() }, uIV: { value: new THREE.Matrix4() }, uPM: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2() }, uFog: F(.006), uFogH: F(.045), uFogB: F(.004) };
    const DEP = 'uniform sampler2D tD;uniform mat4 uIP;vec3 vpos(vec2 u){float d=texture2D(tD,u).x;vec4 p=uIP*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}';
    this.ao = M(`varying vec2 u;uniform vec2 uRes;uniform mat4 uPM;${DEP.replace('float d=', 'u=(floor(u*uRes*2.)+.5)/(uRes*2.);float d=')}
      float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
      void main(){ if(texture2D(tD,u).x>.99999){gl_FragColor=vec4(1.);return;} vec3 p=vpos(u); vec2 e=1./uRes; vec3 a=vpos(u+vec2(e.x,0.))-p,b=p-vpos(u-vec2(e.x,0.)),c=vpos(u+vec2(0.,e.y))-p,d=p-vpos(u-vec2(0.,e.y));
        vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d)); float R=.9,rp=min(.12,R*uPM[1][1]*.5/-p.z),o=0.,an=ign(gl_FragCoord.xy)*6.283;
        for(int i=0;i<12;i++){ float k=(float(i)+.5)/12.; float t=an+float(i)*2.4; vec2 q=u+vec2(cos(t)*uRes.y/uRes.x,sin(t))*rp*sqrt(k); vec3 v=vpos(q)-p; float l=dot(v,v); o+=max(0.,dot(v,n)-.02-.002*-p.z)/(l+.06)*smoothstep(R*R*2.2,0.,l); }
        gl_FragColor=vec4(pow(clamp(1.-o*.15,0.,1.),1.35)); }`, cu);
    this.comp = M(HEAD + SKY + `varying vec2 u;uniform sampler2D tC,tAO;uniform vec2 uRes;uniform mat4 uIV;uniform float uFog,uFogH,uFogB;${DEP}
      void main(){ vec3 c=texture2D(tC,u).rgb; c=min(c,vec3(60.)); float d=texture2D(tD,u).x; vec3 vp=vpos(u); vec3 wd=mat3(uIV)*vp; float D=length(wd); vec3 dir=wd/D;
        if(d<.99999){ float ao=1.;
          #ifdef AO
          vec2 e=1./uRes; ao=0.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++) ao+=texture2D(tAO,u+vec2(float(x),float(y))*e*1.3).r; ao/=9.; ao=mix(ao,1.,smoothstep(50.,110.,D));
          #endif
          c*=mix(vec3(1.),mix(vec3(.62,.60,.68)*ao,vec3(1.),ao),1.);
          float y0=max(uCam.y,0.),y1=max(uCam.y+wd.y,0.); float hf=abs(y1-y0)<.1?exp(-y0*uFogH):(exp(-min(y0,y1)*uFogH)-exp(-max(y0,y1)*uFogH))/(uFogH*abs(y1-y0));
          float f=1.-exp(-D*(uFog*hf+uFogB*.18)); f=min(f,.985)*smoothstep(1.,25.,D); vec3 fd=normalize(vec3(dir.x,max(dir.y,.0)*.4+.03,dir.z)); vec3 fc=skyBase(fd); vec4 cl=clouds(fd); fc=mix(fc,cl.rgb,cl.a*.35);
          c=mix(c,fc,f); }
        gl_FragColor=vec4(c,1.); }`, { ...U, ...cu });
    if (q.ao) this.comp.defines = { AO: 1 };
    this.mask = M(`varying vec2 u;uniform sampler2D tC,tD;uniform vec2 uS;uniform float uAsp;void main(){float s=step(.99999,texture2D(tD,u).x);vec2 d=(u-uS)*vec2(uAsp,1.);vec3 c=min(texture2D(tC,u).rgb,vec3(3.));gl_FragColor=vec4(c*s*smoothstep(.75,.0,length(d)),1.);}`, { tC: T(), tD: T(), uS: { value: new THREE.Vector2() }, uAsp: F(1) });
    this.rad = M(`varying vec2 u;uniform sampler2D tC;uniform vec2 uS;uniform float uK;void main(){vec2 d=(uS-u)*uK;vec3 c=vec3(0.);float w=1.,W=0.;vec2 p=u;for(int i=0;i<8;i++){c+=texture2D(tC,p).rgb*w;W+=w;w*=.93;p+=d;}gl_FragColor=vec4(c/W,1.);}`, { tC: T(), uS: { value: new THREE.Vector2() }, uK: F(.03) });
    this.down = M(`varying vec2 u;uniform sampler2D tC;uniform vec2 e;uniform float uT;void main(){vec3 c=texture2D(tC,u).rgb*4.;c+=texture2D(tC,u+e).rgb+texture2D(tC,u-e).rgb+texture2D(tC,u+vec2(e.x,-e.y)).rgb+texture2D(tC,u+vec2(-e.x,e.y)).rgb;c/=8.;if(uT>0.){c=min(c,vec3(24.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(uT,uT*2.4,l);}gl_FragColor=vec4(c,1.);}`, { tC: T(), e: { value: new THREE.Vector2() }, uT: F(0) });
    this.up = M(`varying vec2 u;uniform sampler2D tC,tB;uniform vec2 e;void main(){vec3 c=texture2D(tC,u).rgb*4.;c+=2.*(texture2D(tC,u+vec2(e.x,0.)).rgb+texture2D(tC,u-vec2(e.x,0.)).rgb+texture2D(tC,u+vec2(0.,e.y)).rgb+texture2D(tC,u-vec2(0.,e.y)).rgb);c+=texture2D(tC,u+e).rgb+texture2D(tC,u-e).rgb+texture2D(tC,u+vec2(e.x,-e.y)).rgb+texture2D(tC,u+vec2(-e.x,e.y)).rgb;gl_FragColor=vec4(c/16.*.95+texture2D(tB,u).rgb,1.);}`, { tC: T(), tB: T(), e: { value: new THREE.Vector2() } });
    this.fin = M(`varying vec2 u;uniform sampler2D tC,tB,tG;uniform vec3 uKeep;uniform float uExp,uGod,uTime,uHurt,uFade,uAsp,uSat,uEcho;uniform vec2 e;uniform vec4 uWave;uniform vec3 uWaveC;
      vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
      vec3 tx(vec2 p){return texture2D(tC,p).rgb;}
      void main(){ vec2 q=u-.5; float r2=dot(q,q); float ca=(.0006+uHurt*.012)*r2*4.; vec3 c=vec3(tx(u+q*ca).r,tx(u).g,tx(u-q*ca).b);
        c+=(c-(tx(u+vec2(e.x,0.))+tx(u-vec2(e.x,0.))+tx(u+vec2(0.,e.y))+tx(u-vec2(0.,e.y)))*.25)*.22; c=max(c,vec3(0.));
        c+=texture2D(tB,u).rgb*.11+texture2D(tG,u).rgb*uGod; c=aces(c*uExp); c=pow(c,vec3(1./2.2));
        c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,uSat); c=mix(c,c*c*(3.-2.*c),.22);
        // Farbtonabhängiger Verlust: jede leere Reserve löscht ihre Farbe aus der Welt
        float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),dl=mx-mn+1e-5; float h=mx==c.r?mod((c.g-c.b)/dl,6.):mx==c.g?(c.b-c.r)/dl+2.:(c.r-c.g)/dl+4.;
        vec3 w=vec3(max(0.,1.-min(h,6.-h)*.5),max(0.,1.-abs(h-2.)*.5),max(0.,1.-abs(h-4.)*.5)); float kp=dot(w,uKeep)/max(dot(w,vec3(1.)),.001); float L=dot(c,vec3(.33,.5,.17)); vec3 g=mix(vec3(L)*vec3(1.,.985,.96),c,kp);
        float wd=length(q*vec2(uAsp,1.)-uWave.xy); float ring=smoothstep(.16,0.,abs(wd-uWave.z))*uWave.w; g+=uWaveC*ring*.55*(.4+L); c=g;
        c*=1.-smoothstep(.12,.62,r2)*.5; c=mix(c,vec3(.95,.93,.9)*L,uHurt*smoothstep(.08,.5,r2)); c+=uEcho*vec3(.22,.13,.03)*smoothstep(.1,.5,r2);
        c+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*91.,vec2(12.9898,78.233)))*43758.5453)-.5)*.022; gl_FragColor=vec4(mix(c,vec3(1.),uFade),1.); }`,
      { tC: T(), tB: T(), tG: T(), uKeep: { value: new THREE.Vector3(1, 1, 1) }, uExp: F(1), uGod: F(0), uTime: U.uTime, uHurt: F(0), uFade: F(0), uAsp: F(1), uSat: F(1.08), uEcho: F(0), e: { value: new THREE.Vector2() }, uWave: { value: new THREE.Vector4(0, 0, 0, 0) }, uWaveC: { value: new THREE.Color() } });
    this.sun = new THREE.Vector3();
  }
  size(w, h) {
    this.w = w; this.h = h; for (const k of ['main', 'cmp', 'aoT', 'g1', 'g2']) this[k]?.dispose(); this.bl?.forEach(b => b.dispose()); this.bu?.forEach(b => b.dispose());
    const o = { type: THREE.HalfFloatType, depthBuffer: false }, R = (a, b, x = o) => new THREE.WebGLRenderTarget(Math.max(2, a | 0), Math.max(2, b | 0), x);
    this.main = R(w, h, { type: THREE.HalfFloatType, samples: this.q.msaa, depthTexture: new THREE.DepthTexture(w | 0, h | 0, THREE.UnsignedIntType) });
    this.cmp = R(w, h); this.aoT = R(w / 2, h / 2, { type: THREE.UnsignedByteType, depthBuffer: false }); this.g1 = R(w / 4, h / 4); this.g2 = R(w / 4, h / 4); this.bl = []; this.bu = []; for (let i = 1; i < 7; i++) { this.bl.push(R(w >> i, h >> i)); this.bu.push(R(w >> i, h >> i)); }
  }
  pass(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.sc, this.cam); }
  render(scene, cam) {
    const r = this.r, cu = this.cu; r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); r.autoClear = false;
    cu.tC.value = this.main.texture; cu.tD.value = this.main.depthTexture; cu.uIP.value.copy(cam.projectionMatrixInverse); cu.uIV.value.copy(cam.matrixWorld); cu.uPM.value.copy(cam.projectionMatrix); cu.uRes.value.set(this.w / 2, this.h / 2);
    if (this.q.ao) { this.pass(this.ao, this.aoT); cu.tAO.value = this.aoT.texture; }
    this.pass(this.comp, this.cmp);
    const s = this.sun.copy(U.uSun.value).multiplyScalar(500).add(cam.position).project(cam), f = this.fin.uniforms, vis = s.z < 1 && Math.abs(s.x) < 1.5 && Math.abs(s.y) < 1.5 && U.uSun.value.y > -.06; f.uGod.value = vis ? .55 * U.uSunVis.value * (1 - Math.max(0, Math.max(Math.abs(s.x), Math.abs(s.y)) - 1) * 2) * (1.15 - U.uSun.value.y * .7) : 0;
    if (vis && this.q.god) { const m = this.mask.uniforms; m.tC.value = this.main.texture; m.tD.value = this.main.depthTexture; m.uS.value.set(s.x * .5 + .5, s.y * .5 + .5); m.uAsp.value = this.w / this.h; this.pass(this.mask, this.g1); const d = this.rad.uniforms; d.uS.value.copy(m.uS.value); d.tC.value = this.g1.texture; d.uK.value = .095; this.pass(this.rad, this.g2); d.tC.value = this.g2.texture; d.uK.value = .014; this.pass(this.rad, this.g1); } else f.uGod.value = 0;
    f.tG.value = this.g1.texture;
    const D = this.down.uniforms; let src = this.cmp; this.bl.forEach((t, i) => { D.tC.value = src.texture; D.e.value.set(1 / src.width, 1 / src.height); D.uT.value = i ? 0 : 1.05; this.pass(this.down, t); src = t; });
    const P = this.up.uniforms; for (let i = 4; i >= 0; i--) { P.tC.value = src.texture; P.tB.value = this.bl[i].texture; P.e.value.set(1 / src.width, 1 / src.height); this.pass(this.up, this.bu[i]); src = this.bu[i]; }
    f.tC.value = this.cmp.texture; f.tB.value = src.texture; f.uAsp.value = this.w / this.h; f.e.value.set(1 / this.w, 1 / this.h); this.pass(this.fin, null); r.autoClear = true;
  }
}
