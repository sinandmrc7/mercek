import './styles.css';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import {
  cancelExport,
  checkFfmpegAvailable,
  getDefaultAppStatus,
  getInitialTarget,
  initProtocolOrigin,
  openExternal,
  openPath,
  pickFolder,
  pickMediaFile,
  registerDefaultApp,
  renameFile,
  revealInExplorer,
  unregisterDefaultApp,
  type DefaultAppStatus,
} from './api';
import { FloatingMenu, type MenuEntry } from './contextMenu';
import { MediaEditor } from './editorOverlay';
import { Filmstrip } from './filmstrip';
import { GridView } from './grid';
import { ICONS } from './icons';
import { formatDuration, InfoPanel } from './infoPanel';
import type { ExportProgress, MediaItem, SortMode, ViewMode } from './types';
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
      </div>

      <div class="topbar-spacer" data-tauri-drag-region></div>

      <nav class="toolbar-segment glass-surface" aria-label="Ana araçlar">
        <button type="button" class="ui-btn" id="btn-grid-toggle" title="Klasör ızgarası (G)">${ICONS.grid}</button>
        <button type="button" class="ui-btn" id="btn-strip-toggle" title="Alt şerit (T)">${ICONS.filmstrip}</button>
        <span class="hairline-div"></span>
        <button type="button" class="ui-btn" id="btn-edit-toggle" title="Kırp / Kes (C)">${ICONS.crop}</button>
        <button type="button" class="ui-btn" id="btn-save-as" title="Farklı Kaydet (Ctrl+Shift+S)">${ICONS.save}</button>
        <span class="hairline-div"></span>
        <button type="button" class="ui-btn" id="btn-info-toggle" title="Dosya bilgisi (I)">${ICONS.info}</button>
        <button type="button" class="ui-btn" id="btn-settings-toggle" title="Ayarlar (Ctrl+,)">${ICONS.settings}</button>
        <button type="button" class="ui-btn" id="btn-more-menu" title="Diğer seçenekler">${ICONS.more}</button>
      </nav>

      <div class="topbar-spacer" data-tauri-drag-region></div>

      <div class="topbar-right">
        <div class="topbar-util-cluster">
          <button type="button" class="ui-btn" id="btn-pin-toggle" title="Pencereyi üstte tut">${ICONS.pin}</button>
          <button type="button" class="ui-btn" id="btn-fullscreen-toggle" title="Tam ekran (F11)">${ICONS.fullscreen}</button>
        </div>
        <button type="button" class="win-btn" id="win-min" title="Küçült">${ICONS.minimize}</button>
        <button type="button" class="win-btn" id="win-max" title="Büyüt / Geri Al">${ICONS.maximize}</button>
        <button type="button" class="win-btn close" id="win-close" title="Kapat">${ICONS.close}</button>
      </div>
    </header>

    <main class="workspace">
      <section class="view-panel is-active" id="viewer-panel">
        <div class="viewer-stage" id="viewer-stage">
          <div class="media-canvas" id="media-canvas">
            <img class="stage-image" id="stage-image" alt="" style="display: none;" />
            <video class="stage-video" id="stage-video" playsinline style="display: none;"></video>
          </div>

          <button type="button" class="nav-arrow glass-surface prev is-hidden" id="btn-prev" title="Önceki (←)">${ICONS.chevronLeft}</button>
          <button type="button" class="nav-arrow glass-surface next is-hidden" id="btn-next" title="Sonraki (→)">${ICONS.chevronRight}</button>

          <div class="photo-controls glass-surface is-hidden" id="photo-controls">
            <button type="button" class="ui-btn" id="photo-zoom-out" title="Uzaklaştır">${ICONS.zoomOut}</button>
            <button type="button" class="ui-btn zoom-readout-btn" id="photo-fit-btn" title="Sığdır (F / 0)">%100</button>
            <button type="button" class="ui-btn" id="photo-zoom-in" title="Yakınlaştır">${ICONS.zoomIn}</button>
            <span class="hairline-div"></span>
            <button type="button" class="ui-btn" id="photo-rot-left-btn" title="Sola döndür (Shift+R)">${ICONS.rotateLeft}</button>
            <button type="button" class="ui-btn" id="photo-rotate-btn" title="Sağa döndür (R)">${ICONS.rotateRight}</button>
            <button type="button" class="ui-btn" id="photo-flip-h-btn" title="Yatay çevir (H)">${ICONS.flipH}</button>
            <span class="hairline-div"></span>
            <button type="button" class="ui-btn" id="photo-crop-btn" title="Kırp ve düzenle (C)">${ICONS.crop}</button>
            <button type="button" class="ui-btn" id="photo-loupe-btn" title="Mercek büyüteç (Z basılı tut)">${ICONS.loupe}</button>
            <button type="button" class="ui-btn" id="photo-copy-btn" title="Panoya kopyala (Ctrl+C)">${ICONS.copy}</button>
            <button type="button" class="ui-btn" id="photo-save-as-btn" title="Farklı Kaydet (Ctrl+Shift+S)">${ICONS.save}</button>
            <span class="hairline-div"></span>
            <button type="button" class="ui-btn danger" id="photo-delete-btn" title="Geri Dönüşüm Kutusu'na taşı (Delete)">${ICONS.trash}</button>
          </div>

          <div class="video-controls glass-surface is-hidden" id="video-controls">
            <div class="vc-scrubber-row">
              <span class="vc-time" id="vc-cur-time">0:00</span>
              <div class="vc-scrubber-track-wrap" id="vc-scrubber-wrap">
                <div class="scrubber-preview glass-surface" id="scrubber-preview">
                  <canvas id="scrubber-preview-canvas" width="176" height="99"></canvas>
                  <div class="scrubber-preview-time" id="scrubber-preview-time">0:00</div>
                </div>
                <input type="range" class="vizor-range" id="vc-seek" min="0" max="100" step="0.05" value="0" aria-label="Video konumu" />
              </div>
              <span class="vc-time end" id="vc-dur-time">0:00</span>
            </div>
            <div class="vc-bottom-row">
              <div class="vc-group">
                <button type="button" class="ui-btn" id="vc-play-btn" title="Oynat / Duraklat (Boşluk)">${ICONS.play}</button>
                <button type="button" class="ui-btn" id="vc-back-btn" title="5 sn geri (J / Shift+←)">${ICONS.skipBack}</button>
                <button type="button" class="ui-btn" id="vc-fwd-btn" title="5 sn ileri (L / Shift+→)">${ICONS.skipFwd}</button>
                <span class="hairline-div"></span>
                <button type="button" class="ui-btn" id="vc-frame-prev" title="Önceki kare (,)">${ICONS.framePrev}</button>
                <button type="button" class="ui-btn" id="vc-frame-next" title="Sonraki kare (.)">${ICONS.frameNext}</button>
              </div>
              <div class="vc-group">
                <div class="vc-volume-wrap">
                  <button type="button" class="ui-btn" id="vc-mute-btn" title="Sesi aç/kapat (M)">${ICONS.volumeHigh}</button>
                  <div class="vc-volume-slider-box">
                    <input type="range" class="vizor-range" id="vc-volume" min="0" max="1" step="0.02" value="0.85" aria-label="Ses düzeyi" />
                  </div>
                </div>
                <span class="hairline-div"></span>
                <button type="button" class="ui-btn" id="vc-trim-btn" title="Videoyu kes / kırp (C)">${ICONS.trim}</button>
                <button type="button" class="ui-btn" id="vc-copy-btn" title="Kareyi panoya kopyala (Ctrl+C)">${ICONS.copy}</button>
                <button type="button" class="ui-btn" id="vc-save-as-btn" title="Farklı Kaydet (Ctrl+Shift+S)">${ICONS.save}</button>
                <button type="button" class="ui-btn vc-speed-btn" id="vc-speed-btn" title="Oynatma hızı">1×</button>
                <button type="button" class="ui-btn" id="vc-loop-btn" title="Döngü (O)">${ICONS.loop}</button>
                <span class="hairline-div"></span>
                <button type="button" class="ui-btn danger" id="vc-delete-btn" title="Geri Dönüşüm Kutusu'na taşı (Delete)">${ICONS.trash}</button>
              </div>
            </div>
          </div>

          <button type="button" class="stage-meta-badge glass-surface is-hidden" id="stage-meta-badge" title="Dosya bilgisini aç (I)"></button>

          <div class="volume-hud glass-menu is-hidden" id="volume-hud" role="status" aria-live="polite">
            <span class="volume-hud-icon" id="volume-hud-icon">${ICONS.volumeHigh}</span>
            <div class="volume-hud-track"><div class="volume-hud-fill" id="volume-hud-fill"></div></div>
            <span class="volume-hud-pct" id="volume-hud-pct">%85</span>
          </div>

          <div class="video-fallback-card glass-surface is-hidden" id="video-fallback-card">
            <div style="font-weight: 600;">Bu video biçimi yerleşik oynatıcıda açılamadı</div>
            <div style="font-size: 12px; color: var(--text-muted);">
              Kodek desteği nedeniyle (ör. bazı .mkv / HEVC akışları) doğrudan oynatılamıyor.
            </div>
            <button type="button" class="action-btn primary" id="video-open-external-btn">${ICONS.external}<span>Varsayılan Oynatıcıda Aç</span></button>
          </div>
        </div>

        <div class="filmstrip glass-surface scroller is-hidden" id="filmstrip"></div>
      </section>

      <section class="view-panel" id="grid-panel">
        <div class="grid-panel-inner">
          <div class="grid-toolbar">
            <div class="grid-filters">
              <button type="button" class="filter-pill is-active" data-filter="all">Tümü</button>
              <button type="button" class="filter-pill" data-filter="image">Fotoğraf</button>
              <button type="button" class="filter-pill" data-filter="video">Video</button>
              <span style="margin-left: 8px; color: var(--text-dim); font-variant-numeric: tabular-nums;" id="grid-count"></span>
            </div>
            <div class="grid-right-tools">
              <div class="grid-search-wrap">
                <span class="grid-search-icon">${ICONS.loupe}</span>
                <input type="search" class="grid-search-input" id="grid-search-input" placeholder="Dosya ara… (Ctrl+F)" aria-label="Dosya ara" />
              </div>
              <div class="sort-menu-wrap">
                <button type="button" class="sort-trigger glass-surface" id="grid-sort-trigger" aria-expanded="false">
                  ${ICONS.sort}
                  <span id="grid-sort-label">Ada göre</span>
                  ${ICONS.chevronDown}
                </button>
                <div class="sort-popover glass-menu is-hidden" id="grid-sort-popover">
                  <button type="button" class="sort-option is-active" data-sort="name">Ada göre</button>
                  <button type="button" class="sort-option" data-sort="date_desc">En yeni</button>
                  <button type="button" class="sort-option" data-sort="date_asc">En eski</button>
                  <button type="button" class="sort-option" data-sort="size_desc">Boyuta göre</button>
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
          <h1 class="empty-title">Bir fotoğraf veya video bırak</h1>
          <p class="empty-sub">
            Açtığın klasördeki tüm fotoğraf ve videolar tek akışta sıraya girer.
          </p>
          <div class="empty-actions">
            <button type="button" class="action-btn primary" id="empty-open-folder">${ICONS.folder}<span>Klasör Aç</span></button>
            <button type="button" class="action-btn" id="empty-open-file">${ICONS.file}<span>Dosya Aç</span></button>
          </div>
          <button type="button" class="empty-default-hint is-hidden" id="empty-default-app-btn">
            ${ICONS.sliders}<span>Windows Varsayılan Uygulama olarak ayarla</span>
          </button>
        </div>
      </div>
    </main>

    <div class="loupe-lens" id="loupe-lens">
      <canvas id="loupe-canvas" width="220" height="220"></canvas>
      <div class="loupe-crosshair">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M10 3v5M10 12v5M3 10h5M12 10h5" stroke="rgba(255,255,255,0.85)" stroke-width="1"/>
        </svg>
      </div>
      <div class="loupe-badge" id="loupe-badge">3.0×</div>
    </div>

    <aside class="info-drawer glass-surface" id="info-drawer" aria-hidden="true"></aside>

    <div class="modal-backdrop is-hidden" id="shortcuts-modal">
      <div class="modal-card glass-menu">
        <div class="modal-head">
          <span class="info-title">Klavye Kısayolları</span>
          <button type="button" class="ui-btn" id="shortcuts-close-btn" title="Kapat (Esc)">${ICONS.close}</button>
        </div>
        <div class="shortcuts-grid">
          <div class="sc-row"><span>Önceki / sonraki</span><kbd>← / →</kbd></div>
          <div class="sc-row"><span>İlk / son dosya</span><kbd>Home / End</kbd></div>
          <div class="sc-row"><span>Kırp / Video Kes</span><kbd>C</kbd></div>
          <div class="sc-row"><span>Farklı Kaydet</span><kbd>Ctrl+Shift+S</kbd></div>
          <div class="sc-row"><span>Panoya kopyala</span><kbd>Ctrl+C</kbd></div>
          <div class="sc-row"><span>Mercek büyüteç (tut)</span><kbd>Z</kbd></div>
          <div class="sc-row"><span>Video oynat / duraklat</span><kbd>Boşluk</kbd></div>
          <div class="sc-row"><span>Video ses düzeyi</span><kbd>Tekerlek</kbd></div>
          <div class="sc-row"><span>5 sn geri / ileri</span><kbd>J / L</kbd></div>
          <div class="sc-row"><span>Kare-kare geri / ileri</span><kbd>, / .</kbd></div>
          <div class="sc-row"><span>Trim baş / son (düzenle)</span><kbd>I / O</kbd></div>
          <div class="sc-row"><span>Döndür (sağ / sol)</span><kbd>R / Shift+R</kbd></div>
          <div class="sc-row"><span>Çevir (yatay / dikey)</span><kbd>H / V</kbd></div>
          <div class="sc-row"><span>Yeniden adlandır</span><kbd>F2</kbd></div>
          <div class="sc-row"><span>Slayt gösterisi</span><kbd>S</kbd></div>
          <div class="sc-row"><span>Izgara / Şerit / Bilgi</span><kbd>G / T / I</kbd></div>
          <div class="sc-row"><span>Ayarlar</span><kbd>Ctrl+,</kbd></div>
          <div class="sc-row"><span>Yol kopyala / Yenile</span><kbd>Ctrl+Shift+C / F5</kbd></div>
        </div>
      </div>
    </div>

    <div class="modal-backdrop is-hidden" id="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-modal-title">
      <div class="modal-card settings-card glass-menu">
        <div class="modal-head">
          <span class="info-title" id="settings-modal-title">Ayarlar</span>
          <button type="button" class="ui-btn" id="settings-close-btn" title="Kapat (Esc)">${ICONS.close}</button>
        </div>

        <div class="settings-section" id="settings-default-app-section">
          <div class="settings-section-head">
            <span class="settings-section-title">Windows Varsayılan Uygulama</span>
            <span class="settings-status-pill" id="settings-default-badge">Kontrol ediliyor</span>
          </div>
          <p class="settings-hint">
            Fotoğraf ve videoları çift tıklayınca doğrudan Mercek ile açmak için uygulamayı Windows'a kaydedin.
          </p>
          <div class="settings-btn-row">
            <button type="button" class="action-btn primary" id="settings-default-register-btn">
              ${ICONS.sliders}<span>Varsayılan Uygulama Yap</span>
            </button>
            <button type="button" class="action-btn is-hidden" id="settings-default-unregister-btn">
              ${ICONS.undo}<span>Kaydı Kaldır</span>
            </button>
          </div>
        </div>

        <div class="settings-section">
          <div class="settings-section-title">Oynatma ve Kontroller</div>
          <div class="settings-row">
            <div class="settings-row-text">
              <div class="settings-row-label">Fare tekerleğiyle video sesi</div>
              <div class="settings-hint">Video oynatırken tekerlekle sesi ±%5 değiştir</div>
            </div>
            <button type="button" role="switch" class="settings-switch" id="settings-wheel-volume-switch" aria-checked="true" aria-label="Fare tekerleğiyle video sesi">
              <span class="settings-switch-thumb"></span>
            </button>
          </div>
        </div>

        <div class="settings-section">
          <div class="settings-section-head">
            <span class="settings-section-title">Video Düzenleme (FFmpeg)</span>
            <span class="settings-status-pill" id="settings-ffmpeg-badge">Kontrol ediliyor</span>
          </div>
          <p class="settings-hint">
            Video kırpma, kesme, kare küçük resimleri ve farklı biçime dışa aktarım için sistemde FFmpeg gereklidir.
          </p>
          <div class="settings-cmd-row is-hidden" id="settings-ffmpeg-install-row">
            <code class="settings-cmd-code" id="settings-ffmpeg-cmd">winget install Gyan.FFmpeg</code>
            <button type="button" class="aspect-pill" id="settings-ffmpeg-copy-btn">Komutu Kopyala</button>
          </div>
        </div>

        <div class="settings-footer">
          <span class="settings-version">Mercek v0.2.2</span>
          <button type="button" class="aspect-pill" id="settings-shortcuts-btn">Klavye Kısayolları (?)</button>
        </div>
      </div>
    </div>

    <div class="modal-backdrop is-hidden" id="rename-modal">
      <div class="modal-card compact glass-menu">
        <div class="modal-head">
          <span class="info-title">Yeniden Adlandır</span>
          <button type="button" class="ui-btn" id="rename-close-btn">${ICONS.close}</button>
        </div>
        <form id="rename-form">
          <input type="text" class="rename-input" id="rename-input" autocomplete="off" spellcheck="false" />
          <div style="display: flex; justify-content: flex-end; gap: 8px;">
            <button type="button" class="action-btn" id="rename-cancel-btn">İptal</button>
            <button type="submit" class="action-btn primary">Kaydet</button>
          </div>
        </form>
      </div>
    </div>

    <div class="drop-overlay" id="drop-overlay">Bırak ve Mercek'te aç</div>
    <div class="export-pill glass-menu is-hidden" id="export-progress-pill">
      <div class="export-progress-head">
        <span id="ep-label">Video kaydediliyor…</span>
        <div style="display: flex; align-items: center; gap: 8px;">
          <span id="ep-pct">%0</span>
          <button type="button" class="aspect-pill" id="ep-abort-btn">İptal</button>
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
let defaultAppStatus: DefaultAppStatus = { supported: false, registered: false, pathMatches: false };
let ffmpegAvailable: boolean | null = null;
const emptyDefaultAppBtn = document.querySelector('#empty-default-app-btn') as HTMLButtonElement;
const settingsDefaultSectionEl = document.querySelector('#settings-default-app-section') as HTMLElement;
const settingsDefaultBadgeEl = document.querySelector('#settings-default-badge') as HTMLElement;
const settingsDefaultRegisterBtn = document.querySelector('#settings-default-register-btn') as HTMLButtonElement;
const settingsDefaultUnregisterBtn = document.querySelector('#settings-default-unregister-btn') as HTMLButtonElement;
const settingsWheelVolumeSwitch = document.querySelector('#settings-wheel-volume-switch') as HTMLButtonElement;
const settingsFfmpegBadgeEl = document.querySelector('#settings-ffmpeg-badge') as HTMLElement;
const settingsFfmpegInstallRowEl = document.querySelector('#settings-ffmpeg-install-row') as HTMLElement;
const settingsFfmpegCmdEl = document.querySelector('#settings-ffmpeg-cmd') as HTMLElement;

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
        ? 'Varsayılan uygulama konumunu güncelle'
        : 'Windows Varsayılan Uygulama olarak ayarla';
  }

  settingsDefaultSectionEl.classList.toggle('is-hidden', !defaultAppStatus.supported);
  if (defaultAppStatus.supported) {
    settingsDefaultBadgeEl.classList.remove('is-ok', 'is-warn');
    if (defaultAppStatus.registered && defaultAppStatus.pathMatches) {
      settingsDefaultBadgeEl.textContent = 'Kayıtlı';
      settingsDefaultBadgeEl.classList.add('is-ok');
    } else if (defaultAppStatus.registered) {
      settingsDefaultBadgeEl.textContent = 'Konum değişti';
      settingsDefaultBadgeEl.classList.add('is-warn');
    } else {
      settingsDefaultBadgeEl.textContent = 'Kayıtlı değil';
    }

    const regLabel = settingsDefaultRegisterBtn.querySelector('span');
    if (regLabel) {
      if (!defaultAppStatus.registered) {
        regLabel.textContent = 'Varsayılan Uygulama Yap';
      } else if (!defaultAppStatus.pathMatches) {
        regLabel.textContent = 'Konumu Güncelle ve Aç';
      } else {
        regLabel.textContent = 'Varsayılan Uygulamaları Aç';
      }
    }
    settingsDefaultUnregisterBtn.classList.toggle('is-hidden', !defaultAppStatus.registered);
  }

  const wheelEnabled = viewer.isWheelVolumeEnabled();
  settingsWheelVolumeSwitch.setAttribute('aria-checked', wheelEnabled ? 'true' : 'false');
  settingsWheelVolumeSwitch.classList.toggle('is-checked', wheelEnabled);
}

