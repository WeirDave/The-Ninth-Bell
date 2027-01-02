// The view behind the bell of the title: a winter night over Vessen. The houses and the abbey are those that the player walks past later, on a slope
// with a frozen river, and behind them are wooded hills in the haze. All this stands still, so it is drawn once for each size of the window, and after that it is
// one picture. Only the clouds, the smoke, the mist and the stars move, and they cost next to nothing.
import * as THREE from 'three';
import { Builder, mat, cyl } from './builder.js';
import { BUILD } from './town.js';
import { PROPS, buildInto } from './props.js';
import { fbm, propMaterial, vnoise } from './gfx.js';
import { RNG, clamp, lerp, smooth } from './util.js';

// ---- where things are ----
// Places in the picture are measured in heights of it: across from its middle, and down from its top. The moon and the abbey are where the pixel version has them.
const MOON = { x: 0.2, y: 0.36, r: 0.043 },
  HORIZON = 0.57,
  /** How high above the lowest street the bell hangs, and the height of the picture at a distance of 1. */
  EYE = 14,
  WIDE = 2 * Math.tan(Math.PI / 12),
  ABBEY = { x: -25, d: 252 },
  /** The side of the moonlight, from the ground. It stands higher than the moon that is seen, or nothing but the tops of the roofs would be lit. */
  LIGHT = new THREE.Vector3(0.74, 0.52, -0.5).normalize(),
  /** The part of the land that has lamplight on it: from x, to x, and the two distances. */
  LAND = [-200, 200, 30, 310];
const ramp = (a, b, v) => smooth(clamp((v - a) / (b - a), 0, 1)),
  bump = (v, m, w) => Math.exp(-(((v - m) / w) ** 2)),
  wave = (x, y, s) => vnoise(x + 900, y + 900, 256, s) - 0.5;
/** The middle of the river at a distance. */
const river = d => MOON.x * WIDE * d + 7 * Math.sin(d / 24 + 1.4) + Math.max(0, d - 205) ** 1.3 * 0.3,
  /** How high its ice lies. It comes down from the hills. */
  ice = d => 13 * ramp(60, 250, d) - 1.6;
/** The street, from the town up to the abbey. */
const street = d => lerp(-6, ABBEY.x + 1, ramp(70, 235, d)) + 7 * Math.sin(d / 31) * (1 - ramp(200, 240, d));
/** How far a place is from the middle of the river, whose bank is uneven. */
const shore = (x, d) => Math.abs(x - river(d)) + wave(x / 9, d / 9, 9) * 4;
/** The height of the ground. */
export function ground(x, d) {
  let h = 13 * ramp(60, 250, d) + wave(x / 23, d / 23, 1) * 3 * ramp(50, 90, d) + wave(x / 7, d / 7, 2) * 0.5;
  const top = Math.exp(-(((x - ABBEY.x) / 44) ** 2) - ((d - ABBEY.d - 4) / 46) ** 2);
  h = lerp(h, 21, Math.min(1, top * 1.55));
  if (d > 290) {
    const a = x / d;
    h += (9 + 15 * wave(a * 9, 3, 3)) * bump(d, 480, 90);
    h += (34 + 46 * wave(a * 7, 9, 4) + 10 * wave(a * 23, 9, 5)) * bump(d, 880, 190);
    h += (86 + 120 * wave(a * 5 + 1.6, 20, 6) + 34 * wave(a * 17, 20, 7) + 12 * wave(a * 50, d / 90, 8)) * ramp(1000, 1700, d);
  }
  return d < 340 ? lerp(ice(d), h, ramp(6.5, 17, shore(x, d))) : h;
}

