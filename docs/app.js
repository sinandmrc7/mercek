const I18N = {
  en: {
    pageTitle: 'Mercek — Native Photo & Video Gallery, Player & Crop/Trim Studio',
    skip: 'Skip to content',
    navFeatures: 'Features',
    navInstall: 'Install',
    navShortcuts: 'Shortcuts',
    navArch: 'Architecture',
    navDownload: 'Download',
    heroBadgePlatforms: 'Windows 11 & Linux (Beta)',
    heroTitle: 'Photos and videos in one fluid sequence.',
    heroSub:
      'A quiet, native gallery, media player, and crop/trim studio built with Rust and Tauri v2. Open any file and glide through the entire folder without switching apps or modes.',
    ctaWindows: 'Download for Windows',
    ctaLinuxAppImage: 'Linux AppImage (Beta)',
    ctaLinuxDeb: 'Linux .deb (Beta)',
    previewTabPhoto: 'Photo & Optical Loupe (Z)',
    previewTabVideo: 'Video & Wheel Audio',
    previewTabCrop: 'Crop & Trim Studio (C)',
    previewVideoHint: 'Use controls to adjust volume or seek',
    previewWheelArm: 'Test Wheel',
    previewWheelArmed: 'Wheel Active',
    presetFree: 'Free',
    cropModeNote: '0:04 → 0:18 · H.264 even-pixel crop',
    metricBinary: 'Single native Windows binary',
    metricFormatsUnit: 'Formats',
    metricFormats: 'Photos + videos in one sequence',
    metricFormatsSub: '10 image & 6 video extensions',
    metricTrimVal: 'Lossless Trim',
    metricTrim: 'Instant FFmpeg stream-copy',
    metricTrimSub: '3×3 spatial crop & format export',
    metricOs: 'Clean Default App setup',
    metricOsSub: 'No admin rights on Windows · MIME on Linux',
    featuresEyebrow: 'Built for Speed & Craft',
    featuresTitle: 'Everything you need between opening a file and saving the cut.',
    f1Title: 'Mixed Folders, One Sequence',
    f1Body:
      'Browse screenshots, camera photos, and MP4/MKV clips in natural numeric order with live folder watching, recent 5 folders history, Ctrl+F search, Grid (G), and Filmstrip (T).',
    f2Title: 'Optical Loupe & 2-Photo Compare',
    f2Body:
      'Hold Z for a 2.0×–6.0× crosshair loupe with live #HEX pixel color copy. Compare two photos (K) side-by-side or with a split curtain, synced zoom/pan, rotate/flip, and Ctrl+C copy.',
    f3Title: 'Built-in Crop & Trim Studio',
    f3Body:
      'Press C on any photo or video. Drag the 8-handle 3×3 crop box, set trim points with I/O on a 10-frame strip, optionally mute audio (-an), and export lossless (-c copy) or H.264/VP9/GIF with live progress.',
    f4Title: 'VLC-Style Playback & Hover Scrub',
    f4Body:
      'Scroll the wheel on videos for 5% volume steps (toggleable in the More menu), hover the timeline for aspect-matched live frame previews, or step frame-by-frame (, / .) and save PNG frames (Shift+S).',
    f5Title: 'Multi-Select, EXIF & Live TR/EN',
    f5Body:
      'Pick files (P, Ctrl/Shift, Ctrl+A) for batch move, copy, trash, and Undo Delete (Ctrl+Z). Includes a built-in zero-dependency EXIF drawer (I) and live TR/EN switching in Settings (Ctrl+,).',
    f6Title: 'Single-Instance & Zero Telemetry',
    f6Body:
      'Double-clicking another file routes straight to the open Mercek window via OS-random nonce-authenticated loopback IPC. No analytics, no cloud uploads, GPL-3.0 open source.',
    installEyebrow: 'Install & Setup',
    installTitle: 'Ready in under a minute on Windows 11 and Linux.',
    tabLinux: 'Linux x86_64 (Beta)',
    tabSource: 'Build from Source',
    winInstallDesc1: 'Download the Windows Setup installer and double-click to install cleanly into',
    winInstallDesc2: 'with automatic HKCU Default Apps registration + prompt — or manage everything inside',
    winInstallDescSettings: 'Settings (Ctrl+,)',
    winInstallDesc3: 'anytime.',
    codeWinHead: 'PowerShell — Optional FFmpeg (Video Trim, Crop & Thumbnails)',
    codeLinuxHead: 'Bash — AppImage / Debian / Optional Tools',
    codeSourceHead: 'Git & Cargo',
    copyBtn: 'Copy',
    copiedBtn: 'Copied',
    winSmartScreenNote:
      'SmartScreen notice: Release binaries are not EV code-signed yet. Click More info → Run anyway on first launch, or build locally from source.',
    linuxInstallDesc1:
      'Choose the self-contained AppImage (bundles GStreamer playback plugins) or the native Debian/Ubuntu',
    linuxInstallDesc2: 'package with desktop & 14 MIME file associations.',
    linuxBetaNote:
      'Linux (Beta) builds are compiled and tested cleanly on Ubuntu 22.04 CI with WebKitGTK 4.1; community testing across Wayland/X11 distros is welcome.',
    sourceInstallDesc1:
      'Requires Rust (stable), Node.js 22+, WebView2 (preinstalled on Windows 11) or',
    sourceInstallDesc2: 'on Ubuntu/Debian.',
    scEyebrow: 'Keyboard & Mouse First',
    scTitle: 'Built to keep your hands on the keys and wheel.',
    scAll: 'All',
    scNav: 'Navigation',
    scPhoto: 'Photo',
    scVideo: 'Video',
    scEdit: 'Edit & Files',
    kPrevNext: 'Previous / next file',
    kHomeEnd: 'First / last item',
    kPanels: 'Grid / Filmstrip / Info',
    kSearch: 'Search folder',
    kLoupe: 'Optical loupe (hold) + wheel',
    kRotate: 'Rotate 90° right / left',
    kFlip: 'Flip horizontal / vertical',
    kFit: 'Fit window / 100% pixels',
    kPlay: 'Play / pause video',
    kWheelVol: 'Video volume (±5%)',
    kWheelKey: 'Wheel',
    kSeek: 'Jump ±5s / frame-step',
    kFrameSave: 'Save current frame PNG',
    kCrop: 'Open Crop / Video Trim',
    kTrimIO: 'Trim In / Out point',
    kCopySave: 'Clipboard copy / Save As',
    kPickCompare: 'Pick for session / 2-photo Compare',
    kSelectAll: 'Select all in Grid',
    kFileOps: 'Rename / Trash / Undo Delete',
    kSettings: 'Settings (Language, Default Apps, FFmpeg)',
    archEyebrow: 'Architecture & Security',
    archTitle: 'Local-first Rust core. Zero cloud dependencies.',
    a1Title: 'Chunked mercek:// Streaming',
    a1Body:
      'Streams local media asynchronously via HTTP 206 byte-ranges (2 MiB max slice) and disk-cached SHA-256 thumbnails so multi-gigabyte videos never stall memory.',
    a2Title: 'Canonical AllowedRoots Guard',
    a2Body:
      'Media reads (/media, /thumb), rename, trash, move/copy sources, and FFmpeg export sources are canonicalized and scoped to user-opened folders and extension allowlists.',
    a3Title: 'Nonce-Authenticated IPC',
    a3Body:
      'Loopback TCP handoff guarded by an OS-generated cryptographically random hex nonce (0600 permissions on Unix) brings new file-manager launches straight into the existing window.',
    footerLicense: 'Free & open-source under GPL-3.0',
  },
  tr: {
    pageTitle: 'Mercek — Yerel Fotoğraf & Video Galerisi, Oynatıcı ve Kırpma Stüdyosu',
    skip: 'İçeriğe atla',
    navFeatures: 'Özellikler',
    navInstall: 'Kurulum',
    navShortcuts: 'Kısayollar',
    navArch: 'Mimari',
    navDownload: 'İndir',
    heroBadgePlatforms: 'Windows 11 & Linux (Beta)',
    heroTitle: 'Fotoğraf ve videolar tek akıcı sırada.',
    heroSub:
      'Rust ve Tauri v2 ile geliştirilen hızlı, yerel galeri, medya oynatıcı ve kesme/kırpma stüdyosu. Herhangi bir dosyayı açın, mod değiştirmeden tüm klasörde gezinin.',
    ctaWindows: 'Windows için İndir',
    ctaLinuxAppImage: 'Linux AppImage (Beta)',
    ctaLinuxDeb: 'Linux .deb (Beta)',
    previewTabPhoto: 'Fotoğraf & Büyüteç (Z)',
    previewTabVideo: 'Video & Tekerlekle Ses',
    previewTabCrop: 'Kesme & Kırpma (C)',
    previewVideoHint: 'Ses veya konumu ayarlamak için kontrolleri kullanın',
    previewWheelArm: 'Tekerleği Dene',
    previewWheelArmed: 'Tekerlek Açık',
    presetFree: 'Serbest',
    cropModeNote: '0:04 → 0:18 · H.264 çift piksel kadraj',
    metricBinary: 'Tek yerel Windows ikili dosyası',
    metricFormatsUnit: 'Biçim',
    metricFormats: 'Fotoğraf + video tek akışta',
    metricFormatsSub: '10 görsel ve 6 video uzantısı',
    metricTrimVal: 'Kayıpsız Kesme',
    metricTrim: 'Anında FFmpeg akış kopyalama',
    metricTrimSub: '3×3 kadraj kırpma ve biçim aktarımı',
    metricOs: 'Temiz Varsayılan Uygulama',
    metricOsSub: "Windows'ta yönetici izni gerekmez · Linux'ta MIME",
    featuresEyebrow: 'Hız ve İşçilik',
    featuresTitle: 'Dosyayı açmakla kesiti kaydetmek arasındaki her şey tek yerde.',
    f1Title: 'Karışık Klasörler, Tek Sıra',
    f1Body:
      'Ekran görüntüleri, kamera fotoğrafları ve MP4/MKV kliplerini doğal sayısal sırayla gezin; canlı klasör izleme, son 5 klasör geçmişi, Ctrl+F arama, Izgara (G) ve Alt Şerit (T) ile anında filtreleyin.',
    f2Title: 'Optik Büyüteç ve 2 Fotoğraf Karşılaştırma',
    f2Body:
      'Z tuşunu basılı tutup 2.0×–6.0× büyüteçle inceleyin ve merkez piksel #HEX rengini kopyalayın. İki fotoğrafı (K) yan yana veya perdeyle eşzamanlı zoom/pan yaparak kıyaslayın.',
    f3Title: 'Dahili Kesme & Kırpma Stüdyosu',
    f3Body:
      'Herhangi bir fotoğraf veya videoda C tuşuna basın. 3×3 kadraj kutusunu ayarlayın, I/O ile trim noktası koyun, dilerseniz sesi kaldırın (-an); kayıpsız (-c copy) ya da H.264/VP9/GIF olarak canlı ilerlemeyle kaydedin.',
    f4Title: 'VLC Tarzı Oynatma & Ön İzleme',
    f4Body:
      'Video üzerinde fare tekerleğiyle %5 adımlı ses ayarı yapın (⋯ menüsünden kapatılabilir), zaman çubuğunda orantılı kare önizleme görün, kare-kare (, / .) ilerleyin ve PNG kare kaydedin (Shift+S).',
    f5Title: 'Çoklu Seçim, EXIF & Canlı TR/EN',
    f5Body:
      'P, Ctrl/Shift veya Ctrl+A ile dosyaları seçip toplu taşıyın, kopyalayın, silin ve Ctrl+Z ile geri alın. Dahili bağımlılıksız EXIF çekmecesi (I) ve Ayarlar (Ctrl+,) içinde canlı TR/EN dil desteği içerir.',
    f6Title: 'Tek Örnek & Sıfır Telemetri',
    f6Body:
      'Dosya yöneticisinden başka bir dosyaya çift tıkladığınızda işletim sistemi rastgele nonce doğrulamalı yerel soketle açık pencereye yönlendirilir. Analitik yok, bulut yüklemesi yok, GPL-3.0 özgür yazılım.',
    installEyebrow: 'Kurulum ve Başlangıç',
    installTitle: 'Windows 11 ve Linux üzerinde bir dakikadan kısa sürede hazır.',
    tabLinux: 'Linux x86_64 (Beta)',
    tabSource: 'Kaynaktan Derle',
    winInstallDesc1: 'Windows Setup kurulum dosyasını indirip çift tıklayarak',
    winInstallDesc2: 'altına temizce kurun — kurulum HKCU Varsayılan Uygulamalar kaydını otomatik ekler. İstediğiniz zaman',
    winInstallDescSettings: 'Ayarlar (Ctrl+,)',
    winInstallDesc3: 'içinden de yönetebilirsiniz.',
    codeWinHead: 'PowerShell — İsteğe Bağlı FFmpeg (Video Kesme, Kırpma ve Küçük Resim)',
    codeLinuxHead: 'Bash — AppImage / Debian / İsteğe Bağlı Araçlar',
    codeSourceHead: 'Git & Cargo',
    copyBtn: 'Kopyala',
    copiedBtn: 'Kopyalandı',
    winSmartScreenNote:
      'SmartScreen notu: Release ikili dosyaları henüz EV sertifikalı değildir. İlk açılışta Ek bilgi → Yine de çalıştır seçebilir veya kaynaktan derleyebilirsiniz.',
    linuxInstallDesc1:
      'GStreamer medya eklentilerini içinde taşıyan taşınabilir AppImage paketini ya da .desktop ve 14 MIME ilişkilendirmeli Debian/Ubuntu',
    linuxInstallDesc2: 'paketini seçin.',
    linuxBetaNote:
      'Linux (Beta) paketleri Ubuntu 22.04 CI üzerinde WebKitGTK 4.1 ile derlenip test edilmiştir; farklı Wayland/X11 dağıtımlarındaki geri bildirimler memnuniyetle karşılanır.',
    sourceInstallDesc1:
      'Rust (kararlı), Node.js 22+, Windows 11 yerleşik WebView2 veya Ubuntu/Debian üzerinde',
    sourceInstallDesc2: 'gerektirir.',
    scEyebrow: 'Önce Klavye & Tekerlek',
    scTitle: 'Eliniz klavyeden ve fareden ayrılmasın diye tasarlandı.',
    scAll: 'Tümü',
    scNav: 'Gezinti',
    scPhoto: 'Fotoğraf',
    scVideo: 'Video',
    scEdit: 'Düzenleme & Dosya',
    kPrevNext: 'Önceki / sonraki dosya',
    kHomeEnd: 'İlk / son dosya',
    kPanels: 'Izgara / Şerit / Bilgi',
    kSearch: 'Klasör içinde ara',
    kLoupe: 'Optik büyüteç (tut) + tekerlek',
    kRotate: '90° sağa / sola döndür',
    kFlip: 'Yatay / dikey çevir',
    kFit: 'Pencereye sığdır / %100',
    kPlay: 'Videoyu oynat / duraklat',
    kWheelVol: 'Video ses düzeyi (±%5)',
    kWheelKey: 'Tekerlek',
    kSeek: '±5 sn atla / kare-kare',
    kFrameSave: 'Geçerli kareyi PNG kaydet',
    kCrop: 'Kırpma / Video Kesme aç',
    kTrimIO: 'Trim başlangıç / bitiş',
    kCopySave: 'Panoya kopyala / Farklı Kaydet',
    kPickCompare: 'Seçime ekle-çıkar / 2 fotoğraf Karşılaştır',
    kSelectAll: 'Izgarada tümünü seç',
    kFileOps: 'Yeniden adlandır / Sil / Geri Al',
    kSettings: 'Ayarlar (Dil, Varsayılan Uygulama, FFmpeg)',
    archEyebrow: 'Mimari ve Güvenlik',
    archTitle: 'Yerel öncelikli Rust çekirdeği. Bulut bağımlılığı yok.',
    a1Title: 'Parçalı mercek:// Akışı',
    a1Body:
      'Yerel medyayı HTTP 206 byte-range (en fazla 2 MiB parça) ve disk önbellekli SHA-256 küçük resimlerle asenkron aktarır; büyük videolar belleği şişirmez.',
    a2Title: 'Kanonik AllowedRoots Sınırı',
    a2Body:
      'Medya okuma (/media, /thumb), yeniden adlandırma, çöp kutusu, taşıma/kopyalama ve FFmpeg dışa aktarım kaynakları yalnızca kullanıcının açtığı klasörler ve izinli uzantılarla sınırlıdır.',
    a3Title: 'Nonce Doğrulamalı IPC',
    a3Body:
      'İşletim sisteminin kriptografik rastgele üreteciyle oluşturulan hex nonce (Unix üzerinde 0600 dosya izni) ile korunan loopback TCP bağlantısı yeni açılan dosyaları mevcut pencereye iletir.',
    footerLicense: 'GPL-3.0 altında özgür ve açık kaynaklı yazılım',
  },
};

