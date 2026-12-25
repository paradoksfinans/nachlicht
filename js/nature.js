// Gelände, Gras, Wasser, Himmel, Bäume, Felsen
import * as THREE from 'three';
import { SIZE, HALF, N, M, CELL, H, NX, NZ, POI, rng, noise, fbm, heightAt, forestAt, pathAt, slopeAt, deadZone, smooth, solids, clamp } from './world.js';
import { PLATES } from './data.js';
import { U, HEAD, SKY, patch, BLEACH, Build, mat4, propMat } from './shade.js';

export function makeTerrain() {
  const g = new THREE.BufferGeometry(), p = new Float32Array(M * M * 3), n = new Float32Array(M * M * 3), idx = new Uint32Array(N * N * 6); let q = 0;
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const k = j * M + i; p.set([i * CELL - HALF, H[k], j * CELL - HALF], k * 3); n.set([NX[k], Math.sqrt(1 - NX[k] ** 2 - NZ[k] ** 2), NZ[k]], k * 3); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * M + i, b = a + 1, c = a + M, d = c + 1; idx.set([a, c, b, b, c, d], q); q += 6; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const m = new THREE.MeshStandardMaterial({ roughness: 1 });
  patch(m, { id: 'terrain', fColor: `
    vec4 bio=texture2D(uBio,WUV(vW.xz)); vec3 wn=normalize(vWN);
    vec4 n1=texture2D(uNoise,vW.xz*.035),n2=texture2D(uNoise,vW.xz*.21),n3=texture2D(uNoise,vW.xz*.9);
    vec3 rk=tri(vW,wn,.09),rk2=tri(vW,wn,.42);
    float hgt=vW.y+(n1.r-.5)*1.6;
    vec3 sand=mix(vec3(.62,.49,.32),vec3(.74,.63,.45),n2.r)*(.86+.28*n3.b);
    vec3 grass=mix(vec3(.10,.17,.035),vec3(.25,.28,.07),smoothstep(.3,.7,n1.r))*(.6+.7*n2.r);
    vec3 forest=mix(vec3(.13,.085,.045),vec3(.10,.13,.04),n2.r)*(.6+.8*n3.r);
    vec3 path=mix(vec3(.33,.25,.16),vec3(.46,.37,.25),n2.r)*(.75+.5*n3.b);
    float strata=.8+.35*sin(vW.y*2.3+rk.r*9.);
    vec3 rock=mix(vec3(.23,.215,.20),vec3(.42,.385,.335),rk2.r)*(.55+.8*rk.r)*strata;
    vec3 ash=mix(vec3(.075,.05,.048),vec3(.21,.12,.10),n2.r)*(.6+.8*n3.r); float crk=smoothstep(.09,.0,n2.g)*bio.g;
    vec3 salt=mix(vec3(.70,.74,.76),vec3(.92,.95,.97),n2.r)*(.85+.2*smoothstep(0.,.15,texture2D(uNoise,vW.xz*.07).g));
    float sS=1.-smoothstep(1.7,3.1,hgt);
    vec3 c=mix(grass,forest,bio.r*.8); c=mix(c,path,bio.a*.9); c=mix(c,sand,sS); c=mix(c,ash,bio.g); c=mix(c,salt,bio.b*.92);
    float st=smoothstep(.78,.66,wn.y+(rk2.r-.5)*.16); vec3 rc=mix(rock,rock*vec3(.62,.42,.38),bio.g); c=mix(c,rc,st);
    float wetl=smoothstep(1.1,.15,vW.y+(n2.r-.5)*.5); c*=1.-wetl*.45; c*=1.-uWet*.3;
    if(vW.y<0.) { float cs=pow(texture2D(uNoise,vW.xz*.12+uTime*.012).a*texture2D(uNoise,vW.xz*.17-uTime*.01).a,2.); c+=cs*uSunCol*.12*smoothstep(-5.,-.3,vW.y); }
    diffuseColor.rgb=c; ${BLEACH}
    vec2 gE=vec2(1./256.,0.); vec2 gA=vW.xz*.21,gB=vW.xz*.62;
    vec2 gd=vec2(texture2D(uNoise,gA+gE.xy).r-texture2D(uNoise,gA-gE.xy).r,texture2D(uNoise,gA+gE.yx).r-texture2D(uNoise,gA-gE.yx).r)*2.6
      +vec2(texture2D(uNoise,gB+gE.xy).r-texture2D(uNoise,gB-gE.xy).r,texture2D(uNoise,gB+gE.yx).r-texture2D(uNoise,gB-gE.yx).r)*1.7*smoothstep(45.,6.,distance(vW,cameraPosition));`,
    fRough: 'roughnessFactor=mix(mix(1.,.42,max(wetl,uWet*.7)),.62,bio.b*(1.-st));',
    fNormal: 'normal=normalize(normal-mat3(viewMatrix)*vec3(gd.x,0.,gd.y)*(1.-st)); if(st>.01) normal=rough(normal,triG(vW,wn,.05)*9.+triG(vW,wn,.23)*6.,wn,st);',
    fEmit: 'totalEmissiveRadiance+=vec3(1.,.22,.04)*crk*smoothstep(.5,1.,lifeAt(vW.xz))*(1.1+.7*sin(uTime+vW.x*.4))*smoothstep(26.,6.,distance(vW.xz,vec2(' + POI.crater.x.toFixed(1) + ',' + POI.crater.z.toFixed(1) + ')));' });
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.castShadow = true; return mesh;
}

