// Particles, projectiles, decals, spell visuals and floating combat text.
import * as THREE from 'three';
import { Builder, mat, weaponParts, box, sph, cyl, cone, rock } from './models.js';
import { propMaterial, U } from './gfx.js';
import { clamp, lerp } from './util.js';
import { Magic } from './magic.js';
const R = (a, b) => a + Math.random() * (b - a),
  C = new THREE.Color();
class Pool {
  constructor(n, add) {
    this.n = n;
    this.i = 0;
    this.live = [];
    const g = (this.g = new THREE.BufferGeometry());
    this.pos = new Float32Array(n * 3);
    this.col = new Float32Array(n * 4);
    this.sz = new Float32Array(n * 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(35048));
    g.setAttribute('col', new THREE.BufferAttribute(this.col, 4).setUsage(35048));
    g.setAttribute('sz', new THREE.BufferAttribute(this.sz, 2).setUsage(35048));
    this.p = Array.from({ length: n }, () => ({ l: 0 }));
    this.mesh = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
        uniforms: { px: { value: 1000 }, uVis: U.uVis, uMap: U.uMap },
        vertexShader: `attribute vec4 col;attribute vec2 sz;varying vec4 c;varying float s;uniform float px;uniform sampler2D uVis;uniform vec2 uMap;void main(){c=col;s=sz.y;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=sz.x*px/-m.z;c.a*=smoothstep(.1,.6,texture2D(uVis,position.xz/uMap).r);}`,
        fragmentShader: `varying vec4 c;varying float s;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.;float a=max(0.,1.-d);${add ? 'a=pow(a,1.7);' : 'a=smoothstep(0.,.7,a)*(.35+.9*n(q*4.+s*9.));'}gl_FragColor=vec4(c.rgb${add ? '*c.a*a,1.' : ',c.a*a'});}`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = add ? 6 : 5;
  }
  add(o) {
    const p = this.p[this.i];
    this.i = (this.i + 1) % this.n;
    Object.assign(p, o);
    p.l = p.life;
    p.seed = Math.random() * 9;
    return p;
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      const p = this.p[i];
      if (p.l <= 0) {
        this.sz[i * 2] = 0;
        this.col[i * 4 + 3] = 0;
        continue;
      }
      p.l -= dt;
      const t = 1 - Math.max(0, p.l) / p.life,
        dr = Math.exp(-(p.drag || 0) * dt);
      p.vx *= dr;
      p.vy = p.vy * dr - (p.g || 0) * dt;
      p.vz *= dr;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.03 && p.g > 0) {
        p.y = 0.03;
        p.vy *= -0.35;
        p.vx *= 0.5;
        p.vz *= 0.5;
      }
      if (p.sw) {
        p.x += Math.sin(p.l * 7 + p.seed * 9) * p.sw * dt;
        p.z += Math.cos(p.l * 6 + p.seed * 5) * p.sw * dt;
      }
      const j = i * 3;
      this.pos[j] = p.x;
      this.pos[j + 1] = p.y;
      this.pos[j + 2] = p.z;
      const k = i * 4,
        c = p.c0,
        e = p.c1 || c;
      this.col[k] = lerp(c.r, e.r, t);
      this.col[k + 1] = lerp(c.g, e.g, t);
      this.col[k + 2] = lerp(c.b, e.b, t);
      this.col[k + 3] = (p.a ?? 1) * Math.min(1, t * (p.in || 12)) * (1 - t) ** (p.fade || 1);
      this.sz[i * 2] = lerp(p.s0, p.s1 ?? p.s0, t);
      this.sz[i * 2 + 1] = p.seed;
    }
    for (const k of ['position', 'col', 'sz']) this.g.attributes[k].needsUpdate = true;
  }
}
const col = {};
const K = (h, k = 1) => col[h + k] || (col[h + k] = new THREE.Color(h).multiplyScalar(k));
export class FX {
  constructor(scene, textLayer, camera) {
    this.scene = scene;
    this.camera = camera;
    this.layer = textLayer;
    this.g = new THREE.Group();
    scene.add(this.g);
    this.A = new Pool(5000, true);
    this.S = new Pool(1400, false);
    this.g.add(this.A.mesh, this.S.mesh);
    this.proj = [];
    this.temp = [];
    this.flash = [];
    this.texts = [];
    this.acc = 0;
    this.shake = 0;
    const dg = new THREE.PlaneGeometry(1, 1);
    dg.rotateX(-Math.PI / 2);
    this.decN = 260;
    this.decI = 0;
    this.dec = new THREE.InstancedMesh(
      dg,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        uniforms: { uVis: U.uVis, uMap: U.uMap },
        vertexShader:
          'varying vec2 u;varying vec3 c;varying vec2 w;varying float s;void main(){u=uv-.5;c=instanceColor;vec4 p=instanceMatrix*vec4(position,1.);w=p.xz;s=fract(instanceMatrix[3][0]*3.7+instanceMatrix[3][2]*1.3)*40.;gl_Position=projectionMatrix*modelViewMatrix*p;}',
        fragmentShader: `varying vec2 u;varying vec3 c;varying vec2 w;varying float s;uniform sampler2D uVis;uniform vec2 uMap;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float d=length(u)*2.;float a=smoothstep(.0,.16,1.-d-n(u*7.+s)*.55-n(u*17.+s)*.22);if(a<.02)discard;vec2 v=texture2D(uVis,w/uMap).rg;gl_FragColor=vec4(c*mix(.12,1.,v.r),a*.82*v.g);}`,
      }),
      this.decN,
    );
    this.dec.frustumCulled = false;
    this.dec.renderOrder = 1;
    this.dec.count = 0;
    for (let i = 0; i < this.decN; i++) this.dec.setColorAt(i, C.set('#000'));
    this.g.add(this.dec);
    this.pmat = propMaterial();
    this.pg = {};
  }
  clear() {
    for (const p of [...this.proj, ...this.temp]) {
      this.g.remove(p.obj);
      p.end?.();
    }
    for (const p of this.temp) if (!p.keep) p.obj.geometry.dispose();
    this.held?.clear();
    this.proj = [];
    this.temp = [];
    this.flash = [];
    this.dec.count = 0;
    this.decI = 0;
    for (const p of [...this.A.p, ...this.S.p]) p.l = 0;
    for (const t of this.texts) t.el.remove();
    this.texts = [];
  }
  spray(n, o) {
    const P = o.smoke ? this.S : this.A;
    for (let i = 0; i < n; i++) {
      const sp = o.sp ?? 0.1,
        v = o.v ?? 1,
        th = Math.random() * 6.283,
        ph = Math.acos(R(-1, 1)),
        sv = R(0.35, 1) * v;
      P.add({
        x: o.x + R(-sp, sp),
        y: o.y + R(-sp, sp) * (o.flat ? 0.1 : 1),
        z: o.z + R(-sp, sp),
        vx: Math.sin(ph) * Math.cos(th) * sv + (o.dx || 0),
        vy: (o.flat ? 0 : Math.cos(ph) * sv) + (o.dy || 0),
        vz: Math.sin(ph) * Math.sin(th) * sv + (o.dz || 0),
        c0: K(o.c, o.b || 1),
        c1: K(o.c1 || o.c, o.b1 ?? 0.3),
        s0: R(0.6, 1.2) * (o.s || 0.1),
        s1: (o.s1 ?? 0) * R(0.7, 1.2),
        life: R(0.6, 1.2) * (o.life || 0.6),
        g: o.g || 0,
        drag: o.drag || 0,
        a: o.a ?? 1,
        sw: o.sw || 0,
        fade: o.fade,
        in: o.in,
      });
    }
  }
  flame(f, dt) {
    const s = f.s;
    for (let n = dt * 34 + Math.random(); n >= 1; n--)
      this.A.add({
        x: f.x + R(-0.045, 0.045) * s,
        y: f.y,
        z: f.z + R(-0.045, 0.045) * s,
        vx: R(-0.06, 0.06),
        vy: R(0.55, 1.05),
        vz: R(-0.06, 0.06),
        c0: K('#ff9a34', 1.1),
        c1: K('#c02806', 0.8),
        s0: R(0.17, 0.27) * s,
        s1: 0.03,
        life: R(0.35, 0.65),
        sw: 0.12,
        in: 9,
      });
    if (Math.random() < dt * 2.2)
      this.A.add({
        x: f.x,
        y: f.y + 0.15,
        z: f.z,
        vx: R(-0.2, 0.2),
        vy: R(0.8, 1.6),
        vz: R(-0.2, 0.2),
        c0: K('#ffb050', 2.5),
        c1: K('#ff4010', 1),
        s0: 0.028,
        s1: 0.01,
        life: R(0.7, 1.5),
        sw: 0.5,
      });
    if (Math.random() < dt * 2)
      this.S.add({
        x: f.x,
        y: f.y + 0.4,
        z: f.z,
        vx: R(-0.05, 0.05),
        vy: R(0.4, 0.6),
        vz: R(-0.05, 0.05),
        c0: K('#1a1614'),
        c1: K('#0c0b0a'),
        s0: 0.2 * s,
        s1: 0.65 * s,
        life: 1.5,
        a: 0.2,
      });
  }
  light(x, y, z, c, i, r, life, follow) {
    const l = { x, y, z, c: new THREE.Color(c), i, r, life, l: life, follow };
    this.flash.push(l);
    return l;
  }
  decal(x, z, s, c, y = 0.025) {
    const i = this.decI;
    this.decI = (i + 1) % this.decN;
    this.dec.setMatrixAt(i, mat(x, y + (i % 20) * 0.0006, z, 0, R(0, 6.28), 0, s, 1, s * R(0.7, 1.1)));
    this.dec.setColorAt(i, C.set(c).multiplyScalar(0.42));
    this.dec.count = Math.min(this.decN, Math.max(this.dec.count, i + 1));
    this.dec.instanceMatrix.needsUpdate = true;
    this.dec.instanceColor.needsUpdate = true;
  }
  blood(x, y, z, dx, dz, c = '#5a0d0a', n = 12) {
    this.spray(n, {
      smoke: 1,
      x,
      y,
      z,
      v: 1.1,
      dx: dx * 1.8,
      dz: dz * 1.8,
      dy: 0.8,
      c,
      c1: c,
      b1: 1,
      s: 0.09,
      s1: 0.05,
      g: 7,
      life: 0.55,
      fade: 0.4,
    });
    if (Math.random() < 0.75) this.decal(x + dx * R(0.2, 0.7), z + dz * R(0.2, 0.7), R(0.35, 0.85), c);
  }
  bone(x, y, z) {
    this.spray(9, { smoke: 1, x, y, z, v: 2, dy: 1, c: '#9a8c6c', c1: '#6a5e48', b1: 1, s: 0.06, s1: 0.05, g: 8, life: 0.6, fade: 0.3 });
    this.dust(x, y * 0.6, z, 3);
  }
  dust(x, y, z, n = 6) {
    this.spray(n, { smoke: 1, x, y, z, v: 0.5, c: '#3a342c', c1: '#26221d', b1: 1, s: 0.28, s1: 0.75, life: 0.9, a: 0.3, drag: 2 });
  }
  sparks(x, y, z, c = '#ffd080', n = 10) {
    this.spray(n, { x, y, z, v: 3, dy: 0.8, c, c1: '#ff6010', b: 3, b1: 0.5, s: 0.035, s1: 0.01, g: 7, life: 0.4 });
  }
  aura(x, z, c, n = 26, r = 0.5) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283;
      this.A.add({
        x: x + Math.cos(a) * r,
        y: R(0.02, 0.3),
        z: z + Math.sin(a) * r,
        vx: -Math.sin(a) * 0.5,
        vy: R(0.7, 1.9),
        vz: Math.cos(a) * 0.5,
        c0: K(c, 1.5),
        c1: K(c, 0.2),
        s0: R(0.05, 0.13),
        s1: 0.01,
        life: R(0.6, 1.1),
        drag: 0.8,
      });
    }
  }
  spell(x, y, z, c, n = 8) {
    this.spray(n, { x, y, z, v: 0.5, c, b: 1.7, c1: c, b1: 0.2, s: 0.1, s1: 0.01, life: 0.45 });
  }
  explode(x, z, r, c = '#ff7a22') {
    const y = 0.6;
    this.flare(x, 1, z, r * 1.2, '#ff9040', 0.2);
    this.fireball(x, 0.55, z, r * 0.72, 0.85);
    for (let i = 0; i < 3; i++) {
      const q = R(0, 6.28),
        d = r * 0.42;
      this.fireball(x + Math.cos(q) * d, R(0.4, 1.1), z + Math.sin(q) * d, r * R(0.3, 0.46), R(0.6, 1.05));
    }
    this.wave(x, z, r * 1.25, '#ff8a30', 1.1, 0.5, '#ff3a08');
    this.embers(x, z, r * 1.05, '#ff5a14', 4.5);
    this.spray(46, { x, y, z, sp: 0.3, v: r * 2.8, c: '#ff8a30', c1: '#a01c04', b: 0.5, b1: 0.25, s: 0.6, s1: 0.2, life: 0.55, drag: 4 });
    this.spray(50, { x, y, z, v: r * 3.2, dy: 2, c: '#ffc060', c1: c, b: 4, b1: 1, s: 0.05, s1: 0.01, g: 6, life: 0.9, drag: 1 });
    this.spray(26, {
      smoke: 1,
      x,
      y: y + 0.4,
      z,
      sp: r * 0.4,
      v: r * 0.7,
      dy: 0.8,
      c: '#1c1512',
      c1: '#0a0908',
      b1: 1,
      s: 1.1,
      s1: 2.3,
      life: 1.7,
      a: 0.5,
      drag: 2,
    });
    this.light(x, 1.4, z, '#ff7020', 34, r * 4.5, 0.8);
    this.decal(x, z, r * 1.5, '#0b0705');
    this.ring(x, z, r, '#ff9040', 0.4);
    this.shake = Math.max(this.shake, 0.45);
  }
  ice(x, z, r) {
    this.sigil(x, z, r, '#7fc4ff', 1.6, 2);
    this.crystals(
      Array.from({ length: 34 }, () => {
        const q = R(0, 6.28),
          d = Math.sqrt(Math.random()) * r * 0.95;
        return [x + Math.cos(q) * d, z + Math.sin(q) * d, R(0.4, 1.25), R(0, 0.45)];
      }),
      2.8,
      1,
    );
    this.wave(x, z, r * 1.1, '#9fdcff', 0.8, 0.8, '#3a7ad8');
    this.spray(90, {
      x,
      y: 4.5,
      z,
      sp: r * 0.75,
      flat: 1,
      v: 0.3,
      dy: -11,
      c: '#cfeeff',
      c1: '#6ab0ff',
      b: 0.9,
      b1: 0.6,
      s: 0.12,
      s1: 0.07,
      life: 0.42,
    });
    this.spray(50, {
      smoke: 1,
      x,
      y: 0.3,
      z,
      sp: r * 0.6,
      v: 1.3,
      c: '#8fb0c8',
      c1: '#4a6070',
      b1: 1,
      s: 0.5,
      s1: 1.4,
      life: 1.2,
      a: 0.32,
      drag: 2,
    });
    this.light(x, 1.6, z, '#8fd0ff', 26, r * 3.5, 0.9);
    this.decal(x, z, r * 1.5, '#5d7484');
    this.shake = Math.max(this.shake, 0.35);
  }
  ring(x, z, r, c, life = 0.6, y = 0.06) {
    const o = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1, 56).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: K(c, 1.6),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: 2,
      }),
    );
    o.position.set(x, y, z);
    this.temp.push({
      obj: o,
      l: life,
      life,
      up: t => {
        o.scale.setScalar(Math.max(0.01, r * (1 - (1 - t) ** 3)));
        o.material.opacity = (1 - t) * 0.9;
      },
    });
    this.g.add(o);
  }
  projMesh(k) {
    if (!this.pg[k]) {
      const b = new Builder();
      const m = [0, 0.7, 0, 0];
      if (k === 'arrow') {
        b.add(cyl(1, 1, 5), mat(0, 0, 0, Math.PI / 2, 0, 0, 0.012, 0.72, 0.012), '#6a4a2c', m);
        b.add(cone(5), mat(0, 0, 0.39, Math.PI / 2, 0, 0, 0.025, 0.09, 0.025), '#b0b4bc', [1, 0.3, 0, 0]);
        for (let i = 0; i < 3; i++) b.add(box(), mat(0, 0, -0.3, 0, 0, i * 1.05, 0.07, 0.004, 0.13), '#c9c2b0', m);
      } else if (k === 'bolt') {
        b.add(cyl(1, 1, 5), mat(0, 0, 0, Math.PI / 2, 0, 0, 0.014, 0.4, 0.014), '#6a4a2c', m);
        b.add(cone(4), mat(0, 0, 0.23, Math.PI / 2, 0, 0, 0.028, 0.1, 0.028), '#b0b4bc', [1, 0.3, 0, 0]);
        for (let i = 0; i < 2; i++) b.add(box(), mat(0, 0, -0.15, 0, 0, i * 1.57, 0.07, 0.004, 0.1), '#c9c2b0', m);
      } else if (k === 'knife' || k === 'javelin') weaponParts(b, k, mat(0, 0, 0, Math.PI / 2, 0, 0));
      else if (k === 'dart') weaponParts(b, 'dart', mat(0, 0, 0, Math.PI / 2, 0, 0));
      else if (k === 'stone') b.add(rock(1), mat(0, 0, 0, 0, 0, 0, 0.05), '#8a8580', m);
      else if (k === 'coal') b.add(rock(2), mat(0, 0, 0, 0, 0, 0, 0.09), '#ff8a30', [0, 0.5, 3.4, 0]);
      else if (k === 'hook') {
        // The chain that follows it hangs in the air behind.
        for (let i = 0; i < 14; i++)
          b.add(box(), mat(0, 0, -0.08 - i * 0.075, 0, 0, i % 2 ? 0.8 : 0, 0.034, 0.012, 0.06), '#8a8e98', [0.9, 0.5, 0, 0]);
        b.add(cone(5), mat(0, 0, 0.05, Math.PI / 2, 0, 0, 0.05, 0.16, 0.05), '#b0b4bc', [1, 0.3, 0, 0]);
      } else if (k === 'hammer') {
        b.add(cyl(1, 1, 6), mat(0, 0, 0, 0, 0, 0, 0.025, 0.6, 0.025), '#ffd890', [0, 0.4, 2.4, 0]);
        b.add(box(), mat(0, 0.3, 0, 0, 0, 0, 0.14, 0.15, 0.32), '#ffd890', [0, 0.4, 2.4, 0]);
      } else b.add(sph(8, 6), mat(0, 0, 0, 0, 0, 0, k === 'fire' ? 0.13 : 0.06), k === 'fire' ? '#ffb050' : '#dfe8ff', [0, 0.4, 5, 0]);
      this.pg[k] = b.geometry();
    }
    return new THREE.Mesh(this.pg[k], this.pmat);
  }
  /** Launch at a point or a moving target. `trail` colour adds light and particles. */
  shoot(o) {
    const m = this.projMesh(o.k);
    m.position.copy(o.from);
    m.castShadow = false;
    this.g.add(m);
    const p = { obj: m, ...o, pos: o.from.clone(), t: 0, life: 4 };
    p.start = o.from.clone();
    if (o.trail && o.lit !== 0) p.fl = this.light(o.from.x, o.from.y, o.from.z, o.trail, o.li || 14, 5, 9, p);
    p.arc = o.arc || 0;
    if (o.trail) this.ribbon(p, o.trail, o.k === 'fire' ? 0.3 : o.k === 'hammer' ? 0.16 : 0.13);
    this.proj.push(p);
    return p;
  }
  text(s, x, y, z, cls = '') {
    if (this.texts.length > 34) this.texts.shift().el.remove();
    const el = document.createElement('div');
    el.className = 'ft ' + cls;
    el.textContent = s;
    this.layer.appendChild(el);
    this.texts.push({ el, x: x + R(-0.18, 0.18), y, z, l: 1.15, life: 1.15 });
  }
  smoke(f, dt) {
    for (let n = dt * 3.2 + Math.random(); n >= 1; n--)
      this.S.add({
        x: f.x + R(-0.08, 0.08),
        y: f.y,
        z: f.z + R(-0.08, 0.08),
        vx: R(0.12, 0.3),
        vy: R(0.45, 0.7),
        vz: R(0.02, 0.14),
        c0: K('#6d6f7a'),
        c1: K('#3c4254'),
        s0: 0.35,
        s1: R(1.6, 2.5),
        life: R(4, 6),
        a: 0.34,
        in: 6,
        sw: 0.1,
      });
  }
  update(dt, rdt, world, focus) {
    for (const d of world.drips || [])
      if (Math.abs(d.x - focus.x) < 14 && Math.abs(d.z - focus.z) < 14 && (d.t -= dt) <= 0) {
        d.t = R(1.2, 5);
        if (!world.sees(d.x, d.z)) continue;
        const w = world.floorY(d.x, d.z);
        this.A.add({ x: d.x, y: 2.6, z: d.z, vx: 0, vy: -1.5, vz: 0, g: 9, c0: K('#8fa8a4', 0.8), s0: 0.035, life: 0.6, fade: 0.2 });
        if (w < -0.1) this.ring(d.x, d.z, 0.32, '#0c1312', 1.1, -0.11);
      }
    // none from a roof that has faded out of the way
    for (const f of world.smokes || [])
      if (Math.abs(f.x - focus.x) < 26 && Math.abs(f.z - focus.z) < 26) {
        const near = f.x - focus.x + f.z - focus.z,
          across = Math.abs(f.x - focus.x - f.z + focus.z);
        if (world.outdoor && near > 1 && near < 20 && across < 11) continue;
        this.smoke(f, dt);
      }
    for (const f of world.flames)
      if (
        Math.abs(f.x - focus.x) < (world.outdoor ? 24 : 14) &&
        Math.abs(f.z - focus.z) < (world.outdoor ? 24 : 14) &&
        world.sees(f.x, f.z)
      )
        this.flame(f, dt);
    this.acc += dt;
    if (this.acc > 0.06) {
      this.acc = 0;
      const k = world.T.dust,
        a = R(0, 6.28),
        r = R(1, 9),
        x = focus.x + Math.cos(a) * r,
        z = focus.z + Math.sin(a) * r;
      if (k === 'ember')
        this.A.add({
          x,
          y: 0.1,
          z,
          vx: R(-0.2, 0.2),
          vy: R(0.3, 1.1),
          vz: R(-0.2, 0.2),
          c0: K('#ff8a3a', 2.2),
          c1: K('#ff3a08', 0.8),
          s0: 0.03,
          s1: 0.012,
          life: R(2, 4),
          sw: 0.5,
          in: 5,
        });
      else if (k === 'dank') {
        if (Math.random() < 0.7)
          this.A.add({
            x,
            y: R(0.3, 2),
            z,
            vx: R(-0.05, 0.05),
            vy: R(-0.06, 0.02),
            vz: R(-0.05, 0.05),
            c0: K('#8a8a70', 0.22),
            c1: K('#4a4a3c', 0.08),
            s0: 0.024,
            s1: 0.02,
            life: R(3, 6),
            sw: 0.1,
            in: 4,
          });
      } else if (k === 'snow') {
        for (let i = 0; i < 4; i++)
          this.S.add({
            x: focus.x + R(-13, 13),
            y: R(5, 8),
            z: focus.z + R(-13, 13),
            vx: R(0.1, 0.5),
            vy: R(-1.3, -0.8),
            vz: R(-0.1, 0.3),
            c0: K('#c8d4e8'),
            c1: K('#c8d4e8'),
            s0: R(0.09, 0.17),
            s1: 0.1,
            life: R(5, 7),
            a: 1,
            sw: 0.25,
            in: 9,
          });
        if (Math.random() < 0.3)
          this.S.add({
            x,
            y: 0.25,
            z,
            vx: 0.22,
            vy: 0,
            vz: 0.1,
            c0: K('#5a6884'),
            c1: K('#3c465c'),
            s0: 2.2,
            s1: 3.6,
            life: 7,
            a: 0.055,
            in: 3,
          });
      } else if (k === 'mist') {
        if (Math.random() < 0.55)
          this.S.add({
            x,
            y: 0.25,
            z,
            vx: 0.22,
            vy: 0,
            vz: 0.1,
            c0: K('#5a6884'),
            c1: K('#3c465c'),
            s0: 2.2,
            s1: 3.6,
            life: 7,
            a: 0.055,
            in: 3,
          });
      } else
        this.A.add({
          x,
          y: R(0.3, 2),
          z,
          vx: R(-0.06, 0.06),
          vy: R(-0.05, 0.05),
          vz: R(-0.06, 0.06),
          c0: K(k === 'damp' ? '#7fb0b8' : '#b09a78', 0.3),
          c1: K('#6a5a48', 0.1),
          s0: 0.026,
          s1: 0.026,
          life: R(3, 6),
          sw: 0.1,
          in: 4,
        });
    }
    for (let i = this.proj.length - 1; i >= 0; i--) {
      const p = this.proj[i];
      p.t += dt;
      const T = p.target ? p.target.aim() : p.to;
      const d = T.clone().sub(p.pos),
        L = d.length(),
        st = p.speed * dt;
      let done = L <= st + 0.15 || p.t > p.life;
      if (!done) {
        d.multiplyScalar(1 / L);
        p.pos.addScaledVector(d, st);
        const q = p.wob ? Math.sin(p.t * 16 + p.wob) * 0.1 : 0;
        p.obj.position.copy(p.pos);
        p.obj.position.y +=
          q + (p.arc ? Math.sin(clamp(p.start.distanceTo(p.pos) / (p.start.distanceTo(T) || 1), 0, 1) * Math.PI) * p.arc : 0);
        if (p.k === 'hammer') p.obj.rotation.x += dt * 18;
        else p.obj.lookAt(T);
        if (p.block?.(p.pos)) {
          done = true;
          p.miss = true;
        }
        if (p.trail)
          this.spray(p.k === 'fire' ? 3 : 1, {
            x: p.obj.position.x,
            y: p.obj.position.y,
            z: p.obj.position.z,
            sp: 0.04,
            v: 0.3,
            c: p.trail,
            c1: p.trail,
            b: 1.8,
            b1: 0.2,
            s: p.k === 'fire' ? 0.3 : 0.13,
            s1: 0.02,
            life: 0.32,
          });
        p.rib?.on(dt);
        if (p.fl) {
          p.fl.x = p.pos.x;
          p.fl.y = p.pos.y;
          p.fl.z = p.pos.z;
        }
      }
      if (done) {
        this.proj.splice(i, 1);
        this.g.remove(p.obj);
        p.rib?.off();
        if (p.fl) p.fl.l = 0.12;
        p.hit?.(p.pos, p.miss);
      }
    }
    for (let i = this.temp.length - 1; i >= 0; i--) {
      const t = this.temp[i];
      t.l -= dt;
      t.age = (t.age || 0) + dt;
      t.up(1 - Math.max(0, t.l) / t.life, t.age);
      if (t.l <= 0) {
        this.temp.splice(i, 1);
        this.g.remove(t.obj);
        t.end?.();
        if (!t.keep && t.obj.geometry && !Object.values(this.pg).includes(t.obj.geometry)) t.obj.geometry.dispose();
      }
    }
    for (let i = this.flash.length - 1; i >= 0; i--) {
      const f = this.flash[i];
      f.l -= dt;
      if (f.l <= 0) this.flash.splice(i, 1);
    }
    this.A.update(dt);
    this.S.update(dt);
    this.shake = Math.max(0, this.shake - rdt * 1.3);
    const v = this._v || (this._v = new THREE.Vector3()),
      W = innerWidth,
      H = innerHeight;
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.l -= rdt;
      if (t.l <= 0) {
        t.el.remove();
        this.texts.splice(i, 1);
        continue;
      }
      const k = 1 - t.l / t.life;
      v.set(t.x, t.y + k * 0.75, t.z).project(this.camera);
      t.el.style.transform = `translate(${((v.x * 0.5 + 0.5) * W) / (this.tz || 1)}px,${((-v.y * 0.5 + 0.5) * H) / (this.tz || 1)}px) translate(-50%,-50%) scale(${1 + Math.max(0, 0.35 - k * 2.5)})`;
      t.el.style.opacity = Math.min(1, t.l * 3);
    }
  }
}
Object.assign(FX.prototype, Magic);
