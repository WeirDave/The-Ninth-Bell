// The look of magic: spell circles, fire, shock waves, columns of light, ice, lightning, trails, and the wards that stay on a creature while a spell lasts.
// Every shape is drawn by a small shader. Methods are mixed into FX. `up(t)` on a temporary object runs from 0 to 1 over its life.
import * as THREE from 'three';
import { U } from './gfx.js';
const R = (a, b) => a + Math.random() * (b - a),
  T = { value: 0 },
  V = (x, y, z) => new THREE.Vector3(x, y, z),
  out = t => 1 - (1 - t) ** 3;
const NOISE = `float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}float fb(vec3 p){return n3(p)*.5+n3(p*2.1+3.)*.28+n3(p*4.3+7.)*.15+n3(p*8.7)*.07;}`;
const HEAD = `varying vec2 uq;varying vec3 n,e,o;uniform float t,T,s,k,m;uniform vec3 c,d;`;
const VERT = `${HEAD}${NOISE}void main(){uq=uv;o=position;vec3 p=position;#PUSH\nvec4 w=modelViewMatrix*vec4(p,1.);n=normalize(normalMatrix*normal);e=normalize(-w.xyz);gl_Position=projectionMatrix*w;}`;
const RAMP = `vec3 fire(float q){return q>.66?mix(vec3(1.2,.3,.03),vec3(1.7,.92,.26),(q-.66)*3.):q>.33?mix(vec3(.55,.07,.01),vec3(1.2,.3,.03),(q-.33)*3.):mix(vec3(.03,.015,.012),vec3(.55,.07,.01),q*3.);}`;
const LINE = `float ln(float x,float w){return smoothstep(w,w*.25,abs(x))+smoothstep(w*5.,0.,abs(x))*.22;}float sg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,r=b-a;return length(q-r*clamp(dot(q,r)/dot(r,r),0.,1.));}float hs(float x){return fract(sin(x*91.7+s)*4373.1);}`;
const SH = {
  // k: 0 arcane, 1 holy, 2 a plain circle of runes
  sigil: [
    `${LINE}mat2 ro(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}float poly(vec2 p,float m,float r){float a=atan(p.x,p.y),q=6.2832/m;return cos(floor(.5+a/q)*q-a)*length(p)-r;}
void main(){vec2 p=(u-.5)*2.06;float r=length(p),a=atan(p.y,p.x);if(r>1.03)discard;float v=0.,zz=22./m,sp=T*.25+s;v+=ln(r-.98,.014*zz)+ln(r-.89+.09*zz,.01*zz)*.9;vec2 q=ro(sp)*p;float aa=atan(q.y,q.x)/6.2832*m,id=floor(aa),y=(r-.89)/(.06*zz),x=(fract(aa)-.5)*3.6;vec2 g=vec2(x,y);
float gl=1.;if(abs(y)<1.35&&abs(x)<1.3){vec2 A=vec2(-.7,-1.),B=vec2(.7,-1.),C=vec2(-.7,1.),D=vec2(.7,1.),M=vec2(0.,1.),N=vec2(0.,-1.);float f=hs(id),h=hs(id+31.),j=hs(id+57.);gl=min(gl,f<.35?sg(g,M,N):f<.7?sg(g,A,C):sg(g,B,D));gl=min(gl,h<.3?sg(g,A,D):h<.6?sg(g,M,D*.6):sg(g,C,vec2(.7,.1)));gl=min(gl,j<.5?sg(g,vec2(-.7,0.),vec2(.7,-.3)):sg(g,N,vec2(.7,-.2)));v+=smoothstep(.3,.1,gl)*1.1;}
if(k<.5){vec2 z=ro(-sp*1.6)*p;v+=ln(poly(z,3.,.4),.011)*step(r,.81)+ln(poly(-z,3.,.4),.011)*step(r,.81)+ln(r-.4,.009)+ln(r-.17,.012);v+=smoothstep(.5,0.,r)*.12;}else if(k<1.5){float w=abs(fract(a/6.2832*12.+sp*.4)-.5);v+=ln(r-.46,.011)+smoothstep(.09,.0,w*r)*smoothstep(.8,.46,r)*step(.46,r)*.8;vec2 z=abs(p);v+=smoothstep(.055,.03,z.x)*step(z.y,.4)*.9+smoothstep(.055,.03,z.y)*step(z.x,.27)*.9;v+=smoothstep(.9,0.,r)*.13;}
float dr=step(fract(a/6.2832+.5),t*5.),fl=smoothstep(1.,.62,t);v+=smoothstep(.06,0.,abs(r-t*4.))*.5*step(t,.26);v*=dr*fl*(.85+.15*sin(T*9.+r*20.));gl_FragColor=vec4((c*v),1.);}`,
  ],
  fire: [
    `${NOISE}${RAMP}void main(){float q=fb(o*2.1+vec3(s,s-T*1.2,s)),rim=abs(dot(n,e));float cut=smoothstep(0.,1.,t)*1.05-.12;float a=smoothstep(cut,cut+.16,q)*smoothstep(0.,.35,rim);float heat=clamp(q*1.5-t*1.0+.02+rim*.1,0.,1.);gl_FragColor=vec4(mix(fire(heat),fire(heat)*c*1.2,k),a);}`,
    `p+=normal*(fb(position*1.7+vec3(s,s-T,s))-.35)*.9;`,
    1,
  ],
  wave: [
    `${NOISE}void main(){float y=u.y,q=fb(vec3(u.x*26.,y*2.-T*2.,s));float a=pow(1.-y,2.2)*smoothstep(.2,.7,q+.25)*(1.-t);gl_FragColor=vec4((mix(c,d,y)*a*(.35+abs(dot(n,e)))),1.);}`,
  ],
  // k: 0 a column of light, 1 a column of fire
  beam: [
    `${NOISE}${RAMP}void main(){float f=abs(dot(n,e)),y=u.y,q=fb(vec3(u.x*9.+s,y*(k>.5?5.:2.)+T*(k>.5?7.:-1.1),s));float env=smoothstep(0.,.1,t)*smoothstep(1.,.55,t);if(k>.5){float a=pow(f,.8)*smoothstep(.12,.55,q+.2*f)*env;gl_FragColor=vec4((fire(clamp(q*1.1+f*.45-.1,0.,1.))*a*.3),1.);}else{float st=pow(n3(vec3(u.x*40.,y*1.2-T*.6,s)),3.)*1.8;gl_FragColor=vec4((c*pow(f,1.6)*env*pow(1.-y,1.3)*(.35+st+q*.5)),1.);}}`,
  ],
  // k: 0 smooth, 1 plates of force
  shell: [
    `${LINE}float hx(vec2 p){p=abs(p);return max(dot(p,vec2(.5,.866)),p.x);}void main(){float f=1.-abs(dot(n,e)),v=pow(f,2.6)*1.1;if(k>.5){vec2 g=vec2(u.x*22.,u.y*11.),r=vec2(1.,1.732),h=r*.5,a=mod(g,r)-h,b=mod(g-h,r)-h,q=dot(a,a)<dot(b,b)?a:b;float w=.5-hx(q);v+=smoothstep(.07,.0,w)*(.12+f*.5)+smoothstep(.12,.0,abs(fract(u.y-T*.22)-.5))*.12*smoothstep(.1,.0,w);}v*=smoothstep(0.,.12,t)*smoothstep(1.,.8,t);gl_FragColor=vec4((c*v),1.);}`,
  ],
  // a fan of fire or frost, drawn as several thin layers; k: 0 fire, 1 frost
  fan: [
    `${NOISE}${RAMP}void main(){float r=u.x,w=abs(u.y-.5)*2.,q=fb(vec3(u.y*7.+s,r*5.-T*6.5,s*3.+T)),fr=smoothstep(t*2.6,t*2.6-.35,r);float a=fr*smoothstep(1.,.45,w+q*.35)*smoothstep(1.02,.7,r)*smoothstep(.0,.1,r)*smoothstep(.22,.62,q+.22-r*.12)*smoothstep(1.,.5,t);vec3 z=k>.5?mix(vec3(.06,.35,1.3),vec3(1.,2.1,3.2),clamp(q*1.7-.45,0.,1.)):fire(clamp(q*1.5+.1-r*.35-t*.3,0.,1.))*1.7;gl_FragColor=vec4((z*a*.85),1.);}`,
  ],
  flare: [
    `void main(){vec2 p=(u-.5)*2.;float r=length(p),a=atan(p.y,p.x),y=max(0.,1.-r);float v=pow(y,3.)*1.6+pow(max(0.,cos(a*4.+s)),24.)*y*y*.9+pow(max(0.,cos(a*3.-s*2.)),40.)*y*.5;gl_FragColor=vec4(((c*v+vec3(1.)*pow(y,7.)*2.)*pow(1.-t,1.6)),1.);}`,
  ],
  // a lightning strip, or the ribbon behind a missile; u.x runs along it and u.y across it
  strip: [
    `void main(){float w=abs(u.y-.5)*2.,g=pow(max(0.,1.-w),2.4);float l=k>.5?pow(u.x,1.5):1.;gl_FragColor=vec4(((c*g*.75+mix(c,vec3(1.),.75)*smoothstep(.24*(k>.5?u.x:1.),.0,w)*2.6)*l*t),1.);}`,
  ],
  glow: [
    `${NOISE}void main(){vec2 p=(u-.5)*2.;float r=length(p),q=fb(vec3(p*5.,s)),cr=smoothstep(.09,.0,abs(q-.47));float a=smoothstep(1.,.35,r+q*.3)*(cr*1.4+.16)*(1.-t)*(1.-t);gl_FragColor=vec4((c*a),1.);}`,
  ],
};
/** How strongly each shape shines. Too much, and the whole screen turns white. */
const GAIN = { sigil: 0.55, wave: 0.3, beam: 0.3, shell: 0.4, fan: 0.075, flare: 0.2, strip: 0.42, glow: 0.42 };
const GEO = {},
  geo = (k, f) => (GEO[k] ||= f()),
  flat = () => geo('flat', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
  quad = () => geo('quad', () => new THREE.PlaneGeometry(1, 1)),
  ball = () => geo('ball', () => new THREE.IcosahedronGeometry(1, 12)),
  tube = () => geo('tube', () => new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, 0.5, 0)),
  globe = () => geo('globe', () => new THREE.SphereGeometry(1, 40, 24));
