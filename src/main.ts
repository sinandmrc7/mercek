import './styles.css';
import { getVersion } from '@tauri-apps/api/app';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import {
  cancelExport,
  checkFfmpegAvailable,
  openReleasePage,
  filterExistingDirs,
  getDefaultAppStatus,
  getInitialTarget,
  initProtocolOrigin,
  openExternal,
  openPath,
  pickDestinationFolder,
  pickFolder,
  pickMediaFile,
  registerDefaultApp,
  renameFile,
  restoreFromTrash,
  revealInExplorer,
  setWatchedFolder,
  transferFiles,
  trashFiles,
  unregisterDefaultApp,
  type DefaultAppStatus,
} from './api';
import { CompareOverlay } from './compareOverlay';
import { FloatingMenu, type MenuEntry } from './contextMenu';
import { MediaEditor } from './editorOverlay';
import { Filmstrip } from './filmstrip';
import { GridView } from './grid';
import { exportLabel, getLangPref, onLangChange, percent, setLangPref, t, type LangPref } from './i18n';
import { ICONS } from './icons';
import { formatDuration, InfoPanel } from './infoPanel';
import type {
  ExportProgress,
  FolderChangedEvent,
  MediaItem,
  SimilarProgress,
  SortMode,
  ViewMode,
} from './types';
import { UpdatePanel } from './updatePanel';
import { MediaViewer } from './viewer';

const appWindow = getCurrentWindow();

