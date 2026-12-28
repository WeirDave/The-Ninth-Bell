// A stand-in for the page, for tests that load the screens of the game. It has to be imported before any of them.
const pen = () =>
  new Proxy(
    {},
    {
      get: (o, k) => (k in o ? o[k] : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}),
      set: (o, k, v) => {
        o[k] = v;
        return true;
      },
    },
  );
const sheet = () => {
  const q = pen();
  return { width: 0, height: 0, style: {}, addEventListener() {}, getContext: () => q };
};
globalThis.document = { getElementById: sheet, createElement: sheet };
globalThis.matchMedia = () => ({ matches: false });
globalThis.ImageData = class {
  constructor(w, h) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }
};