export function makeGrass(count, span) {
  const g = new THREE.InstancedBufferGeometry(), v = [], ix = []; const S = 3;
  for (let i = 0; i <= S; i++) { const t = i / S; if (i < S) v.push(-1, t, 0, 1, t, 0); else v.push(0, 1, 0); }
  for (let i = 0; i < S - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } ix.push((S - 1) * 2, (S - 1) * 2 + 1, S * 2);
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix);
  const o = new Float32Array(count * 4), r = rng(5); for (let i = 0; i < count * 4; i++) o[i] = r();
  g.setAttribute('off', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = count;
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  patch(m, { id: 'grass' + span, vHead: 'attribute vec4 off; varying vec3 vGc; varying float vT;',
    vPos: `const float SP=${span.toFixed(1)}; vec2 q=off.xy*SP; vec2 w2=mod(q-uCam.xz,SP)-SP*.5+uCam.xz;
      vec4 ht=texture2D(uHT,WUV(w2)); float lf=lifeAt(w2); vec4 nn=texture2D(uNoise,w2*.02);
      float dist=length(w2-uCam.xz); float keep=smoothstep(SP*.5,SP*.36,dist)*step(off.z*.97+.03,ht.a);
      float hh=(.36+.6*off.w)*(.5+nn.r*1.25)*keep*mix(.32,1.,lf); float t=position.y; vT=t;
      float fl=step(.965,off.z*.5+fract(off.w*7.)*.5)*step(.5,lf)*step(.42,nn.a); hh*=1.+fl*.5;
      float an=off.w*40.; vec2 dir=vec2(cos(an),sin(an));
      float wv=texture2D(uNoise,w2*.016-uTime*vec2(.035,.02)*uWind).r-.42; vec2 bend=vec2(.8,.5)*wv*1.5*uWind+dir*.28+sin(uTime*3.+off.z*30.)*.035;
      vec2 pd=w2-uPlayer.xz; float pl=length(pd); bend+=pd/max(pl,.1)*smoothstep(1.3,.2,pl)*1.2;
      float wd=(.022+.018*off.z)*(1.+dist*.045)*(1.-t*.75); wd=mix(wd,.05*smoothstep(.6,.95,t)+.008,fl);
      transformed=vec3(w2.x+dir.y*position.x*wd+bend.x*hh*t*t,ht.r-.03+hh*t*(1.-.18*length(bend)),w2.y-dir.x*position.x*wd+bend.y*hh*t*t); if(hh<.06) transformed=vec3(0.,-900.,0.);
      vec3 gc=mix(mix(vec3(.16,.25,.045),vec3(.42,.42,.11),smoothstep(.35,.7,nn.r)),vec3(.62,.55,.22),fract(off.w*13.)*.35);
      vec3 fc=off.w<.3?vec3(.95,.30,.18):off.w<.6?vec3(.92,.86,.95):off.w<.8?vec3(.98,.72,.12):vec3(.42,.36,.95);
      vGc=mix(gc*(.30+.85*t),fc,fl*smoothstep(.55,.75,t)); vGc=mix(vec3(dot(vGc,vec3(.33))*1.5+.06),vGc,smoothstep(.1,.9,lf));`,
    fHead: 'varying vec3 vGc; varying float vT;', fColor: 'diffuseColor.rgb=vGc;', fNormal: 'normal=normalize(mat3(viewMatrix)*vec3(0.,1.,0.));',
    fLight: 'reflectedLight.directDiffuse+=reflectedLight.directDiffuse*pow(max(dot(normalize(vW-cameraPosition),uSun),0.),4.)*1.6*vT;' });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; return mesh;
}