const col = (h, b = 1) => new THREE.Color(h).multiplyScalar(b);
/** Pale gold turns white once it glows, so holy light is drawn in a deeper gold. */
const gold = c => (['#ffe9b0', '#fff3d0', '#ffe2a0', '#ffe3a0', '#ffd890', '#ffe28a', '#ffe08a'].includes(c) ? '#ffb23c' : c);
/** Materials that no shape uses at the moment. They are used again and never disposed, because a shader goes with its last material, and the next spell would have to wait for it. */
const IDLE = {},
  idle = m => {
    IDLE[m.userData.kind]?.push(m);
  };
/** A material of this kind that is free, or else a new one. `u` replaces all that differs from one use to the next. */
function borrow(kind, make, u) {
  let m = (IDLE[kind] ||= []).pop();
  if (!m) {
    m = make();
    m.userData.kind = kind;
  }
  if (u) Object.assign(m.uniforms, u);
  return m;
}
/** A material for one of the shapes above. */
function look(name, c, o = {}) {
  const [f, push = '', solid] = SH[name];
  return borrow(
    name,
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT.replace('#PUSH', push),
        fragmentShader: HEAD + '\n#define u clamp(uq,0.,1.)\n' + (solid ? f : f.replace(/,1\.\);\}$/, `*${GAIN[name] || 0.4},1.);}`)),
        transparent: true,
        depthWrite: false,
        side: 2,
        blending: solid ? THREE.NormalBlending : THREE.AdditiveBlending,
      }),
    {
      t: { value: 0 },
      T,
      s: { value: R(0, 40) },
      k: { value: o.k || 0 },
      m: { value: o.m || 22 },
      c: { value: col(gold(c), o.b ?? 1.6) },
      d: { value: col(gold(o.d || c), o.b ?? 1.6) },
    },
  );
}
/** A fan-shaped sheet of radius 1 and the given half angle. u.x runs outward, and u.y from side to side. */
function sector(half) {
  return geo('fan' + half, () => {
    const p = [],
      w = [],
      x = [],
      N = 16;
    for (let i = 0; i <= N; i++) {
      const a = ((i / N) * 2 - 1) * half;
      for (const r of [0, 0.5, 1]) {
        p.push(Math.sin(a) * r, 0, Math.cos(a) * r);
        w.push(r, i / N);
      }
      if (i < N)
        for (const j of [0, 1]) {
          const b = i * 3 + j;
          x.push(b, b + 1, b + 3, b + 1, b + 4, b + 3);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(w, 2));
    g.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute(
        p.map((_, i) => (i % 3 === 1 ? 1 : 0)),
        3,
      ),
    );
    g.setIndex(x);
    return g;
  });
}
let ICE;
const ice = () =>
  (ICE ||= new THREE.MeshStandardMaterial({
    color: '#a8d8f4',
    emissive: '#2a78c0',
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.86,
    flatShading: true,
  }));

