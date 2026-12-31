// A folder on a disk and the small database of a browser, for the save folder: see pixel/folder.js. Import it before anything from pixel/.
/** What is on the disk, by name: { text, at }. */
export const disk = new Map(),
  /** `may` is what the browser answers when it is asked, and `gone` is a folder that was deleted. */
  world = { may: 'granted', gone: false, picks: 0 };
let clock = 1;
const no = name => Object.assign(new Error(name), { name }),
  there = () => {
    if (world.gone) throw no('NotFoundError');
    if (world.may !== 'granted') throw no('NotAllowedError');
  },
  file = name => ({
    kind: 'file',
    name,
    async getFile() {
      there();
      const q = disk.get(name);
      return { size: q.text.length, lastModified: q.at, text: async () => q.text };
    },
    async createWritable() {
      there();
      let t = '';
      return { write: async s => void (t += s), close: async () => void disk.set(name, { text: t, at: clock++ }) };
    },
  });
export const dir = {
  name: 'Saves',
  queryPermission: async () => world.may,
  requestPermission: async () => (world.may = 'granted'),
  async getFileHandle(name, { create } = {}) {
    there();
    if (!create && !disk.has(name)) throw no('NotFoundError');
    return file(name);
  },
  async *values() {
    there();
    for (const k of [...disk.keys()]) yield file(k);
  },
};
globalThis.showDirectoryPicker = async () => {
  world.picks++;
  return dir;
};
const kept = {};
/** Only what folder.js asks of it. */
globalThis.indexedDB = {
  open() {
    const q = {
      result: {
        createObjectStore() {},
        transaction() {
          const t = {
            objectStore: () => ({
              get: k => ({ result: kept[k] }),
              put: (v, k) => ((kept[k] = v), {}),
              delete: k => (delete kept[k], {}),
            }),
          };
          setImmediate(() => t.oncomplete());
          return t;
        },
      },
    };
    setImmediate(() => {
      q.onupgradeneeded();
      q.onsuccess();
    });
    return q;
  },
};
/** Waits until everything is written and read. */
export const calm = async () => {
  for (let i = 0; i < 40; i++) await new Promise(r => setImmediate(r));
};