function formatMB(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function applyLanguage(lang) {
  const dict = I18N[lang] || I18N.en;
  document.documentElement.lang = lang;
  if (dict.pageTitle) document.title = dict.pageTitle;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key && dict[key]) {
      el.textContent = dict[key];
    }
  });
  const label = document.getElementById('lang-label');
  if (label) label.textContent = lang === 'en' ? 'TR' : 'EN';
  const wheelBtn = document.getElementById('pv-wheel-arm');
  if (wheelBtn) {
    const armed = wheelBtn.getAttribute('aria-pressed') === 'true';
    wheelBtn.textContent = armed ? dict.previewWheelArmed : dict.previewWheelArm;
  }
  try {
    localStorage.setItem('mercek.siteLang', lang);
  } catch {
    // ignore
  }
}

function initI18n() {
  let lang = 'en';
  const param = new URLSearchParams(window.location.search).get('lang');
  if (param === 'tr' || param === 'en') {
    lang = param;
  } else {
    try {
      const saved = localStorage.getItem('mercek.siteLang');
      if (saved === 'tr' || saved === 'en') lang = saved;
    } catch {
      // ignore
    }
  }
  applyLanguage(lang);

  document.getElementById('lang-toggle')?.addEventListener('click', () => {
    lang = lang === 'en' ? 'tr' : 'en';
    applyLanguage(lang);
  });
}