// ---- spiders' silk ----
// Both shaders share one clock, t: up to .3 the silk spreads outward, and from .8 to 1 it fades. The fog of war hides it, as it does everything else.
const SEEN = `uniform sampler2D uVis;uniform vec2 uMap;float seen(vec2 w){return smoothstep(.15,.75,texture2D(uVis,w/uMap).r);}`;
const silkMat = (kind, vertexShader, fragmentShader, t, more = {}) =>
  borrow(
    kind,
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        side: 2,
      }),
    { t, T, s: { value: R(0, 40) }, uVis: U.uVis, uMap: U.uMap, ...more },
  );
/** Threads. Each always faces the camera and is never thinner than a pixel or so, however far away it is. */
const threads = t =>
  silkMat(
    'threads',
    `attribute vec3 dir;attribute vec3 thr;varying float al,rv;varying vec3 wp;uniform float T,H;void main(){vec3 p=position;p.y+=sin(T*1.3+p.x*2.+p.z*3.)*.012*smoothstep(.1,.5,p.y);wp=(modelMatrix*vec4(p,1.)).xyz;vec4 v=viewMatrix*vec4(wp,1.);vec3 S=normalize(cross((modelViewMatrix*vec4(dir,0.)).xyz,v.xyz)+1e-6);float px=-v.z*2./(projectionMatrix[1][1]*H),w=max(abs(thr.x),px*.7);v.xyz+=S*sign(thr.x)*w;al=thr.z*mix(.55,1.,min(1.,abs(thr.x)/w));rv=thr.y;gl_Position=projectionMatrix*v;}`,
    `${NOISE}${SEEN}varying float al,rv;varying vec3 wp;uniform float t;void main(){float g=smoothstep(0.,.28,t)*1.2;float a=al*smoothstep(g,g-.12,rv)*smoothstep(1.,.8,t)*seen(wp.xz);if(a<.01)discard;float q=n3(wp*9.);gl_FragColor=vec4(vec3(.25,.265,.28)*(.45+q*.9)+vec3(.3)*smoothstep(.74,.88,q),a*.9);}`,
    t,
    { H: { value: innerHeight } },
  );
