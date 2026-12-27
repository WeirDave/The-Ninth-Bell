// Short lines for people who have already said their greeting, and what the party has already asked them. The encounters in scenes.js and
// deep.js carry their own `again` and `back`, and a single part of a conversation can have a `back` for whenever it is read once more.
// What has been read is kept in `flags.heard`. A game saved before that existed has none, so everybody greets the party in full once more.

/**
 * again: for coming back to the first words within one visit. back: for a later visit. They are used in turn and have to be true at any time
 * in the story, the end included. Either can be a function, for people whose mood depends on what the party has done.
 * remind: said instead of both while an answer is waiting that would make no sense without it.
 */
const LINES = {
  odile: { again: [`What else do you need from me?`, `Ask, while I'm standing still. It doesn't happen often.`, `Is there more? I have time for you.`, `Go on. I'd rather answer questions than count doors.`],
    back: [`There you are. What do you need?`, `She looks up from a list of names, and puts it away. "Yes?" she says.`, `Good, you're still in one piece. What is it?`] },
  edda: { again: [`Was there something else? I can dig and listen.`, `She leans on her spade and waits.`],
    back: [`Oh, it's you. I listened for the footsteps, and they were the right sort.`, `She pushes the spade into the ground and wipes her hands. "Yes?" she says.`, `Mind the edge there. What is it?`],
    remind: g => g.q('tam') === 2 && `Open your hand, please. I'd rather know.` },
  bastien: { again: g => g.flag('tobinTold') ? [`"Is that all?" he says, to the anvil.`, `He waits, with his back to you.`] : [`What else? The iron is getting cold.`, `He turns the piece in the fire over. "Go on," he says.`, `Anything more? I can talk and hammer, if you don't mind shouting.`],
    back: g => g.flag('tobinTold') ? [`He sees who it is, and goes on hammering. After a while he says, "Well?"`, `"Buy something or don't," says Bastien. He does not turn around.`] : [`Mind the sparks. What is it this time?`, `He nods, and finishes the stroke before he puts the hammer down. "Yes?" he says.`, `You again. Ask, then. I'm only making nails.`] },
  anselm: { again: [`Is there anything else that I can do for you?`, `He rolls up a bandage while he waits.`, `What else? Ask whatever you like.`],
    back: [`Come in, come in. What can I do for you?`, `He clears a pile of blankets off the bench to make room. "Sit, please," he says. "What is it?"`, `Peace be with you. Is there something you need?`],
    remind: g => g.q('isaude') === 2 && `Please, tell me plainly. Which of our sisters did you find?` },
  perpetua: { again: [`Next question. Don't be shy, I marked worse for fifty years.`, `Yes? You have the look of somebody with a hand half raised.`, `She keeps one finger on her page. "And what else?" she says.`],
    back: [`Ah, my evening class. What is it today?`, `She puts a ribbon in her book and closes it. "Well?" she says. "What would you like to know?"`, `Wipe your feet, please. Now, what is the question?`],
    remind: g => g.q('ysolde') === 2 && `Well? Put it down here on the desk, and tell me what you've found.` },
  brannoc: { back: [`He moves his feet, so that you can get past the chair. "Well?" he says.`, `Still here. So is the chair. What do you need?`, `He looks at your boots, and then at the abbey door. "Going back in, are you?" he says.`] },
  wren: { back: [`It wasn't me. Oh, it's you! What is it?`, `She steps out from behind something that didn't look big enough to hide her. "Yes?" she says.`, `You walk very loudly, you know. What are we doing?`] },
  isaude: { again: [`She folds her hands and waits.`], back: [`Yes? I'm listening.`, `She puts down what she is mending. "What do you need?" she says.`, `Good, you're on your feet. What is it?`],
    remind: g => !g.flag('isaudeIn') && !g.flag('isaudeNine') && `You haven't answered me about Brother Anselm. Did he get the others out?` },
  corvin: { back: [`One moment, I'm in the middle of a sentence. There. Yes?`, `He looks up, with ink on his nose. "Is something on fire?" he asks.`, `Do come in. Mind the third page, it's still wet.`] },
  hob: { back: [`Evening. Nothing to report.`, `He nods to you, and goes back to watching the road.`, `Oh, it's you. I heard steps, and I've learned to count them.`] },
  dorrit: { back: [`Mind the smoke.`, `She moves over, so that you can stand by the fire. "Cold night," she says.`, `Back again? There's room on this side.`] },
  nan: { back: [`She shields a candle with her hand until it has stopped flickering. "Good evening," she says.`, `Watch the little flames, my dear.`, `There you are again. It's good to have some company.`] },
  pell: { back: [`Still counting. What can I do for you?`, `He straightens an apple that was already straight. "Yes?" he says.`, `Good to see you. Mind the turnips, they're in order.`] },
  jem: { back: g => g.flag('ended') && g.deed('wick') === 'sent' ? [`I swept the house this morning. I did it the way that Mum does it.`, `Hello. I'm all right today, I think.`] : ({ rest: [`Hello again! Everybody on the green says good evening to me now.`, `Edda is teaching me how to dig in a straight line.`], sent: [`They're still sitting by the fire. They haven't said anything.`], slain: [`He looks at your hands, and then away.`, `I still hear it, when it's quiet.`], later: [`I swept the house this morning. I did it the way that Mum does it.`, `Hello. I'm all right today, I think.`] })[g.deed('wick')] || [`Hello again.`],
    remind: g => g.deed('wick') === 'rest' && !g.flag('jemGift') && `Do you want them or not? I've already undone the laces.` },
  ysolde: { again: [`She waits, and looks from you to the bell and back again.`, `She pushes the wet hair out of her eyes. She is still waiting for you to say something.`], back: [`She is standing exactly where you left her.`] },
};
const pick = (L, g) => typeof L === 'function' ? L(g) : L;
/** A number for a text, so that a greeting that changes with the story counts as new. */
const mark = t => { let h = 0; for (const c of t) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return (h >>> 0).toString(36); };
/** What the saved game calls a text. Some functions pay, heal or post a bounty when they are called, so only those marked `pure` are. */
const nameOf = (id, k, N, g) => typeof N.t === 'string' ? `${id}.${k}` : N.pure ? `${id}.${k}.${mark(N.t(g))}` : null;
const linesOf = (id, C) => LINES[id] || (C.back ? C : null);