// ---- the models ----
const SNOW = '#bfc8d6',
  /** What is on the roofs: a blanket with soft edges, which follows the roof `g` that is made by town.js. */
  blanket = (g, r) => {
    const P = g.attributes.position.array,
      N = 14,
      M = 6,
      nu = 30,
      nv = 12,
      p = [],
      ix = [];
    const L = -P[0] * 2;
    for (const s of [0, 1]) {
      const o = s * (N + 1) * (M + 1),
        from = p.length / 3,
        at = (i, j, k) => P[(o + i * (M + 1) + j) * 3 + k],
        on = (u, t, k) => {
          const a = Math.min(N - 1, Math.floor(u * N)),
            b = Math.min(M - 1, Math.floor(t * M)),
            x = u * N - a,
            y = t * M - b;
          return lerp(lerp(at(a, b, k), at(a + 1, b, k), x), lerp(at(a, b + 1, k), at(a + 1, b + 1, k), x), y);
        };
      for (let i = 0; i <= nu; i++)
        for (let j = 0; j <= nv; j++) {
          // More points towards the edges, where the snow is round.
          const u = (1 - Math.cos((i / nu) * Math.PI)) / 2,
            t = j / nv < 0.6 ? j / nv : 1 - (1 - j / nv) ** 1.6 * 1.732,
            // Here and there it has slid off the lowest shingles.
            T = t * Math.min(1.02, 0.97 + 0.16 * wave(u * L * 0.55 + r * 9, s * 7, 13) + 0.1 * wave(u * L * 2.3, r + s, 14)),
            e = Math.min(1, Math.min(u, 1 - u) * (L / 0.3)) ** 0.5 * Math.min(1, (1 - t) * 9) ** 0.5,
            thick = (0.2 + 0.16 * wave(u * L * 0.9 + r, t * 3 + s * 9, 15) + 0.05 * wave(u * L * 3, t * 12, 16)) * e + (1 - e) * 0.02;
          p.push(
            on(u, Math.min(T, 1), 0) + (u - 0.5) * 0.14,
            on(u, Math.min(T, 1), 1) + thick,
            on(u, Math.min(T, 1), 2) + (s ? 1 : -1) * thick * 0.5,
          );
        }
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) {
          const a = from + i * (nv + 1) + j,
            c = a + nv + 1;
          if (s) ix.push(a, a + 1, c, a + 1, c + 1, c);
          else ix.push(a, c, a + 1, a + 1, c, c + 1);
        }
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    q.setIndex(ix);
    q.computeVertexNormals();
    return q;
  };