const root = document.querySelector('#app') as HTMLElement;
root.innerHTML = `
  <div class="app-shell" id="app-shell">
    <header class="topbar" id="titlebar" data-tauri-drag-region>
      <div class="topbar-left" data-tauri-drag-region>
        <span class="brand-glyph">${ICONS.logo}</span>
        <span class="file-name is-hidden" id="top-file-name"></span>
        <span class="file-counter is-hidden" id="top-file-counter"></span>
        <span class="zoom-badge is-hidden" id="top-zoom-pill"></span>
        <button type="button" class="zoom-badge selection-pill is-hidden" id="top-selection-pill"></button>
      </div>

      <div class="topbar-spacer" data-tauri-drag-region></div>

      <nav class="toolbar-segment glass-surface" data-i18n-aria="nav.mainTools" aria-label="${t('nav.mainTools')}">
        <button type="button" class="ui-btn" id="btn-grid-toggle" data-i18n-title="nav.grid" title="${t('nav.grid')}">${ICONS.grid}</button>
        <button type="button" class="ui-btn" id="btn-strip-toggle" data-i18n-title="nav.filmstrip" title="${t('nav.filmstrip')}">${ICONS.filmstrip}</button>
        <span class="hairline-div"></span>
        <button type="button" class="ui-btn" id="btn-edit-toggle" data-i18n-title="nav.edit" title="${t('nav.edit')}">${ICONS.crop}</button>
        <button type="button" class="ui-btn" id="btn-save-as" data-i18n-title="nav.saveAs" title="${t('nav.saveAs')}">${ICONS.save}</button>
        <span class="hairline-div"></span>
        <button type="button" class="ui-btn" id="btn-info-toggle" data-i18n-title="nav.info" title="${t('nav.info')}">${ICONS.info}</button>
        <button type="button" class="ui-btn" id="btn-settings-toggle" data-i18n-title="nav.settings" title="${t('nav.settings')}">${ICONS.settings}</button>
        <button type="button" class="ui-btn" id="btn-more-menu" data-i18n-title="nav.more" title="${t('nav.more')}">${ICONS.more}</button>
      </nav>

      <div class="topbar-spacer" data-tauri-drag-region></div>

      <div class="topbar-right">
        <div class="topbar-util-cluster">
          <button type="button" class="ui-btn" id="btn-pin-toggle" data-i18n-title="nav.pin" title="${t('nav.pin')}">${ICONS.pin}</button>
          <button type="button" class="ui-btn" id="btn-fullscreen-toggle" data-i18n-title="nav.fullscreen" title="${t('nav.fullscreen')}">${ICONS.fullscreen}</button>
        </div>
        <button type="button" class="win-btn" id="win-min" data-i18n-title="win.min" title="${t('win.min')}">${ICONS.minimize}</button>
        <button type="button" class="win-btn" id="win-max" data-i18n-title="win.max" title="${t('win.max')}">${ICONS.maximize}</button>
        <button type="button" class="win-btn close" id="win-close" data-i18n-title="win.close" title="${t('win.close')}">${ICONS.close}</button>
      </div>
    </header>

    <main class="workspace">
      <section class="view-panel is-active" id="viewer-panel">
        <div class="viewer-stage" id="viewer-stage">
          <div class="media-canvas" id="media-canvas">
            <img class="stage-image" id="stage-image" alt="" style="display: none;" />
            <video class="stage-video" id="stage-video" playsinline style="display: none;"></video>
          </div>

          <button type="button" class="nav-arrow glass-surface prev is-hidden" id="btn-prev" data-i18n-title="nav.prev" title="${t('nav.prev')}">${ICONS.chevronLeft}</button>
          <button type="button" class="nav-arrow glass-surface next is-hidden" id="btn-next" data-i18n-title="nav.next" title="${t('nav.next')}">${ICONS.chevronRight}</button>

          <div class="photo-controls glass-surface is-hidden" id="photo-controls">
            <button type="button" class="ui-btn" id="photo-zoom-out" data-i18n-title="photo.zoomOut" title="${t('photo.zoomOut')}">${ICONS.zoomOut}</button>
            <button type="button" class="ui-btn zoom-readout-btn" id="photo-fit-btn" data-i18n-title="photo.fit" title="${t('photo.fit')}">%100</button>
            <button type="button" class="ui-btn" id="photo-zoom-in" data-i18n-title="photo.zoomIn" title="${t('photo.zoomIn')}">${ICONS.zoomIn}</button>
            <span class="hairline-div"></span>
            <button type="button" class="ui-btn" id="photo-rot-left-btn" data-i18n-title="photo.rotLeft" title="${t('photo.rotLeft')}">${ICONS.rotateLeft}</button>
            <button type="button" class="ui-btn" id="photo-rotate-btn" data-i18n-title="photo.rotRight" title="${t('photo.rotRight')}">${ICONS.rotateRight}</button>
            <button type="button" class="ui-btn" id="photo-flip-h-btn" data-i18n-title="photo.flipH" title="${t('photo.flipH')}">${ICONS.flipH}</button>
            <span class="hairline-div"></span>
            <button type="button" class="ui-btn" id="photo-crop-btn" data-i18n-title="photo.crop" title="${t('photo.crop')}">${ICONS.crop}</button>
            <button type="button" class="ui-btn" id="photo-loupe-btn" data-i18n-title="photo.loupe" title="${t('photo.loupe')}">${ICONS.loupe}</button>
            <button type="button" class="ui-btn" id="photo-copy-btn" data-i18n-title="photo.copy" title="${t('photo.copy')}">${ICONS.copy}</button>
            <button type="button" class="ui-btn" id="photo-save-as-btn" data-i18n-title="photo.saveAs" title="${t('photo.saveAs')}">${ICONS.save}</button>
            <span class="hairline-div"></span>
            <button type="button" class="ui-btn danger" id="photo-delete-btn" data-i18n-title="photo.delete" title="${t('photo.delete')}">${ICONS.trash}</button>
          </div>

          <div class="video-controls glass-surface is-hidden" id="video-controls">
            <div class="vc-scrubber-row">
              <span class="vc-time" id="vc-cur-time">0:00</span>
              <div class="vc-scrubber-track-wrap" id="vc-scrubber-wrap">
                <div class="scrubber-preview glass-surface" id="scrubber-preview">
                  <canvas id="scrubber-preview-canvas" width="176" height="99"></canvas>
                  <div class="scrubber-preview-time" id="scrubber-preview-time">0:00</div>
                </div>
                <input type="range" class="vizor-range" id="vc-seek" min="0" max="100" step="0.05" value="0" data-i18n-aria="video.seekAria" aria-label="${t('video.seekAria')}" />
              </div>
              <span class="vc-time end" id="vc-dur-time">0:00</span>
            </div>
            <div class="vc-bottom-row">
              <div class="vc-group">
                <button type="button" class="ui-btn" id="vc-play-btn" title="${t('video.playPause')}">${ICONS.play}</button>
                <button type="button" class="ui-btn" id="vc-back-btn" data-i18n-title="video.back5" title="${t('video.back5')}">${ICONS.skipBack}</button>
                <button type="button" class="ui-btn" id="vc-fwd-btn" data-i18n-title="video.fwd5" title="${t('video.fwd5')}">${ICONS.skipFwd}</button>
                <span class="hairline-div"></span>
                <button type="button" class="ui-btn" id="vc-frame-prev" data-i18n-title="video.prevFrame" title="${t('video.prevFrame')}">${ICONS.framePrev}</button>
                <button type="button" class="ui-btn" id="vc-frame-next" data-i18n-title="video.nextFrame" title="${t('video.nextFrame')}">${ICONS.frameNext}</button>
              </div>
              <div class="vc-group">
                <div class="vc-volume-wrap">
                  <button type="button" class="ui-btn" id="vc-mute-btn" data-i18n-title="video.mute" title="${t('video.mute')}">${ICONS.volumeHigh}</button>
                  <div class="vc-volume-slider-box">
                    <input type="range" class="vizor-range" id="vc-volume" min="0" max="1" step="0.02" value="0.85" data-i18n-aria="video.volumeAria" aria-label="${t('video.volumeAria')}" />
                  </div>
                </div>
                <span class="hairline-div"></span>
                <button type="button" class="ui-btn" id="vc-trim-btn" data-i18n-title="video.trimCrop" title="${t('video.trimCrop')}">${ICONS.trim}</button>
                <button type="button" class="ui-btn" id="vc-copy-btn" data-i18n-title="video.copyFrame" title="${t('video.copyFrame')}">${ICONS.copy}</button>
                <button type="button" class="ui-btn" id="vc-save-as-btn" data-i18n-title="video.saveAs" title="${t('video.saveAs')}">${ICONS.save}</button>
                <button type="button" class="ui-btn vc-speed-btn" id="vc-speed-btn" data-i18n-title="video.speed" title="${t('video.speed')}">1×</button>
                <button type="button" class="ui-btn" id="vc-loop-btn" data-i18n-title="video.loop" title="${t('video.loop')}">${ICONS.loop}</button>
                <span class="hairline-div"></span>
                <button type="button" class="ui-btn danger" id="vc-delete-btn" data-i18n-title="video.delete" title="${t('video.delete')}">${ICONS.trash}</button>
              </div>
            </div>
          </div>

          <button type="button" class="stage-meta-badge glass-surface is-hidden" id="stage-meta-badge" data-i18n-title="meta.openInfo" title="${t('meta.openInfo')}"></button>

          <div class="volume-hud glass-menu is-hidden" id="volume-hud" role="status" aria-live="polite">
            <span class="volume-hud-icon" id="volume-hud-icon">${ICONS.volumeHigh}</span>
            <div class="volume-hud-track"><div class="volume-hud-fill" id="volume-hud-fill"></div></div>
            <span class="volume-hud-pct" id="volume-hud-pct">%85</span>
          </div>

          <div class="video-fallback-card glass-surface is-hidden" id="video-fallback-card">
            <div style="font-weight: 600;" data-i18n="video.fallbackTitle">${t('video.fallbackTitle')}</div>
            <div style="font-size: 12px; color: var(--text-muted);" data-i18n="video.fallbackDesc">
              ${t('video.fallbackDesc')}
            </div>
            <button type="button" class="action-btn primary" id="video-open-external-btn">${ICONS.external}<span data-i18n="video.openExternal">${t('video.openExternal')}</span></button>
          </div>
        </div>

        <div class="filmstrip glass-surface scroller is-hidden" id="filmstrip"></div>
      </section>

      <section class="view-panel" id="grid-panel">
        <div class="grid-panel-inner">
          <div class="grid-toolbar">
            <div class="grid-filters">
              <button type="button" class="filter-pill is-active" data-filter="all">${t('grid.all')}</button>
              <button type="button" class="filter-pill" data-filter="image">${t('grid.image')}</button>
              <button type="button" class="filter-pill" data-filter="video">${t('grid.video')}</button>
              <button type="button" class="filter-pill" data-filter="similar" title="${t('similar.title')}">${t('similar.filter')}</button>
              <span style="margin-left: 8px; color: var(--text-dim); font-variant-numeric: tabular-nums;" id="grid-count"></span>
            </div>
            <div class="grid-right-tools">
              <div class="grid-search-wrap">
                <span class="grid-search-icon">${ICONS.loupe}</span>
                <input type="search" class="grid-search-input" id="grid-search-input" placeholder="${t('grid.searchPlaceholder')}" aria-label="${t('grid.searchAria')}" />
              </div>
              <div class="sort-menu-wrap">
                <button type="button" class="sort-trigger glass-surface" id="grid-sort-trigger" aria-expanded="false">
                  ${ICONS.sort}
                  <span id="grid-sort-label">${t('grid.sort.name')}</span>
                  ${ICONS.chevronDown}
                </button>
                <div class="sort-popover glass-menu is-hidden" id="grid-sort-popover">
                  <button type="button" class="sort-option is-active" data-sort="name">${t('grid.sort.name')}</button>
                  <button type="button" class="sort-option" data-sort="date_desc">${t('grid.sort.date_desc')}</button>
                  <button type="button" class="sort-option" data-sort="date_asc">${t('grid.sort.date_asc')}</button>
                  <button type="button" class="sort-option" data-sort="size_desc">${t('grid.sort.size_desc')}</button>
                </div>
              </div>
            </div>
          </div>
          <div class="grid-scroll scroller">
            <div class="media-grid" id="media-grid"></div>
          </div>
        </div>
      </section>

      <div class="empty-state" id="empty-state">
        <div class="empty-hero">
          <div class="empty-lens-orb glass-surface">${ICONS.logo}</div>
          <h1 class="empty-title" data-i18n="empty.title">${t('empty.title')}</h1>
          <p class="empty-sub" data-i18n="empty.sub">
            ${t('empty.sub')}
          </p>
          <div class="empty-actions">
            <button type="button" class="action-btn primary" id="empty-open-folder">${ICONS.folder}<span data-i18n="empty.openFolder">${t('empty.openFolder')}</span></button>
            <button type="button" class="action-btn" id="empty-open-file">${ICONS.file}<span data-i18n="empty.openFile">${t('empty.openFile')}</span></button>
          </div>
          <div class="empty-recent is-hidden" id="empty-recent">
            <span class="empty-recent-label" data-i18n="empty.recentTitle">${t('empty.recentTitle')}</span>
            <div class="empty-recent-list" id="empty-recent-list"></div>
          </div>
          <button type="button" class="empty-default-hint is-hidden" id="empty-default-app-btn">
            ${ICONS.sliders}<span>${t('empty.defaultAppSet')}</span>
          </button>
        </div>
      </div>
    </main>

    <div class="loupe-lens" id="loupe-lens">
      <canvas id="loupe-canvas" width="220" height="220"></canvas>
      <div class="loupe-crosshair">
        <svg width="220" height="220" viewBox="0 0 220 220" fill="none">
          <g stroke="rgba(0,0,0,0.52)" stroke-width="2.2" stroke-linecap="round">
            <path d="M110 8v6M110 206v6M8 110h6M206 110h6"/>
          </g>
          <g stroke="rgba(255,255,255,0.48)" stroke-width="1.1" stroke-linecap="round">
            <path d="M110 8v6M110 206v6M8 110h6M206 110h6"/>
          </g>
          <g stroke="rgba(0,0,0,0.68)" stroke-width="2.6" stroke-linecap="round">
            <path d="M110 101v6M110 113v6M101 110h6M113 110h6"/>
          </g>
          <g stroke="rgba(255,255,255,0.92)" stroke-width="1.1" stroke-linecap="round">
            <path d="M110 101v6M110 113v6M101 110h6M113 110h6"/>
          </g>
        </svg>
      </div>
      <div class="loupe-badge" id="loupe-badge">3.0×</div>
    </div>

    <aside class="info-drawer glass-surface" id="info-drawer" aria-hidden="true"></aside>

    <div class="modal-backdrop is-hidden" id="shortcuts-modal">
      <div class="modal-card glass-menu">
        <div class="modal-head">
          <span class="info-title" data-i18n="shortcuts.title">${t('shortcuts.title')}</span>
          <button type="button" class="ui-btn" id="shortcuts-close-btn" data-i18n-title="shortcuts.close" title="${t('shortcuts.close')}">${ICONS.close}</button>
        </div>
        <div class="shortcuts-grid">
          <div class="sc-row"><span data-i18n="shortcuts.prevNext">${t('shortcuts.prevNext')}</span><kbd>← / →</kbd></div>
          <div class="sc-row"><span data-i18n="shortcuts.homeEnd">${t('shortcuts.homeEnd')}</span><kbd>Home / End</kbd></div>
          <div class="sc-row"><span data-i18n="shortcuts.cropTrim">${t('shortcuts.cropTrim')}</span><kbd>C</kbd></div>
          <div class="sc-row"><span data-i18n="shortcuts.saveAs">${t('shortcuts.saveAs')}</span><kbd>Ctrl+Shift+S</kbd></div>
          <div class="sc-row"><span data-i18n="shortcuts.copy">${t('shortcuts.copy')}</span><kbd>Ctrl+C</kbd></div>
          <div class="sc-row"><span data-i18n="shortcuts.loupe">${t('shortcuts.loupe')}</span><kbd>Z</kbd></div>
          <div class="sc-row"><span data-i18n="shortcuts.playPause">${t('shortcuts.playPause')}</span><kbd data-i18n="shortcuts.kbdSpace">${t('shortcuts.kbdSpace')}</kbd></div>
          <div class="sc-row"><span data-i18n="shortcuts.wheelVol">${t('shortcuts.wheelVol')}</span><kbd data-i18n="shortcuts.kbdWheel">${t('shortcuts.kbdWheel')}</kbd></div>
          <div class="sc-row"><span data-i18n="shortcuts.seek5">${t('shortcuts.seek5')}</span><kbd>J / L</kbd></div>
          <div class="sc-row"><span data-i18n="shortcuts.frameStep">${t('shortcuts.frameStep')}</span><kbd>, / .</kbd></div>
          <div class="sc-row"><span data-i18n="shortcuts.trimInOut">${t('shortcuts.trimInOut')}</span><kbd>I / O</kbd></div>
          <div class="sc-row"><span data-i18n="shortcuts.rotate">${t('shortcuts.rotate')}</span><kbd>R / Shift+R</kbd></div>
          <div class="sc-row"><span data-i18n="shortcuts.flip">${t('shortcuts.flip')}</span><kbd>H / V</kbd></div>
          <div class="sc-row"><span data-i18n="shortcuts.rename">${t('shortcuts.rename')}</span><kbd>F2</kbd></div>
          <div class="sc-row"><span data-i18n="shortcuts.undoTrash">${t('shortcuts.undoTrash')}</span><kbd>Ctrl+Z</kbd></div>
          <div class="sc-row"><span data-i18n="shortcuts.pick">${t('shortcuts.pick')}</span><kbd>P</kbd></div>
          <div class="sc-row"><span data-i18n="shortcuts.compare">${t('shortcuts.compare')}</span><kbd>K</kbd></div>
          <div class="sc-row"><span data-i18n="shortcuts.slideshow">${t('shortcuts.slideshow')}</span><kbd>S</kbd></div>
          <div class="sc-row"><span data-i18n="shortcuts.panels">${t('shortcuts.panels')}</span><kbd>G / T / I</kbd></div>
          <div class="sc-row"><span data-i18n="shortcuts.settings">${t('shortcuts.settings')}</span><kbd>Ctrl+,</kbd></div>
          <div class="sc-row"><span data-i18n="shortcuts.copyPathRefresh">${t('shortcuts.copyPathRefresh')}</span><kbd>Ctrl+Shift+C / F5</kbd></div>
        </div>
      </div>
    </div>

    <div class="modal-backdrop is-hidden" id="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-modal-title">
      <div class="modal-card settings-card glass-menu scroller">
        <div class="modal-head">
          <span class="info-title" id="settings-modal-title" data-i18n="settings.title">${t('settings.title')}</span>
          <button type="button" class="ui-btn" id="settings-close-btn" data-i18n-title="shortcuts.close" title="${t('shortcuts.close')}">${ICONS.close}</button>
        </div>

        <div class="settings-section" id="settings-default-app-section">
          <div class="settings-section-head">
            <span class="settings-section-title" data-i18n="settings.defaultAppTitle">${t('settings.defaultAppTitle')}</span>
            <span class="settings-status-pill" id="settings-default-badge">${t('settings.checking')}</span>
          </div>
          <p class="settings-hint" data-i18n="settings.defaultAppHint">
            ${t('settings.defaultAppHint')}
          </p>
          <div class="settings-btn-row">
            <button type="button" class="action-btn primary" id="settings-default-register-btn">
              ${ICONS.sliders}<span>${t('settings.registerBtn')}</span>
            </button>
            <button type="button" class="action-btn is-hidden" id="settings-default-unregister-btn">
              ${ICONS.undo}<span data-i18n="settings.unregisterBtn">${t('settings.unregisterBtn')}</span>
            </button>
          </div>
        </div>

        <div class="settings-section">
          <div class="settings-section-title" data-i18n="settings.playbackTitle">${t('settings.playbackTitle')}</div>
          <div class="settings-row">
            <div class="settings-row-text">
              <div class="settings-row-label" data-i18n="settings.wheelVolLabel">${t('settings.wheelVolLabel')}</div>
              <div class="settings-hint" data-i18n="settings.wheelVolHint">${t('settings.wheelVolHint')}</div>
            </div>
            <button type="button" role="switch" class="settings-switch" id="settings-wheel-volume-switch" aria-checked="true" data-i18n-aria="settings.wheelVolLabel" aria-label="${t('settings.wheelVolLabel')}">
              <span class="settings-switch-thumb"></span>
            </button>
          </div>
          <div class="settings-row">
            <div class="settings-row-text">
              <div class="settings-row-label" data-i18n="settings.langLabel">${t('settings.langLabel')}</div>
              <div class="settings-hint" data-i18n="settings.langHint">${t('settings.langHint')}</div>
            </div>
            <div class="settings-segmented" role="group" data-i18n-aria="settings.langLabel" aria-label="${t('settings.langLabel')}">
              <button type="button" class="settings-seg-btn" data-lang-pref="auto" data-i18n="settings.langAuto">${t('settings.langAuto')}</button>
              <button type="button" class="settings-seg-btn" data-lang-pref="tr" data-i18n="settings.langTr">${t('settings.langTr')}</button>
              <button type="button" class="settings-seg-btn" data-lang-pref="en" data-i18n="settings.langEn">${t('settings.langEn')}</button>
            </div>
          </div>
        </div>

        <div class="settings-section">
          <div class="settings-section-head">
            <span class="settings-section-title" data-i18n="settings.ffmpegTitle">${t('settings.ffmpegTitle')}</span>
            <span class="settings-status-pill" id="settings-ffmpeg-badge">${t('settings.checking')}</span>
          </div>
          <p class="settings-hint" data-i18n="settings.ffmpegHint">
            ${t('settings.ffmpegHint')}
          </p>
          <div class="settings-cmd-row is-hidden" id="settings-ffmpeg-install-row">
            <code class="settings-cmd-code" id="settings-ffmpeg-cmd"></code>
            <button type="button" class="aspect-pill" id="settings-ffmpeg-btn"></button>
          </div>
        </div>

        <div class="settings-section">
          <div class="settings-section-head">
            <span class="settings-section-title" data-i18n="update.title">${t('update.title')}</span>
            <span class="settings-status-pill" id="settings-update-badge" role="status"></span>
          </div>
          <p class="settings-hint" id="settings-update-hint"></p>
          <ul class="settings-notes is-hidden" id="settings-update-notes"></ul>
          <div class="settings-btn-row">
            <button type="button" class="action-btn" id="settings-update-btn">${ICONS.refresh}<span></span></button>
            <button type="button" class="action-btn is-hidden" id="settings-update-page-btn">${ICONS.external}<span data-i18n="update.pageBtn">${t('update.pageBtn')}</span></button>
          </div>
          <div class="is-hidden" id="settings-update-progress">
            <div class="export-progress-head">
              <span id="settings-update-progress-label"></span>
              <span id="settings-update-progress-pct">${percent(0)}</span>
            </div>
            <div class="export-progress-track"><div class="export-progress-fill" id="settings-update-progress-fill"></div></div>
          </div>
          <div class="settings-row">
            <div class="settings-row-text">
              <div class="settings-row-label" data-i18n="update.autoLabel">${t('update.autoLabel')}</div>
              <div class="settings-hint" data-i18n="update.autoHint">${t('update.autoHint')}</div>
            </div>
            <button type="button" role="switch" class="settings-switch" id="settings-update-auto-switch" aria-checked="true" data-i18n-aria="update.autoLabel" aria-label="${t('update.autoLabel')}">
              <span class="settings-switch-thumb"></span>
            </button>
          </div>
        </div>

        <div class="settings-footer">
          <span class="settings-version" id="settings-version">Mercek</span>
          <button type="button" class="aspect-pill" id="settings-shortcuts-btn" data-i18n="settings.shortcutsBtn">${t('settings.shortcutsBtn')}</button>
        </div>
      </div>
    </div>

    <div class="modal-backdrop is-hidden" id="rename-modal">
      <div class="modal-card compact glass-menu">
        <div class="modal-head">
          <span class="info-title" data-i18n="rename.title">${t('rename.title')}</span>
          <button type="button" class="ui-btn" id="rename-close-btn">${ICONS.close}</button>
        </div>
        <form id="rename-form">
          <input type="text" class="rename-input" id="rename-input" autocomplete="off" spellcheck="false" />
          <div style="display: flex; justify-content: flex-end; gap: 8px;">
            <button type="button" class="action-btn" id="rename-cancel-btn" data-i18n="rename.cancel">${t('rename.cancel')}</button>
            <button type="submit" class="action-btn primary" data-i18n="rename.save">${t('rename.save')}</button>
          </div>
        </form>
      </div>
    </div>

    <div class="drop-overlay" id="drop-overlay" data-i18n="drop.overlay">${t('drop.overlay')}</div>
    <div class="export-pill glass-menu is-hidden" id="export-progress-pill">
      <div class="export-progress-head">
        <span id="ep-label">${t('toast.exportVideoDefault')}</span>
        <div style="display: flex; align-items: center; gap: 8px;">
          <span id="ep-pct">${percent(0)}</span>
          <button type="button" class="aspect-pill" id="ep-abort-btn" data-i18n="editor.abort">${t('editor.abort')}</button>
        </div>
      </div>
      <div class="export-progress-track">
        <div class="export-progress-fill" id="ep-fill"></div>
      </div>
    </div>
    <div class="toast glass-surface" id="toast" role="status" aria-live="polite"></div>
  </div>
`;

