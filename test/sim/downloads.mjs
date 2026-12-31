// Catches what a page hands to the browser as files: the text of each.
export function downloads() {
  const was = [globalThis.Blob, URL.createObjectURL, URL.revokeObjectURL],
    L = [];
  globalThis.Blob = class {
    constructor(parts) {
      this.data = parts.join('');
    }
  };
  URL.createObjectURL = b => {
    L.push(b.data);
    return 'blob:x';
  };
  URL.revokeObjectURL = () => {};
  return {
    L,
    end() {
      [globalThis.Blob, URL.createObjectURL, URL.revokeObjectURL] = was;
    },
  };
}