function initPreview() {
  const stage = document.getElementById('preview-stage');
  const stageImg = document.getElementById('stage-photo-img');
  const filenameEl = document.getElementById('preview-filename');
  const metaExt = document.getElementById('meta-ext');
  const metaDim = document.getElementById('meta-dim');
  const metaSize = document.getElementById('meta-size');
  const loupe = document.getElementById('preview-loupe');
  const loupeImg = document.getElementById('loupe-img');
  const zoomResetBtn = document.getElementById('pv-zoom-reset');
  const loupeToggleBtn = document.getElementById('pv-loupe-toggle');
  const cropBox = document.getElementById('preview-crop-box');
  const cropTag = document.getElementById('preview-crop-tag');
  const volFill = document.getElementById('preview-vol-fill');
  const volPct = document.getElementById('preview-vol-pct');
  const seek = document.getElementById('pv-seek');
  const curTime = document.getElementById('pv-cur-time');
  const wheelArmBtn = document.getElementById('pv-wheel-arm');

  const LOUPE_ZOOM = 2.5;
  let volume = 85;
  let photoScale = 1;
  let photoRotate = 0;
  let loupeEnabled = true;

  const setVolume = (next) => {
    volume = Math.max(0, Math.min(100, next));
    if (volFill) volFill.style.width = `${volume}%`;
    if (volPct) volPct.textContent = `%${volume}`;
  };

  const positionLoupe = (mx, my) => {
    if (!stage || !stageImg || !loupe || !loupeImg) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const natW = stageImg.naturalWidth || 2688;
    const natH = stageImg.naturalHeight || 1512;
    const imgAspect = natW / natH;
    const boxAspect = rect.width / rect.height;

    let drawW;
    let drawH;
    let offsetX;
    let offsetY;
    if (boxAspect > imgAspect) {
      drawW = rect.width;
      drawH = rect.width / imgAspect;
      offsetX = 0;
      offsetY = (rect.height - drawH) / 2;
    } else {
      drawH = rect.height;
      drawW = rect.height * imgAspect;
      offsetX = (rect.width - drawW) / 2;
      offsetY = 0;
    }

    const cx = Math.max(24, Math.min(rect.width - 24, mx));
    const cy = Math.max(24, Math.min(rect.height - 24, my));
    const r = (loupe.offsetWidth || 156) / 2;

    loupe.style.left = `${cx}px`;
    loupe.style.top = `${cy}px`;

    loupeImg.style.width = `${drawW * LOUPE_ZOOM}px`;
    loupeImg.style.height = `${drawH * LOUPE_ZOOM}px`;
    const tx = r - (cx - offsetX) * LOUPE_ZOOM;
    const ty = r - (cy - offsetY) * LOUPE_ZOOM;
    loupeImg.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
  };

  const resetLoupeCenter = () => {
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    positionLoupe(rect.width * 0.56, rect.height * 0.44);
  };

  const syncPhotoTransform = () => {
    if (stageImg) {
      stageImg.style.transform = `scale(${photoScale}) rotate(${photoRotate}deg)`;
    }
    if (zoomResetBtn) {
      zoomResetBtn.textContent = `${Math.round(photoScale * 100)}%`;
    }
    const canShowLoupe = loupeEnabled && photoScale === 1 && photoRotate % 360 === 0;
    stage?.classList.toggle('loupe-off', !canShowLoupe);
    if (loupeToggleBtn) {
      loupeToggleBtn.classList.toggle('is-active', canShowLoupe);
      loupeToggleBtn.setAttribute('aria-pressed', String(canShowLoupe));
    }
  };

  document.querySelectorAll('[data-preview-mode]').forEach((tab) => {
    tab.addEventListener('click', () => {
      const mode = tab.getAttribute('data-preview-mode') || 'photo';
      document.querySelectorAll('[data-preview-mode]').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      if (stage) stage.setAttribute('data-mode', mode);
      if (mode === 'photo') {
        if (filenameEl) filenameEl.textContent = 'lens_50mm_macro.jpg';
        if (metaExt) metaExt.textContent = 'JPG';
        if (metaDim) metaDim.textContent = '2688 × 1512';
        if (metaSize) metaSize.textContent = '724 KB';
        syncPhotoTransform();
        requestAnimationFrame(resetLoupeCenter);
      } else if (mode === 'video') {
        if (filenameEl) filenameEl.textContent = 'clip_0014.mp4';
        if (metaExt) metaExt.textContent = 'MP4';
        if (metaDim) metaDim.textContent = '1080 × 1920';
        if (metaSize) metaSize.textContent = '14.2 MB';
      } else {
        if (filenameEl) filenameEl.textContent = 'clip_0014.mp4';
        if (metaExt) metaExt.textContent = 'MP4';
        if (metaDim) metaDim.textContent = '1920 × 1080';
        if (metaSize) metaSize.textContent = '14.2 MB';
      }
    });
  });

  if (stage) {
    stage.addEventListener('pointermove', (e) => {
      if (stage.getAttribute('data-mode') !== 'photo') return;
      if (stage.classList.contains('loupe-off')) return;
      if (e.target instanceof Element && e.target.closest('#preview-photo-dock')) return;
      const rect = stage.getBoundingClientRect();
      positionLoupe(e.clientX - rect.left, e.clientY - rect.top);
    });
  }

  document.getElementById('pv-zoom-out')?.addEventListener('click', () => {
    photoScale = Math.max(0.75, Math.round((photoScale - 0.25) * 100) / 100);
    syncPhotoTransform();
  });
  document.getElementById('pv-zoom-in')?.addEventListener('click', () => {
    photoScale = Math.min(2.0, Math.round((photoScale + 0.25) * 100) / 100);
    syncPhotoTransform();
  });
  zoomResetBtn?.addEventListener('click', () => {
    photoScale = 1;
    photoRotate = 0;
    syncPhotoTransform();
    requestAnimationFrame(resetLoupeCenter);
  });
  document.getElementById('pv-rotate')?.addEventListener('click', () => {
    photoRotate = (photoRotate + 90) % 360;
    syncPhotoTransform();
  });
  loupeToggleBtn?.addEventListener('click', () => {
    if (photoScale !== 1 || photoRotate % 360 !== 0) {
      photoScale = 1;
      photoRotate = 0;
      loupeEnabled = true;
    } else {
      loupeEnabled = !loupeEnabled;
    }
    syncPhotoTransform();
    if (loupeEnabled) requestAnimationFrame(resetLoupeCenter);
  });

  if (stageImg) {
    if (stageImg.complete) {
      resetLoupeCenter();
    } else {
      stageImg.addEventListener('load', resetLoupeCenter, { once: true });
    }
  }
  window.addEventListener('resize', () => {
    if (stage?.getAttribute('data-mode') === 'photo') {
      resetLoupeCenter();
    }
  });

  document.getElementById('pv-vol-down')?.addEventListener('click', () => setVolume(volume - 5));
  document.getElementById('pv-vol-up')?.addEventListener('click', () => setVolume(volume + 5));

  if (wheelArmBtn && stage) {
    wheelArmBtn.addEventListener('click', () => {
      const next = wheelArmBtn.getAttribute('aria-pressed') !== 'true';
      wheelArmBtn.setAttribute('aria-pressed', String(next));
      const lang = document.documentElement.lang === 'tr' ? 'tr' : 'en';
      wheelArmBtn.textContent = next ? I18N[lang].previewWheelArmed : I18N[lang].previewWheelArm;
    });

    stage.addEventListener(
      'wheel',
      (e) => {
        if (
          stage.getAttribute('data-mode') === 'video' &&
          wheelArmBtn.getAttribute('aria-pressed') === 'true'
        ) {
          e.preventDefault();
          setVolume(volume + (e.deltaY < 0 ? 5 : -5));
        }
      },
      { passive: false },
    );
  }

  seek?.addEventListener('input', () => {
    const val = Number(seek.value);
    if (curTime) curTime.textContent = `0:${String(val).padStart(2, '0')}`;
  });

  const aspectSpecs = {
    free: { ratio: '16 / 10', width: 'min(450px, 68%)', label: '2240 × 1400 · Free' },
    '16:9': { ratio: '16 / 9', width: 'min(430px, 64%)', label: '1920 × 1080 · 16:9' },
    '9:16': { ratio: '9 / 16', width: '165px', label: '1080 × 1920 · 9:16' },
    '1:1': { ratio: '1 / 1', width: '250px', label: '1080 × 1080 · 1:1' },
  };

  document.querySelectorAll('.crop-preset').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-aspect') || '16:9';
      const spec = aspectSpecs[key] || aspectSpecs['16:9'];
      document.querySelectorAll('.crop-preset').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
      if (cropBox) {
        cropBox.style.aspectRatio = spec.ratio;
        cropBox.style.width = spec.width;
      }
      if (cropTag) cropTag.textContent = spec.label;
    });
  });
}