function syncFfmpegUi(): void {
  settingsFfmpegBadgeEl.classList.remove('is-ok', 'is-warn');
  if (ffmpegAvailable === true) {
    settingsFfmpegBadgeEl.textContent = 'Kurulu';
    settingsFfmpegBadgeEl.classList.add('is-ok');
    settingsFfmpegInstallRowEl.classList.add('is-hidden');
  } else if (ffmpegAvailable === false) {
    settingsFfmpegBadgeEl.textContent = 'Bulunamadı';
    settingsFfmpegBadgeEl.classList.add('is-warn');
    const isWindows = defaultAppStatus.supported || navigator.userAgent.includes('Windows');
    settingsFfmpegCmdEl.textContent = isWindows
      ? 'winget install Gyan.FFmpeg'
      : 'sudo apt install ffmpeg';
    settingsFfmpegInstallRowEl.classList.remove('is-hidden');
  } else {
    settingsFfmpegBadgeEl.textContent = 'Kontrol ediliyor';
    settingsFfmpegInstallRowEl.classList.add('is-hidden');
  }
}

async function refreshSettingsState(): Promise<void> {
  try {
    defaultAppStatus = await getDefaultAppStatus();
  } catch {
    // Mevcut durumu koru.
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
    showToast('Windows Varsayılan Uygulamalar açıldı — uzantıları buradan seçebilirsiniz');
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
    showToast('Varsayılan uygulama kaydı kaldırıldı');
  } catch (err) {
    showToast(err instanceof Error ? err.message : String(err));
  }
}

