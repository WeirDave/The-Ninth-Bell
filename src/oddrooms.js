// Two rooms with rules of their own, from the pixel version. In the Quiet Room, nobody can cast a spell or say a prayer, and no song is heard. In the Mirror Room, everybody
// in the party meets an undead copy of themselves. Where they are, and who waits in them, is decided in dungeon.js. The words come from pixel/themes.js.
import { themeOf } from '../pixel/themes.js';
import { isA } from '../pixel/classes.js';
import { aloud } from '../pixel/rules.js';
import { CRYPT } from './crypt.js';
import { box, charSpec, cyl, mat, Rig } from './models.js';
import { S } from './audio.js';

const TIMBER = '#4a3322',
  GILT = '#a8803a',
  BR = [1, 0.35, 0, 0];
Object.assign(CRYPT, {
  /** A tall mirror on a foot, with glass on all four sides. */
  mirror(A) {
    A(box(), mat(0, 0.05, 0, 0, 0, 0, 0.72, 0.1, 0.72), TIMBER, [0, 0.8, 0, 8]);
    A(box(), mat(0, 0.17, 0, 0, 0, 0, 0.6, 0.14, 0.6), GILT, BR);
    A(box(), mat(0, 1.05, 0, 0, 0, 0, 0.5, 1.6, 0.5), '#b8c8d8', [1, 0.04, 0.12, 0]);
    for (const a of [-0.26, 0.26]) for (const b of [-0.26, 0.26]) A(box(), mat(a, 1.05, b, 0, 0, 0, 0.07, 1.64, 0.07), GILT, BR);
    A(box(), mat(0, 1.9, 0, 0, 0, 0, 0.62, 0.1, 0.62), GILT, BR);
    A(cyl(0.3, 1, 4), mat(0, 2.02, 0, 0, Math.PI / 4, 0, 0.3, 0.16, 0.3), GILT, BR);
  },
});
/** How far somebody walks in a second of a fight: see `speed` in combat.js. */
const FAST = 4.7;
const within = (o, a) => a.x >= o.x - 0.5 && a.x < o.x + o.w + 0.5 && a.z >= o.z - 0.5 && a.z < o.z + o.h + 0.5;

export const SILENT = 'A spell of silence lies on this room. Nobody can cast spells or say prayers here';

export const Oddrooms = {
  /** The room with rules of its own on this level, or undefined. */
  get oddRoom() {
    return this.world?.map?.odd;
  },
  /** Whether nothing that `a` says can be heard. */
  hushed(a) {
    const o = this.oddRoom;
    return !!(o?.hush && within(o, a));
  },
  /** Whether `id` is a prayer among the skills, such as Turn Undead, and nobody can hear it here. */
  unsaid(a, id) {
    return this.hushed(a) && aloud(id) === 'prayers';
  },
  /** Says what the room is when the party first comes in, and never again. */
  oddTick() {
    const o = this.oddRoom,
      L = this.levels[this.levelId];
    if (!o || L.toldOdd || !within(o, this.hero)) return;
    L.toldOdd = 1;
    S.cold();
    this.log(`${o.n}. ${themeOf(o.n).told}`, 'lore');
    this.toast(o.n, o.hush ? 'Nobody can cast spells or say prayers here' : 'Somebody is coming out of the mirrors');
  },
  /** Makes each copy look and fight like the person it shows. It is done again when the fight begins, as somebody may have changed since. */
  reflect() {
    const P = this.party,
      L = this.foes.filter(f => f.mk === 'copy' && !f.dead),
      id = p => p.cid || 'hero',
      shown = new Set(L.map(f => f.copy)),
      free = P.filter(p => !p.dead && !shown.has(id(p)));
    for (const f of L) {
      // A number is a copy that shows nobody yet. From then on it stays with that person, also when they fall or leave.
      const p = P.find(p => id(p) === f.copy) || (!f.shape && free.shift());
      if (p) f.copy = id(p);
      else if (f.shape) continue;
      else {
        f.dispose();
        this.foes.splice(this.foes.indexOf(f), 1);
        continue;
      }
      const was = f.hp / f.maxhp,
        w = p.st.w,
        far = !!w?.range,
        mage = isA(p.ch, 'mage'),
        lv = p.st.lv,
        spells = mage ? ['mm', 'hold', ...(lv > 4 ? ['fireball'] : [])] : isA(p.ch, 'cleric') ? ['hold', 'causewounds'] : 0,
        [n, s, more = 0] = (/(\d+)d(\d+)([+-]\d+)?/.exec(w?.d) || [0, 1, 2]).slice(1).map(q => +(q || 0)),
        plus = more + p.st.dmg,
        look = charSpec(p.ch);
      f.M = {
        ...f.M,
        ac: p.st.ac,
        thac0: p.st.thac0 - p.st.hit,
        at: [`${n || 1}d${s || 2}${plus ? (plus > 0 ? '+' : '') + plus : ''}`],
        apr: Math.max(0.5, p.st.apr),
        mv: FAST * p.st.pace,
        spells,
        ...(mage ? { ai: 'caster', range: 8 } : far ? { ai: 'archer', range: 9, proj: 'arrow' } : {}),
        model: {
          ...look,
          skin: '#76866e',
          eye: '#c8fff0',
          hair: '#8e938a',
          face: { ...look.face, gaunt: 1.4, rot: 1.3, age: 1.2 },
        },
      };
      f.maxhp = p.maxhp;
      f.hp = Math.max(1, Math.round(f.maxhp * Math.min(1, was)));
      f.name = `Undead ${p.name}`;
      const key = JSON.stringify(f.M.model);
      if (f.shape === key) continue;
      f.shape = key;
      this.scene.remove(f.rig.group);
      f.rig.dispose?.();
      f.rig = new Rig(f.M.model);
      f.rig.group.position.set(f.x, 0, f.z);
      f.rig.group.rotation.y = f.rot;
      this.scene.add(f.rig.group);
    }
  },
};