const appShellEl = document.querySelector('#app-shell') as HTMLElement;
const viewerPanelEl = document.querySelector('#viewer-panel') as HTMLElement;
const gridPanelEl = document.querySelector('#grid-panel') as HTMLElement;
const emptyStateEl = document.querySelector('#empty-state') as HTMLElement;
const filmstripEl = document.querySelector('#filmstrip') as HTMLElement;
const fileNameEl = document.querySelector('#top-file-name') as HTMLElement;
const fileCounterEl = document.querySelector('#top-file-counter') as HTMLElement;
const topZoomPillEl = document.querySelector('#top-zoom-pill') as HTMLElement;
const topSelectionPillEl = document.querySelector('#top-selection-pill') as HTMLButtonElement;
const prevBtn = document.querySelector('#btn-prev') as HTMLButtonElement;
const nextBtn = document.querySelector('#btn-next') as HTMLButtonElement;
const gridToggleBtn = document.querySelector('#btn-grid-toggle') as HTMLButtonElement;
const stripToggleBtn = document.querySelector('#btn-strip-toggle') as HTMLButtonElement;
const editToggleBtn = document.querySelector('#btn-edit-toggle') as HTMLButtonElement;
const saveAsBtn = document.querySelector('#btn-save-as') as HTMLButtonElement;
const infoToggleBtn = document.querySelector('#btn-info-toggle') as HTMLButtonElement;
const settingsToggleBtn = document.querySelector('#btn-settings-toggle') as HTMLButtonElement;
const moreMenuBtn = document.querySelector('#btn-more-menu') as HTMLButtonElement;
const shortcutsModalEl = document.querySelector('#shortcuts-modal') as HTMLElement;
const settingsModalEl = document.querySelector('#settings-modal') as HTMLElement;
const renameModalEl = document.querySelector('#rename-modal') as HTMLElement;
const renameInputEl = document.querySelector('#rename-input') as HTMLInputElement;
const pinToggleBtn = document.querySelector('#btn-pin-toggle') as HTMLButtonElement;
const dropOverlayEl = document.querySelector('#drop-overlay') as HTMLElement;
const exportPillEl = document.querySelector('#export-progress-pill') as HTMLElement;
const epLabelEl = document.querySelector('#ep-label') as HTMLElement;
const epPctEl = document.querySelector('#ep-pct') as HTMLElement;
const epFillEl = document.querySelector('#ep-fill') as HTMLElement;
const toastEl = document.querySelector('#toast') as HTMLElement;
let exportPillHideTimer: number | undefined;

const floatingMenu = new FloatingMenu();

let items: MediaItem[] = [];
let currentFolder: string | null = null;
let currentIndex = -1;
let currentSort: SortMode = 'name';
let viewMode: ViewMode = 'viewer';
let showFilmstrip = false;
let isPinned = false;
let slideshowActive = false;
let slideshowTimer: number | undefined;
let toastTimer: number | undefined;
let idleTimer: number | undefined;
const RECENT_FOLDERS_KEY = 'mercek.recentFolders';
const MAX_RECENT_FOLDERS = 5;
const MAX_UNDO_STACK = 20;

let defaultAppStatus: DefaultAppStatus = { supported: false, registered: false, pathMatches: false };
let ffmpegAvailable: boolean | null = null;
let recentFolders: string[] = [];
const undoTrashStack: string[][] = [];
const suppressWatchPaths = new Map<string, number>();
const selectedPaths = new Set<string>();
let compareReleasedVideo = false;

const emptyDefaultAppBtn = document.querySelector('#empty-default-app-btn') as HTMLButtonElement;
const emptyRecentEl = document.querySelector('#empty-recent') as HTMLElement;
const emptyRecentListEl = document.querySelector('#empty-recent-list') as HTMLElement;
const settingsDefaultSectionEl = document.querySelector('#settings-default-app-section') as HTMLElement;
const settingsDefaultBadgeEl = document.querySelector('#settings-default-badge') as HTMLElement;
const settingsDefaultRegisterBtn = document.querySelector('#settings-default-register-btn') as HTMLButtonElement;
const settingsDefaultUnregisterBtn = document.querySelector('#settings-default-unregister-btn') as HTMLButtonElement;
const settingsWheelVolumeSwitch = document.querySelector('#settings-wheel-volume-switch') as HTMLButtonElement;
const settingsLangBtns = document.querySelectorAll<HTMLButtonElement>('[data-lang-pref]');
const settingsFfmpegBadgeEl = document.querySelector('#settings-ffmpeg-badge') as HTMLElement;
const settingsFfmpegInstallRowEl = document.querySelector('#settings-ffmpeg-install-row') as HTMLElement;
const settingsFfmpegCmdEl = document.querySelector('#settings-ffmpeg-cmd') as HTMLElement;
const settingsFfmpegBtnEl = document.querySelector('#settings-ffmpeg-btn') as HTMLButtonElement;

interface ToastAction {
  label: string;
  onClick: () => void;
}

function normPathKey(p: string): string {
  return p.replace(/[\\/]+/g, '\\').toLowerCase();
}

function folderBaseName(p: string): string {
  const cleaned = p.replace(/[\\/]+$/, '');
  const idx = Math.max(cleaned.lastIndexOf('\\'), cleaned.lastIndexOf('/'));
  return idx >= 0 ? cleaned.slice(idx + 1) || cleaned : cleaned;
}

function joinFolderFile(folder: string, fileName: string): string {
  const sep = folder.includes('\\') && !folder.includes('/') ? '\\' : '/';
  const trimmed = folder.replace(/[\\/]+$/, '');
  return `${trimmed}${sep}${fileName}`;
}

function markWatchSuppressed(path: string, ms = 3800): void {
  suppressWatchPaths.set(normPathKey(path), Date.now() + ms);
}

function isWatchSuppressed(path: string): boolean {
  const now = Date.now();
  for (const [k, exp] of suppressWatchPaths.entries()) {
    if (exp <= now) suppressWatchPaths.delete(k);
  }
  return (suppressWatchPaths.get(normPathKey(path)) ?? 0) > now;
}

function readStoredRecentFolders(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_FOLDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, MAX_RECENT_FOLDERS);
  } catch {
    return [];
  }
}

function writeStoredRecentFolders(list: string[]): void {
  try {
    localStorage.setItem(RECENT_FOLDERS_KEY, JSON.stringify(list.slice(0, MAX_RECENT_FOLDERS)));
  } catch {
    // Ignore storage errors
  }
}

function renderRecentFoldersEmpty(): void {
  emptyRecentListEl.replaceChildren();
  emptyRecentEl.classList.toggle('is-hidden', recentFolders.length === 0);
  for (const dir of recentFolders) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'recent-chip';
    btn.title = dir;
    btn.innerHTML = ICONS.folder;
    const label = document.createElement('span');
    label.textContent = folderBaseName(dir);
    btn.appendChild(label);
    btn.addEventListener('click', () => void loadTarget(dir, true));
    emptyRecentListEl.appendChild(btn);
  }
}

async function refreshRecentFolders(): Promise<void> {
  const stored = readStoredRecentFolders();
  if (stored.length === 0) {
    recentFolders = [];
    renderRecentFoldersEmpty();
    return;
  }
  try {
    const existing = await filterExistingDirs(stored);
    recentFolders = existing.slice(0, MAX_RECENT_FOLDERS);
    if (recentFolders.length !== stored.length) {
      writeStoredRecentFolders(recentFolders);
    }
  } catch {
    recentFolders = stored;
  }
  renderRecentFoldersEmpty();
}

function recordRecentFolder(folder: string): void {
  const key = normPathKey(folder);
  const next = [
    folder,
    ...recentFolders.filter((p) => normPathKey(p) !== key),
  ].slice(0, MAX_RECENT_FOLDERS);
  recentFolders = next;
  writeStoredRecentFolders(next);
  renderRecentFoldersEmpty();
}

function syncLangUi(): void {
  const pref = getLangPref();
  settingsLangBtns.forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.langPref === pref);
  });
}

