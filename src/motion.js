// How much may move by itself. Until the player has chosen under "Settings", "Shaking and flashing", the wish of the operating system counts.
const wish = () => {
  try {
    return matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};
/** Whether nothing may blink, shake or sway, and the camera goes only where the player takes it. */
export const still = opt => (opt?.motion === undefined ? wish() : !opt.motion);
/** Calls `f` whenever the wish of the operating system changes. */
export function onWish(f) {
  try {
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', f);
  } catch {
    /* an old browser, or none */
  }
}