function showToast(msg: string): void {
  toastEl.textContent = msg;
  toastEl.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove('is-visible');
  }, 2200);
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
  onExportDone: async (savedPath) => {
    await loadTarget(savedPath, true);
  },
  onClosed: () => {
    editToggleBtn.classList.remove('is-active');
    resetIdleTimer();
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
);

function stopSlideshow(silent = false): void {
  if (!slideshowActive) return;
  slideshowActive = false;
  window.clearTimeout(slideshowTimer);
  if (!silent) showToast('Slayt gösterisi durduruldu');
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
    showToast('Slayt gösterisi için birden fazla dosya gerekli');
    return;
  }
  if (slideshowActive) {
    stopSlideshow();
    return;
  }
  if (viewMode !== 'viewer') setViewMode('viewer');
  slideshowActive = true;
  showToast('Slayt gösterisi başladı (durdurmak için S)');
  scheduleNextSlide();
}

function openEditMode(): void {
  if (currentIndex < 0 || !items[currentIndex]) return;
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
  fileCounterEl.textContent = `${bounded + 1} / ${items.length}`;
  void appWindow.setTitle(`${item.name} — Mercek`);
  prevBtn.classList.toggle('is-hidden', items.length <= 1);
  nextBtn.classList.toggle('is-hidden', items.length <= 1);

  if (viewMode === 'viewer') {
    viewer.showItem(item, neighbors);
  }
  filmstrip.setActive(bounded);
  grid.setActivePath(item.path);
  infoPanel.updateItem(item);
  resetIdleTimer();
  if (slideshowActive) scheduleNextSlide();
}

