export type MenuEntry =
  | { kind: 'sep' }
  | {
      kind: 'item';
      id: string;
      label: string;
      title?: string;
      icon?: string;
      shortcut?: string;
      danger?: boolean;
      disabled?: boolean;
      onSelect: () => void;
    };

export class FloatingMenu {
  private el: HTMLElement;
  private isOpen = false;

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'context-menu glass-menu is-hidden';
    this.el.setAttribute('role', 'menu');
    document.body.appendChild(this.el);

    window.addEventListener('pointerdown', (e) => {
      if (this.isOpen && !this.el.contains(e.target as Node)) {
        this.close();
      }
    });
    window.addEventListener('resize', () => this.close());
  }

  public showAt(x: number, y: number, entries: MenuEntry[]): void {
    this.render(entries);
    this.el.classList.remove('is-hidden');
    this.isOpen = true;

    const rect = this.el.getBoundingClientRect();
    const clampedX = Math.max(8, Math.min(window.innerWidth - rect.width - 8, x));
    const clampedY = Math.max(8, Math.min(window.innerHeight - rect.height - 8, y));
    this.el.style.left = `${clampedX}px`;
    this.el.style.top = `${clampedY}px`;
  }

  public showBelow(anchor: HTMLElement, entries: MenuEntry[]): void {
    const box = anchor.getBoundingClientRect();
    this.render(entries);
    this.el.classList.remove('is-hidden');
    this.isOpen = true;

    const rect = this.el.getBoundingClientRect();
    const x = Math.max(8, Math.min(window.innerWidth - rect.width - 8, box.right - rect.width));
    const y = Math.max(8, Math.min(window.innerHeight - rect.height - 8, box.bottom + 6));
    this.el.style.left = `${x}px`;
    this.el.style.top = `${y}px`;
  }

  public close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.el.classList.add('is-hidden');
  }

  public getOpen(): boolean {
    return this.isOpen;
  }

  private render(entries: MenuEntry[]): void {
    this.el.innerHTML = '';
    for (const entry of entries) {
      if (entry.kind === 'sep') {
        const sep = document.createElement('div');
        sep.className = 'ctx-sep';
        this.el.appendChild(sep);
        continue;
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ctx-item${entry.danger ? ' danger' : ''}`;
      btn.setAttribute('role', 'menuitem');
      if (entry.title) btn.title = entry.title;
      if (entry.disabled) btn.disabled = true;

      const left = document.createElement('span');
      left.className = 'ctx-item-left';
      if (entry.icon) {
        left.innerHTML = entry.icon;
      }
      const labelSpan = document.createElement('span');
      labelSpan.textContent = entry.label;
      left.appendChild(labelSpan);
      btn.appendChild(left);

      if (entry.shortcut) {
        const kbd = document.createElement('span');
        kbd.className = 'ctx-kbd';
        kbd.textContent = entry.shortcut;
        btn.appendChild(kbd);
      }

      btn.addEventListener('click', () => {
        this.close();
        entry.onSelect();
      });
      this.el.appendChild(btn);
    }
  }
}