function syncDefaultAppUi(): void {
  const needsSetupOrRelocate = !defaultAppStatus.registered || !defaultAppStatus.pathMatches;
  emptyDefaultAppBtn.classList.toggle(
    'is-hidden',
    !defaultAppStatus.supported || !needsSetupOrRelocate,
  );
  const emptySpan = emptyDefaultAppBtn.querySelector('span');
  if (emptySpan) {
    emptySpan.textContent =
      defaultAppStatus.registered && !defaultAppStatus.pathMatches
        ? t('empty.defaultAppUpdate')
        : t('empty.defaultAppSet');
  }

  settingsDefaultSectionEl.classList.toggle('is-hidden', !defaultAppStatus.supported);
  if (defaultAppStatus.supported) {
    settingsDefaultBadgeEl.classList.remove('is-ok', 'is-warn');
    if (defaultAppStatus.registered && defaultAppStatus.pathMatches) {
      settingsDefaultBadgeEl.textContent = t('settings.registered');
      settingsDefaultBadgeEl.classList.add('is-ok');
    } else if (defaultAppStatus.registered) {
      settingsDefaultBadgeEl.textContent = t('settings.pathChanged');
      settingsDefaultBadgeEl.classList.add('is-warn');
    } else {
      settingsDefaultBadgeEl.textContent = t('settings.notRegistered');
    }

    const regLabel = settingsDefaultRegisterBtn.querySelector('span');
    if (regLabel) {
      if (!defaultAppStatus.registered) {
        regLabel.textContent = t('settings.registerBtn');
      } else if (!defaultAppStatus.pathMatches) {
        regLabel.textContent = t('settings.updateOpenBtn');
      } else {
        regLabel.textContent = t('settings.openDefaultAppsBtn');
      }
    }
    settingsDefaultUnregisterBtn.classList.toggle('is-hidden', !defaultAppStatus.registered);
  }

  const wheelEnabled = viewer.isWheelVolumeEnabled();
  settingsWheelVolumeSwitch.setAttribute('aria-checked', wheelEnabled ? 'true' : 'false');
  settingsWheelVolumeSwitch.classList.toggle('is-checked', wheelEnabled);
}

/** Windows paketi FFmpeg'i kendi getirir; Linux'ta paket yöneticisinden kurulur. */
function isWindowsApp(): boolean {
  return defaultAppStatus.supported || navigator.userAgent.includes('Windows');
}

function syncFfmpegUi(): void {
  settingsFfmpegBadgeEl.classList.remove('is-ok', 'is-warn');
  if (ffmpegAvailable === true) {
    settingsFfmpegBadgeEl.textContent = t('settings.ffmpegInstalled');
    settingsFfmpegBadgeEl.classList.add('is-ok');
    settingsFfmpegInstallRowEl.classList.add('is-hidden');
  } else if (ffmpegAvailable === false) {
    settingsFfmpegBadgeEl.textContent = t('settings.ffmpegMissing');
    settingsFfmpegBadgeEl.classList.add('is-warn');
    settingsFfmpegCmdEl.textContent = isWindowsApp()
      ? t('settings.ffmpegReinstall')
      : 'sudo apt install ffmpeg';
    settingsFfmpegCmdEl.classList.toggle('is-note', isWindowsApp());
    settingsFfmpegBtnEl.textContent = t(isWindowsApp() ? 'update.pageBtn' : 'settings.copyCmd');
    settingsFfmpegInstallRowEl.classList.remove('is-hidden');
  } else {
    settingsFfmpegBadgeEl.textContent = t('settings.checking');
    settingsFfmpegInstallRowEl.classList.add('is-hidden');
  }
}

async function refreshSettingsState(): Promise<void> {
  try {
    defaultAppStatus = await getDefaultAppStatus();
  } catch {
    // Keep existing status.
  }
  syncDefaultAppUi();
  try {
    ffmpegAvailable = await checkFfmpegAvailable();
  } catch {
    ffmpegAvailable = false;
  }
  syncFfmpegUi();
}

async function handleRegisterDefaultApp(): Promise<void> {
  try {
    await registerDefaultApp();
    try {
      defaultAppStatus = await getDefaultAppStatus();
    } catch {
      defaultAppStatus = { ...defaultAppStatus, registered: true, pathMatches: true };
    }
    syncDefaultAppUi();
    showToast(t('toast.defaultAppOpened'));
  } catch (err) {
    showToast(err instanceof Error ? err.message : String(err));
  }
}

async function handleUnregisterDefaultApp(): Promise<void> {
  try {
    await unregisterDefaultApp();
    try {
      defaultAppStatus = await getDefaultAppStatus();
    } catch {
      defaultAppStatus = { ...defaultAppStatus, registered: false, pathMatches: false };
    }
    syncDefaultAppUi();
    showToast(t('toast.defaultAppRemoved'));
  } catch (err) {
    showToast(err instanceof Error ? err.message : String(err));
  }
}

function showToast(msg: string, action?: ToastAction, durationMs?: number): void {
  toastEl.replaceChildren();
  const msgSpan = document.createElement('span');
  msgSpan.textContent = msg;
  toastEl.appendChild(msgSpan);

  if (action) {
    toastEl.classList.add('has-action');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-action-btn';
    btn.textContent = action.label;
    btn.addEventListener('click', () => {
      window.clearTimeout(toastTimer);
      toastEl.classList.remove('is-visible', 'has-action');
      action.onClick();
    });
    toastEl.appendChild(btn);
  } else {
    toastEl.classList.remove('has-action');
  }

  toastEl.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(
    () => {
      toastEl.classList.remove('is-visible', 'has-action');
    },
    durationMs ?? (action ? 4500 : 2200),
  );
}

function isPointerOverChrome(): boolean {
  return Boolean(
    document.querySelector(
      '.toolbar-segment:hover, .topbar-right:hover, .photo-controls:hover, .video-controls:hover, .edit-dock:hover, .filmstrip:hover, .nav-arrow:hover',
    ),
  );
}

function resetIdleTimer(): void {
  appShellEl.classList.remove('ui-idle');
  window.clearTimeout(idleTimer);
  if (
    viewMode === 'viewer' &&
    currentIndex >= 0 &&
    !editor.isOpen() &&
    !compare.isOpen() &&
    !infoPanel.getOpen() &&
    !floatingMenu.getOpen() &&
    shortcutsModalEl.classList.contains('is-hidden') &&
    renameModalEl.classList.contains('is-hidden')
  ) {
    idleTimer = window.setTimeout(() => {
      if (!isPointerOverChrome()) {
        appShellEl.classList.add('ui-idle');
      }
    }, 2200);
  }
}

const viewer = new MediaViewer(document.querySelector('#viewer-stage') as HTMLElement, appShellEl, {
  onZoomChange: (label) => {
    topZoomPillEl.textContent = label ?? '';
    topZoomPillEl.classList.toggle('is-hidden', !label);
  },
  onToast: showToast,
  onUserActivity: resetIdleTimer,
  onOpenCrop: () => openEditMode(),
  onVideoEnded: () => {
    if (slideshowActive && items.length > 1) {
      selectIndex(currentIndex + 1, false);
    }
  },
  onExportDone: async (savedPath) => {
    markWatchSuppressed(savedPath);
    await loadTarget(savedPath, true);
  },
});

const editor = new MediaEditor({
  shellEl: appShellEl,
  stageEl: document.querySelector('#viewer-stage') as HTMLElement,
  getActiveItem: () => (currentIndex >= 0 ? items[currentIndex] : null),
  getImageEl: () => viewer.getImageEl(),
  getVideoEl: () => viewer.getVideoEl(),
  getTransformState: () => viewer.getTransformState(),
  setTransformState: (r, fh, fv) => viewer.setTransformState(r, fh, fv),
  fitImage: () => viewer.fitToWindow(),
  releaseVideo: () => viewer.releaseMedia(),
  onToast: showToast,
  onOpenSettings: () => toggleSettings(true),
  onExportDone: async (savedPath) => {
    markWatchSuppressed(savedPath);
    await loadTarget(savedPath, true);
  },
  onClosed: () => {
    editToggleBtn.classList.remove('is-active');
    resetIdleTimer();
  },
});

const compare = new CompareOverlay({
  workspaceEl: document.querySelector('.workspace') as HTMLElement,
  shellEl: appShellEl,
  onClosed: () => {
    if (compareReleasedVideo && viewMode === 'viewer' && currentIndex >= 0 && items[currentIndex]) {
      compareReleasedVideo = false;
      selectIndex(currentIndex, false);
    } else {
      compareReleasedVideo = false;
    }
    resetIdleTimer();
  },
  onTrashItem: async (item, other) => {
    compareReleasedVideo = false;
    compare.close();
    await trashItem(item);
    const otherIdx = items.findIndex((it) => normPathKey(it.path) === normPathKey(other.path));
    if (otherIdx >= 0) {
      setViewMode('viewer');
      selectIndex(otherIdx, false);
    }
  },
});

const grid = new GridView(gridPanelEl, {
  onSelect: (idx) => {
    setViewMode('viewer');
    selectIndex(idx);
  },
  onSortChange: async (sort) => {
    currentSort = sort;
    if (currentFolder) {
      const activePath = items[currentIndex]?.path ?? null;
      await loadTarget(activePath ?? currentFolder, false);
    }
  },
  onContextMenu: (idx, x, y) => {
    const targetItem = items[idx];
    if (targetItem) {
      floatingMenu.showAt(x, y, buildContextMenu(targetItem, idx));
    }
  },
  onToggleSelect: (path, rangeFromPath) => {
    if (rangeFromPath) {
      selectRange(rangeFromPath, path);
    } else {
      togglePickPath(path, false);
    }
  },
  onClearSelection: clearSelection,
  onBatchTrash: () => void trashSelectedItems(),
  onBatchMove: () => void transferSelectedItems('move'),
  onBatchCopy: () => void transferSelectedItems('copy'),
  onCompareSelected: () => openCompare(),
  onSelectPaths: (paths) => {
    paths.forEach((p) => selectedPaths.add(p));
    syncSelectionUi();
  },
});

const filmstrip = new Filmstrip(filmstripEl, (idx) => {
  selectIndex(idx);
});

const infoPanel = new InfoPanel(
  document.querySelector('#info-drawer') as HTMLElement,
  () => {
    infoPanel.setOpen(false);
    infoToggleBtn.classList.remove('is-active');
    resetIdleTimer();
  },
  async (item) => {
    await trashItem(item);
  },
  showToast,
);

const updatePanel = new UpdatePanel(settingsModalEl, {
  onToast: showToast,
  onOpenSettings: () => toggleSettings(true),
  onBadge: (visible) => settingsToggleBtn.classList.toggle('has-update', visible),
  getOpenPath: () => {
    viewer.rememberPosition();
    return items[currentIndex]?.path ?? currentFolder;
  },
});

function stopSlideshow(silent = false): void {
  if (!slideshowActive) return;
  slideshowActive = false;
  window.clearTimeout(slideshowTimer);
  if (!silent) showToast(t('toast.slideshowStopped'));
}

function scheduleNextSlide(): void {
  window.clearTimeout(slideshowTimer);
  if (!slideshowActive || items.length <= 1) return;
  const active = items[currentIndex];
  if (active?.kind === 'image') {
    slideshowTimer = window.setTimeout(() => {
      if (slideshowActive) {
        selectIndex(currentIndex + 1, false);
      }
    }, 3500);
  }
}

function toggleSlideshow(): void {
  if (items.length <= 1) {
    showToast(t('toast.slideshowNeedMore'));
    return;
  }
  if (slideshowActive) {
    stopSlideshow();
    return;
  }
  if (viewMode !== 'viewer') setViewMode('viewer');
  slideshowActive = true;
  showToast(t('toast.slideshowStarted'));
  scheduleNextSlide();
}

