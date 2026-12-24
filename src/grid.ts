import { findSimilarPhotos, probeVideoDurations } from './api';
import { loadThumb } from './thumbs';
import { t } from './i18n';
import { ICONS } from './icons';
import { escapeHtml, formatDuration } from './infoPanel';
import type { FilterMode, MediaItem, SortMode } from './types';

export interface GridCallbacks {
  onSelect: (indexInAll: number) => void;
  onSortChange: (sort: SortMode) => void;
  onContextMenu: (indexInAll: number, x: number, y: number) => void;
  onToggleSelect: (path: string, rangeFromPath?: string | null) => void;
  onClearSelection: () => void;
  onBatchTrash: () => void;
  onBatchMove: () => void;
  onBatchCopy: () => void;
  onCompareSelected: () => void;
  onSelectPaths: (paths: string[]) => void;
}

function getSortLabel(sort: SortMode): string {
  switch (sort) {
    case 'date_desc':
      return t('grid.sort.date_desc');
    case 'date_asc':
      return t('grid.sort.date_asc');
    case 'size_desc':
      return t('grid.sort.size_desc');
    default:
      return t('grid.sort.name');
  }
}

export class GridView {
  private gridEl: HTMLElement;
  private filterBtns: NodeListOf<HTMLButtonElement>;
  private searchInput: HTMLInputElement;
  private sortTrigger: HTMLButtonElement;
  private sortLabelEl: HTMLElement;
  private sortPopover: HTMLElement;
  private sortOptions: NodeListOf<HTMLButtonElement>;
  private countEl: HTMLElement;
  private selectionBarEl: HTMLElement;
  private selCountEl: HTMLElement;
  private selCompareBtn: HTMLButtonElement;
  private selMoveBtn: HTMLButtonElement;
  private selCopyBtn: HTMLButtonElement;
  private selTrashBtn: HTMLButtonElement;
  private selClearBtn: HTMLButtonElement;

  private allItems: MediaItem[] = [];
  private activePath: string | null = null;
  private selectedPaths = new Set<string>();
  private visiblePaths: string[] = [];
  private lastAnchorPath: string | null = null;
  private filter: FilterMode = 'all';
  private similarGroups: string[][] | null = null;
  private similarToken = 0;
  private searchQuery = '';
  private currentSort: SortMode = 'name';
  private durations = new Map<string, number>();
  private cardByPath = new Map<string, HTMLElement>();
  private probeToken = 0;
  private cb: GridCallbacks;