/** Mixed into Game. */
export const Speech = {
  /** What is said at a point of a conversation. `inside` is true when the party is already talking to this person. */
  words(id, k, C, inside) {
    const N = C.d[k], t = typeof N.t === 'function' ? N.t(this) : N.t, P = linesOf(id, C); if (!P) return t;
    const H = this.flags.heard ||= {}, name = k === 'start' ? `${id}.start.${mark(t)}` : nameOf(id, k, N, this);
    if (N.back && H[name]) { const n = `${id}.${k}*`; H[n] = (H[n] || 0) + 1; return N.back[(H[n] - 1) % N.back.length]; }
    if (k === 'start' && (inside || H[name])) {
      const kind = inside && P.again ? 'again' : 'back', L = pick(P[kind], this), n = `${id}*${kind}`, r = P.remind?.(this); if (r) return r;
      H[n] = (H[n] || 0) + 1; return L[(H[n] - 1) % L.length];
    }
    if (name) H[name] = 1; return t;
  },
  /** The answers that can be given, as { op, asked }. Questions that have been asked come after the new ones, and the way out stays last. */
  answers(id, N, C) {
    const D = C.d, asked = ([t, nx, o = {}]) => { const n = linesOf(id, C) && D[nx] && t.endsWith('?') && !o.tag && !o.chk && nx !== 'start' && nameOf(id, nx, D[nx], this); return !!(n && this.flags.heard?.[n]); };
    const L = N.o.filter(([, , o]) => !o?.if || o.if(this)).map(op => ({ op, asked: asked(op) })), out = L.length > 1 ? [L.pop()] : [];
    return [...L.filter(q => !q.asked), ...L.filter(q => q.asked), ...out];
  },
};