function syncSelectionUi(): void {
  const count = selectedPaths.size;
  topSelectionPillEl.classList.toggle('is-hidden', count === 0);
  if (count > 0) {
    topSelectionPillEl.textContent = t('select.pill', { count });
    const active = currentIndex >= 0 ? items[currentIndex] : null;
    const isActiveSelected = active ? selectedPaths.has(active.path) : false;
    topSelectionPillEl.classList.toggle('is-active-picked', isActiveSelected);
    topSelectionPillEl.title = t('select.count', { count });
  }
  grid.setSelection(selectedPaths);
}

function pruneSelectionToItems(): void {
  if (selectedPaths.size === 0) return;
  const alive = new Set(items.map((it) => it.path));
  for (const p of Array.from(selectedPaths)) {
    if (!alive.has(p)) selectedPaths.delete(p);
  }
  syncSelectionUi();
}

function clearSelection(): void {
  if (selectedPaths.size === 0) return;
  selectedPaths.clear();
  syncSelectionUi();
}

function togglePickPath(path: string, announce = true): void {
  const item = items.find((it) => it.path === path);
  if (!item) return;
  if (selectedPaths.has(path)) {
    selectedPaths.delete(path);
    if (announce) showToast(t('select.unpicked', { name: item.name }));
  } else {
    selectedPaths.add(path);
    if (announce) showToast(t('select.picked', { name: item.name }));
  }
  syncSelectionUi();
}

function selectRange(fromPath: string, toPath: string): void {
  const visible = grid.getVisiblePaths();
  const a = visible.indexOf(fromPath);
  const b = visible.indexOf(toPath);
  if (a < 0 || b < 0) {
    togglePickPath(toPath, false);
    return;
  }
  const start = Math.min(a, b);
  const end = Math.max(a, b);
  for (let i = start; i <= end; i += 1) {
    selectedPaths.add(visible[i]);
  }
  syncSelectionUi();
}

function selectAllVisibleInGrid(): void {
  const visible = grid.getVisiblePaths();
  if (visible.length === 0) return;
  visible.forEach((p) => selectedPaths.add(p));
  syncSelectionUi();
  showToast(t('select.allSelected', { count: visible.length }));
}

function findNextPhotoFrom(startIdx: number): MediaItem | null {
  if (items.length <= 1) return null;
  for (let offset = 1; offset < items.length; offset += 1) {
    const cand = items[(startIdx + offset) % items.length];
    if (cand.kind === 'image') return cand;
  }
  return null;
}

function openCompare(explicitPair?: [MediaItem, MediaItem]): void {
  let pair: [MediaItem, MediaItem] | null = explicitPair ?? null;

  if (!pair) {
    const selectedItems = items.filter((it) => selectedPaths.has(it.path));
    if (selectedItems.length === 2) {
      if (selectedItems[0].kind === 'image' && selectedItems[1].kind === 'image') {
        pair = [selectedItems[0], selectedItems[1]];
      } else {
        showToast(t('compare.onlyTwoPhotos'));
        return;
      }
    } else if (selectedItems.length > 2) {
      showToast(t('compare.onlyTwoPhotos'));
      return;
    } else if (selectedItems.length === 1) {
      if (selectedItems[0].kind !== 'image') {
        showToast(t('compare.onlyTwoPhotos'));
        return;
      }
      const active = currentIndex >= 0 ? items[currentIndex] : null;
      if (
        active &&
        active.kind === 'image' &&
        normPathKey(active.path) !== normPathKey(selectedItems[0].path)
      ) {
        pair = [selectedItems[0], active];
      } else {
        const selIdx = items.findIndex((it) => it.path === selectedItems[0].path);
        const other = findNextPhotoFrom(Math.max(0, selIdx));
        if (other) {
          pair = [selectedItems[0], other];
        } else {
          showToast(t('compare.needTwoPhotos'));
          return;
        }
      }
    } else {
      const active = currentIndex >= 0 ? items[currentIndex] : null;
      if (!active || active.kind !== 'image') {
        showToast(t('compare.needTwoPhotos'));
        return;
      }
      const nextPhoto = findNextPhotoFrom(currentIndex);
      if (!nextPhoto) {
        showToast(t('compare.needTwoPhotos'));
        return;
      }
      pair = [active, nextPhoto];
    }
  }

  stopSlideshow(true);
  floatingMenu.close();
  editor.close();
  viewer.setLoupeActive(false);
  compareReleasedVideo = viewer.isVideoActive();
  if (compareReleasedVideo) {
    viewer.releaseMedia();
  }
  compare.open(pair[0], pair[1]);
  resetIdleTimer();
}

function openEditMode(): void {
  if (currentIndex < 0 || !items[currentIndex]) return;
  if (compare.isOpen()) compare.close();
  stopSlideshow(true);
  if (viewMode !== 'viewer') setViewMode('viewer');
  if (editor.isOpen()) {
    editor.close();
  } else {
    editor.open();
    editToggleBtn.classList.add('is-active');
  }
}

function setViewMode(next: ViewMode): void {
  viewMode = next;
  viewerPanelEl.classList.toggle('is-active', next === 'viewer');
  gridPanelEl.classList.toggle('is-active', next === 'grid');
  gridToggleBtn.classList.toggle('is-active', next === 'grid');
  grid.closeSortMenu();

  if (next === 'grid') {
    stopSlideshow(true);
    editor.close();
    if (compare.isOpen()) compare.close();
    viewer.setLoupeActive(false);
    viewer.releaseMedia();
    appShellEl.classList.remove('ui-idle');
    window.clearTimeout(idleTimer);
  } else if (currentIndex >= 0 && items[currentIndex]) {
    selectIndex(currentIndex, false);
  }
}

function setFileHeaderVisible(visible: boolean): void {
  fileNameEl.classList.toggle('is-hidden', !visible);
  fileCounterEl.classList.toggle('is-hidden', !visible);
  editToggleBtn.disabled = !visible;
  saveAsBtn.disabled = !visible;
}

function setFileCounter(current: number, total: number): void {
  const curSpan = document.createElement('span');
  curSpan.className = 'fc-cur';
  curSpan.textContent = String(current);
  const sepSpan = document.createElement('span');
  sepSpan.className = 'fc-sep';
  sepSpan.textContent = '/';
  const totalSpan = document.createElement('span');
  totalSpan.className = 'fc-total';
  totalSpan.textContent = String(total);
  fileCounterEl.replaceChildren(curSpan, sepSpan, totalSpan);
}

function selectIndex(idx: number, userTriggered = true): void {
  if (userTriggered) stopSlideshow(true);
  if (editor.isOpen()) editor.close();

  if (items.length === 0) {
    currentIndex = -1;
    viewer.showItem(null);
    infoPanel.updateItem(null);
    grid.setActivePath(null);
    emptyStateEl.classList.remove('is-hidden');
    setFileHeaderVisible(false);
    prevBtn.classList.add('is-hidden');
    nextBtn.classList.add('is-hidden');
    void appWindow.setTitle('Mercek');
    return;
  }

  const bounded = ((idx % items.length) + items.length) % items.length;
  currentIndex = bounded;
  const item = items[bounded];
  const neighbors: MediaItem[] = [];
  if (items.length > 1) {
    neighbors.push(items[(bounded + 1) % items.length]);
    neighbors.push(items[(bounded - 1 + items.length) % items.length]);
  }

  emptyStateEl.classList.add('is-hidden');
  setFileHeaderVisible(true);
  fileNameEl.textContent = item.name;
  setFileCounter(bounded + 1, items.length);
  void appWindow.setTitle(`${item.name} — Mercek`);
  prevBtn.classList.toggle('is-hidden', items.length <= 1);
  nextBtn.classList.toggle('is-hidden', items.length <= 1);

  if (viewMode === 'viewer') {
    viewer.showItem(item, neighbors);
  }
  filmstrip.setActive(bounded);
  grid.setActivePath(item.path);
  infoPanel.updateItem(item);
  syncSelectionUi();
  resetIdleTimer();
  if (slideshowActive) scheduleNextSlide();
}

async function loadTarget(targetPath: string, switchToViewer = true): Promise<void> {
  try {
    const prevFolder = currentFolder;
    const payload = await openPath(targetPath, currentSort);
    const folderChanged = !prevFolder || normPathKey(prevFolder) !== normPathKey(payload.folder);
    currentFolder = payload.folder;
    items = payload.items;
    void setWatchedFolder(currentFolder);
    recordRecentFolder(currentFolder);
    if (folderChanged) {
      selectedPaths.clear();
    } else {
      pruneSelectionToItems();
    }

    if (items.length === 0) {
      currentIndex = -1;
      viewer.showItem(null);
      grid.setData([], null, currentSort);
      filmstrip.setItems([], -1);
      infoPanel.updateItem(null);
      emptyStateEl.classList.remove('is-hidden');
      setFileHeaderVisible(false);
      syncSelectionUi();
      showToast(t('toast.noMediaInFolder'));
      return;
    }

    const startIdx = payload.selectedIndex ?? 0;
    if (switchToViewer) {
      setViewMode('viewer');
    }
    filmstrip.setItems(items, startIdx);
    grid.setData(items, items[startIdx]?.path ?? null, currentSort);
    selectIndex(startIdx);
    syncSelectionUi();
  } catch (err) {
    showToast(err instanceof Error ? err.message : String(err));
  }
}

async function handleFolderChanged(ev: FolderChangedEvent): Promise<void> {
  if (!currentFolder || normPathKey(currentFolder) !== normPathKey(ev.folder)) return;
  if (editor.isOpen() || compare.isOpen()) return;

  const activePath = currentIndex >= 0 ? items[currentIndex]?.path ?? null : null;

  try {
    const payload = await openPath(currentFolder, currentSort);
    if (!currentFolder || normPathKey(currentFolder) !== normPathKey(payload.folder)) return;

    items = payload.items;
    pruneSelectionToItems();

    if (items.length === 0) {
      grid.setData([], null, currentSort);
      filmstrip.setItems([], -1);
      selectIndex(-1, false);
      return;
    }

    const keptIdx = activePath
      ? items.findIndex((it) => normPathKey(it.path) === normPathKey(activePath))
      : -1;

    if (keptIdx >= 0) {
      currentIndex = keptIdx;
      filmstrip.setItems(items, keptIdx);
      grid.setData(items, items[keptIdx].path, currentSort);
      fileNameEl.textContent = items[keptIdx].name;
      setFileCounter(keptIdx + 1, items.length);
      prevBtn.classList.toggle('is-hidden', items.length <= 1);
      nextBtn.classList.toggle('is-hidden', items.length <= 1);
    } else {
      const nextIdx = Math.max(0, Math.min(currentIndex, items.length - 1));
      filmstrip.setItems(items, nextIdx);
      grid.setData(items, items[nextIdx].path, currentSort);
      selectIndex(nextIdx, false);
    }

    const unsuppressedAdded = ev.addedNames.filter((name) => {
      const fullPath = joinFolderFile(payload.folder, name);
      return !isWatchSuppressed(fullPath);
    });

    if (unsuppressedAdded.length > 0) {
      const targetName = unsuppressedAdded[0];
      const targetFull = normPathKey(joinFolderFile(payload.folder, targetName));
      const targetIdx = items.findIndex((it) => normPathKey(it.path) === targetFull);
      const msg =
        unsuppressedAdded.length === 1
          ? t('toast.newFileAdded', { name: targetName })
          : t('toast.newFilesAdded', { count: unsuppressedAdded.length });

      showToast(
        msg,
        targetIdx >= 0
          ? {
              label: t('toast.open'),
              onClick: () => {
                if (viewMode !== 'viewer') setViewMode('viewer');
                selectIndex(targetIdx);
              },
            }
          : undefined,
      );
    }
  } catch {
    // Ignore transient read errors while external app is writing files
  }
}