export function makeSky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: HEAD + SKY + `varying vec3 vD;
    void main(){ vec3 d=normalize(vD); vec3 c=skyBase(d);
      if(uNight>.01&&d.y>-.05){ vec3 a=d; float ang=uTime*.004; a.xy=mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*a.xy;
        vec3 sp=a*150.; vec3 id=floor(sp); vec3 fr=fract(sp)-.5; float h=hash1(id.xy+id.z*17.3); float st=smoothstep(.32,.0,length(fr))*step(.985,h);
        float mw=exp(-pow(dot(a,normalize(vec3(.5,.35,-.8)))*3.2,2.)); vec2 mu=vec2(atan(a.x,a.z),a.y)*.7; float md=texture2D(uNoise,mu).r*texture2D(uNoise,mu*2.3).r;
        c+=uNight*(st*(.6+3.*fract(h*91.))*vec3(.8+.4*fract(h*37.),.9,1.1)*(.7+.3*sin(uTime*3.+h*900.))+mw*md*vec3(.30,.34,.62)*.8); }
      if(uAurora>.01&&d.y>.04){ vec3 au=vec3(0.); for(int i=0;i<14;i++){ float f=float(i)/14.; vec2 p=d.xz/(d.y+.08)*(.55+f*.5); float w=texture2D(uNoise,p*.05+vec2(uTime*.0012,0.)).a; float b=smoothstep(.78,.97,w); b*=.5+.8*texture2D(uNoise,vec2(p.x*.35+p.y*.1,uTime*.01)).r;
        au+=b*mix(vec3(.08,.95,.5),vec3(.6,.15,.95),f)*(1.-f)*.16; } c+=au*uAurora*smoothstep(.04,.35,d.y); }
      float s=dot(d,uSun); c+=uSunCol*smoothstep(.99955,.9998,s)*18.*uSunVis;
      float mo=dot(d,uMoon); if(mo>.9988){ vec3 rt=normalize(cross(uMoon,vec3(0.,1.,0.)));vec3 up=cross(rt,uMoon); vec2 uv=vec2(dot(d,rt),dot(d,up))*20.; float cr=texture2D(uNoise,uv*.22+.4).r; c=mix(c,vec3(1.5,1.55,1.7)*(.55+.75*cr),smoothstep(.9988,.99895,mo)*smoothstep(-.02,.05,uMoon.y)); }
      vec4 cl=clouds(d); c=mix(c,cl.rgb,cl.a);
      if(uRainbow>.01){ float a=degrees(acos(clamp(dot(d,-uSun),-1.,1.))); float x=(a-39.5)/3.6; vec3 rb=clamp(1.-abs(vec3(x-.85,x-.5,x-.15))*2.7,0.,1.); c+=rb*rb*uRainbow*.55*smoothstep(-.02,.05,d.y); }
      gl_FragColor=vec4(c,1.);
    }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 24), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}

export function makeWater(reflect) {
  const R = 110, S = 128, p = [], ix = [];
  for (let i = 0; i <= R; i++) { const r = i === 0 ? 0 : .8 * i * Math.pow(1.043, i); for (let j = 0; j < S; j++) { const a = j / S * Math.PI * 2; p.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
  for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S, c = a + S, d = b + S; ix.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const u = { ...U, uRefl: { value: reflect ? reflect.texture : null }, uRM: { value: new THREE.Matrix4() }, uShadowA: { value: new THREE.Vector4() }, uShadowOn: { value: 0 } };
  const m = new THREE.ShaderMaterial({ transparent: true, uniforms: u, defines: reflect ? { REFL: 1 } : {},
    vertexShader: HEAD + `varying vec3 vP;varying float vD0; uniform mat4 uRM; varying vec4 vR;
    void main(){ vec3 p=position; p.xz+=floor(uCam.xz/2.)*2.; vec2 uv=WUV(p.xz); float gh=(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)?-12.:texture2D(uHT,uv).r; float am=smoothstep(.3,7.,-gh)*(.55+.6*uWind);
      if(distance(p.xz,vec2(${POI.lake.x}.,${POI.lake.z}.))<45.) am*=.08; float D=length(p.xz-uCam.xz); am*=smoothstep(420.,60.,D);
      float w1=dot(p.xz,vec2(.13,.07))+uTime*1.1,w2=dot(p.xz,vec2(-.09,.21))+uTime*1.5,w3=dot(p.xz,vec2(.31,-.22))+uTime*2.1;
      p.y+=am*(sin(w1)*.34+sin(w2)*.2+sin(w3)*.09); vP=p; vR=uRM*vec4(p.x,0.,p.z,1.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: HEAD + SKY + `varying vec3 vP;varying vec4 vR; uniform sampler2D uRefl; uniform vec4 uShadowA; uniform float uShadowOn;
    vec2 wv(vec2 p,float s,vec2 v){ vec2 q=p*s+uTime*v; float e=.012; float a=texture2D(uNoise,q).r; return vec2(texture2D(uNoise,q+vec2(e,0.)).r-a,texture2D(uNoise,q+vec2(0.,e)).r-a)/e; }
    void main(){ vec2 uv=WUV(vP.xz); float gh=(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)?-12.:texture2D(uHT,uv).r; float dep=max(vP.y-gh,0.); float D=distance(vP,cameraPosition);
      bool lake=distance(vP.xz,vec2(${POI.lake.x}.,${POI.lake.z}.))<45.; float ws=lake?.16:(.6+.4*uWind);
      vec2 g=wv(vP.xz,.021,vec2(.012,.008))*.045*mix(1.,.35,smoothstep(120.,420.,D))+wv(vP.xz,.075,vec2(-.02,.017))*.03*smoothstep(260.,30.,D)+wv(vP.xz,.29,vec2(.05,-.04))*.02*smoothstep(50.,4.,D); g*=ws*(1.+uWet*.8);
      vec3 n=normalize(vec3(-g.x,1.,-g.y)*vec3(3.,1.,3.)); vec3 V=normalize(cameraPosition-vP); float fr=.02+.98*pow(1.-max(dot(n,V),0.),5.);
      vec3 rd=reflect(-V,n); rd.y=abs(rd.y)+.01; vec3 rf=skyBase(rd); vec4 cl=clouds(rd); rf=mix(rf,cl.rgb,cl.a*.8);
      #ifdef REFL
      vec4 rr=texture2D(uRefl,vR.xy/vR.w+g*vec2(.28,.34)); rf=mix(rf,rr.rgb,rr.a*.95);
      #endif
      vec3 L=uSun.y>-.02?uSun:uMoon; vec3 hv=normalize(L+V); float fd=smoothstep(20.,170.,D); float sp=pow(max(dot(n,hv),0.),mix(420.,90.,fd))*mix(9.,1.1,fd)+pow(max(dot(n,hv),0.),60.)*.18; vec3 lc=uSun.y>-.02?uSunCol*uSunVis:uMoonGlow*3.;
      float lum=.10+.9*clamp(uHor.g+uZen.g,0.,1.2);
      vec3 deep=vec3(.012,.075,.115),shal=vec3(.07,.36,.36); vec3 body=mix(shal,deep,1.-exp(-dep*.42))*lum; body+=vec3(.02,.22,.18)*lum*pow(max(dot(rd,-V*vec3(-1.,0.,-1.)),0.),2.)*smoothstep(.0,.5,vP.y)*.6;
      float lf=lifeAt(vP.xz); body=mix(vec3(dot(body,vec3(.4))),body,lf*.7+.3);
      vec3 c=mix(body,rf,fr)+sp*lc;
      float fn=texture2D(uNoise,vP.xz*.16+uTime*.018).g*texture2D(uNoise,vP.xz*.37-uTime*.02).b; float ed=smoothstep(.75,.0,dep);
      float ln=smoothstep(.55,1.,sin(dep*5.5-uTime*1.4+texture2D(uNoise,vP.xz*.05).r*9.))*smoothstep(1.6,.2,dep); float fo=clamp(ed*smoothstep(.05,.22,fn+ed*.12)+ln*smoothstep(.08,.25,fn)*.8,0.,1.)*(lake?.35:1.);
      c=mix(c,vec3(.95,.97,1.)*(lum*.85+.02),fo*.85);
      if(uShadowOn>0.){ vec2 q=vP.xz-uShadowA.xy; float al=dot(q,uShadowA.zw),ac=abs(q.x*uShadowA.w-q.y*uShadowA.z); float w=smoothstep(4.6,3.6,ac+(texture2D(uNoise,vP.xz*.1).r-.5)*1.2)*step(0.,al)*smoothstep(uShadowOn+1.,uShadowOn-3.,al);
        float ed2=w*(1.-w)*4.; c=mix(c,vec3(.006,.006,.018)+rf*.05,w*.93)+ed2*vec3(.55,.35,1.)*.9; dep=max(dep,w*5.); }
      gl_FragColor=vec4(c,clamp(max(fo,mix(.0,1.,1.-exp(-dep*1.15))+fr*.6)*smoothstep(0.,.06,dep),0.,1.)); }` });
  const w = new THREE.Mesh(g, m); w.frustumCulled = false; w.renderOrder = 2; return w;
}

