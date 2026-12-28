// The keyboard in the panels: going back one step.

/** The panel that each panel was opened from, while no game is being played. */
const UP = { choose: 'create', create: 'title', again: 'title', help: 'title', settings: 'title', saves: 'title', update: 'title' };

export const Access = {
  /** Escape on the title and in everything that opens from it: one step back. Returns whether there was anywhere to go. */
  back() {
    if (this.fading || this.dlg) return false;
    if (this.sure) { this.sure = null; this.draw(); return true; }
    if (this.panel === 'intro') { this.storyBack(); return true; }
    const up = UP[this.panel]; if (!up) return false; this.open(up); return true;
  },
};
