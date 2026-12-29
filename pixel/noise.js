// Chance that is the same every time, for pictures: a number from 0 up to 1 for each place.
export const hash = (x, y, n = 0) => {
  let t = (Math.imul(x + 71, 374761393) + Math.imul(y + 13, 668265263) + Math.imul(n + 5, 1274126177)) | 0;
  t = Math.imul(t ^ (t >>> 13), 1274126177);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
};
export const noise = (x, y) => {
  let t = (Math.imul(x + 71, 374761393) + Math.imul(y + 13, 668265263)) | 0;
  t = Math.imul(t ^ (t >>> 13), 1274126177);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
};