// ---------- Bäume ----------
function leafTexture(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), r = rng(kind === 'pine' ? 8 : 3);
  if (kind === 'pine') {
    x.lineCap = 'round'; for (let b = 0; b < 5; b++) { const a0 = -Math.PI / 2 + (b - 2) * .42, L = 118 - Math.abs(b - 2) * 16;
      for (let i = 4; i < L; i += 2.2) { const px = 128 + Math.cos(a0) * i, py = 236 + Math.sin(a0) * i * 1.75, nl = 26 * (1 - i / L * .75); for (const s of [-1, 1]) { const g = 130 + r() * 120; x.strokeStyle = `rgb(${g * .8},${g},${g * .75})`; x.lineWidth = 2.4; x.beginPath(); x.moveTo(px, py); const a = a0 + s * (.75 + r() * .3); x.lineTo(px + Math.cos(a) * nl, py + Math.sin(a) * nl); x.stroke(); } } }
  } else for (let i = 0; i < 150; i++) {
    const a = r() * 6.28, q = Math.sqrt(r()) * 92, px = 128 + Math.cos(a) * q, py = 128 + Math.sin(a) * q, s = 9 + r() * 9, g = 140 + r() * 115;
    x.save(); x.translate(px, py); x.rotate(a + r() * 2 - 1); x.fillStyle = `rgb(${g * .92},${g},${g * .7})`; x.beginPath(); x.moveTo(-s, 0); x.quadraticCurveTo(0, -s * .75, s, 0); x.quadraticCurveTo(0, s * .75, -s, 0); x.fill(); x.strokeStyle = 'rgba(40,50,20,.35)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-s, 0); x.lineTo(s, 0); x.stroke(); x.restore();
  }
  // Farbe unter transparente Pixel ziehen, damit Ränder nicht dunkel werden
  const im = x.getImageData(0, 0, 256, 256), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = 165; d[i + 1] = 185; d[i + 2] = 135; d[i + 3] = 0; }
  const t = new THREE.DataTexture(new Uint8Array(d), 256, 256); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function cards(list, up) { // list: {p,s,n}
  const P = [], Nn = [], Uu = [], C = [], r = rng(list.length); const a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  for (const l of list) {
    if (l.dir) { b.copy(l.dir).normalize(); a.set(r() - .5, (r() - .5) * .4, r() - .5).cross(b).normalize(); }
    else { n.set(r() - .5, r() - .5, r() - .5).normalize(); a.set(r() - .5, r() - .5, r() - .5).cross(n).normalize(); b.copy(n).cross(a).normalize(); }
    const q = [[-1, up ? 0 : -1], [1, up ? 0 : -1], [1, up ? 2 : 1], [-1, up ? 0 : -1], [1, up ? 2 : 1], [-1, up ? 2 : 1]];
    for (const [u, v] of q) { P.push(l.p.x + (a.x * u + b.x * v) * l.s, l.p.y + (a.y * u + b.y * v) * l.s, l.p.z + (a.z * u + b.z * v) * l.s); Nn.push(l.n.x, l.n.y, l.n.z); Uu.push(u * .5 + .5, up ? 1 - v * .5 : v * .5 + .5); C.push(l.p.x, l.p.y, l.p.z); }
  }
  const g = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', P, 3], ['normal', Nn, 3], ['uv', Uu, 2], ['cen', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); g.computeBoundingSphere(); return g;
}
function treeKind(kind, seed) {
  const r = rng(seed), B = new Build(), L = []; const V = (x, y, z) => new THREE.Vector3(x, y, z);
  if (kind === 'pine') {
    const h = 10.5 + r() * 2.5; B.tube([[0, -.6, 0], [.08, h * .3, .05], [-.05, h * .7, 0], [0, h, 0]], .32, .04, 0x4a3323, 7);
    for (let y = 1.9; y < h; y += .46) { const R = 2.9 * Math.pow(1 - (y - 1.4) / (h - .6), .8) + .25, k = Math.max(4, Math.round(R * 3.3)), o = r() * 6; for (let i = 0; i < k; i++) { const a = o + i / k * 6.283 + r() * .3, s = R * (.8 + r() * .35), d = V(Math.cos(a), -.22 + (y / h) * .5, Math.sin(a)); L.push({ p: V(Math.cos(a) * s * .12, y, Math.sin(a) * s * .12), s: s * .55, dir: d, n: V(d.x * .8, .75, d.z * .8).normalize() }); } }
    return { trunk: B.geo(), leaf: cards(L, true), leafLo: cards(L.filter((_, i) => i % 3 === 0).map(l => ({ ...l, s: l.s * 1.45 })), true), h, r: .34 };
  }
  const h = kind === 'dead' ? 6 + r() * 3 : 5.4 + r() * 2, bark = kind === 'birch' ? 0xcfc8b8 : kind === 'dead' ? 0x1d1816 : 0x5a4331, lx = (r() - .5) * 1.4, lz = (r() - .5) * 1.4;
  B.tube([[0, -.6, 0], [lx * .2, h * .3, lz * .1], [lx * .7, h * .65, lz * .8], [lx, h, lz]], kind === 'birch' ? .24 : .42, .1, bark, 8); for (let i = 0; i < 5; i++) { const a = i * 1.26 + r(); B.tube([[0, .35, 0], [Math.cos(a) * .4, .08, Math.sin(a) * .4], [Math.cos(a) * 1, -.3, Math.sin(a) * 1]], .16, .05, bark, 5); }
  const nb = kind === 'birch' ? 9 : 8;
  for (let i = 0; i < nb; i++) {
    const t = .42 + .55 * i / nb, a = i * 2.4 + r(), len = (kind === 'birch' ? 1.7 : 2.9) * (1.15 - t * .5) * (.8 + r() * .5), bx = lx * t * .9, bz = lz * t * .9, by = h * t;
    const e = V(bx + Math.cos(a) * len, by + len * (.55 + r() * .4), bz + Math.sin(a) * len); B.tube([[bx, by, bz], [(bx + e.x) / 2, by + len * .2, (bz + e.z) / 2], [e.x, e.y, e.z]], .15, .03, bark, 5);
    if (kind === 'dead') { for (let j = 0; j < 3; j++) B.tube([[e.x, e.y, e.z], [e.x + (r() - .5) * 1.4, e.y + r(), e.z + (r() - .5) * 1.4]], .035, .01, bark, 4); continue; }
    const cr = kind === 'birch' ? 1.15 : 1.75; for (let j = 0; j < (kind === 'birch' ? 17 : 24); j++) { const d = V(r() - .5, r() - .42, r() - .5).normalize(), q = cr * Math.cbrt(r()); const p = V(e.x + d.x * q, e.y + d.y * q * .75, e.z + d.z * q); L.push({ p, s: .46 + r() * .34, n: V(p.x - lx * .6, (p.y - h * .72) * 1.1 + .5, p.z - lz * .6).normalize() }); }
  }
  if (!L.length) return { trunk: B.geo(), leaf: null, h, r: .4 };
  return { trunk: B.geo(), leaf: cards(L), leafLo: cards(L.filter((_, i) => i % 4 === 0).map(l => ({ ...l, s: l.s * 1.85 }))), h, r: kind === 'birch' ? .28 : .45 };
}
function leafMat(kind, tex) {
  const cols = { oak: [[.15, .25, .045], [.36, .36, .07]], birch: [[.30, .36, .08], [.62, .50, .12]], pine: [[.055, .125, .065], [.12, .19, .075]] }[kind], v = a => `vec3(${a.map(n => n.toFixed(3))})`;
  const vPos = `float lf=smoothstep(.1,.9,lifeAt(iPos.xz)); transformed=cen+(transformed-cen)*mix(${kind === 'pine' ? '.55' : '.22'},1.,lf);
    float sw=(sin(uTime*1.3+iPos.x+cen.y*.7)*.05+sin(uTime*3.7+cen.x*3.+cen.z*2.)*.025)*uWind; transformed+=vec3(sw,sw*.4,sw*.7)*cen.y*.17;`;
  const m = new THREE.MeshLambertMaterial({ map: tex, alphaTest: .42, side: THREE.DoubleSide });
  patch(m, { id: 'leaf' + kind, vHead: 'attribute vec3 cen;', vPos, fColor: `diffuseColor.rgb*=mix(${v(cols[0])},${v(cols[1])},clamp(vI*.75+texture2D(uNoise,vW.xz*.03).r*.5-.1,0.,1.))*1.75; ${BLEACH}`,
    fNormal: 'normal=normalize((viewMatrix*vec4(vWN,0.)).xyz);',
    fLight: 'reflectedLight.directDiffuse+=diffuseColor.rgb*uSunCol*uSunVis*pow(max(dot(normalize(vW-cameraPosition),uSun),0.),5.)*.55; reflectedLight.indirectDiffuse*=.62+.5*smoothstep(-.4,.8,vWN.y);' });
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: .42, side: THREE.DoubleSide }); patch(d, { id: 'leafd' + kind, depth: true, vHead: 'attribute vec3 cen;', vPos }); return { m, d };
}
function rockGeo(seed, sq = .75) {
  const g = new THREE.IcosahedronGeometry(1, 5), a = g.attributes.position, v = new THREE.Vector3(), r = rng(seed), planes = [...Array(9)].map(() => ({ n: new THREE.Vector3(r() - .5, r() - .5, r() - .5).normalize(), d: .62 + r() * .25 }));
  for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).normalize(); let R = 1.06; for (const p of planes) { const q = v.dot(p.n); if (q > .01) R = Math.min(R, p.d / q); } R += fbm(v.x * 2 + seed, v.y * 2 + v.z * 2.3, 3) * .13; a.setXYZ(i, v.x * R, v.y * R * sq, v.z * R); }
  // glatte Normalen über gemeinsame Punkte
  g.computeVertexNormals(); const map = new Map(), n = g.attributes.normal, k = i => `${a.getX(i).toFixed(3)},${a.getY(i).toFixed(3)},${a.getZ(i).toFixed(3)}`;
  for (let i = 0; i < a.count; i++) { const q = k(i), s = map.get(q) || map.set(q, new THREE.Vector3()).get(q); s.x += n.getX(i); s.y += n.getY(i); s.z += n.getZ(i); }
  for (let i = 0; i < a.count; i++) { const s = map.get(k(i)).clone().normalize(); n.setXYZ(i, s.x, s.y, s.z); }
  return new Build().add(g, null, 0x8f877b).geo();
}

