// Somebody in town who greets the party gets an answer first. Only then are there questions to ask.
import { optionsOf, talkOf } from '../../pixel/story.js';
import * as Market from '../../pixel/market.js';
/** Answers the greeting that stands, if one of its own answers is the only one there is, and everything that follows from it, until the questions are there. */
export function greet(S) {
  const T = talkOf(S.talk.id),
    here = () => optionsOf(T.nodes[S.talk.node], S);
  if (S.talk.node !== T.start || here().length !== 1 || !here()[0].o.re) return;
  do {
    const O = here();
    if (O.length !== 1) throw new Error(`${T.id}/${S.talk.node}: ${O.length} answers`);
    Market.answer(S, O[0]);
  } while (S.talk && S.talk.node !== T.start);
}