/** A model of the town with snow on its roofs, and where it smokes. `dye` may change the colour and the material of a part. */
function model(f, p, dye) {
  const b = new Builder(),
    A = (g, m, c, mr) => {
      if (dye) [c, mr] = dye(c, mr);
      b.add(g, m, c, mr);
      if (mr?.[3] === 6 && g.attributes.position.count === 210) b.add(blanket(g, b.count % 7), m, SNOW, [0, 0.9, 0, 0]);
    };
  f(A, p);
  return { g: b.geometry(), smoke: (p.em || []).filter(e => e.k === 'smoke').map(e => [e.x, e.y, e.z]) };
}
/** A fir with snow on it. The far ones have fewer branches. */
function fir(rows, sides, r) {
  const b = new Builder();
  if (rows > 2) b.add(cyl(0.6, 1, 5, true), mat(0, 0.1, 0, 0, 0, 0, 0.035, 0.24, 0.035), '#1c1512', [0, 0.9, 0, 0]);
  for (let i = 0; i < rows; i++) {
    const t = i / rows,
      n = sides * 2,
      p = [0, t * 0.82 + 0.16 + 1.5 / (rows + 1), 0],
      tint = [0.8, 0.9, 1],
      ix = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283 + i,
        s = (0.23 * (1 - t) ** 0.9 + 0.025) * (k % 2 ? 0.66 : 1) * r.f(0.82, 1.14);
      p.push(Math.sin(a) * s, t * 0.82 + 0.13 + (k % 2 ? 0.05 : 0) + r.f(-0.012, 0.012), Math.cos(a) * s);
      const c = k % 2 ? 0.4 : 1;
      tint.push(c, c, c);
      ix.push(0, k + 1, ((k + 1) % n) + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('tint', new THREE.Float32BufferAttribute(tint, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    b.add(g, mat(), '#18221f', [0, 0.95, 0, 0]);
  }
  return b.geometry();
}
/** The land, as a fan that opens from the bell: its squares have about the same size in the picture wherever they are. */
function land() {
  const nx = 240,
    nd = 230,
    p = new Float32Array((nx + 1) * (nd + 1) * 3),
    c = new Float32Array(p.length),
    m = new Float32Array((nx + 1) * (nd + 1) * 4),
    ix = [];
  for (let j = 0, o = 0; j <= nd; j++) {
    const d = 34 * (1900 / 34) ** ((j / nd) ** 1.15);
    for (let i = 0; i <= nx; i++, o++) {
      const x = (i / nx - 0.5) * 2 * (d * 0.98 + 14),
        h = ground(x, d),
        frozen = d < 340 ? clamp((10 - shore(x, d)) / 4, 0, 1) : 0,
        way = d < 236 ? bump(x, street(d), 2.2) : 0,
        dirt = way * (0.75 + wave(x / 2, d / 2, 11)) * 0.9,
        wood = d > 1000 ? clamp(0.5 + 2.6 * wave(x / 60, d / 60 + h / 20, 12) - (h - 70) / 70, 0, 0.85) : 0;
      p.set([x, h - way * 0.18, -d], o * 3);
      c.set(
        [lerp(0.53, 0.15, Math.max(dirt, wood)), lerp(0.58, 0.15, Math.max(dirt, wood)), lerp(0.65, 0.18, Math.max(dirt, wood))],
        o * 3,
      );
      m.set([0, 0.9, 0, Math.min(-0.005, -frozen)], o * 4);
      if (i < nx && j < nd) ix.push(o, o + 1, o + nx + 1, o + 1, o + nx + 2, o + nx + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.setAttribute('aMR', new THREE.BufferAttribute(m, 4));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

// ---- shaders ----
const f = v => v.toFixed(5),
  /** The night sky at a place of the picture. The haze in front of the hills has the colour that the sky has behind them. */
  AIR = `const vec2 MOON=vec2(${f(MOON.x)},${f(MOON.y)});
vec3 air(vec2 p){float t=clamp(p.y/${f(HORIZON)},0.,1.),d=distance(p,MOON);
vec3 c=mix(vec3(.0022,.0036,.0105),vec3(.019,.027,.066),pow(t,1.9));
c+=vec3(.056,.036,.068)*pow(t,7.);
return c+vec3(.20,.26,.42)*(exp(-d*14.)*.42+exp(-d*4.5)*.10);}`,
  HASH = `float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float fb(vec2 p){return ns(p)*.5+ns(p*2.03+7.)*.25+ns(p*4.1+3.)*.125+ns(p*8.3)*.0625;}`,
  /** Where a pixel is in the picture. uSize is the width and the height of what is drawn into. */
  HERE = `uniform vec2 uSize;vec2 here(){return vec2((gl_FragCoord.x-.5*uSize.x)/uSize.y,1.-gl_FragCoord.y/uSize.y);}`;
/** The material of the game, with snow, in the night air and with the light of the windows on what is near them. */
function outside(shared) {
  const m = propMaterial({ vis: false, snow: true }),
    made = m.onBeforeCompile;
  m.onBeforeCompile = s => {
    made(s);
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aLit;varying float vLit;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit=aLit;');
    const put = (a, b) => {
      if (!s.fragmentShader.includes(a)) throw new Error(`The title does not find "${a}" in the shader`);
      s.fragmentShader = s.fragmentShader.replace(a, b);
    };
    put('#include <common>', `#include <common>\nvarying float vLit;uniform sampler2D uWarm;${HERE}${AIR}${HASH}`);
    // From so far away the fine grain would only flicker.
    put(
      'nn=n3(vBind*22.)*.6+n3(vBind*61.)*.4',
      'gp=length(fwidth(vBind)),nn=mix(.5,n3(vBind*5.)*.6+n3(vBind*17.)*.4,clamp(1.6-gp*9.,0.,1.))',
    );
    put('smoothstep(.42,.66,abs(up.y)', 'step(0.,pt)*smoothstep(.36,.6,abs(up.y)');
    put('vec3(.42,.47,.55)*(.75+.35*nn)', 'vec3(.49,.54,.62)*(.8+.3*nn)');
    // Snow is never quite smooth: wind has drawn waves into it.
    put(
      '#include <clearcoat_normal_fragment_begin>',
      `#include <clearcoat_normal_fragment_begin>
{float snowy=smoothstep(.35,.6,diffuseColor.b);vec2 w=vWPos.xz*vec2(.4,.55);float a=fb(w),e=.18;normal=normalize(normal+snowy*(viewMatrix*vec4((a-fb(w+vec2(e,0.)))*1.1,0.,(a-fb(w+vec2(0.,e)))*1.1,0.)).xyz);}`,
    );
    put('totalEmissiveRadiance+=diffuseColor.rgb*vMR.z;', 'totalEmissiveRadiance+=diffuseColor.rgb*vMR.z*max(0.,1.+vLit)*1.7;');
    put(
      '#include <opaque_fragment>',
      `vec2 at_=here();float far=length(vWPos-cameraPosition);
if(pt<-.01){float n=fb(vWPos.xz*vec2(.35,.12)),sn=smoothstep(.42,.62,fb(vWPos.xz*vec2(.16,.07)+9.));vec2 up_=vec2(at_.x+(n-.47)*.03,${f(2 * HORIZON)}-at_.y-.02);
float streak=exp(-pow((at_.x-MOON.x+(n-.47)*.05)/.034,2.))*(.25+1.1*smoothstep(.38,.6,n));
vec3 ice=air(up_)*.75+vec3(.004,.008,.014)+vec3(.60,.68,.86)*streak*.62;outgoingLight=mix(outgoingLight,mix(ice,outgoingLight*.8,sn*.5),smoothstep(.34,.58,-pt+(fb(vWPos.xz*.6)-.47)*.5));}
vec4 wa=texture2D(uWarm,vec2((vWPos.x-(${f(LAND[0])}))/${f(LAND[1] - LAND[0])},(-vWPos.z-${f(LAND[2])})/${f(LAND[3] - LAND[2])}));
outgoingLight+=diffuseColor.rgb*wa.rgb*exp(-max(0.,vWPos.y-wa.a-1.)*.55)*step(far,330.);
#include <opaque_fragment>
float hz=1.-exp(-max(0.,far-45.)*.00175-max(0.,far-330.)*.0009);hz*=mix(1.,.72,smoothstep(8.,40.,vWPos.y)*step(far,330.));
gl_FragColor=vec4(mix(gl_FragColor.rgb,air(vec2(at_.x,max(at_.y,${f(HORIZON - 0.1)})))*.92,clamp(hz,0.,.94)),hz*.5);`,
    );
  };
  m.customProgramCacheKey = () => 'vista';
  return m;
}
const skyMaterial = shared =>
  new THREE.ShaderMaterial({
    uniforms: shared,
    depthTest: false,
    depthWrite: false,
    vertexShader: 'void main(){gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `${HERE}${AIR}${HASH}
vec3 stars(vec2 p,float n,float few){vec2 q=p*n,i=floor(q);float r=hs(i+n);if(r<few)return vec3(0.);vec2 o=vec2(hs(i+3.1),hs(i+8.7))*.7+.15;
float b=pow(hs(i+5.5),9.)*1.7+.045,px=n/uSize.y,d=length(fract(q)-o)/max(px,n/1500.);return mix(vec3(1.,.86,.72),vec3(.74,.84,1.),hs(i+1.7))*b*exp(-d*d*(1.3-.35*min(b,1.6)));}
void main(){vec2 p=here();vec3 c=air(p);float d=distance(p,MOON),quiet=mix(1.,.3,smoothstep(.1,-.25,p.x)*smoothstep(.34,.24,p.y));
float band=exp(-pow((p.y-.33-p.x*.35)/.16,2.))*fb(p*5.);
vec3 s=stars(p,15.,.55)+stars(p+3.,34.,.62-.3*band)*.5+stars(p+5.,70.,.72-.6*band)*.22;
c+=(s*quiet+vec3(.006,.007,.013)*band)*smoothstep(.56,.34,p.y)*smoothstep(.07,.3,d);
vec2 m=(p-MOON)/${f(MOON.r)};float r=length(m);if(r<1.1){vec3 N=vec3(m,sqrt(max(0.,1.-r*r)));vec2 g=mat2(.80,.60,-.60,.80)*m*(1.+.22*r*r);
float sea=smoothstep(.36,.66,.6*fb(g*1.5+vec2(4.2,1.3))+.5*fb(g*3.1+5.)+.14*smoothstep(.75,.1,distance(m,vec2(-.28,-.22)))-.1*smoothstep(.2,.9,m.y)),rough=fb(g*7.+2.)+.5*fb(g*19.);
float ray=smoothstep(.5,0.,distance(m,vec2(.12,.66)))*.16;
vec3 k=vec3(.92,.90,.86)*mix(1.,.47,sea)*(.74+.38*rough)+ray;k*=mix(.55,1.,pow(N.z,.45))*(.86+.14*dot(N.xy,vec2(.6,-.5)));
c=mix(c,k*1.18,smoothstep(1.,1.-3./(${f(MOON.r)}*uSize.y),r));}
gl_FragColor=vec4(c,1.);}`,
  });
/** What is drawn in every frame: the finished picture with the clouds before the moon, the mist in the valley and the light in the abbey. */
const liveMaterial = shared =>
  new THREE.ShaderMaterial({
    uniforms: shared,
    depthWrite: false,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `varying vec2 u;uniform sampler2D uPic,uCloud;uniform float uT,uAspect,uFit;${AIR}
void main(){vec4 a=texture2D(uPic,vec2((u.x-.5)*uFit+.5,u.y));vec2 p=vec2((u.x-.5)*uAspect,1.-u.y);vec3 c=a.rgb;float sky=smoothstep(.7,1.,a.a);
float h=max(.02,${f(HORIZON)}-p.y),d=distance(p,MOON);vec2 q=vec2(p.x,1.)/(h+.28);
float n=texture2D(uCloud,q*vec2(.16,.30)+vec2(uT*.0016,0.)).r*.62+texture2D(uCloud,q*vec2(.37,.80)+vec2(uT*.0027,.4)).g*.38;
vec4 e=texture2D(uCloud,vec2(p.x*.55+uT*.0035,p.y*3.1));float w=smoothstep(.44,.66,n)*smoothstep(.0,.16,h);float near=exp(-d*7.);
c*=mix(1.,.45+1.1*e.b,sky*smoothstep(.06,.14,c.r)*smoothstep(.055,.075,d));
vec3 lit=vec3(.018,.023,.045)+vec3(.30,.36,.50)*near*(1.15-.55*w)+vec3(.05,.03,.055)*smoothstep(.2,.0,h);
c=mix(c,lit,sky*w*mix(.62,.5,near));
float low=(1.-sky)*smoothstep(.10,.42,a.a)*smoothstep(.42,.66,e.r*.5+e.g*.5);c=mix(c,air(vec2(p.x,${f(HORIZON)}))*.8,low*.4);
vec2 b=(p-vec2(${f(ABBEY.x / (ABBEY.d * WIDE))},.475))*vec2(1.,1.25);c+=vec3(.10,.035,.17)*exp(-dot(b,b)*330.)*(.8+.2*sin(uT*.6));
gl_FragColor=vec4(c,1.);}`,
  });
const smokeMaterial = shared =>
  new THREE.ShaderMaterial({
    uniforms: shared,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aAt;varying vec3 v;varying float vF;uniform float uT,uAspect;void main(){float t=position.y,s=aAt.z;
float x=aAt.x+s*(pow(t,1.35)*.42+(sin(uT*.35+aAt.w+t*4.)+.5*sin(uT*.53+aAt.w*2.+t*9.))*.05*t)+position.x*s*(.04+.20*pow(t,.75)),y=aAt.y-s*t*(1.-.22*t);
v=vec3(position.xy,aAt.w);vF=s;gl_Position=vec4(x*2./uAspect,1.-2.*y,1.,1.);}`,
    fragmentShader: `varying vec3 v;varying float vF;uniform sampler2D uCloud;uniform float uT;void main(){
float n=texture2D(uCloud,vec2(v.x*.10+v.z,v.y*.42-uT*.021)).r*.65+texture2D(uCloud,vec2(v.x*.22+v.z*2.,v.y*1.1-uT*.045)).g*.35;
float e=1.-v.x*v.x,a=e*e*smoothstep(0.,.05,v.y)*pow(1.-v.y,1.5)*smoothstep(.34,.66,n+.12*(1.-v.y))*.7;
gl_FragColor=vec4(mix(vec3(.19,.15,.14),vec3(.11,.13,.19),smoothstep(0.,.3,v.y)),a);}`,
  });

// ---- all of it ----
export class Vista {
  constructor(renderer) {
    this.renderer = renderer;
    /** What the title shows. */
    this.group = new THREE.Group();
    this.live = { uPic: { value: null }, uCloud: { value: null }, uT: { value: 0 }, uAspect: { value: 1 }, uFit: { value: 1 } };
    this.still = { uSize: { value: new THREE.Vector2(1, 1) }, uWarm: { value: null } };
    this.cam = new THREE.PerspectiveCamera(30, 1, 5, 3000);
    this.cam.position.set(0, EYE, 0);
    this.built();
  }
  built() {
    const S = (this.scene = new THREE.Scene()),
      r = new RNG(909),
      M = outside(this.still),
      screen = new THREE.PlaneGeometry(2, 2),
      warm = [],
      smoke = [];
    const sky = new THREE.Mesh(screen, skyMaterial(this.still));
    sky.renderOrder = -1;
    sky.frustumCulled = false;
    const moon = new THREE.DirectionalLight('#b6c8f4', 1.9),
      q = moon.shadow.camera;
    moon.target.position.set(0, 5, -165);
    moon.position.copy(LIGHT).multiplyScalar(260).add(moon.target.position);
    moon.castShadow = true;
    Object.assign(q, { left: -190, right: 190, top: 120, bottom: -120, near: 20, far: 560 });
    moon.shadow.mapSize.setScalar(2048);
    moon.shadow.bias = -0.0008;
    moon.shadow.normalBias = 0.06;
    this.moon = moon;
    // What the snow and the sky throw back onto the sides that the moon does not reach.
    const back = new THREE.DirectionalLight('#7f93d8', 0.42);
    back.position.set(-0.5, 0.55, 0.7);
    S.add(sky, moon, moon.target, back, new THREE.HemisphereLight('#4f689c', '#1d1c28', 0.56));
    const mesh = (g, L) => {
      // L has a matrix and a brightness of the windows for each copy.
      const m = new THREE.InstancedMesh(g, M, L.length);
      L.forEach(([at], i) => m.setMatrixAt(i, at));
      g.setAttribute(
        'aLit',
        new THREE.InstancedBufferAttribute(
          Float32Array.from(L, l => l[1] ?? 0),
          1,
        ),
      );
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      S.add(m);
      return m;
    };
    const earth = new THREE.Mesh(land(), M);
    earth.receiveShadow = true;
    earth.frustumCulled = false;
    S.add(earth);
    // The town. Six houses, which stand here and there and never side by side.
    const K = [
        [BUILD.house, { x: 3, z: 8, w: 6, d: 5, v: 0, st: 1, gable: 'front' }],
        [BUILD.house, { x: 5, z: 3, w: 6, d: 6, v: 4, st: 2, gable: 'front', lamp: 1 }],
        [BUILD.house, { x: 9, z: 4, w: 7, d: 5, v: 1, st: 1 }],
        [BUILD.house, { x: 2, z: 6, w: 6, d: 5, v: 2, st: 2 }],
        [BUILD.house, { x: 7, z: 7, w: 5, d: 6, v: 3, st: 2, gable: 'front' }],
        [BUILD.inn, { x: 4, z: 4, w: 12, d: 7, v: 1 }],
      ].map(([b, p]) => ({ ...model(b, { face: 's', ...p }), w: p.w, d: p.d, L: [] })),
      houses = [];
    const place = (k, x, d, turn, lit) => {
      const h = K[k],
        y = Math.min(ground(x - 2, d - 2), ground(x + 2, d - 2), ground(x, d + 2)) - 0.05,
        at = mat(x, y, -d, 0, turn, 0);
      h.L.push([at, lit]);
      houses.push([x, d, Math.max(h.w, h.d)]);
      if (lit > -0.9)
        for (const [a, b, k] of [
          [0, h.d / 2 + 1.7, 1],
          [h.w / 2 + 1.5, 0, 0.55],
          [-h.w / 2 - 1.5, 0, 0.55],
        ])
          warm.push([
            x + Math.cos(turn) * a + Math.sin(turn) * b,
            d + Math.sin(turn) * a - Math.cos(turn) * b,
            h.w * 0.55 + 1,
            k * (1 + lit),
          ]);
      if (lit > -0.6 && d < 190)
        for (const s of h.smoke) {
          const v = new THREE.Vector3(...s).applyMatrix4(at),
            n = 1 / (-v.z * WIDE);
          smoke.push([v.x * n, HORIZON - (v.y - EYE) * n, 7 * n * r.f(0.8, 1.25), r.f(0, 6)]);
        }
    };
    for (const [d, gap] of [
      [57, 13.5],
      [74, 13],
      [92, 12.5],
      [112, 12.5],
      [134, 13],
      [158, 13.5],
      [184, 15],
      [212, 17],
    ])
      for (let x = -d * 0.98 + r.f(0, gap); x < d * 0.98; x += gap * r.f(0.82, 1.2)) {
        const e = d + r.f(-4.5, 4.5),
          // The last houses stand alone, and nobody builds on the ice, in the street or before the abbey.
          lone = Math.max(ramp(0.62, 0.95, Math.abs(x) / d), ramp(150, 230, d) * 0.7);
        if (
          Math.abs(x - river(e)) < 15 ||
          (d < 130 && x > e * 0.045 && x < e * 0.16) ||
          Math.abs(x - street(e)) < 6.5 ||
          (d > 175 && Math.abs(x - ABBEY.x) < 34)
        )
          continue;
        if (r.chance(0.07 + lone * 0.65) || houses.some(([a, b, w]) => Math.hypot(a - x, b - e) < w * 0.55 + 4.6)) continue;
        const k = d > 90 && d < 120 && x > -45 && x < -20 && !K[5].L.length ? 5 : r.i(0, 4);
        place(k, x, e, r.f(-0.3, 0.3) + (r.chance(0.28) ? (x < street(e) ? 1.2 : -1.2) : 0), r.chance(0.26) ? -1 : r.f(-0.45, 0.35));
      }
    for (const h of K) if (h.L.length) mesh(h.g, h.L);
    // The abbey. Its windows have the light that does not belong there.
    const violet = model(BUILD.abbey, { x: 1, z: 2 }, (c, mr) =>
      mr?.[2] > 0
        ? ['#9a55ff', [0, 0.5, 1.25, 0]]
        : c === '#07090d'
          ? ['#8a48f0', [0, 0.5, 0.85, 0]]
          : c === '#040507'
            ? ['#a566ff', [0, 0.5, 0.9, 0]]
            : // Its pale stone stands out from the woods behind it.
              [mr?.[3] === 5 || mr?.[3] === 3 ? '#' + new THREE.Color(c).lerp(new THREE.Color('#d5d3e2'), 0.55).getHexString() : c, mr],
    );
    const ab = new THREE.Mesh(violet.g, M);
    ab.position.set(ABBEY.x, ground(ABBEY.x, ABBEY.d) - 0.3, -ABBEY.d);
    ab.rotation.y = 0.2;
    ab.castShadow = ab.receiveShadow = true;
    S.add(ab);
    // The churchyard before it, with its railings and a few stones.
    const yard = new Builder(),
      Y = (g, m, c, mr) => yard.add(g, m, c, mr),
      there = (x, d, a = 0) => mat(x, ground(x, d) - 0.1, -d, 0, a, 0);
    for (let x = ABBEY.x - 34; x < ABBEY.x + 34; x += 8)
      if (Math.abs(x + 4 - street(229)) > 5)
        buildInto(yard, BUILD.yardwall, there(x + 4, 229 + bump(x, ABBEY.x, 40) * -3, 0), { len: 8.1 });
    buildInto(yard, BUILD.lychgate, there(street(228), 227), { len: 1 });
    for (let i = 0; i < 26; i++) {
      const x = ABBEY.x + r.f(-31, 31),
        d = r.f(231, 241);
      if (Math.abs(x - street(d)) > 3)
        PROPS.gravestone(
          (g, m, c, mr) =>
            Y(
              g,
              there(x, d, r.f(-0.3, 0.3))
                .multiply(mat(0, 0, 0, 0, 0, 0, 1.5))
                .multiply(m),
              c,
              mr,
            ),
          { v: i % 10 },
        );
    }
    mesh(yard.geometry(), [[mat(), 0.4]]);
    // Lamps along the street, one further on than the other, up to the gate of the abbey.
    const post = new Builder(),
      posts = [];
    PROPS.lamppost((g, m, c, mr) => post.add(g, m, c, mr));
    for (let d = 66; d < 236; d += 21) {
      const x = street(d) + (posts.length % 2 ? 2.6 : -2.6);
      posts.push([mat(x, ground(x, d), -d, 0, r.f(0, 6), 0, 1.25), 0.8]);
      warm.push([x, d, 5, 1.3]);
    }
    mesh(post.geometry(), posts);
    // Trees: bare ones between the houses, and woods on the hills.
    const clear = (x, d, n) => houses.every(([a, b, w]) => Math.hypot(a - x, b - d) > w * 0.6 + n),
      dry = (x, d) => Math.abs(x - river(d)) > 11 && Math.abs(x - street(d)) > 4,
      bare = [],
      near = [],
      far = [];
    for (let i = 0; i < 2600; i++) {
      const d = r.f(52, 300),
        x = r.f(-1, 1) * d * 0.98;
      if (d < 236 && !dry(x, d)) continue;
      if (Math.hypot(x - ABBEY.x, (d - ABBEY.d) * 1.1) < 30 || (Math.abs(x - ABBEY.x - 2) < 16 && d > 195 && d < 262)) continue;
      const wild = Math.max(ramp(0.5, 0.95, Math.abs(x) / d), ramp(185, 250, d)),
        y = ground(x, d) - 0.15;
      if (bare.length < 46 && r.chance(0.12) && d < 190 && clear(x, d, 1))
        bare.push([mat(x, y, -d, 0, r.f(0, 6), 0, r.f(1.1, 1.8), r.f(1.2, 1.9), r.f(1.1, 1.8))]);
      else if (r.chance(wild * 0.62) && wave(x / 30, d / 30, 21) > -0.12 && clear(x, d, 1.5)) {
        const s = r.f(5, 11);
        near.push([mat(x, y, -d, 0, r.f(0, 6), 0, s * r.f(0.85, 1.15), s, s)]);
      }
    }
    for (let i = 0; i < 9000 && far.length < 4200; i++) {
      const d = i % 5 < 2 ? r.f(330, 560) : r.f(620, 1010),
        x = r.f(-1, 1) * d;
      if (wave(x / 70, d / 50, 22) + wave(x / 21, d / 21, 23) * 0.5 < (d > 600 ? -0.1 : -0.05)) continue;
      const s = r.f(8, 15);
      far.push([mat(x, ground(x, d) - 0.5, -d, 0, r.f(0, 6), 0, s * 1.15, s, s)]);
    }
    const b = new Builder();
    PROPS.tree((g, m, c, mr) => b.add(g, m, '#3a302a', mr), { v: 3, s: 1.3 });
    mesh(b.geometry(), bare);
    mesh(fir(9, 7, r), near);
    mesh(fir(3, 4, r), far).castShadow = false;
    this.glow(warm);
    this.moving(smoke, screen);
  }
  /** A map of the lamplight on the land, which also says how high the land is there. */
  glow(L) {
    const w = 200,
      h = 140,
      a = new Uint16Array(w * h * 4),
      [x0, x1, d0, d1] = LAND,
      v = new Float32Array(w * h * 3);
    const violet = [
      [ABBEY.x - 1, ABBEY.d - 9, 10, 1.5],
      [ABBEY.x - 13, ABBEY.d - 6, 7, 0.7],
    ];
    for (const [C, list] of [
      [[2.1, 0.86, 0.26], L],
      [[0.62, 0.24, 1.2], violet],
    ])
      for (const [x, d, s, k] of list) {
        const X = ((x - x0) / (x1 - x0)) * w,
          D = ((d - d0) / (d1 - d0)) * h,
          size = (s * w) / (x1 - x0),
          R = size * 2.2;
        for (let j = Math.max(0, Math.floor(D - R)); j < Math.min(h, D + R); j++)
          for (let i = Math.max(0, Math.floor(X - R)); i < Math.min(w, X + R); i++) {
            const e = Math.hypot(i + 0.5 - X, j + 0.5 - D) / size,
              g = (k * Math.max(0, 1 - e / 2.2) ** 2) / (0.35 + e * e * 2.4);
            for (let n = 0; n < 3; n++) v[(j * w + i) * 3 + n] += C[n] * g * 0.42;
          }
      }
    const half = THREE.DataUtils.toHalfFloat;
    for (let j = 0, o = 0; j < h; j++)
      for (let i = 0; i < w; i++, o++) {
        for (let n = 0; n < 3; n++) a[o * 4 + n] = half(v[o * 3 + n]);
        a[o * 4 + 3] = half(ground(x0 + ((i + 0.5) / w) * (x1 - x0), d0 + ((j + 0.5) / h) * (d1 - d0)));
      }
    const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    this.still.uWarm.value = t;
  }
  moving(smoke, screen) {
    const N = 256,
      a = new Uint8Array(N * N * 4);
    for (let y = 0, o = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        a[o++] = fbm((x / N) * 4, (y / N) * 4, 4, 4, 31) * 255;
        a[o++] = fbm((x / N) * 5, (y / N) * 5, 5, 4, 47) * 255;
        a[o++] = vnoise((x / N) * 64, (y / N) * 64, 64, 53) * 255;
        a[o++] = 255;
      }
    const t = new THREE.DataTexture(a, N, N);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    this.live.uCloud.value = t;
    this.copy = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: (this.whole = { uPic: { value: null } }),
        depthTest: false,
        vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: 'uniform sampler2D uPic;void main(){gl_FragColor=texelFetch(uPic,ivec2(gl_FragCoord.xy),0);}',
      }),
    );
    this.copy.frustumCulled = false;
    const back = new THREE.Mesh(screen.clone(), liveMaterial(this.live));
    // After the bell and the beam, so that what they hide is not worked out.
    back.renderOrder = 1;
    const n = 14,
      p = [],
      at = [],
      ix = [];
    for (const s of smoke)
      for (let i = 0; i <= n; i++)
        for (const e of [-1, 1]) {
          const k = p.length / 3;
          p.push(e, i / n, 0);
          at.push(...s);
          if (i < n && e < 0) ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 4));
    g.setIndex(ix);
    const plumes = new THREE.Mesh(g, smokeMaterial(this.live));
    for (const m of [back, plumes]) {
      m.frustumCulled = false;
      this.group.add(m);
    }
  }
  /** Draws the picture, `w` by `h` pixels large. It is the same for every setting of the graphics, because it is drawn only once. */
  paint(w, h) {
    const R = this.renderer,
      // More than this does not show on something so far away.
      k = Math.min(1, Math.sqrt(4.2e6 / (w * h))),
      W = Math.max(2, Math.round(w * k)),
      H = Math.max(2, Math.round(h * k)),
      make = o => new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, ...o }),
      rough = make({ samples: 4 }),
      was = R.getRenderTarget();
    this.free();
    this.pic = make({ depthBuffer: false });
    this.cam.aspect = W / H;
    this.cam.setViewOffset(W, H, 0, (0.5 - HORIZON) * H, W, H);
    this.still.uSize.value.set(W, H);
    R.setRenderTarget(rough);
    R.render(this.scene, this.cam);
    // Smooth edges need several times the memory of the picture, which is given back at once.
    this.whole.uPic.value = rough.texture;
    R.setRenderTarget(this.pic);
    R.render(this.copy, this.cam);
    R.setRenderTarget(was);
    this.whole.uPic.value = null;
    rough.dispose();
    this.shape = W / H;
    this.live.uPic.value = this.pic.texture;
    // Should the picture have to be drawn again, the models go back to the graphics card by themselves.
    this.scene.traverse(o => o.geometry?.dispose());
    this.moon.shadow.map?.dispose();
    this.moon.shadow.map = null;
  }
  /** Gives back the memory of the picture when the title is left. It is drawn again for the next title. */
  free() {
    this.pic?.dispose();
    this.pic = this.live.uPic.value = null;
    this.size = '';
  }
  /** Called for every frame of the title, with the time. While somebody drags the edge of the window, the old picture serves until the window has kept its size for a moment. */
  at(w, h, t) {
    const size = w + 'x' + h,
      now = performance.now();
    if (size !== this.want) {
      this.want = size;
      this.since = now;
    }
    if (!this.pic || (size !== this.size && now - this.since > 180)) {
      this.paint(w, h);
      this.size = size;
    }
    this.live.uT.value = t;
    this.live.uAspect.value = w / h;
    this.live.uFit.value = w / h / this.shape;
  }
}
