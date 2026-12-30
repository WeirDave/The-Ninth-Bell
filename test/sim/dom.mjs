// A small page for Node, with just as much of the DOM as the panels of the 3D version use. Nothing in it has a size or a place on a screen.
const VOID = new Set(['img', 'input', 'br', 'hr']),
  ENT = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ' };
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
class Text {
  constructor(t) {
    this.data = t;
    this.nodeType = 3;
  }
  get textContent() {
    return this.data;
  }
  remove() {
    this.parentNode?.drop(this);
  }
}
/** One compound selector, such as `button.on:not(.x)[data-i]`. */
function fits(e, s) {
  for (const m of s.matchAll(
    /:(not|is)\(([^)]*)\)|:(disabled|checked|first-child|last-child)|\[([\w-]+)(?:=["']?([^\]"']*)["']?)?\]|#([\w-]+)|\.([\w-]+)|\*|([\w-]+)/g,
  )) {
    const [, fn, arg, ps, at, val, id, cls, tag] = m;
    if (fn) {
      if (arg.split(',').some(q => fits(e, q.trim())) !== (fn === 'is')) return false;
    } else if (ps) {
      if (ps.endsWith('child') ? e.parentNode?.children.at(ps[0] === 'f' ? 0 : -1) !== e : !e[ps]) return false;
    } else if (at) {
      if (!e.hasAttribute(at) || (val !== undefined && e.getAttribute(at) !== val)) return false;
    } else if (id) {
      if (e.id !== id) return false;
    } else if (cls) {
      if (!e.classList.contains(cls)) return false;
    } else if (tag && e.localName !== tag) return false;
  }
  return true;
}
function matches(e, sel) {
  return sel.split(/,(?![^(]*\))/).some(one => {
    const P = one
      .trim()
      .replace(/\s*>\s*/g, ' > ')
      .split(/\s+(?![^([]*[)\]])/);
    if (!fits(e, P.pop())) return false;
    let q = e;
    while (P.length) {
      let s = P.pop();
      if (s === '>') {
        q = q.parentNode;
        if (!q?.localName || !fits(q, P.pop())) return false;
      } else {
        do q = q.parentNode;
        while (q?.localName && !fits(q, s));
        if (!q?.localName) return false;
      }
    }
    return true;
  });
}
const CTX = () =>
  new Proxy(
    {},
    {
      get: (o, k) =>
        k in o
          ? o[k]
          : k === 'measureText'
            ? () => ({ width: 9 })
            : /^create(Linear|Radial|Conic)/.test(k)
              ? () => ({ addColorStop() {} })
              : k === 'getImageData' || k === 'createImageData'
                ? (a, b, w = a, h = b) => ({ data: new Uint8ClampedArray(w * h * 4) })
                : () => {},
      set: (o, k, v) => {
        o[k] = v;
        return true;
      },
    },
  );