const CH = 80;
export class Forest {
  constructor(scene, dens, hiDist) {
    this.items = []; this.chunks = new Map(); this.hi = hiDist; this.scene = scene; this.loose = [];
    const texO = leafTexture('oak'), texP = leafTexture('pine'); this.bark = propMat({ moss: .5 }); this.rockM = propMat({ moss: 1, rough: .93 });
    const K = this.K = {}; const def = (n, k, s) => { const t = treeKind(k, s); if (t.leaf) { const lm = leafMat(k, k === 'pine' ? texP : texO); t.lm = lm.m; t.ld = lm.d; } t.type = 'tree'; K[n] = t; };
    def('oak0', 'oak', 11); def('oak1', 'oak', 23); def('pine0', 'pine', 5); def('pine1', 'pine', 9); def('birch0', 'birch', 31); def('birch1', 'birch', 37); def('dead0', 'dead', 3); def('dead1', 'dead', 17);
    for (let i = 0; i < 3; i++) K['rock' + i] = { trunk: rockGeo(i * 7 + 2, .7 + i * .14), type: 'rock', h: 1.2, r: .8 };
    const r = rng(2024), avoid = [[POI.start, 15], [POI.lake, 33], [POI.tower, 20], [POI.mono, 13], [POI.hut, 13]], put = [];
    const keepOut = [...PLATES.map(p => [p.x, p.z, 4.5]), [POI.crater.x + Math.cos(POI.crater.gap) * 42, POI.crater.z + Math.sin(POI.crater.gap) * 42, 15], [POI.grove.x + Math.cos(POI.grove.gap) * 40, POI.grove.z + Math.sin(POI.grove.gap) * 40, 12]];
    const want = Math.round(560 * dens);
    for (let t = 0, c = 0; t < 24000 && c < want; t++) {
      const x = (r() - .5) * 420, z = (r() - .5) * 420, h = heightAt(x, z); if (h < 2.7 || slopeAt(x, z) > .2 || pathAt(x, z) > .05) continue;
      if (avoid.some(([p, d]) => Math.hypot(x - p.x, z - p.z) < d)) continue;
      const [cr, gr, sa] = deadZone(x, z), f = forestAt(x, z); if (sa > .4) continue; const cd = Math.hypot(x - POI.crater.x, z - POI.crater.z), gd = Math.hypot(x - POI.grove.x, z - POI.grove.z); if (cd < 40 || gd < 13 || (Math.abs(gd - 30) < 9)) continue;
      if (keepOut.some(([a, b, d]) => Math.hypot(a - x, b - z) < d)) continue;
      if (r() > .1 + f * .95 + gr * .35 + cr * .15) continue; const md = 3 + (1 - f) * 2.5; if (put.some(p => Math.abs(p[0] - x) < md && Math.hypot(p[0] - x, p[1] - z) < md)) continue;
      put.push([x, z]); c++; const v = r() < .5 ? 0 : 1; const kind = cr > .35 ? 'dead' : gr > .3 ? 'birch' : (h > 11 || z < -60 || r() < .16) ? 'pine' : r() < .16 ? 'birch' : 'oak';
      this.put(kind + v, x, z, .8 + r() * .55, r() * 6.28);
    }
    for (let t = 0, c = 0; t < 9000 && c < 210 * dens; t++) {
      const x = (r() - .5) * 440, z = (r() - .5) * 440, h = heightAt(x, z); if (h < -1.2 || pathAt(x, z) > .02) continue; if (avoid.some(([p, d]) => Math.hypot(x - p.x, z - p.z) < d * .75) || Math.hypot(x - POI.islet.x, z - POI.islet.z) < 22 || keepOut.some(([a, b, d]) => Math.hypot(a - x, b - z) < d)) continue;
      if (r() > .25 + slopeAt(x, z) * 2.5 + (h < 1.5 ? .25 : 0)) continue; c++; this.put('rock' + (r() * 3 | 0), x, z, .55 + r() * r() * 2.6, r() * 6.28);
    }
  }
  put(k, x, z, s, ry, y) {
    const K = this.K[k], rock = K.type === 'rock'; const it = { k, type: K.type, x, z, y: y ?? heightAt(x, z) - (rock ? s * .12 : 0), s, ry, h: K.h * s, on: true, shadow: true };
    it.solid = solids.add(x, z, K.r * s, 0); it.solid.top = it.y + (rock ? s * .7 : 50); this.items.push(it);
    const c = Math.floor((x + HALF) / CH) + ',' + Math.floor((z + HALF) / CH), ck = c + k; let q = this.chunks.get(ck); if (!q) this.chunks.set(ck, q = { k, list: [], cx: (Math.floor((x + HALF) / CH) + .5) * CH - HALF, cz: (Math.floor((z + HALF) / CH) + .5) * CH - HALF }); it.c = q; it.i = q.list.push(it) - 1; return it;
  }
  mtx(it) { return mat4(it.x, it.y, it.z, 0, it.ry, 0, it.s); }
  build() {
    for (const q of this.chunks.values()) {
      const K = this.K[q.k], mk = (g, m, d) => { const im = new THREE.InstancedMesh(g, m, q.list.length); q.list.forEach((it, i) => im.setMatrixAt(i, this.mtx(it))); im.castShadow = im.receiveShadow = true; if (d) im.customDepthMaterial = d; im.computeBoundingSphere(); this.scene.add(im); return im; };
      q.t = mk(K.trunk, K.type === 'rock' ? this.rockM : this.bark); if (K.leaf) { q.a = mk(K.leaf, K.lm, K.ld); q.b = mk(K.leafLo, K.lm, K.ld); }
    }
  }
  setOn(it, on) { it.on = on; it.solid.on = on; const m = on ? this.mtx(it) : new THREE.Matrix4().makeScale(0, 0, 0); for (const k of ['t', 'a', 'b']) if (it.c[k]) { it.c[k].setMatrixAt(it.i, m); it.c[k].instanceMatrix.needsUpdate = true; } }
  // Einzelstück lösen: zum Fallen oder Schweben
  detach(it) {
    this.setOn(it, false); const K = this.K[it.k], g = new THREE.Group(); g.position.set(it.x, it.y, it.z); g.rotation.y = it.ry; g.scale.setScalar(it.s);
    const a = new THREE.Mesh(K.trunk, K.type === 'rock' ? this.rockM : this.bark); a.castShadow = true; a.receiveShadow = true; g.add(a); if (K.leaf) { const b = new THREE.Mesh(K.leaf, K.lm); b.customDepthMaterial = K.ld; b.castShadow = true; g.add(b); } this.scene.add(g); return g;
  }
  update(cam) { for (const q of this.chunks.values()) if (q.a) { const n = Math.hypot(cam.x - q.cx, cam.z - q.cz) < this.hi; q.a.visible = n; q.b.visible = !n; } }
  near(p, R) { let b = null, bd = R; for (const it of this.items) { if (!it.on) continue; const d = Math.hypot(it.x - p.x, it.z - p.z) - (it.type === 'rock' ? it.s * .8 : 0); if (d < bd) { bd = d; b = it; } } return b; }
}