async function trashItem(item: MediaItem): Promise<void> {
  const removeIdx = items.findIndex((i) => i.path === item.path);
  if (removeIdx < 0) return;

  markWatchSuppressed(item.path);
  viewer.releaseMedia();
  try {
    await infoPanel.trashDirect(item.path);
  } catch (err) {
    showToast(err instanceof Error ? err.message : String(err));
    if (viewMode === 'viewer') {
      selectIndex(currentIndex);
    }
    return;
  }

  undoTrashStack.push([item.path]);
  if (undoTrashStack.length > MAX_UNDO_STACK) {
    undoTrashStack.shift();
  }

  items.splice(removeIdx, 1);
  selectedPaths.delete(item.path);
  syncSelectionUi();
  showToast(t('toast.trashed', { name: item.name }), {
    label: t('toast.undo'),
    onClick: () => void undoLastTrash(),
  });

  if (items.length === 0) {
    grid.setData([], null, currentSort);
    filmstrip.setItems([], -1);
    selectIndex(-1);
    return;
  }

  const nextIdx = Math.min(removeIdx, items.length - 1);
  filmstrip.setItems(items, nextIdx);
  grid.setData(items, items[nextIdx].path, currentSort);
  selectIndex(nextIdx);
}

async function trashSelectedItems(): Promise<void> {
  const paths = items.filter((it) => selectedPaths.has(it.path)).map((it) => it.path);
  if (paths.length === 0) {
    clearSelection();
    return;
  }
  const active = currentIndex >= 0 ? items[currentIndex] : null;
  if (active && selectedPaths.has(active.path)) {
    viewer.releaseMedia();
  }
  paths.forEach((p) => markWatchSuppressed(p));
  let trashed: string[];
  try {
    trashed = await trashFiles(paths);
  } catch (err) {
    showToast(err instanceof Error ? err.message : String(err));
    if (viewMode === 'viewer' && active) selectIndex(currentIndex, false);
    return;
  }

  undoTrashStack.push(trashed);
  if (undoTrashStack.length > MAX_UNDO_STACK) {
    undoTrashStack.shift();
  }

  const trashedKeys = new Set(trashed.map((p) => normPathKey(p)));
  items = items.filter((it) => !trashedKeys.has(normPathKey(it.path)));
  selectedPaths.clear();
  syncSelectionUi();
  showToast(t('toast.batchTrashed', { count: trashed.length }), {
    label: t('toast.undo'),
    onClick: () => void undoLastTrash(),
  });

  if (items.length === 0) {
    grid.setData([], null, currentSort);
    filmstrip.setItems([], -1);
    selectIndex(-1, false);
    return;
  }
  const nextIdx = Math.max(0, Math.min(currentIndex, items.length - 1));
  filmstrip.setItems(items, nextIdx);
  grid.setData(items, items[nextIdx].path, currentSort);
  selectIndex(nextIdx, false);
}

async function transferSelectedItems(mode: 'move' | 'copy'): Promise<void> {
  const paths = items.filter((it) => selectedPaths.has(it.path)).map((it) => it.path);
  if (paths.length === 0) return;
  const destDir = await pickDestinationFolder(mode);
  if (!destDir) return;

  const active = currentIndex >= 0 ? items[currentIndex] : null;
  if (mode === 'move') {
    paths.forEach((p) => markWatchSuppressed(p));
    if (active && selectedPaths.has(active.path)) {
      viewer.releaseMedia();
    }
  }

  try {
    const created = await transferFiles(paths, destDir, mode);
    if (mode === 'move' && created.length === 0) {
      showToast(t('toast.nothingMoved'));
      return;
    }
    created.forEach((p) => markWatchSuppressed(p));
    const sameFolder = currentFolder != null && normPathKey(destDir) === normPathKey(currentFolder);
    selectedPaths.clear();
    syncSelectionUi();
    showToast(t(mode === 'move' ? 'toast.moved' : 'toast.copied', { count: created.length }));
    if (currentFolder && (mode === 'move' || sameFolder)) {
      const keepTarget =
        mode === 'move'
          ? (items.find((it) => !paths.includes(it.path))?.path ?? currentFolder)
          : (active?.path ?? currentFolder);
      await loadTarget(keepTarget, false);
    }
  } catch (err) {
    showToast(err instanceof Error ? err.message : String(err));
  }
}