function initTabsAndShortcuts() {
  document.querySelectorAll('[data-install-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-install-tab');
      document.querySelectorAll('[data-install-tab]').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      document.querySelectorAll('[data-install-panel]').forEach((panel) => {
        panel.classList.toggle('is-active', panel.getAttribute('data-install-panel') === target);
      });
    });
  });

  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const targetId = btn.getAttribute('data-copy-target');
      const codeEl = targetId ? document.getElementById(targetId) : null;
      if (!codeEl) return;
      try {
        await navigator.clipboard.writeText(codeEl.textContent || '');
        const lang = document.documentElement.lang === 'tr' ? 'tr' : 'en';
        btn.textContent = I18N[lang].copiedBtn;
        window.setTimeout(() => {
          const curLang = document.documentElement.lang === 'tr' ? 'tr' : 'en';
          btn.textContent = I18N[curLang].copyBtn;
        }, 1400);
      } catch {
        // ignore clipboard denial
      }
    });
  });

  document.querySelectorAll('[data-sc-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-sc-cat') || 'all';
      document.querySelectorAll('[data-sc-cat]').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
      document.querySelectorAll('#shortcuts-table .sc-item').forEach((row) => {
        const match = cat === 'all' || row.getAttribute('data-cat') === cat;
        row.classList.toggle('is-hidden', !match);
      });
    });
  });
}