async function loadTarget(targetPath: string, switchToViewer = true): Promise<void> {
  try {
    const payload = await openPath(targetPath, currentSort);
    currentFolder = payload.folder;
    items = payload.items;

    if (items.length === 0) {
      currentIndex = -1;
      viewer.showItem(null);
      grid.setData([], null, currentSort);
      filmstrip.setItems([], -1);
      infoPanel.updateItem(null);
      emptyStateEl.classList.remove('is-hidden');
      setFileHeaderVisible(false);
      showToast('Bu klasörde desteklenen fotoğraf veya video bulunamadı');
      return;
    }

    const startIdx = payload.selectedIndex ?? 0;
    if (switchToViewer) {
      setViewMode('viewer');
    }
    filmstrip.setItems(items, startIdx);
    grid.setData(items, items[startIdx]?.path ?? null, currentSort);
    selectIndex(startIdx);
  } catch (err) {
    showToast(err instanceof Error ? err.message : String(err));
  }
}

async function trashItem(item: MediaItem): Promise<void> {
  const removeIdx = items.findIndex((i) => i.path === item.path);
  if (removeIdx < 0) return;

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

  items.splice(removeIdx, 1);
  showToast(`Geri Dönüşüm Kutusu'na taşındı: ${item.name}`);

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
    showToast('Dosya yolu kopyalandı');
  } catch {
    showToast('Dosya yolu kopyalanamadı');
  }
}