  constructor(root: HTMLElement, cb: GridCallbacks) {
    this.cb = cb;
    this.gridEl = root.querySelector('#media-grid') as HTMLElement;
    this.filterBtns = root.querySelectorAll<HTMLButtonElement>('.filter-pill');
    this.searchInput = root.querySelector('#grid-search-input') as HTMLInputElement;
    this.sortTrigger = root.querySelector('#grid-sort-trigger') as HTMLButtonElement;
    this.sortLabelEl = root.querySelector('#grid-sort-label') as HTMLElement;
    this.sortPopover = root.querySelector('#grid-sort-popover') as HTMLElement;
    this.sortOptions = root.querySelectorAll<HTMLButtonElement>('.sort-option');
    this.countEl = root.querySelector('#grid-count') as HTMLElement;

    const panelInner = root.querySelector('.grid-panel-inner') as HTMLElement;
    this.selectionBarEl = document.createElement('div');
    this.selectionBarEl.id = 'grid-selection-bar';
    this.selectionBarEl.className = 'grid-selection-bar glass-menu is-hidden';
    this.selectionBarEl.innerHTML = `
      <span class="grid-sel-count" id="grid-sel-count"></span>
      <span class="hairline-div"></span>
      <button type="button" class="action-btn primary is-hidden" id="grid-sel-compare">${ICONS.compareSide}<span></span></button>
      <button type="button" class="action-btn" id="grid-sel-move">${ICONS.folderMove}<span></span></button>
      <button type="button" class="action-btn" id="grid-sel-copy">${ICONS.filesCopy}<span></span></button>
      <button type="button" class="action-btn danger" id="grid-sel-trash">${ICONS.trash}<span></span></button>
      <span class="hairline-div"></span>
      <button type="button" class="ui-btn" id="grid-sel-clear">${ICONS.close}</button>
    `;
    panelInner.appendChild(this.selectionBarEl);

    this.selCountEl = this.selectionBarEl.querySelector('#grid-sel-count') as HTMLElement;
    this.selCompareBtn = this.selectionBarEl.querySelector('#grid-sel-compare') as HTMLButtonElement;
    this.selMoveBtn = this.selectionBarEl.querySelector('#grid-sel-move') as HTMLButtonElement;
    this.selCopyBtn = this.selectionBarEl.querySelector('#grid-sel-copy') as HTMLButtonElement;
    this.selTrashBtn = this.selectionBarEl.querySelector('#grid-sel-trash') as HTMLButtonElement;
    this.selClearBtn = this.selectionBarEl.querySelector('#grid-sel-clear') as HTMLButtonElement;

    this.selCompareBtn.addEventListener('click', () => this.cb.onCompareSelected());
    this.selMoveBtn.addEventListener('click', () => this.cb.onBatchMove());
    this.selCopyBtn.addEventListener('click', () => this.cb.onBatchCopy());
    this.selTrashBtn.addEventListener('click', () => this.cb.onBatchTrash());
    this.selClearBtn.addEventListener('click', () => this.cb.onClearSelection());
    this.syncSelectionBarLabels();

    this.filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = (btn.dataset.filter as FilterMode) || 'all';
        this.filter = next;
        this.filterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        if (next === 'similar') void this.scanSimilar();
        this.render();
      });
    });

    this.searchInput.addEventListener('input', () => {
      this.searchQuery = this.searchInput.value.trim().toLowerCase();
      this.render();
    });

    this.sortTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = this.sortPopover.classList.contains('is-hidden');
      this.sortPopover.classList.toggle('is-hidden', !open);
      this.sortTrigger.setAttribute('aria-expanded', String(open));
    });

    this.sortOptions.forEach((opt) => {
      opt.addEventListener('click', () => {
        const next = (opt.dataset.sort as SortMode) || 'name';
        this.currentSort = next;
        this.syncSortUi();
        this.closeSortMenu();
        this.cb.onSortChange(next);
      });
    });

    window.addEventListener('click', (e) => {
      if (!this.sortPopover.contains(e.target as Node) && e.target !== this.sortTrigger) {
        this.closeSortMenu();
      }
    });
  }

  public focusSearch(): void {
    this.searchInput.focus();
    this.searchInput.select();
  }

  public showSimilarProgress(done: number, total: number): void {
    if (this.filter !== 'similar' || this.similarGroups) return;
    this.countEl.textContent = t('similar.scanning', { done, total });
  }

  private async scanSimilar(): Promise<void> {
    const token = ++this.similarToken;
    this.similarGroups = null;
    const photos = this.allItems.filter((i) => i.kind === 'image').map((i) => i.path);
    let groups: string[][] = [];
    try {
      groups = await findSimilarPhotos(photos);
    } catch {
      // Boş sonuç gösterilir
    }
    if (token !== this.similarToken) return;
    this.similarGroups = groups;
    if (this.filter === 'similar') this.render();
  }

  public setData(items: MediaItem[], activePath: string | null, sort: SortMode): void {
    const before = new Set(this.allItems.map((i) => i.path));
    const hasNew = items.some((i) => !before.has(i.path));
    this.allItems = items;
    if (this.filter === 'similar') {
      // Silinenler mevcut gruplardan düşer; yeni dosya gelirse baştan taranır
      if (hasNew) void this.scanSimilar();
    } else {
      this.similarGroups = null;
    }
    this.activePath = activePath;
    this.currentSort = sort;
    this.syncSortUi();
    this.render();
    void this.populateVideoDurations();
  }

  public setActivePath(path: string | null): void {
    if (this.activePath && this.cardByPath.has(this.activePath)) {
      this.cardByPath.get(this.activePath)?.classList.remove('is-active');
    }
    this.activePath = path;
    if (path && this.cardByPath.has(path)) {
      this.cardByPath.get(path)!.classList.add('is-active');
    }
  }

  public getVisiblePaths(): string[] {
    return [...this.visiblePaths];
  }

  public setSelection(paths: Set<string>): void {
    this.selectedPaths = new Set(paths);
    if (this.selectedPaths.size === 0) {
      this.lastAnchorPath = null;
    }
    this.gridEl.classList.toggle('has-selection', this.selectedPaths.size > 0);
    for (const [p, card] of this.cardByPath.entries()) {
      const sel = this.selectedPaths.has(p);
      card.classList.toggle('is-selected', sel);
      const dot = card.querySelector('.grid-select-dot');
      if (dot) dot.setAttribute('aria-checked', sel ? 'true' : 'false');
    }
    this.syncSelectionBar();
  }

  public closeSortMenu(): void {
    this.sortPopover.classList.add('is-hidden');
    this.sortTrigger.setAttribute('aria-expanded', 'false');
  }

  public applyLanguage(): void {
    this.filterBtns.forEach((btn) => {
      const f = (btn.dataset.filter as FilterMode) || 'all';
      btn.textContent = t(f === 'similar' ? 'similar.filter' : `grid.${f}`);
      if (f === 'similar') btn.title = t('similar.title');
    });
    this.searchInput.placeholder = t('grid.searchPlaceholder');
    this.searchInput.setAttribute('aria-label', t('grid.searchAria'));
    this.sortOptions.forEach((opt) => {
      const s = (opt.dataset.sort as SortMode) || 'name';
      opt.textContent = getSortLabel(s);
    });
    this.syncSelectionBarLabels();
    this.syncSortUi();
    this.render();
  }

  private syncSelectionBarLabels(): void {
    const cmpSpan = this.selCompareBtn.querySelector('span');
    if (cmpSpan) cmpSpan.textContent = t('select.compare');
    const moveSpan = this.selMoveBtn.querySelector('span');
    if (moveSpan) moveSpan.textContent = t('select.move');
    const copySpan = this.selCopyBtn.querySelector('span');
    if (copySpan) copySpan.textContent = t('select.copy');
    const trashSpan = this.selTrashBtn.querySelector('span');
    if (trashSpan) trashSpan.textContent = t('select.trash');
    this.selClearBtn.title = t('select.clear');
  }

  private syncSelectionBar(): void {
    const count = this.selectedPaths.size;
    this.selectionBarEl.classList.toggle('is-hidden', count === 0);
    if (count === 0) return;
    this.selCountEl.textContent = t('select.count', { count });

    let canCompare = false;
    if (count === 2) {
      const chosen = this.allItems.filter((it) => this.selectedPaths.has(it.path));
      canCompare = chosen.length === 2 && chosen.every((it) => it.kind === 'image');
    }
    this.selCompareBtn.classList.toggle('is-hidden', !canCompare);
  }

  private syncSortUi(): void {
    this.sortLabelEl.textContent = getSortLabel(this.currentSort);
    this.sortOptions.forEach((opt) => {
      opt.classList.toggle('is-active', opt.dataset.sort === this.currentSort);
    });
  }

  private buildSimilarHead(members: MediaItem[]): HTMLElement {
    const head = document.createElement('div');
    head.className = 'similar-head';
    const label = document.createElement('span');
    label.textContent = t('similar.groupCount', { count: members.length });
    const pick = document.createElement('button');
    pick.type = 'button';
    pick.className = 'aspect-pill';
    pick.textContent = t('similar.pickGroup');
    pick.addEventListener('click', () => {
      this.cb.onSelectPaths(members.slice(1).map((m) => m.path));
    });
    head.append(label, pick);
    return head;
  }

  private renderSimilar(): void {
    if (!this.similarGroups) {
      const total = this.allItems.filter((i) => i.kind === 'image').length;
      this.visiblePaths = [];
      this.countEl.textContent = t('similar.scanning', { done: 0, total });
      this.gridEl.replaceChildren();
      return;
    }
    const byPath = new Map(this.allItems.map((item, idx) => [item.path, { item, idx }]));
    const groups = this.similarGroups
      .map((g) => g.flatMap((p) => byPath.get(p) ?? []))
      .map((g) =>
        this.searchQuery && !g.some(({ item }) => item.name.toLowerCase().includes(this.searchQuery))
          ? []
          : g,
      )
      .filter((g) => g.length > 1);

    this.visiblePaths = groups.flat().map(({ item }) => item.path);
    this.countEl.textContent = t(groups.length === 1 ? 'similar.countOne' : 'similar.count', { groups: groups.length });
    if (groups.length === 0) {
      this.gridEl.innerHTML = `<div class="similar-intro">${t('similar.none')}</div>`;
      return;
    }

    const frag = document.createDocumentFragment();
    const intro = document.createElement('div');
    intro.className = 'similar-intro';
    const hint = document.createElement('span');
    hint.textContent = t('similar.pickHint');
    const pickAll = document.createElement('button');
    pickAll.type = 'button';
    pickAll.className = 'action-btn';
    pickAll.textContent = t('similar.pickAll');
    pickAll.addEventListener('click', () => {
      this.cb.onSelectPaths(groups.flatMap((g) => g.slice(1).map(({ item }) => item.path)));
    });
    intro.append(hint, pickAll);
    frag.appendChild(intro);

    let visualIdx = 0;
    for (const group of groups) {
      frag.appendChild(this.buildSimilarHead(group.map((g) => g.item)));
      group.forEach(({ item, idx }, i) => {
        const card = this.buildCard(item, idx, visualIdx++);
        if (i === 0) {
          const best = document.createElement('span');
          best.className = 'grid-badge';
          best.textContent = t('similar.best');
          card.appendChild(best);
        }
        frag.appendChild(card);
      });
    }
    this.gridEl.replaceChildren(frag);
  }

  public render(): void {
    this.cardByPath.clear();
    if (this.filter === 'similar') {
      this.gridEl.classList.toggle('has-selection', this.selectedPaths.size > 0);
      this.syncSelectionBar();
      this.renderSimilar();
      return;
    }
    const filtered = this.allItems
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        if (this.filter !== 'all' && item.kind !== this.filter) return false;
        if (this.searchQuery && !item.name.toLowerCase().includes(this.searchQuery)) return false;
        return true;
      });

    this.visiblePaths = filtered.map(({ item }) => item.path);
    this.countEl.textContent = t('grid.count', { count: filtered.length });
    this.gridEl.classList.toggle('has-selection', this.selectedPaths.size > 0);
    this.syncSelectionBar();

    if (filtered.length === 0) {
      this.gridEl.innerHTML = `<div style="color: var(--text-muted); padding: 24px;">${t('grid.empty')}</div>`;
      return;
    }

    const frag = document.createDocumentFragment();
    filtered.forEach(({ item, idx }, visualIdx) => {
      frag.appendChild(this.buildCard(item, idx, visualIdx));
    });

    this.gridEl.innerHTML = '';
    this.gridEl.appendChild(frag);
  }

  private buildCard(item: MediaItem, idx: number, visualIdx: number): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'grid-card';
    if (visualIdx >= 24) {
      btn.classList.add('is-deferred');
    }
    if (item.path === this.activePath) {
      btn.classList.add('is-active');
    }
    const isSelected = this.selectedPaths.has(item.path);
    if (isSelected) {
      btn.classList.add('is-selected');
    }
    btn.title = item.name;

    let badgeHtml = '';
    if (item.kind === 'video') {
      const dur = this.durations.get(item.path);
      const label = dur != null ? formatDuration(dur) : t('info.kindVideo');
      badgeHtml = `<span class="grid-badge" data-badge>${ICONS.playMini}<span>${label}</span></span>`;
    }

    btn.innerHTML = `
      <img alt="" loading="lazy" decoding="async" />
      <span class="grid-select-dot" role="checkbox" aria-checked="${isSelected ? 'true' : 'false'}" tabindex="-1" title="${escapeHtml(t('select.pickTitle'))}">${ICONS.check}</span>
      ${badgeHtml}
      <div class="grid-caption-overlay">${escapeHtml(item.name)}</div>
    `;

    loadThumb(btn.querySelector('img') as HTMLImageElement, item, (secs) =>
      this.setDuration(item.path, secs),
    );

    const dot = btn.querySelector('.grid-select-dot') as HTMLElement;
    dot.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const me = e as MouseEvent;
      if (me.shiftKey && this.lastAnchorPath) {
        this.cb.onToggleSelect(item.path, this.lastAnchorPath);
      } else {
        this.lastAnchorPath = item.path;
        this.cb.onToggleSelect(item.path, null);
      }
    });

    btn.addEventListener('click', (e) => {
      const me = e as MouseEvent;
      if (me.shiftKey && this.lastAnchorPath) {
        me.preventDefault();
        this.cb.onToggleSelect(item.path, this.lastAnchorPath);
      } else if (me.ctrlKey || me.metaKey) {
        me.preventDefault();
        this.lastAnchorPath = item.path;
        this.cb.onToggleSelect(item.path, null);
      } else {
        this.cb.onSelect(idx);
      }
    });
    btn.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.cb.onContextMenu(idx, e.clientX, e.clientY);
    });
    this.cardByPath.set(item.path, btn);
    return btn;
  }

  private setDuration(path: string, secs: number): void {
    this.durations.set(path, secs);
    const span = this.cardByPath.get(path)?.querySelector('[data-badge] span');
    if (span) span.textContent = formatDuration(secs);
  }

  private async populateVideoDurations(): Promise<void> {
    const token = ++this.probeToken;
    const unprobed = this.allItems
      .filter((i) => i.kind === 'video' && !this.durations.has(i.path))
      .map((i) => i.path);

    for (let i = 0; i < unprobed.length; i += 24) {
      if (token !== this.probeToken) return;
      const chunk = unprobed.slice(i, i + 24);
      try {
        const result = await probeVideoDurations(chunk);
        if (token !== this.probeToken) return;
        for (const [path, secs] of Object.entries(result)) {
          this.setDuration(path, secs);
        }
      } catch {
        // Ignore probe failures
      }
    }
  }
}