/** The silk that lies on the floor: two tangled webs, with a thin film between the threads. */
const film = (t, r, reach) =>
  silkMat(
    'film',
    `varying vec2 q;varying vec3 wp;void main(){q=position.xz*2.;wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    `${NOISE}${SEEN}varying vec2 q;varying vec3 wp;uniform float t,s,r,reach[64];float hh(vec2 p){return fract(sin(dot(p+s,vec2(12.98,78.23)))*43758.5);}
float orb(vec2 p,float N,float M,float px){float l=length(p),a=atan(p.y,p.x),aa=(a/6.28318+.5)*N+.3*sin(a*3.+s),id=mod(floor(aa),N),f=fract(aa);float ds=min(f,1.-f)*6.28318/N*l,m=l/(1.-.2*4.*f*(1.-f))*M+hh(vec2(id,2.))*.3,dr=abs(fract(m)-.5)/M,w=.011/r;float v=smoothstep(w+px,w*.4,ds),c=smoothstep(w*.8+px,w*.3,dr)*step(.14,hh(vec2(id,floor(m))));return max(v,c*.85)*smoothstep(1.,.86,l+hh(vec2(id,5.))*.12);}
void main(){float l=length(q),ra=mod(atan(q.y,q.x)/6.28318*64.+64.,64.);int ia=int(ra);if(l*r*1.05>reach[ia])discard;float px=length(fwidth(q))*.8,e=n3(vec3(q*4.,s));float g=smoothstep(0.,.28,t)*1.25;vec2 k=q+(vec2(n3(vec3(q*3.,s+9.)),n3(vec3(q*3.,s+4.)))-.5)*.12;float L=max(orb(k,17.,3.5*r,px),orb((k-vec2(.22,-.18))/.72,13.,2.6*r,px/.72)*.7);float F=smoothstep(1.,.45,l+e*.35)*(.1+.3*fb(vec3(q*6.*r*.4,s)));float a=max(L*.6,F)*smoothstep(g,g-.15,l)*smoothstep(1.,.8,t)*seen(wp.xz);if(a<.01)discard;gl_FragColor=vec4(mix(vec3(.12,.128,.135),vec3(.2,.212,.225),L),a);}`,
    t,
    { r: { value: r }, reach: { value: reach } },
  );
/** Turns lines into ribbons. A line lists its points as [x, y, z, how far out it lies from 0 to 1]. */
function ribbons(lines) {
  const p = [],
    dir = [],
    thr = [],
    ix = [];
  for (const { P, w, a = 1 } of lines)
    P.forEach((q, i) => {
      const A = P[Math.max(0, i - 1)],
        B = P[Math.min(P.length - 1, i + 1)],
        b = p.length / 3;
      for (const s of [1, -1]) {
        p.push(q[0], q[1], q[2]);
        dir.push(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
        thr.push(w * s, q[3], a);
      }
      if (i) ix.push(b - 2, b - 1, b, b - 1, b + 1, b);
    });
  const g = new THREE.BufferGeometry();
  for (const [k, v] of [
    ['position', p],
    ['dir', dir],
    ['thr', thr],
  ])
    g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(ix);
  return g;
}
/** One web draped like a tent: spokes that run from a raised middle down to the floor, and threads that sag between them. */
function tent(out, cx, cz, r, h, N, M, far) {
  const S = Array.from({ length: N }, (_, i) => ({ a: ((i + R(-0.3, 0.3)) / N) * 6.2832, l: r * R(0.82, 1.08), h: h * R(0.85, 1.1) })),
    at = (s, q, sag = 0) => {
      const x = cx + Math.cos(s.a) * s.l * q,
        z = cz + Math.sin(s.a) * s.l * q;
      return [x, 0.05 + s.h * Math.max(0, 1 - q) ** 1.5 - sag * Math.min(1, (1 - q) * 3), z, Math.hypot(x, z) / far];
    };
  for (const s of S) out.push({ P: Array.from({ length: 9 }, (_, j) => at(s, j / 8)), w: 0.011 });
  for (let k = 1; k < M; k++)
    for (let i = 0; i < N; i++) {
      if (Math.random() < 0.13) continue;
      const A = at(S[i], (k + R(-0.18, 0.18)) / M),
        B = at(S[(i + 1) % N], (k + R(-0.18, 0.18)) / M),
        P = [];
      for (let j = 0; j < 5; j++) {
        const u = j / 4,
          c = 4 * u * (1 - u),
          m = i => A[i] + (B[i] - A[i]) * u;
        P.push([m(0) + (cx - m(0)) * c * 0.13, Math.max(0.04, m(1) - c * 0.035), m(2) + (cz - m(2)) * c * 0.13, m(3)]);
      }
      out.push({ P, w: 0.007, a: 0.75 });
    }
}
/** Silk wound round a creature, with lines that hold it to the floor. */
function cocoon(r, h) {
  const L = [],
    body = (a, y, k = 1) => [Math.cos(a) * r * k, y, Math.sin(a) * r * k, (y / h) * 0.8];
  for (let i = 0; i < 9; i++) {
    const a = R(0, 6.28),
      y = h * R(0.12, 0.8),
      tilt = h * R(0.1, 0.26) * (i % 2 ? 1 : -1),
      n = R(3.5, 6.6),
      k = R(0.85, 1.08);
    L.push({ P: Array.from({ length: 19 }, (_, j) => body(a + (j / 18) * n, y + Math.sin((j / 18) * n) * tilt, k)), w: R(0.012, 0.024) });
  }
  for (let i = 0; i < 11; i++) {
    const a = ((i + R(-0.3, 0.3)) / 11) * 6.2832,
      y = h * R(0.25, 0.8),
      q = r + R(0.35, 0.75),
      b = a + R(-0.3, 0.3);
    L.push({
      P: Array.from({ length: 7 }, (_, j) => {
        const u = j / 6,
          k = r + (q - r) * u,
          c = a + (b - a) * u;
        return [Math.cos(c) * k, Math.max(0.04, y * (1 - u) - u * (1 - u) * 0.22), Math.sin(c) * k, 0.2 + u * 0.8];
      }),
      w: 0.013,
    });
  }
  return ribbons(L);
}

export const Magic = {
  /** Adds a temporary shape. `up` sizes it; `a` is a creature for it to follow. */
  shape(g, m, life, up, o = {}) {
    const q = new THREE.Mesh(g, m);
    q.renderOrder = o.order ?? 4;
    q.frustumCulled = false;
    this.g.add(q);
    const p = {
      obj: q,
      l: life,
      life,
      keep: 1,
      end: () => idle(m),
      up: (t, age = 0) => {
        if (m.uniforms) m.uniforms.t.value = t;
        if (o.a) q.position.set(o.a.x, q.position.y, o.a.z);
        up?.(t, q, age);
      },
    };
    p.up(0);
    this.temp.push(p);
    return p;
  },
  /** A spell circle that draws itself on the floor. k: 0 arcane, 1 holy, 2 plain. */
  sigil(x, z, r, c, life = 1.2, k = 0, a) {
    const p = this.shape(flat(), look('sigil', c, { k, b: 1.5, m: r > 2 ? Math.min(46, Math.round(12 + r * 8)) : 22 }), life, null, {
      a,
      order: 2,
    });
    p.obj.position.set(x, 0.07, z);
    p.obj.scale.set(r * 2, 1, r * 2);
    return p;
  },
  flare(x, y, z, r, c, life = 0.3) {
    return this.shape(
      quad(),
      look('flare', c, { b: 2 }),
      life,
      (t, q) => {
        q.position.set(x, y, z);
        q.scale.setScalar(r * 2 * (0.6 + out(t) * 0.6));
        if (this.camera) q.quaternion.copy(this.camera.quaternion);
      },
      { order: 6 },
    );
  },
  /** A wall of force that rolls outward along the floor. */
  wave(x, z, r, c, h = 1, life = 0.5, d) {
    const p = this.shape(tube(), look('wave', c, { d, b: 1.5 }), life, (t, q) => {
      const s = Math.max(0.05, r * out(t));
      q.scale.set(s, h * (1 - t * 0.5), s);
    });
    p.obj.position.set(x, 0.03, z);
    return p;
  },
  beam(x, z, r, h, c, life = 1, fire = 0, a) {
    const p = this.shape(
      tube(),
      look('beam', c, { k: fire, b: 1.5 }),
      life,
      (t, q) => {
        const s = r * (fire ? 0.55 + out(Math.min(1, t * 5)) * 0.45 : 0.8 + t * 0.3);
        q.scale.set(s, h, s);
      },
      { a, order: 5 },
    );
    p.obj.position.set(x, 0.02, z);
    return p;
  },
  shell(a, r, c, life, k = 0, b = 1.2) {
    const h = a.rig?.height || 1.8,
      p = this.shape(globe(), look('shell', c, { k, b }), life, null, { a, order: 5 });
    p.obj.position.set(a.x, h * 0.5, a.z);
    p.obj.scale.set(r, h * 0.66, r);
    return p;
  },
  fireball(x, y, z, r, life = 0.7) {
    const p = this.shape(
      ball(),
      look('fire', '#ffffff'),
      life,
      (t, q) => q.scale.setScalar(Math.max(0.02, r * (0.25 + out(Math.min(1, t * 1.7)) * 0.75))),
      { order: 5 },
    );
    p.obj.position.set(x, y, z);
    return p;
  },
  /** Cracks in the floor that glow and slowly go out. */
  embers(x, z, r, c, life = 3) {
    const p = this.shape(flat(), look('glow', c, { b: 2 }), life, null, { order: 2 });
    p.obj.position.set(x, 0.055, z);
    p.obj.scale.set(r * 2, 1, r * 2);
    return p;
  },
  /** Breath, burning hands, or a cone of cold. */
  fan(x, z, rot, len, half, c, cold = 0, life = 0.75) {
    for (let i = 0; i < 7; i++) {
      const p = this.shape(sector(half), look('fan', c, { k: cold }), life, null, { order: 5 }),
        k = i / 6;
      p.obj.position.set(x, 0.12 + k * 1.35, z);
      p.obj.rotation.y = rot;
      const L = len * (1 - Math.abs(k - 0.4) * 0.38);
      p.obj.scale.set(L * (1 - Math.abs(k - 0.4) * 0.3), 1, L);
    }
  },
  /** Spikes of ice. `P` lists [x, z, height, delay]; they fall if `drop` is set, or else they burst up out of the floor. */
  crystals(P, life = 2.4, drop = 0) {
    const g = geo('shard', () => new THREE.ConeGeometry(0.16, 1, 5).translate(0, 0.5, 0)),
      m = new THREE.InstancedMesh(g, ice(), P.length),
      M = new THREE.Matrix4(),
      E = new THREE.Euler(),
      Q = P.map(() => new THREE.Quaternion().setFromEuler(E.set(R(-0.38, 0.38), R(0, 6.28), R(-0.38, 0.38))));
    m.frustumCulled = false;
    m.castShadow = true;
    this.g.add(m);
    const up = t => {
      const s = t * life;
      P.forEach(([x, z, h, w = 0], i) => {
        const q = Math.max(0, Math.min(1, (s - w) / (drop ? 0.3 : 0.12))),
          melt = Math.max(0, 1 - Math.max(0, t - 0.7) / 0.3),
          y = drop ? (1 - q) * 7 : 0,
          k = drop ? (q > 0 ? 1 : 0) : out(q);
        M.compose(
          V(x, y - 0.06 - (1 - melt) * 0.3, z),
          Q[i],
          V(h * 0.75 * melt * (k ? 1 : 0) + 0.0001, h * k * melt + 0.0001, h * 0.75 * melt * (k ? 1 : 0) + 0.0001),
        );
        m.setMatrixAt(i, M);
      });
      m.instanceMatrix.needsUpdate = true;
    };
    up(0);
    this.temp.push({ obj: m, l: life, life, keep: 1, up, end: () => m.dispose() });
  },
  /** A strip of light along a line of points, always turned to face the camera. */
  strip(g, P, w) {
    const p = [],
      uv = [],
      ix = [],
      n = P.length,
      eye = this.camera ? this.camera.getWorldDirection(V(0, 0, 0)) : V(0, -1, 0),
      d = V(0, 0, 0);
    for (let i = 0; i < n; i++) {
      d.copy(P[Math.min(n - 1, i + 1)])
        .sub(P[Math.max(0, i - 1)])
        .cross(eye)
        .normalize()
        .multiplyScalar(w);
      const q = P[i];
      p.push(q.x + d.x, q.y + d.y, q.z + d.z, q.x - d.x, q.y - d.y, q.z - d.z);
      uv.push(i / (n - 1 || 1), 0, i / (n - 1 || 1), 1);
      if (i) {
        const b = i * 2;
        ix.push(b - 2, b - 1, b, b - 1, b + 1, b);
      }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (!g.attributes.normal || g.attributes.normal.count !== n * 2)
      g.setAttribute(
        'normal',
        new THREE.Float32BufferAttribute(
          p.map(() => 0.5),
          3,
        ),
      );
    g.setIndex(ix);
  },
  /** Lightning. It forks, and it jumps to a new path several times before it fades. */
  bolt(a, b, c = '#a9c8ff', life = 0.35, w = 0.07) {
    const L = a.distanceTo(b),
      n = Math.max(5, Math.ceil(L * 2.4)),
      path = (p, q, m, j) => {
        const o = [],
          d = q.clone().sub(p),
          s = V(-d.z, 0, d.x).normalize();
        for (let i = 0; i <= m; i++) {
          const t = i / m,
            k = Math.sin(Math.min(1, t * 1.15) * Math.PI) * j + 0.02;
          o.push(
            p
              .clone()
              .addScaledVector(d, t)
              .addScaledVector(s, R(-k, k))
              .add(V(0, R(-k, k) * 0.7, 0)),
          );
        }
        return o;
      };
    const N = 1 + Math.min(5, Math.floor(L / 2));
    for (let f = 0; f < N; f++) {
      const g = new THREE.BufferGeometry(),
        m = look('strip', c, { b: f ? 1.1 : 1.9 }),
        at = R(0.1, 0.85),
        len = R(0.8, 2),
        dir = b
          .clone()
          .sub(a)
          .normalize()
          .applyAxisAngle(V(0, 1, 0), R(0.4, 1.1) * (Math.random() < 0.5 ? -1 : 1));
      let k = 0;
      const mk = () => {
        let P;
        if (!f) P = this._bolt = path(a, b, n, 0.34);
        else {
          const M = this._bolt,
            p = M[Math.floor(at * (M.length - 1))];
          P = path(
            p,
            p
              .clone()
              .addScaledVector(dir, len)
              .add(V(0, R(-0.7, 0.5), 0)),
            5,
            0.2,
          );
        }
        this.strip(g, P, (f ? 2.2 : 4.6) * w);
      };
      mk();
      const p = this.shape(
        g,
        m,
        life,
        t => {
          if (++k % 4 === 0) mk();
          m.uniforms.t.value = (1 - t * t) * R(0.65, 1.1);
        },
        { order: 6 },
      );
      p.keep = 0;
    }
    this.light((a.x + b.x) / 2, 1.6, (a.z + b.z) / 2, c, 38, 13, life);
  },
  /** A glowing ribbon behind a missile. */
  ribbon(p, c, w) {
    const P = [],
      g = new THREE.BufferGeometry(),
      m = look('strip', c, { k: 1, b: 1.7 });
    let left = 0.22;
    const q = this.shape(g, m, 1, () => {
      m.uniforms.t.value = left / 0.22;
    });
    q.keep = 0;
    p.rib = {
      on: () => {
        P.push(p.obj.position.clone());
        if (P.length > 16) P.shift();
        if (P.length > 1) this.strip(g, P, w);
        q.l = 1;
      },
      off: () => {
        const u = q.up;
        q.up = t => {
          left = Math.max(0, 0.22 * (1 - t));
          u(t);
        };
        q.l = q.life = 0.22;
      },
    };
    this.strip(g, [p.pos.clone(), p.pos.clone().add(V(0.001, 0, 0))], w);
  },
  /** Light and sparks that gather while a spell is being spoken. */
  gather(a, c, life, lvl, k) {
    const r = 0.7 + lvl * 0.16;
    this.sigil(a.x, a.z, r, c, life + 0.55, k, a);
    this.light(a.x, 1.3, a.z, c, 7 + lvl * 3, 5 + lvl, life + 0.3, a);
    const n = 16 + lvl * 9;
    for (let i = 0; i < n; i++) {
      const q = R(0, 6.28),
        d = R(0.9, 1.5 + lvl * 0.15),
        l = R(0.45, 0.95) * Math.max(0.5, life);
      this.A.add({
        x: a.x + Math.cos(q) * d,
        y: R(0.1, 1.9),
        z: a.z + Math.sin(q) * d,
        vx: (-Math.cos(q) * d) / l + Math.sin(q) * 0.8,
        vy: R(-0.2, 0.7),
        vz: (-Math.sin(q) * d) / l - Math.cos(q) * 0.8,
        c0: col(c, 0.4),
        c1: col(c, 1.4),
        s0: 0.03,
        s1: 0.08,
        life: l,
        fade: 0.3,
        in: 4,
      });
    }
    if (lvl > 2) this.beam(a.x, a.z, 0.55 + lvl * 0.06, 2.4 + lvl * 0.3, c, life + 0.4, 0, a);
  },
  /** Healing: a column of light, a holy circle, and motes that rise. */
  mend(a, c = '#ffe2a0', big = 1) {
    this.sigil(a.x, a.z, 0.7 + big * 0.16, c, 1.3, 1, a);
    this.beam(a.x, a.z, 0.42 + big * 0.1, 2.5 + big * 0.5, c, 1.1, 0, a);
    this.light(a.x, 1.4, a.z, c, 9 + big * 4, 6, 1, a);
    this.aura(a.x, a.z, c, 14 + big * 8);
  },
  /** An orb or a bolt striking home. */
  strike(x, y, z, c, k = 1) {
    this.flare(x, y, z, 0.55 * k, c, 0.24);
    this.spray(Math.round(12 * k), { x, y, z, v: 3.2 * k, dy: 0.6, c, c1: c, b: 3, b1: 0.3, s: 0.045, s1: 0.01, g: 5, life: 0.45 });
    this.light(x, y, z, c, 11 * k, 4, 0.22);
  },
  /** A pool of grease with a ragged edge. It spreads at once, and shrinks away at the end. */
  grease(x, z, r, life) {
    const P = [0, 0, 0],
      ix = [],
      N = 44,
      k = [R(0, 6), R(0, 6), R(0, 6)],
      edge = a => 1 + Math.sin(a * 3 + k[0]) * 0.07 + Math.sin(a * 5 + k[1]) * 0.05 + Math.sin(a * 9 + k[2]) * 0.03,
      blob = (cx, cz, s, e) => {
        const b = P.length / 3;
        P.push(cx, 0, cz);
        for (let i = 0; i < N; i++) {
          const a = (i / N) * 6.2832,
            q = s * (e ? edge(a) : 1);
          P.push(cx + Math.cos(a) * q, 0, cz + Math.sin(a) * q);
          ix.push(b, b + 1 + ((i + 1) % N), b + 1 + i);
        }
      };
    P.length = 0;
    blob(0, 0, r, 1);
    for (let i = 0; i < 9; i++) {
      const a = R(0, 6.28),
        q = r * R(1.08, 1.28);
      blob(Math.cos(a) * q, Math.sin(a) * q, R(0.05, 0.15));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const m = borrow(
      'grease',
      () =>
        new THREE.MeshPhysicalMaterial({
          color: '#6a4f16',
          emissive: '#1e1504',
          emissiveIntensity: 0.4,
          roughness: 0.22,
          metalness: 0.1,
          clearcoat: 1,
          clearcoatRoughness: 0.12,
          transparent: true,
          opacity: 0.84,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
        }),
    );
    return this.shape(
      g,
      m,
      life,
      (t, q, age) => {
        const s = out(Math.min(1, age * 3)) * Math.min(1, ((1 - t) * life) / 0.6) + 0.001;
        q.position.set(x, 0.045, z);
        q.scale.set(s, 1, s);
      },
      { order: 1 },
    );
  },
  /** A great web over the floor. It shoots outward from the middle, and stays until the spell ends. `open` says whether a point can be reached from the middle, so that the web stops at walls. */
  webZone(x, z, r, life, open) {
    const reach = Array.from({ length: 64 }, (_, i) => {
        const a = ((i + 0.5) / 64) * 6.2832,
          c = Math.cos(a),
          n = Math.sin(a);
        let d = 0;
        while (d < r * 1.2 && (!open || open(x + c * (d + 0.1), z + n * (d + 0.1)))) d += 0.1;
        return d + 0.12;
      }),
      inside = q => Math.hypot(q[0], q[2]) <= reach[Math.floor((Math.atan2(q[2], q[0]) / 6.2832) * 64 + 64) % 64];
    const t = { value: 0 },
      L = [],
      big = r > 1.5;
    tent(L, 0, 0, r, Math.min(0.6, r * 0.4), big ? 19 : 11, big ? 11 : 5, r);
    if (big)
      for (let i = 0; i < 5; i++) {
        const a = ((i + R(-0.2, 0.2)) / 5) * 6.2832,
          d = r * R(0.48, 0.62);
        tent(L, Math.cos(a) * d, Math.sin(a) * d, r * R(0.28, 0.38), R(0.45, 1), 9, 6, r);
      }
    const cut = [];
    for (const l of L) {
      let P = [];
      for (const q of [...l.P, null])
        if (q && inside(q)) P.push(q);
        else {
          if (P.length > 1) cut.push({ ...l, P });
          P = [];
        }
    }
    let p;
    p = this.shape(
      ribbons(cut),
      threads(t),
      life,
      (_, q, age) => {
        const l = p ? p.l : life;
        t.value = l < 0.6 ? 1 - Math.max(0, l) / 3 : Math.min(0.3, age * 0.55);
      },
      { order: 3 },
    );
    const f = new THREE.Mesh(flat(), film(t, r, reach));
    p.keep = 0;
    p.obj.position.set(x, 0, z);
    f.position.y = 0.05;
    f.scale.set(r * 2.1, 1, r * 2.1);
    f.renderOrder = 1;
    f.frustumCulled = false;
    p.obj.add(f);
    p.end = () => {
      idle(p.obj.material);
      idle(f.material);
    };
    this.spray(Math.round(r * 16), {
      x,
      y: 0.6,
      z,
      v: r * 2.2,
      dy: 0.8,
      c: '#dfe6f2',
      c1: '#8a94a8',
      b: 1.2,
      b1: 0.3,
      s: 0.05,
      s1: 0.02,
      g: 4,
      life: 0.7,
      drag: 2,
    });
    return p;
  },
  /** What a creature under a lasting spell looks like. Runs every frame. */
  wards(L, dt, W) {
    T.value += dt;
    const H = (this.held ||= new Map());
    this.wt = (this.wt || 0) + dt;
    const beat = this.wt > 0.12;
    if (beat) this.wt = 0;
    for (const a of L) {
      if (a.dead || !a.buffs) continue;
      const B = a.buffs,
        see = a.side === 'party' || !W || W.sees(a.x, a.z),
        h = a.rig?.height || 1.8,
        on = (k, mk) => {
          const id = a,
            S = H.get(id) || H.set(id, {}).get(id);
          let p = S[k];
          if (!p || !this.temp.includes(p)) p = S[k] = mk();
          p.l = Math.max(p.l, 0.25);
          p.life = 1e3;
          p.now = (p.now || 0) + dt;
          p.up = () => {
            if (p.obj.material.uniforms) p.obj.material.uniforms.t.value = p.l < 0.2 ? 1 - p.l : Math.min(0.3, p.now * 0.5);
            p.obj.visible = see && !a.buffs.invis;
            p.obj.position.x = a.x;
            p.obj.position.z = a.z;
            p.turn?.(p.obj, p.now);
          };
        };
      if (B.shield) on('shield', () => this.shell(a, 0.78, '#6fa8ff', 1, 1, 0.4));
      if (B.protection) on('protection', () => this.sigil(a.x, a.z, 0.75, '#ffe9b0', 1, 1, a));
      if (B.challenge) on('challenge', () => this.sigil(a.x, a.z, 0.85, '#ff9a4a', 1, 2, a));
      if (B.charm) on('charm', () => this.sigil(a.x, a.z, 0.8, '#ff9ad0', 1, 2, a));
      if (B.web)
        on('web', () => {
          const p = this.shape(cocoon(Math.max(0.34, (a.r || 0.35) * 1.05), h * 0.95), threads({ value: 0 }), 1, null, { a, order: 5 });
          p.keep = 0;
          return p;
        });
      if (B.held)
        on('held', () => {
          const p = this.beam(a.x, a.z, 0.6, h * 0.95, '#ffe28a', 1, 0, a);
          return p;
        });
      if (B.hammer)
        on('hammer', () => {
          const p = this.sigil(a.x, a.z, 0.8, '#ffd890', 1, 2, a);
          return p;
        });
      if (!beat || !see) continue;
      const near = (r = 0.4) => {
          const q = R(0, 6.28);
          return { x: a.x + Math.cos(q) * r, z: a.z + Math.sin(q) * r };
        },
        mote = (c, y, vy, s, life, b = 1.6) => {
          const p = near(R(0.25, 0.55));
          this.A.add({ ...p, y, vx: 0, vy, vz: 0, c0: col(c, b), c1: col(c, 0.1), s0: s, s1: 0.01, life, sw: 0.3, in: 5 });
        };
      if (B.haste && a.vel > 0.5) {
        const s = a.vel * 0.1;
        for (let i = 0; i < 3; i++)
          this.A.add({
            x: a.x + R(-0.2, 0.2),
            y: R(0.2, h * 0.8),
            z: a.z + R(-0.2, 0.2),
            vx: 0,
            vy: 0,
            vz: 0,
            c0: col('#ffd070', 1.4),
            c1: col('#ff8a20', 0.1),
            s0: 0.16 + s * 0.1,
            s1: 0.02,
            life: 0.38,
          });
      }
      if (B.bless || B.prayer || B.aid) if (Math.random() < 0.5) mote('#ffe9b0', R(0.1, 0.6), R(0.5, 0.9), 0.055, 1.4);
      if (B.sleep) if (Math.random() < 0.5) mote('#9a8cff', h * 0.5, 0.45, 0.11, 1.7, 1.2);
      if (B.slow) if (Math.random() < 0.6) mote('#7f8cff', h * 0.8, -0.5, 0.09, 1.1, 1);
      if (B.chill && a.rig?.hand) {
        const p = a.rig.hand(true);
        for (let i = 0; i < 3; i++)
          this.A.add({
            x: p.x + R(-0.05, 0.05),
            y: p.y + R(-0.05, 0.05),
            z: p.z + R(-0.05, 0.05),
            vx: 0,
            vy: R(-0.3, 0.3),
            vz: 0,
            c0: col('#8fe0ff', 1.5),
            c1: col('#2a6ac8', 0.1),
            s0: 0.13,
            s1: 0.02,
            life: 0.5,
          });
      }
      if (B.chilled) if (Math.random() < 0.25) mote('#8fe0ff', R(0.2, h), -0.2, 0.06, 0.8, 1);
      if (B.stone) if (Math.random() < 0.3) mote('#c8b48c', R(0.2, h), -0.3, 0.06, 0.8, 0.8);
      if (B.acid) mote('#a7e04a', R(0.3, h), 0.5, 0.13, 0.6, 1.4);
      if (B.dazzle) if (Math.random() < 0.7) mote('#fff0b8', h * 0.95, 0.1, 0.1, 0.5, 2);
    }
    for (const a of H.keys()) if (a.dead || !L.includes(a)) H.delete(a);
  },
  /** Draws each shape once, very small, so that the first spell of a level does not make the game stutter. */
  warm(x, z) {
    const c = '#ffffff',
      k = this.temp.length,
      a = { x, z, rig: { height: 0.02 } },
      tiny = q => {
        q.up = () => {};
        q.obj.scale.setScalar(0.002);
        q.l = q.life = 0.4;
        return q;
      };
    for (const p of [
      this.sigil(x, z, 1, c),
      this.flare(x, 1, z, 1, c),
      this.wave(x, z, 1, c),
      this.beam(x, z, 1, 1, c),
      this.shell(a, 0.01, c, 1),
      this.fireball(x, 1, z, 1),
      this.embers(x, z, 1, c),
      this.webZone(x, z, 0.5, 1),
    ])
      tiny(p);
    this.fan(x, z, 0, 0.01, 0.5, c);
    this.crystals([[x, z, 0.001, 0]], 0.4);
    this.bolt(V(x, 0, z), V(x + 0.01, 0, z), c, 0.1, 0.0001);
    this.flash.length = 0;
    return this.temp.length - k;
  },
};