function buildContextMenu(item: MediaItem, idx: number): MenuEntry[] {
  return [
    {
      kind: 'item',
      id: 'ctx-edit',
      label: item.kind === 'video' ? 'Videoyu Kes / Kırp' : 'Kırp ve Düzenle',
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
      label: 'Farklı Kaydet…',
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
      label: item.kind === 'video' ? 'Kareyi Panoya Kopyala' : 'Fotoğrafı Panoya Kopyala',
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
      label: 'Yeniden Adlandır',
      icon: ICONS.rename,
      shortcut: 'F2',
      onSelect: () => openRenameModal(item),
    },
    {
      kind: 'item',
      id: 'ctx-copy-path',
      label: 'Dosya Yolunu Kopyala',
      icon: ICONS.link,
      shortcut: 'Ctrl+Shift+C',
      onSelect: () => void copyFilePath(item),
    },
    {
      kind: 'item',
      id: 'ctx-explorer',
      label: "Gezgin'de Göster",
      icon: ICONS.folder,
      onSelect: () => void revealInExplorer(item.path),
    },
    {
      kind: 'item',
      id: 'ctx-external',
      label: 'Varsayılan Oynatıcıda Aç',
      icon: ICONS.external,
      onSelect: () => void openExternal(item.path),
    },
    { kind: 'sep' },
    {
      kind: 'item',
      id: 'ctx-trash',
      label: "Geri Dönüşüm Kutusu'na Taşı",
      icon: ICONS.trash,
      shortcut: 'Del',
      danger: true,
      onSelect: () => void trashItem(item),
    },
  ];
}