class El {
  constructor(tag, doc) {
    this.localName = tag.toLowerCase();
    this.ownerDocument = doc;
    this.nodeType = 1;
    this.childNodes = [];
    this.parentNode = null;
    this.attrs = {};
    this.on = {};
    this.scrollTop = 0;
    this.style = Object.assign(
      Object.create({
        setProperty(k, v) {
          this[k] = v;
        },
        removeProperty(k) {
          delete this[k];
        },
        getPropertyValue(k) {
          return this[k] || '';
        },
      }),
    );
    this.offsetWidth = this.offsetHeight = this.clientWidth = this.clientHeight = this.scrollHeight = this.scrollWidth = 0;
  }
  get tagName() {
    return this.localName.toUpperCase();
  }
  get children() {
    return this.childNodes.filter(c => c.nodeType === 1);
  }
  get firstChild() {
    return this.childNodes[0] || null;
  }
  get lastChild() {
    return this.childNodes.at(-1) || null;
  }
  get firstElementChild() {
    return this.children[0] || null;
  }
  get lastElementChild() {
    return this.children.at(-1) || null;
  }
  get nextElementSibling() {
    const L = this.parentNode?.children || [];
    return L[L.indexOf(this) + 1] || null;
  }
  get isConnected() {
    let q = this;
    while (q.parentNode) q = q.parentNode;
    return q === this.ownerDocument;
  }
  drop(c) {
    const i = this.childNodes.indexOf(c);
    if (i >= 0) this.childNodes.splice(i, 1);
    c.parentNode = null;
  }
  put(i, L) {
    for (let c of L) {
      if (!c?.nodeType) c = new Text(String(c));
      c.parentNode?.drop(c);
      this.childNodes.splice(i++, 0, c);
      c.parentNode = this;
    }
  }
  append(...L) {
    this.put(this.childNodes.length, L);
  }
  appendChild(c) {
    this.append(c);
    return c;
  }
  prepend(...L) {
    this.put(0, L);
  }
  before(...L) {
    this.parentNode.put(this.parentNode.childNodes.indexOf(this), L);
  }
  after(...L) {
    this.parentNode.put(this.parentNode.childNodes.indexOf(this) + 1, L);
  }
  replaceChildren(...L) {
    for (const c of this.childNodes) c.parentNode = null;
    this.childNodes = [];
    this.append(...L);
  }
  remove() {
    this.parentNode?.drop(this);
  }
  contains(e) {
    for (; e; e = e.parentNode) if (e === this) return true;
    return false;
  }
  hasAttribute(k) {
    return k in this.attrs;
  }
  getAttribute(k) {
    return this.attrs[k] ?? null;
  }
  setAttribute(k, v) {
    this.attrs[k] = String(v);
  }
  removeAttribute(k) {
    delete this.attrs[k];
  }
  get classList() {
    const L = () => (this.attrs.class || '').split(/\s+/).filter(Boolean),
      set = a => {
        this.attrs.class = a.join(' ');
      };
    return {
      contains: c => L().includes(c),
      add: (...c) => set([...new Set([...L(), ...c])]),
      remove: (...c) => set(L().filter(x => !c.includes(x))),
      toggle: (c, on = !L().includes(c)) => {
        set(on ? [...new Set([...L(), c])] : L().filter(x => x !== c));
        return on;
      },
    };
  }
  get dataset() {
    return new Proxy(this.attrs, {
      get: (o, k) => o['data-' + k],
      set: (o, k, v) => {
        o['data-' + k] = String(v);
        return true;
      },
    });
  }
  get textContent() {
    return this.childNodes.map(c => c.textContent).join('');
  }
  set textContent(t) {
    this.replaceChildren(...(t === '' ? [] : [new Text(String(t))]));
  }
  get innerText() {
    return this.textContent;
  }
  get outerHTML() {
    return `<${this.localName}${Object.entries(this.attrs)
      .map(([k, v]) => ` ${k}="${esc(v).replace(/"/g, '&quot;')}"`)
      .join('')}>${VOID.has(this.localName) ? '' : `${this.innerHTML}</${this.localName}>`}`;
  }
  get innerHTML() {
    return this.childNodes.map(c => (c.nodeType === 3 ? esc(c.data) : c.outerHTML)).join('');
  }
  set innerHTML(h) {
    this.replaceChildren();
    let at = this;
    const un = t => t.replace(/&(\w+);/g, (m, k) => ENT[k] ?? m);
    for (const m of String(h).matchAll(/<\/([\w-]+)\s*>|<([\w-]+)((?:\s+[\w-]+(?:=(?:"[^"]*"|'[^']*'|[^\s>"']+))?)*)\s*(\/?)>|([^<]+)/g)) {
      if (m[1]) {
        let q = at;
        while (q !== this && q.localName !== m[1].toLowerCase()) q = q.parentNode;
        if (q !== this) at = q.parentNode;
        continue;
      }
      if (m[5]) {
        at.append(new Text(un(m[5])));
        continue;
      }
      const e = this.ownerDocument.createElement(m[2]);
      for (const a of m[3].matchAll(/([\w-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s>"']+)))?/g)) e.attrs[a[1]] = un(a[2] ?? a[3] ?? a[4] ?? '');
      at.append(e);
      if (!m[4] && !VOID.has(e.localName)) at = e;
    }
  }
  querySelectorAll(s) {
    const L = [],
      go = e => {
        for (const c of e.children) {
          if (matches(c, s)) L.push(c);
          go(c);
        }
      };
    go(this);
    return L;
  }
  querySelector(s) {
    return this.querySelectorAll(s)[0] || null;
  }
  matches(s) {
    return matches(this, s);
  }
  closest(s) {
    let e = this;
    while (e?.localName && !matches(e, s)) e = e.parentNode;
    return e?.localName ? e : null;
  }
  addEventListener(k, f) {
    (this.on[k] ||= []).push(f);
  }
  removeEventListener(k, f) {
    this.on[k] = (this.on[k] || []).filter(q => q !== f);
  }
  getBoundingClientRect() {
    return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 };
  }
  getClientRects() {
    let q = this;
    while (q?.localName && !q.hidden) q = q.parentNode;
    return this.isConnected && !q?.localName ? [this.getBoundingClientRect()] : [];
  }
  /** Sends an event up the page as a browser does. */
  dispatch(type, o = {}) {
    const e = {
      type,
      target: this,
      key: '',
      button: 0,
      stopped: false,
      defaultPrevented: false,
      preventDefault() {
        this.defaultPrevented = true;
      },
      stopPropagation() {
        this.stopped = true;
      },
      stopImmediatePropagation() {
        this.stopped = true;
      },
      ...o,
    };
    for (let q = this; q && !e.stopped; q = q.parentNode) {
      e.currentTarget = q;
      q['on' + type]?.(e);
      for (const f of q.on?.[type] || []) f(e);
    }
    return e;
  }
  click() {
    if (!this.disabled) this.dispatch('click');
  }
  focus() {
    if (this.disabled || !this.isConnected) return;
    this.ownerDocument.active = this;
    this.dispatch('focus');
  }
  blur() {
    if (this.ownerDocument.active === this) this.ownerDocument.active = null;
  }
  scrollIntoView() {}
  getContext() {
    return (this.ctx ||= Object.assign(CTX(), { canvas: this }));
  }
  toDataURL() {
    return 'data:,';
  }
  select() {}
}
const flag = (n, a = n) =>
    Object.defineProperty(El.prototype, n, {
      get() {
        return a in this.attrs;
      },
      set(v) {
        if (v) this.attrs[a] = '';
        else delete this.attrs[a];
      },
      configurable: true,
    }),
  attr = (n, a, d = '') =>
    Object.defineProperty(El.prototype, n, {
      get() {
        return this.attrs[a] ?? d;
      },
      set(v) {
        if (v === null || v === undefined) delete this.attrs[a];
        else this.attrs[a] = String(v);
      },
      configurable: true,
    });
for (const n of ['hidden', 'disabled', 'checked', 'selected']) flag(n);
for (const n of ['id', 'type', 'src', 'alt', 'title', 'placeholder', 'min', 'max', 'step', 'role']) attr(n, n);
attr('className', 'class');
for (const n of [
  'Label',
  'Pressed',
  'Checked',
  'Expanded',
  'Live',
  'Modal',
  'Hidden',
  'Selected',
  'Current',
  'Disabled',
  'Atomic',
  'Description',
])
  attr('aria' + n, 'aria-' + n.toLowerCase(), null);
Object.defineProperty(El.prototype, 'tabIndex', {
  get() {
    return +(this.attrs.tabindex ?? (/^(button|input|select|textarea|a)$/.test(this.localName) ? 0 : -1));
  },
  set(v) {
    this.attrs.tabindex = String(v);
  },
});
Object.defineProperty(El.prototype, 'value', {
  get() {
    return this.localName === 'select' && this.val === undefined
      ? (this.querySelector('option[selected]')?.attrs.value ?? '')
      : (this.val ?? this.attrs.value ?? '');
  },
  set(v) {
    this.val = String(v);
  },
});
/** Puts a page with the parts of src/index.html in place, and returns it. */
export function page() {
  const doc = {
    nodeType: 9,
    childNodes: [],
    active: null,
    on: {},
    createElement: t => new El(t, doc),
    createElementNS: (n, t) => new El(t, doc),
    drop() {},
    addEventListener: El.prototype.addEventListener,
    removeEventListener: El.prototype.removeEventListener,
    get activeElement() {
      return this.active?.isConnected ? this.active : this.body;
    },
    getElementById: id => doc.querySelector('#' + id),
    querySelector: s => doc.querySelectorAll(s)[0] || null,
  };
  const html = new El('html', doc),
    head = new El('head', doc),
    body = new El('body', doc);
  html.parentNode = doc;
  html.append(head, body);
  Object.assign(doc, { documentElement: html, head, body, children: [html], childNodes: [html] });
  doc.querySelectorAll = s => [...(matches(html, s) ? [html] : []), ...html.querySelectorAll(s)];
  body.innerHTML =
    '<canvas id="view" tabindex="-1"></canvas><div id="texts"></div><div id="ui"></div><div id="boot" role="status"><div><div class="wait"><div class="bar"><s></s></div><i></i></div></div></div>';
  Object.assign(globalThis, {
    document: doc,
    Path2D: class {
      addPath() {}
    },
    matchMedia: q => ({ matches: false, media: q, addEventListener() {} }),
    ResizeObserver: class {
      observe() {}
    },
    getComputedStyle: () => ({ zoom: 1, columnGap: 0 }),
    requestAnimationFrame() {},
    location: { protocol: 'http:', hostname: 'localhost', reload() {} },
  });
  return doc;
}
