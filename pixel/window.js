// The picture in its window: dots of even size at every size of the window, and the whole screen where the browser allows it.
// Everything here may be missing in a browser. The game then looks as it does without it, and nothing else depends on it.

/**
 * How many times as large the second picture has to be so that shrinking it to the window shows no uneven dots, or 0 where it would not help: where
 * the dots are whole already, where the window is smaller than the picture, and where it would be larger than any screen that needs it. `k` is how
 * many dots of the screen one dot of the picture covers.
 */
export const evenAt = (k, whole) => {
  const n = Math.ceil(k - 1e-6);
  return whole || n < 2 || n > 4 ? 0 : n;
};

/**
 * A second picture that lies on `cv`. It shows the same with every dot copied to a whole number of dots, and the browser shrinks it to the window.
 * It takes no clicks, so `cv` below it stays the one that is pointed at.
 */
export function overlay(cv) {
  let top = null,
    pen = null,
    many = 0;
  const make = () => {
    const c = document.createElement('canvas'),
      q = c.getContext('2d', { alpha: false });
    if (!q || !cv.after) return false;
    c.setAttribute('aria-hidden', 'true');
    c.style.pointerEvents = 'none';
    c.style.imageRendering = 'auto';
    c.style.display = 'none';
    cv.after(c);
    top = c;
    pen = q;
    return true;
  };
  return {
    /** `n` is what `evenAt` says, and `w` and `h` are the size of `cv` on the page, as in its style. */
    fit(n, w, h) {
      try {
        if (n && !top && !make()) return;
        if (!top) return;
        many = n;
        top.style.display = n ? 'block' : 'none';
        if (!n) {
          top.width = top.height = 1;
          return;
        }
        top.style.width = w;
        top.style.height = h;
        top.width = cv.width * n;
        top.height = cv.height * n;
        pen.imageSmoothingEnabled = false;
        this.copy();
      } catch {
        many = 0;
        if (top) top.style.display = 'none';
      }
    },
    /** Called when a frame is finished. */
    copy() {
      if (many) pen.drawImage(cv, 0, 0, top.width, top.height);
    },
  };
}

/** Whether the browser lets this page fill the screen. An iPhone does not. */
export const canFill = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
/** Whether the page fills it now because of the game. */
export const filled = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
/** Whether the window fills the screen by itself: opened by a start file, or with F11. There is nothing to offer then. */
export const filledAlready = () => {
  const s = globalThis.screen;
  return !filled() && !!s && innerWidth >= s.width && innerHeight >= s.height;
};
/** Fills the screen or goes back to a window. A phone is held sideways as well. A refusal changes nothing. */
export function fill(on) {
  try {
    if (!on) {
      if (filled()) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch(() => {});
      return;
    }
    if (filled()) return;
    // Safari before version 16.4 knows it only by its own name, and answers nothing.
    const page = document.documentElement;
    (page.requestFullscreen || page.webkitRequestFullscreen)
      ?.call(page, { navigationUI: 'hide' })
      ?.then(() => {
        // Escape closes a page of the game and should not end the full screen. Where this works, holding it down still does.
        globalThis.navigator?.keyboard?.lock?.(['Escape'])?.catch(() => {});
        return screen.orientation?.lock?.('landscape');
      })
      ?.catch(() => {});
  } catch {
    /* an old browser */
  }
}
