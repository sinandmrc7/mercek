import { ICONS } from './icons';
import { loadThumb } from './thumbs';
import type { MediaItem } from './types';

export class Filmstrip {
  private el: HTMLElement;
  private buttons: HTMLButtonElement[] = [];
  private activeIdx = -1;
  private onSelect: (idx: number) => void;

  constructor(el: HTMLElement, onSelect: (idx: number) => void) {
    this.el = el;
    this.onSelect = onSelect;

    this.el.addEventListener(
      'wheel',
      (e) => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.preventDefault();
          this.el.scrollLeft += e.deltaY;
        }
      },
      { passive: false },
    );
  }

  public setItems(items: MediaItem[], activeIndex: number): void {
    this.buttons = [];
    this.activeIdx = -1;
    const frag = document.createDocumentFragment();

    items.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'strip-item';
      btn.title = item.name;
      btn.innerHTML = `
        <img alt="" loading="lazy" decoding="async" />
        ${item.kind === 'video' ? `<span class="strip-video-dot">${ICONS.playMini}</span>` : ''}
      `;
      btn.setAttribute('aria-label', item.name);
      loadThumb(btn.querySelector('img') as HTMLImageElement, item);
      btn.addEventListener('click', () => this.onSelect(idx));
      this.buttons.push(btn);
      frag.appendChild(btn);
    });

    this.el.innerHTML = '';
    this.el.appendChild(frag);
    this.setActive(activeIndex);
  }

  public setActive(index: number): void {
    if (this.activeIdx >= 0 && this.buttons[this.activeIdx]) {
      this.buttons[this.activeIdx].classList.remove('is-active');
    }
    this.activeIdx = index;
    const target = this.buttons[index];
    if (target) {
      target.classList.add('is-active');
      // scrollIntoView üst kapsayıcıları da kaydırabildiği için yalnız şerit kaydırılır
      this.el.scrollTo({
        left: target.offsetLeft - (this.el.clientWidth - target.offsetWidth) / 2,
        behavior: 'smooth',
      });
    }
  }
}