function buildMoreMenu(): MenuEntry[] {
  const active = currentIndex >= 0 ? items[currentIndex] : null;
  const entries: MenuEntry[] = [
    {
      kind: 'item',
      id: 'more-open-file',
      label: 'Dosya Aç…',
      icon: ICONS.file,
      shortcut: 'Ctrl+O',
      onSelect: () => void openFileDialog(),
    },
    {
      kind: 'item',
      id: 'more-open-folder',
      label: 'Klasör Aç…',
      icon: ICONS.folder,
      shortcut: 'Ctrl+Shift+O',
      onSelect: () => void openFolderDialog(),
    },
    {
      kind: 'item',
      id: 'more-refresh',
      label: 'Klasörü Yenile',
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
      label: slideshowActive ? 'Slayt Gösterisini Durdur' : 'Slayt Gösterisi',
      icon: slideshowActive ? ICONS.pause : ICONS.play,
      shortcut: 'S',
      disabled: items.length <= 1,
      onSelect: toggleSlideshow,
    },
    {
      kind: 'item',
      id: 'more-rename',
      label: 'Yeniden Adlandır',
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
      label: "Gezgin'de Göster",
      icon: ICONS.folder,
      disabled: !active,
      onSelect: () => {
        if (active) void revealInExplorer(active.path);
      },
    },
    {
      kind: 'item',
      id: 'more-external',
      label: 'Harici Uygulamada Aç',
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
      label: 'Tekerlekle Ses Kontrolü',
      icon: viewer.isWheelVolumeEnabled() ? ICONS.check : ICONS.volumeMute,
      shortcut: viewer.isWheelVolumeEnabled() ? 'Açık' : 'Kapalı',
      onSelect: () => {
        const next = !viewer.isWheelVolumeEnabled();
        viewer.setWheelVolumeEnabled(next);
        syncDefaultAppUi();
        showToast(next ? 'Tekerlekle ses kontrolü açık' : 'Tekerlekle ses kontrolü kapalı');
      },
    },
    ...(defaultAppStatus.supported
      ? ([
          {
            kind: 'item',
            id: 'more-default-app',
            label: !defaultAppStatus.registered
              ? 'Varsayılan Uygulama Yap'
              : defaultAppStatus.pathMatches
                ? 'Varsayılan Uygulamaları Aç'
                : 'Varsayılan Konumunu Güncelle',
            icon:
              defaultAppStatus.registered && defaultAppStatus.pathMatches
                ? ICONS.check
                : ICONS.sliders,
            shortcut: defaultAppStatus.registered
              ? defaultAppStatus.pathMatches
                ? 'Kayıtlı'
                : 'Konum?'
              : undefined,
            onSelect: () => void handleRegisterDefaultApp(),
          },
          ...(defaultAppStatus.registered
            ? [
                {
                  kind: 'item' as const,
                  id: 'more-unregister-default',
                  label: 'Varsayılan Kaydını Kaldır',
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
      label: 'Ayarlar…',
      icon: ICONS.settings,
      shortcut: 'Ctrl+,',
      onSelect: () => toggleSettings(true),
    },
    {
      kind: 'item',
      id: 'more-shortcuts',
      label: 'Klavye Kısayolları',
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

function toggleSettings(force?: boolean): void {
  const show = force ?? settingsModalEl.classList.contains('is-hidden');
  settingsModalEl.classList.toggle('is-hidden', !show);
  settingsToggleBtn.classList.toggle('is-active', show);
  if (show) {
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
    showToast(next ? 'Tekerlekle ses kontrolü açık' : 'Tekerlekle ses kontrolü kapalı');
  });
  document.querySelector('#settings-ffmpeg-copy-btn')?.addEventListener('click', async () => {
    const cmd = settingsFfmpegCmdEl.textContent?.trim();
    if (!cmd) return;
    try {
      await navigator.clipboard.writeText(cmd);
      showToast('Kurulum komutu panoya kopyalandı');
    } catch {
      showToast('Komut kopyalanamadı');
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
    viewer.releaseMedia();
    try {
      const updatedPath = await renameFile(targetPath, nextName);
      closeRenameModal();
      await loadTarget(updatedPath, viewMode === 'viewer');
      showToast('Yeniden adlandırıldı');
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err));
    }
  });

  pinToggleBtn.addEventListener('click', async () => {
    isPinned = !isPinned;
    await appWindow.setAlwaysOnTop(isPinned);
    pinToggleBtn.classList.toggle('is-active', isPinned);
    showToast(isPinned ? 'Pencere üstte sabitlendi' : 'Üstte sabitleme kapatıldı');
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
          showToast('Klasör yenilendi');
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
        if (currentIndex >= 0 && items[currentIndex]) {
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
  try {
    defaultAppStatus = await getDefaultAppStatus();
  } catch {
    defaultAppStatus = { supported: false, registered: false, pathMatches: false };
  }
  syncDefaultAppUi();
  await listen<string>('mercek://open-path', (event) => {
    if (event.payload) {
      void loadTarget(event.payload, true);
    }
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
    epLabelEl.textContent = `${p.label}… ${formatDuration(p.currentSecs)} / ${formatDuration(p.totalSecs)}`;
    epPctEl.textContent = `%${pct}`;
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
}

void bootstrap();