async function undoLastTrash(): Promise<void> {
  const batch = undoTrashStack.pop();
  if (!batch || batch.length === 0) {
    showToast(t('toast.nothingToUndo'));
    return;
  }

  batch.forEach((p) => markWatchSuppressed(p));
  try {
    const restored = await restoreFromTrash(batch);
    restored.forEach((p) => markWatchSuppressed(p));
    if (restored[0]) {
      await loadTarget(restored[0], viewMode === 'viewer');
      showToast(
        restored.length > 1
          ? t('toast.batchRestored', { count: restored.length })
          : t('toast.restored', { name: folderBaseName(restored[0]) }),
      );
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    showToast(t('toast.restoreFailed', { err: msg }));
  }
}

let renameTargetItem: MediaItem | null = null;

function openRenameModal(item: MediaItem): void {
  renameTargetItem = item;
  renameModalEl.classList.remove('is-hidden');
  renameInputEl.value = item.name;
  renameInputEl.focus();
  const dot = item.name.lastIndexOf('.');
  renameInputEl.setSelectionRange(0, dot > 0 ? dot : item.name.length);
  resetIdleTimer();
}

function closeRenameModal(): void {
  renameTargetItem = null;
  renameModalEl.classList.add('is-hidden');
  resetIdleTimer();
}

async function copyFilePath(item: MediaItem): Promise<void> {
  try {
    await navigator.clipboard.writeText(item.path);
    showToast(t('toast.pathCopied'));
  } catch {
    showToast(t('toast.pathCopyFailed'));
  }
}

function buildContextMenu(item: MediaItem, idx: number): MenuEntry[] {
  const isPicked = selectedPaths.has(item.path);
  const selectedPhotos = items.filter((it) => selectedPaths.has(it.path) && it.kind === 'image');
  let compareEntry: MenuEntry[] = [];
  if (item.kind === 'image') {
    if (selectedPhotos.length === 1 && normPathKey(selectedPhotos[0].path) !== normPathKey(item.path)) {
      const pair: [MediaItem, MediaItem] = [selectedPhotos[0], item];
      compareEntry = [
        {
          kind: 'item',
          id: 'ctx-compare',
          label: t('compare.ctxWithSelected'),
          icon: ICONS.compareSide,
          shortcut: 'K',
          onSelect: () => openCompare(pair),
        },
      ];
    } else {
      const nextPhoto = findNextPhotoFrom(idx);
      if (nextPhoto) {
        const pair: [MediaItem, MediaItem] = [item, nextPhoto];
        compareEntry = [
          {
            kind: 'item',
            id: 'ctx-compare',
            label: t('compare.ctxWithNext'),
            icon: ICONS.compareSide,
            shortcut: 'K',
            onSelect: () => openCompare(pair),
          },
        ];
      }
    }
  }

  return [
    {
      kind: 'item',
      id: 'ctx-pick',
      label: t('select.pickToggle'),
      icon: isPicked ? ICONS.check : ICONS.maximize,
      shortcut: 'P',
      onSelect: () => togglePickPath(item.path, true),
    },
    ...compareEntry,
    { kind: 'sep' },
    {
      kind: 'item',
      id: 'ctx-edit',
      label: item.kind === 'video' ? t('ctx.editVideo') : t('ctx.editPhoto'),
      icon: item.kind === 'video' ? ICONS.trim : ICONS.crop,
      shortcut: 'C',
      onSelect: () => {
        if (currentIndex !== idx) selectIndex(idx);
        openEditMode();
      },
    },
    {
      kind: 'item',
      id: 'ctx-save-as',
      label: t('ctx.saveAs'),
      icon: ICONS.save,
      shortcut: 'Ctrl+Shift+S',
      onSelect: () => {
        if (currentIndex !== idx) selectIndex(idx);
        void viewer.saveAsCurrent();
      },
    },
    {
      kind: 'item',
      id: 'ctx-copy',
      label: item.kind === 'video' ? t('ctx.copyFrame') : t('ctx.copyPhoto'),
      icon: ICONS.copy,
      shortcut: 'Ctrl+C',
      onSelect: () => {
        if (currentIndex !== idx) selectIndex(idx);
        void viewer.copyCurrentFrame();
      },
    },
    { kind: 'sep' },
    {
      kind: 'item',
      id: 'ctx-rename',
      label: t('ctx.rename'),
      icon: ICONS.rename,
      shortcut: 'F2',
      onSelect: () => openRenameModal(item),
    },
    {
      kind: 'item',
      id: 'ctx-copy-path',
      label: t('ctx.copyPath'),
      icon: ICONS.link,
      shortcut: 'Ctrl+Shift+C',
      onSelect: () => void copyFilePath(item),
    },
    {
      kind: 'item',
      id: 'ctx-explorer',
      label: t('ctx.reveal'),
      icon: ICONS.folder,
      onSelect: () => void revealInExplorer(item.path),
    },
    {
      kind: 'item',
      id: 'ctx-external',
      label: t('ctx.openExternal'),
      icon: ICONS.external,
      onSelect: () => void openExternal(item.path),
    },
    { kind: 'sep' },
    {
      kind: 'item',
      id: 'ctx-trash',
      label: t('ctx.trash'),
      icon: ICONS.trash,
      shortcut: 'Del',
      danger: true,
      onSelect: () => void trashItem(item),
    },
  ];
}

function buildMoreMenu(): MenuEntry[] {
  const active = currentIndex >= 0 ? items[currentIndex] : null;
  const recentEntries: MenuEntry[] =
    recentFolders.length > 0
      ? [
          { kind: 'sep' },
          ...recentFolders.slice(0, MAX_RECENT_FOLDERS).map((dir, i) => ({
            kind: 'item' as const,
            id: `more-recent-${i}`,
            label: folderBaseName(dir),
            title: dir,
            icon: ICONS.folder,
            shortcut: i === 0 ? t('more.recentFolders') : undefined,
            onSelect: () => void loadTarget(dir, true),
          })),
        ]
      : [];

  const entries: MenuEntry[] = [
    {
      kind: 'item',
      id: 'more-open-file',
      label: t('more.openFile'),
      icon: ICONS.file,
      shortcut: 'Ctrl+O',
      onSelect: () => void openFileDialog(),
    },
    {
      kind: 'item',
      id: 'more-open-folder',
      label: t('more.openFolder'),
      icon: ICONS.folder,
      shortcut: 'Ctrl+Shift+O',
      onSelect: () => void openFolderDialog(),
    },
    ...recentEntries,
    {
      kind: 'item',
      id: 'more-refresh',
      label: t('more.refresh'),
      icon: ICONS.refresh,
      shortcut: 'F5',
      disabled: !currentFolder,
      onSelect: () => {
        if (currentFolder) void loadTarget(active?.path ?? currentFolder, false);
      },
    },
    { kind: 'sep' },
    {
      kind: 'item',
      id: 'more-slideshow',
      label: slideshowActive ? t('more.stopSlideshow') : t('more.slideshow'),
      icon: slideshowActive ? ICONS.pause : ICONS.play,
      shortcut: 'S',
      disabled: items.length <= 1,
      onSelect: toggleSlideshow,
    },
    {
      kind: 'item',
      id: 'more-rename',
      label: t('ctx.rename'),
      icon: ICONS.rename,
      shortcut: 'F2',
      disabled: !active,
      onSelect: () => {
        if (active) openRenameModal(active);
      },
    },
    {
      kind: 'item',
      id: 'more-explorer',
      label: t('ctx.reveal'),
      icon: ICONS.folder,
      disabled: !active,
      onSelect: () => {
        if (active) void revealInExplorer(active.path);
      },
    },
    {
      kind: 'item',
      id: 'more-external',
      label: t('more.openExternal'),
      icon: ICONS.external,
      disabled: !active,
      onSelect: () => {
        if (active) void openExternal(active.path);
      },
    },
    { kind: 'sep' },
    {
      kind: 'item',
      id: 'more-wheel-volume',
      label: t('more.wheelVol'),
      icon: viewer.isWheelVolumeEnabled() ? ICONS.check : ICONS.volumeMute,
      shortcut: viewer.isWheelVolumeEnabled() ? t('more.on') : t('more.off'),
      onSelect: () => {
        const next = !viewer.isWheelVolumeEnabled();
        viewer.setWheelVolumeEnabled(next);
        syncDefaultAppUi();
        showToast(next ? t('toast.wheelVolOn') : t('toast.wheelVolOff'));
      },
    },
    ...(defaultAppStatus.supported
      ? ([
          {
            kind: 'item',
            id: 'more-default-app',
            label: !defaultAppStatus.registered
              ? t('more.defaultAppMake')
              : defaultAppStatus.pathMatches
                ? t('more.defaultAppOpen')
                : t('more.defaultAppUpdate'),
            icon:
              defaultAppStatus.registered && defaultAppStatus.pathMatches
                ? ICONS.check
                : ICONS.sliders,
            shortcut: defaultAppStatus.registered
              ? defaultAppStatus.pathMatches
                ? t('more.defaultAppTagOk')
                : t('more.defaultAppTagWarn')
              : undefined,
            onSelect: () => void handleRegisterDefaultApp(),
          },
          ...(defaultAppStatus.registered
            ? [
                {
                  kind: 'item' as const,
                  id: 'more-unregister-default',
                  label: t('more.unregisterDefault'),
                  icon: ICONS.undo,
                  onSelect: () => void handleUnregisterDefaultApp(),
                },
              ]
            : []),
        ] satisfies MenuEntry[])
      : []),
    {
      kind: 'item',
      id: 'more-settings',
      label: t('more.settings'),
      icon: ICONS.settings,
      shortcut: 'Ctrl+,',
      onSelect: () => toggleSettings(true),
    },
    {
      kind: 'item',
      id: 'more-shortcuts',
      label: t('more.shortcuts'),
      icon: ICONS.shortcuts,
      shortcut: '?',
      onSelect: () => toggleShortcuts(true),
    },
  ];
  return entries;
}

async function openFolderDialog(): Promise<void> {
  const picked = await pickFolder();
  if (picked) await loadTarget(picked, true);
}

async function openFileDialog(): Promise<void> {
  const picked = await pickMediaFile();
  if (picked) await loadTarget(picked, true);
}

function toggleFilmstrip(): void {
  showFilmstrip = !showFilmstrip;
  filmstripEl.classList.toggle('is-hidden', !showFilmstrip);
  stripToggleBtn.classList.toggle('is-active', showFilmstrip);
  appShellEl.classList.toggle('has-filmstrip', showFilmstrip);
  if (showFilmstrip && currentIndex >= 0) {
    filmstrip.setActive(currentIndex);
  }
}

function toggleInfo(): void {
  const next = !infoPanel.getOpen();
  infoPanel.setOpen(next);
  infoToggleBtn.classList.toggle('is-active', next);
  resetIdleTimer();
}

function toggleShortcuts(force?: boolean): void {
  const show = force ?? shortcutsModalEl.classList.contains('is-hidden');
  shortcutsModalEl.classList.toggle('is-hidden', !show);
  resetIdleTimer();
}

function applyAllLanguage(): void {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n as Parameters<typeof t>[0] | undefined;
    if (key) el.textContent = t(key);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => {
    const key = el.dataset.i18nTitle as Parameters<typeof t>[0] | undefined;
    if (key) el.setAttribute('title', t(key));
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach((el) => {
    const key = el.dataset.i18nAria as Parameters<typeof t>[0] | undefined;
    if (key) el.setAttribute('aria-label', t(key));
  });
  syncLangUi();
  syncDefaultAppUi();
  syncFfmpegUi();
  syncSelectionUi();
  viewer.applyLanguage();
  grid.applyLanguage();
  infoPanel.applyLanguage();
  compare.applyLanguage();
  updatePanel.applyLanguage();
}

function toggleSettings(force?: boolean): void {
  const show = force ?? settingsModalEl.classList.contains('is-hidden');
  settingsModalEl.classList.toggle('is-hidden', !show);
  settingsToggleBtn.classList.toggle('is-active', show);
  if (show) {
    syncLangUi();
    syncDefaultAppUi();
    syncFfmpegUi();
    void refreshSettingsState();
  }
  resetIdleTimer();
}

async function toggleFullscreen(): Promise<void> {
  const fs = await appWindow.isFullscreen();
  await appWindow.setFullscreen(!fs);
}

function bindEvents(): void {
  setFileHeaderVisible(false);

  document.querySelector('#win-min')?.addEventListener('click', () => void appWindow.minimize());
  document.querySelector('#win-max')?.addEventListener('click', () => void appWindow.toggleMaximize());
  document.querySelector('#win-close')?.addEventListener('click', () => void appWindow.close());
  document.querySelector('#titlebar')?.addEventListener('dblclick', (e) => {
    if ((e.target as HTMLElement).closest('button')) return;
    void appWindow.toggleMaximize();
  });

  document.querySelector('#empty-open-folder')?.addEventListener('click', () => void openFolderDialog());
  document.querySelector('#empty-open-file')?.addEventListener('click', () => void openFileDialog());
  emptyDefaultAppBtn.addEventListener('click', () => void handleRegisterDefaultApp());

  gridToggleBtn.addEventListener('click', () => {
    if (items.length === 0) return;
    setViewMode(viewMode === 'grid' ? 'viewer' : 'grid');
  });
  topSelectionPillEl.addEventListener('click', () => {
    const selectedItems = items.filter((it) => selectedPaths.has(it.path));
    if (
      selectedItems.length === 2 &&
      selectedItems[0].kind === 'image' &&
      selectedItems[1].kind === 'image'
    ) {
      openCompare([selectedItems[0], selectedItems[1]]);
    } else if (items.length > 0) {
      setViewMode('grid');
    }
  });
  stripToggleBtn.addEventListener('click', toggleFilmstrip);
  editToggleBtn.addEventListener('click', openEditMode);
  saveAsBtn.addEventListener('click', () => void viewer.saveAsCurrent());
  document.querySelector('#photo-delete-btn')?.addEventListener('click', () => {
    if (currentIndex >= 0 && items[currentIndex]) void trashItem(items[currentIndex]);
  });
  document.querySelector('#vc-delete-btn')?.addEventListener('click', () => {
    if (currentIndex >= 0 && items[currentIndex]) void trashItem(items[currentIndex]);
  });
  document.querySelector('#stage-meta-badge')?.addEventListener('click', toggleInfo);
  infoToggleBtn.addEventListener('click', toggleInfo);
  settingsToggleBtn.addEventListener('click', () => toggleSettings());
  moreMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (floatingMenu.getOpen()) {
      floatingMenu.close();
    } else {
      floatingMenu.showBelow(moreMenuBtn, buildMoreMenu());
    }
  });

  document.querySelector('#shortcuts-close-btn')?.addEventListener('click', () => toggleShortcuts(false));
  shortcutsModalEl.addEventListener('click', (e) => {
    if (e.target === shortcutsModalEl) toggleShortcuts(false);
  });

  document.querySelector('#settings-close-btn')?.addEventListener('click', () => toggleSettings(false));
  settingsModalEl.addEventListener('click', (e) => {
    if (e.target === settingsModalEl) toggleSettings(false);
  });
  settingsDefaultRegisterBtn.addEventListener('click', () => void handleRegisterDefaultApp());
  settingsDefaultUnregisterBtn.addEventListener('click', () => void handleUnregisterDefaultApp());
  settingsWheelVolumeSwitch.addEventListener('click', () => {
    const next = !viewer.isWheelVolumeEnabled();
    viewer.setWheelVolumeEnabled(next);
    syncDefaultAppUi();
    showToast(next ? t('toast.wheelVolOn') : t('toast.wheelVolOff'));
  });
  settingsLangBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const pref = (btn.dataset.langPref as LangPref | undefined) ?? 'auto';
      setLangPref(pref);
    });
  });
  settingsFfmpegBtnEl.addEventListener('click', async () => {
    if (isWindowsApp()) {
      void openReleasePage();
      return;
    }
    const cmd = settingsFfmpegCmdEl.textContent?.trim();
    if (!cmd) return;
    try {
      await navigator.clipboard.writeText(cmd);
      showToast(t('toast.cmdCopied'));
    } catch {
      showToast(t('toast.cmdCopyFailed'));
    }
  });
  document.querySelector('#settings-shortcuts-btn')?.addEventListener('click', () => {
    toggleSettings(false);
    toggleShortcuts(true);
  });

  document.querySelector('#rename-close-btn')?.addEventListener('click', closeRenameModal);
  document.querySelector('#rename-cancel-btn')?.addEventListener('click', closeRenameModal);
  renameModalEl.addEventListener('click', (e) => {
    if (e.target === renameModalEl) closeRenameModal();
  });
  document.querySelector('#rename-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!renameTargetItem) return;
    const nextName = renameInputEl.value.trim();
    if (!nextName || nextName === renameTargetItem.name) {
      closeRenameModal();
      return;
    }
    const targetPath = renameTargetItem.path;
    markWatchSuppressed(targetPath);
    viewer.releaseMedia();
    try {
      const updatedPath = await renameFile(targetPath, nextName);
      markWatchSuppressed(updatedPath);
      closeRenameModal();
      await loadTarget(updatedPath, viewMode === 'viewer');
      showToast(t('toast.renamed'));
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err));
    }
  });

  pinToggleBtn.addEventListener('click', async () => {
    isPinned = !isPinned;
    await appWindow.setAlwaysOnTop(isPinned);
    pinToggleBtn.classList.toggle('is-active', isPinned);
    showToast(isPinned ? t('toast.pinned') : t('toast.unpinned'));
  });
  document
    .querySelector('#btn-fullscreen-toggle')
    ?.addEventListener('click', () => void toggleFullscreen());

  prevBtn.addEventListener('click', () => selectIndex(currentIndex - 1));
  nextBtn.addEventListener('click', () => selectIndex(currentIndex + 1));

  document.querySelector('#viewer-stage')?.addEventListener('contextmenu', (e) => {
    if (currentIndex < 0 || !items[currentIndex] || editor.isOpen()) return;
    e.preventDefault();
    const me = e as MouseEvent;
    floatingMenu.showAt(me.clientX, me.clientY, buildContextMenu(items[currentIndex], currentIndex));
  });

  document.querySelector('#ep-abort-btn')?.addEventListener('click', () => {
    void cancelExport();
  });
  window.addEventListener('mercek-export-ended', () => {
    window.clearTimeout(exportPillHideTimer);
    exportPillEl.classList.add('is-hidden');
  });

  appShellEl.addEventListener('pointermove', resetIdleTimer);
  appShellEl.addEventListener('pointerdown', resetIdleTimer);

  window.addEventListener('pagehide', () => viewer.rememberPosition());
  window.addEventListener('blur', () => {
    viewer.setLoupeActive(false);
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === 'z' || e.key === 'Z') {
      viewer.setLoupeActive(false);
    }
  });

  const isTextEntryTarget = (el: EventTarget | null): boolean => {
    if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return true;
    if (el instanceof HTMLInputElement) {
      return !['range', 'checkbox', 'radio', 'button'].includes(el.type);
    }
    return el instanceof HTMLElement && el.isContentEditable;
  };

  document.addEventListener('copy', (e) => {
    if (isTextEntryTarget(e.target)) return;
    if (window.getSelection()?.toString()) return;
    if (viewMode === 'viewer' && viewer.hasActiveMedia()) {
      e.preventDefault();
      void viewer.copyCurrentFrame();
    }
  });

  window.addEventListener(
    'keydown',
    (e) => {
      if (isTextEntryTarget(e.target)) {
        if (e.key === 'Escape') {
          (e.target as HTMLElement).blur();
          if (!renameModalEl.classList.contains('is-hidden')) {
            closeRenameModal();
          }
        }
        return;
      }

    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.code === 'KeyZ') {
      if (!editor.isOpen() && renameModalEl.classList.contains('is-hidden')) {
        e.preventDefault();
        void undoLastTrash();
      }
      return;
    }
    if (e.ctrlKey && !e.shiftKey && !e.altKey && (e.code === 'Comma' || e.key === ',')) {
      e.preventDefault();
      toggleSettings();
      return;
    }
    if (e.ctrlKey && e.shiftKey && e.code === 'KeyO') {
      e.preventDefault();
      void openFolderDialog();
      return;
    }
    if (e.ctrlKey && e.code === 'KeyO') {
      e.preventDefault();
      void openFileDialog();
      return;
    }
    if (e.ctrlKey && e.shiftKey && e.code === 'KeyS') {
      e.preventDefault();
      if (currentIndex >= 0 && !editor.isOpen()) {
        void viewer.saveAsCurrent();
      }
      return;
    }
    if (e.ctrlKey && e.shiftKey && e.code === 'KeyC') {
      e.preventDefault();
      if (currentIndex >= 0 && items[currentIndex]) {
        void copyFilePath(items[currentIndex]);
      }
      return;
    }
    if (
      (e.ctrlKey || e.metaKey) &&
      !e.shiftKey &&
      !e.altKey &&
      (e.code === 'KeyC' || e.key.toLowerCase() === 'c')
    ) {
      if (window.getSelection()?.toString()) return;
      if (viewMode === 'viewer' && viewer.hasActiveMedia()) {
        e.preventDefault();
        e.stopPropagation();
        void viewer.copyCurrentFrame();
      }
      return;
    }
    if (e.ctrlKey && e.code === 'KeyF') {
      if (items.length > 0) {
        e.preventDefault();
        if (viewMode !== 'grid') setViewMode('grid');
        grid.focusSearch();
      }
      return;
    }
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.code === 'KeyA') {
      if (viewMode === 'grid' && items.length > 0 && !compare.isOpen() && !editor.isOpen()) {
        e.preventDefault();
        selectAllVisibleInGrid();
      }
      return;
    }
    if (!e.ctrlKey && e.shiftKey && e.code === 'KeyS') {
      if (viewMode === 'viewer' && viewer.hasActiveMedia()) {
        e.preventDefault();
        void viewer.saveCurrentFrame();
      }
      return;
    }
    if (!e.ctrlKey && e.shiftKey && e.code === 'KeyR') {
      viewer.rotateLeft90();
      return;
    }

    if (compare.isOpen()) {
      if (e.key === 'Escape') {
        if (floatingMenu.getOpen()) {
          floatingMenu.close();
        } else if (!settingsModalEl.classList.contains('is-hidden')) {
          toggleSettings(false);
        } else if (!shortcutsModalEl.classList.contains('is-hidden')) {
          toggleShortcuts(false);
        } else {
          compare.close();
        }
        return;
      }
      if (
        !settingsModalEl.classList.contains('is-hidden') ||
        !shortcutsModalEl.classList.contains('is-hidden')
      ) {
        return;
      }
      switch (e.key) {
        case 'Tab':
        case ' ':
          e.preventDefault();
          compare.toggleMode();
          return;
        case 'x':
        case 'X':
          compare.swap();
          return;
        case 'f':
        case 'F':
        case '0':
          compare.fitToWindow();
          return;
        case '1':
          compare.actualSize();
          return;
        case 'ArrowLeft':
          e.preventDefault();
          compare.nudgeSplit(-3);
          return;
        case 'ArrowRight':
          e.preventDefault();
          compare.nudgeSplit(3);
          return;
      }
      return;
    }

    if (editor.isOpen()) {
      switch (e.key) {
        case 'Escape':
          editor.close();
          return;
        case 'i':
        case 'I':
          editor.setTrimInFromPlayhead();
          return;
        case 'o':
        case 'O':
          editor.setTrimOutFromPlayhead();
          return;
        case ' ':
          if (viewer.isVideoActive()) {
            e.preventDefault();
            viewer.togglePlayPause();
          }
          return;
      }
      return;
    }

    switch (e.key) {
      case 'c':
      case 'C':
        openEditMode();
        break;
      case 'p':
      case 'P':
        if (viewMode === 'viewer' && currentIndex >= 0 && items[currentIndex]) {
          togglePickPath(items[currentIndex].path, true);
        }
        break;
      case 'k':
      case 'K':
        openCompare();
        break;
      case 's':
      case 'S':
        toggleSlideshow();
        break;
      case 'h':
      case 'H':
        viewer.flipHorizontal();
        break;
      case 'v':
      case 'V':
        viewer.flipVertical();
        break;
      case 'z':
      case 'Z':
        if (viewMode === 'viewer' && !e.repeat && viewer.hasActiveMedia()) {
          viewer.setLoupeActive(true);
        }
        break;
      case ',':
        viewer.stepFrame(-1);
        break;
      case '.':
        viewer.stepFrame(1);
        break;
      case '?':
      case 'F1':
        e.preventDefault();
        toggleShortcuts();
        break;
      case 'F2':
        if (currentIndex >= 0 && items[currentIndex]) {
          e.preventDefault();
          openRenameModal(items[currentIndex]);
        }
        break;
      case 'F5':
        e.preventDefault();
        if (currentFolder) {
          void loadTarget(items[currentIndex]?.path ?? currentFolder, false);
          showToast(t('toast.folderRefreshed'));
        }
        break;
      case 'Home':
        if (viewMode === 'viewer' && items.length > 0) {
          e.preventDefault();
          selectIndex(0);
        }
        break;
      case 'End':
        if (viewMode === 'viewer' && items.length > 0) {
          e.preventDefault();
          selectIndex(items.length - 1);
        }
        break;
      case 'ArrowLeft':
        if (e.shiftKey && viewer.isVideoActive()) {
          e.preventDefault();
          viewer.seekBy(-5);
        } else if (viewMode === 'viewer' && items.length > 1) {
          e.preventDefault();
          selectIndex(currentIndex - 1);
        }
        break;
      case 'ArrowRight':
        if (e.shiftKey && viewer.isVideoActive()) {
          e.preventDefault();
          viewer.seekBy(5);
        } else if (viewMode === 'viewer' && items.length > 1) {
          e.preventDefault();
          selectIndex(currentIndex + 1);
        }
        break;
      case ' ':
        if (viewMode === 'viewer' && viewer.isVideoActive()) {
          e.preventDefault();
          viewer.togglePlayPause();
        }
        break;
      case 'j':
      case 'J':
        viewer.seekBy(-5);
        break;
      case 'l':
      case 'L':
        viewer.seekBy(5);
        break;
      case 'm':
      case 'M':
        viewer.toggleMute();
        break;
      case 'o':
      case 'O':
        viewer.toggleLoop();
        break;
      case 'r':
      case 'R':
        viewer.rotate90();
        break;
      case 'f':
      case 'F':
      case '0':
        viewer.fitToWindow();
        break;
      case '1':
        viewer.actualSize();
        break;
      case 'g':
      case 'G':
        if (items.length > 0) setViewMode(viewMode === 'grid' ? 'viewer' : 'grid');
        break;
      case 't':
      case 'T':
        toggleFilmstrip();
        break;
      case 'i':
      case 'I':
        toggleInfo();
        break;
      case 'F11':
        e.preventDefault();
        void toggleFullscreen();
        break;
      case 'Delete':
        if (viewMode === 'grid' && selectedPaths.size > 0) {
          e.preventDefault();
          void trashSelectedItems();
        } else if (currentIndex >= 0 && items[currentIndex]) {
          e.preventDefault();
          void trashItem(items[currentIndex]);
        }
        break;
      case 'Escape':
        if (floatingMenu.getOpen()) {
          floatingMenu.close();
        } else if (!renameModalEl.classList.contains('is-hidden')) {
          closeRenameModal();
        } else if (!settingsModalEl.classList.contains('is-hidden')) {
          toggleSettings(false);
        } else if (!shortcutsModalEl.classList.contains('is-hidden')) {
          toggleShortcuts(false);
        } else if (infoPanel.getOpen()) {
          toggleInfo();
        } else if (viewMode === 'grid' && selectedPaths.size > 0) {
          clearSelection();
        } else if (viewMode === 'grid') {
          setViewMode('viewer');
        } else {
          void appWindow.isFullscreen().then((fs) => {
            if (fs) void appWindow.setFullscreen(false);
          });
        }
        break;
    }
  },
  { capture: true },
  );

  void appWindow.onDragDropEvent((event) => {
    const payload = event.payload;
    if (payload.type === 'enter' || payload.type === 'over') {
      dropOverlayEl.classList.add('is-visible');
    } else if (payload.type === 'leave') {
      dropOverlayEl.classList.remove('is-visible');
    } else if (payload.type === 'drop') {
      dropOverlayEl.classList.remove('is-visible');
      const firstPath = payload.paths?.[0];
      if (firstPath) {
        void loadTarget(firstPath, true);
      }
    }
  });
}