function initReveal() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const targets = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 },
  );
  targets.forEach((el) => io.observe(el));
}

async function hydrateLatestRelease() {
  try {
    const res = await fetch('https://api.github.com/repos/sinandmrc7/mercek/releases/latest');
    if (!res.ok) return;
    const data = await res.json();
    const tag = data.tag_name;
    const assets = Array.isArray(data.assets) ? data.assets : [];

    const badge = document.getElementById('release-version-badge');
    if (badge && tag) badge.textContent = tag;

    const win =
      assets.find((a) => /windows-x64-setup\.exe$/i.test(a.name)) ||
      assets.find((a) => /windows-x64.*\.zip$/i.test(a.name));
    const winPortable = assets.find((a) => /windows-x64-portable\.zip$/i.test(a.name));
    const appImage = assets.find((a) => /\.AppImage$/i.test(a.name));
    const deb = assets.find((a) => /\.deb$/i.test(a.name));
    const sums = assets.find((a) => a.name === 'SHA256SUMS.txt');

    if (win) {
      ['dl-win-hero', 'dl-win-panel'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.setAttribute('href', win.browser_download_url);
      });
      const winPanel = document.getElementById('dl-win-panel');
      if (winPanel) winPanel.textContent = win.name;
      const winMeta = document.getElementById('win-size-meta');
      if (winMeta && win.size) winMeta.textContent = formatMB(win.size);
    }

    if (winPortable) {
      const portableEl = document.getElementById('dl-win-portable');
      if (portableEl) portableEl.setAttribute('href', winPortable.browser_download_url);
    }

    if (appImage) {
      ['dl-appimage-hero', 'dl-appimage-panel'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.setAttribute('href', appImage.browser_download_url);
      });
      const apPanel = document.getElementById('dl-appimage-panel');
      if (apPanel) apPanel.textContent = appImage.name;
    }

    if (deb) {
      ['dl-deb-hero', 'dl-deb-panel'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.setAttribute('href', deb.browser_download_url);
      });
      const debPanel = document.getElementById('dl-deb-panel');
      if (debPanel) debPanel.textContent = deb.name;
      const debMeta = document.getElementById('deb-size-meta');
      if (debMeta && deb.size) debMeta.textContent = formatMB(deb.size);
    }

    if (sums) {
      const sumsEl = document.getElementById('dl-sums-win');
      if (sumsEl) sumsEl.setAttribute('href', sums.browser_download_url);
    }
  } catch {
    // Keep baked static v0.3.0 links if offline or rate-limited
  }
}

initI18n();
initPreview();
initTabsAndShortcuts();
initReveal();
void hydrateLatestRelease();