async function bootstrap(): Promise<void> {
  await initProtocolOrigin();
  bindEvents();
  onLangChange(() => applyAllLanguage());
  syncLangUi();
  void getVersion()
    .then((v) => {
      const el = document.getElementById('settings-version');
      if (el && v) el.textContent = `Mercek v${v}`;
    })
    .catch(() => {});
  try {
    defaultAppStatus = await getDefaultAppStatus();
  } catch {
    defaultAppStatus = { supported: false, registered: false, pathMatches: false };
  }
  syncDefaultAppUi();
  await refreshRecentFolders();
  await listen<string>('mercek://open-path', (event) => {
    if (event.payload) {
      void loadTarget(event.payload, true);
    }
  });
  await listen<FolderChangedEvent>('mercek://folder-changed', (event) => {
    if (event.payload) {
      void handleFolderChanged(event.payload);
    }
  });
  await listen<SimilarProgress>('mercek://similar-progress', (event) => {
    grid.showSimilarProgress(event.payload.done, event.payload.total);
  });
  await listen<ExportProgress>('mercek://export-progress', (event) => {
    const p = event.payload;
    if (editor.isOpen()) {
      editor.updateProgress(p);
      exportPillEl.classList.add('is-hidden');
      return;
    }
    window.clearTimeout(exportPillHideTimer);
    exportPillEl.classList.remove('is-hidden');
    const pct = Math.max(0, Math.min(100, Math.round(p.percent)));
    epLabelEl.textContent = `${exportLabel(p.label)}… ${formatDuration(p.currentSecs)} / ${formatDuration(p.totalSecs)}`;
    epPctEl.textContent = percent(pct);
    epFillEl.style.width = `${p.percent.toFixed(1)}%`;
    if (p.percent >= 99.9) {
      exportPillHideTimer = window.setTimeout(() => {
        exportPillEl.classList.add('is-hidden');
      }, 600);
    }
  });
  const initial = await getInitialTarget();
  if (initial) {
    await loadTarget(initial, true);
  }
  await updatePanel.start();
}

void bootstrap();
