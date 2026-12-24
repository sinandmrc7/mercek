const I18N = {
  en: {
    pageTitle: 'Mercek: photo and video viewer for Windows and Linux',
    skip: 'Skip to content',
    navFeatures: 'Features',
    navInstall: 'Install',
    navShortcuts: 'Shortcuts',
    navArch: 'Privacy',
    navDownload: 'Download',
    heroBadgePlatforms: 'Windows 11 & Linux (Beta)',
    heroTitle: 'Your whole folder, one arrow key away.',
    heroSub: 'Mercek opens photos and videos in one sequence. Look closer, crop, trim and tidy up without leaving the window.',
    ctaWindows: 'Download for Windows',
    ctaLinuxAppImage: 'Linux AppImage (Beta)',
    ctaLinuxDeb: 'Linux .deb (Beta)',
    previewTabPhoto: 'Loupe',
    previewTabVideo: 'Video volume',
    previewTabCrop: 'Crop',
    previewVideoHint: 'Use controls to adjust volume or seek',
    previewWheelArm: 'Test Wheel',
    previewWheelArmed: 'Wheel Active',
    presetFree: 'Free',
    cropModeNote: '0:04 → 0:18 · H.264 even-pixel crop',
    featuresEyebrow: 'What it does',
    featuresTitle: 'For the folder you keep meaning to sort out.',
    f1Title: 'Compare two photos',
    f1Body: 'Side by side or under a sliding curtain, with zoom and position kept in step. Press K.',
    f2Title: 'Colours of a photo',
    f2Body: 'The info panel shows six main colours next to camera, lens and exposure. Click one to copy it.',
    f3Title: 'Crop and rotate',
    f3Body: 'Free or fixed ratios, for photos and videos. Saving makes a copy.',
    f4Title: 'Frame by frame',
    f4Body: 'Step through a video, save any frame as PNG, set the volume with the wheel.',
    f5Title: 'Work on many at once',
    f5Body: 'Pick files as you browse, then move, copy or delete them together.',
    f6Title: 'Updates itself',
    f6Body: 'One button in Settings downloads the new version, checks it and reopens your file.',
    installEyebrow: 'Install',
    installTitle: 'Windows 11 and Linux, free.',
    tabLinux: 'Linux x86_64 (Beta)',
    tabSource: 'Build from Source',
    winInstallDesc1: 'Download the installer and open it. No admin rights needed. It installs into',
    winInstallDesc2: 'and offers to make Mercek your default viewer. You can change that later in',
    winInstallDescSettings: 'Settings (Ctrl+,)',
    winInstallDesc3: '',
    codeWinHead: 'PowerShell — Optional FFmpeg (Video Trim, Crop & Thumbnails)',
    codeLinuxHead: 'Bash — AppImage / Debian / Optional Tools',
    codeSourceHead: 'Git & Cargo',
    copyBtn: 'Copy',
    copiedBtn: 'Copied',
    winSmartScreenNote: 'The files are not code-signed yet, so SmartScreen may warn you on first launch. Choose More info → Run anyway, or build from source.',
    linuxInstallDesc1:
      'Choose the self-contained AppImage (bundles GStreamer playback plugins) or the native Debian/Ubuntu',
    linuxInstallDesc2: 'package with desktop & 14 MIME file associations.',
    linuxBetaNote:
      'Linux (Beta) builds are compiled and tested cleanly on Ubuntu 22.04 CI with WebKitGTK 4.1; community testing across Wayland/X11 distros is welcome.',
    sourceInstallDesc1:
      'Requires Rust (stable), Node.js 22+, WebView2 (preinstalled on Windows 11) or',
    sourceInstallDesc2: 'on Ubuntu/Debian.',
    scEyebrow: 'Keyboard',
    scTitle: 'Every shortcut.',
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
    archEyebrow: 'Privacy and security',
    archTitle: 'Your files stay on your computer.',
    a1Title: 'One network request',
    a1Body: 'No telemetry, no account. Once a day Mercek asks GitHub for the latest version number, and you can turn that off. Updates are checked against the published SHA-256.',
    a2Title: 'Only folders you open',
    a2Body: 'Every file it reads, moves, deletes or exports must sit inside a folder you opened and have an allowed extension.',
    a3Title: 'One window',
    a3Body: 'Opening another file hands it to the window you already have, over a local connection guarded by a random token.',
    footerLicense: 'Free software under GPL-3.0',
    filmNote: '15 seconds, with sound. Everything on screen is the real app.',
    s1Title: 'One folder, one sequence',
    s1Body: 'Open any file and walk the rest with the arrow keys. Photos and videos sit side by side, new files show up as they arrive, and a long video picks up where you left it.',
    s2Title: 'Look closer with Z',
    s2Body: 'Hold Z for a loupe that follows the pointer, from 2× to 6×. It reads the colour under the crosshair; click to copy it.',
    s3Title: 'Trim a clip to fit',
    s3Body: 'Drag the ends, choose 10, 16, 25 or 50 MB and save a copy. Handy when a chat or mail refuses a large file. The original is never touched.',
    s4Title: 'Find the near-duplicates',
    s4Body: 'Burst shots and resized copies are grouped together. The largest is left out of the selection, you look over the rest, and Ctrl+Z brings back anything you delete.',
    tryEyebrow: 'Try it here',
    tryTitle: 'Move the loupe, drag the crop.',
  },
  tr: {
    pageTitle: 'Mercek: Windows ve Linux için fotoğraf ve video görüntüleyici',
    skip: 'İçeriğe atla',
    navFeatures: 'Özellikler',
    navInstall: 'Kurulum',
    navShortcuts: 'Kısayollar',
    navArch: 'Gizlilik',
    navDownload: 'İndir',
    heroBadgePlatforms: 'Windows 11 & Linux (Beta)',
    heroTitle: 'Bütün klasör, bir ok tuşu uzağında.',
    heroSub: 'Mercek fotoğrafları ve videoları tek sırada açar. Pencereden çıkmadan yakından bakar, kırpar, keser ve ayıklarsın.',
    ctaWindows: 'Windows için İndir',
    ctaLinuxAppImage: 'Linux AppImage (Beta)',
    ctaLinuxDeb: 'Linux .deb (Beta)',
    previewTabPhoto: 'Büyüteç',
    previewTabVideo: 'Video sesi',
    previewTabCrop: 'Kırpma',
    previewVideoHint: 'Ses veya konumu ayarlamak için kontrolleri kullanın',
    previewWheelArm: 'Tekerleği Dene',
    previewWheelArmed: 'Tekerlek Açık',
    presetFree: 'Serbest',
    cropModeNote: '0:04 → 0:18 · H.264 çift piksel kadraj',
    featuresEyebrow: 'Neler yapar',
    featuresTitle: 'Bir türlü ayıklayamadığın o klasör için.',
    f1Title: 'İki fotoğrafı karşılaştır',
    f1Body: 'Yan yana ya da kayan perdeyle; yakınlık ve konum birlikte hareket eder. K tuşu.',
    f2Title: 'Fotoğrafın renkleri',
    f2Body: 'Bilgi panelinde makine, objektif ve pozlamanın yanında altı ana renk durur. Tıkla, kopyala.',
    f3Title: 'Kırp ve döndür',
    f3Body: 'Serbest ya da sabit oranla, hem fotoğraf hem video için. Kaydedince kopyası oluşur.',
    f4Title: 'Kare kare',
    f4Body: 'Videoda kare kare ilerle, istediğin kareyi PNG olarak kaydet, sesi tekerlekle ayarla.',
    f5Title: 'Çoğunu birden seç',
    f5Body: 'Gezerken dosyaları seç, sonra hepsini birlikte taşı, kopyala ya da sil.',
    f6Title: 'Kendini günceller',
    f6Body: 'Ayarlardaki tek düğme yeni sürümü indirir, doğrular ve dosyanı yeniden açar.',
    installEyebrow: 'Kurulum',
    installTitle: 'Windows 11 ve Linux için, ücretsiz.',
    tabLinux: 'Linux x86_64 (Beta)',
    tabSource: 'Kaynaktan Derle',
    winInstallDesc1: 'Kurulum dosyasını indir ve aç. Yönetici izni istemez. Kurulduğu yer:',
    winInstallDesc2: '. Mercek\'i varsayılan görüntüleyici yapmayı da önerir; bunu sonra değiştirebilirsin:',
    winInstallDescSettings: 'Ayarlar (Ctrl+,)',
    winInstallDesc3: '.',
    codeWinHead: 'PowerShell — İsteğe Bağlı FFmpeg (Video Kesme, Kırpma ve Küçük Resim)',
    codeLinuxHead: 'Bash — AppImage / Debian / İsteğe Bağlı Araçlar',
    codeSourceHead: 'Git & Cargo',
    copyBtn: 'Kopyala',
    copiedBtn: 'Kopyalandı',
    winSmartScreenNote: 'Dosyalar henüz imzalı değil; ilk açılışta SmartScreen uyarabilir. Ek bilgi → Yine de çalıştır de ya da kaynaktan derle.',
    linuxInstallDesc1:
      'GStreamer medya eklentilerini içinde taşıyan taşınabilir AppImage paketini ya da .desktop ve 14 MIME ilişkilendirmeli Debian/Ubuntu',
    linuxInstallDesc2: 'paketini seçin.',
    linuxBetaNote:
      'Linux (Beta) paketleri Ubuntu 22.04 CI üzerinde WebKitGTK 4.1 ile derlenip test edilmiştir; farklı Wayland/X11 dağıtımlarındaki geri bildirimler memnuniyetle karşılanır.',
    sourceInstallDesc1:
      'Rust (kararlı), Node.js 22+, Windows 11 yerleşik WebView2 veya Ubuntu/Debian üzerinde',
    sourceInstallDesc2: 'gerektirir.',
    scEyebrow: 'Klavye',
    scTitle: 'Bütün kısayollar.',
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
    archEyebrow: 'Gizlilik ve güvenlik',
    archTitle: 'Dosyaların bilgisayarında kalır.',
    a1Title: 'Tek ağ isteği',
    a1Body: 'Telemetri yok, hesap yok. Mercek günde bir kez GitHub\'dan son sürüm numarasını sorar; kapatabilirsin. Güncellemeler yayımlanan SHA-256 ile doğrulanır.',
    a2Title: 'Yalnız açtığın klasörler',
    a2Body: 'Okuduğu, taşıdığı, sildiği ya da dışa aktardığı her dosya, senin açtığın bir klasörde ve izinli uzantıda olmak zorundadır.',
    a3Title: 'Tek pencere',
    a3Body: 'Açtığın ikinci dosya, rastgele anahtarla korunan yerel bir bağlantıyla elindeki pencereye geçer.',
    footerLicense: 'GPL-3.0 altında özgür yazılım',
    filmNote: '15 saniye, sesli. Ekrandaki her şey uygulamanın kendisi.',
    s1Title: 'Tek klasör, tek sıra',
    s1Body: 'Bir dosyayı aç, kalanını ok tuşlarıyla gez. Fotoğraflar ve videolar yan yana durur, yeni gelen dosyalar kendiliğinden görünür, uzun video kaldığı yerden sürer.',
    s2Title: 'Z ile yakından bak',
    s2Body: 'Z tuşunu basılı tut, büyüteç imleci izlesin; 2× ile 6× arası. Ortadaki rengi okur, tıklayınca kopyalar.',
    s3Title: 'Videoyu sığacak kadar kes',
    s3Body: 'Uçlarını sürükle, 10, 16, 25 ya da 50 MB seç, kopyasını kaydet. Sohbet ya da e-posta büyük dosyayı almadığında işe yarar. Aslına dokunulmaz.',
    s4Title: 'Birbirine benzeyenleri bul',
    s4Body: 'Peş peşe çekilmiş ve küçültülmüş kareler bir araya gelir. En büyüğü seçimin dışında kalır, gerisini sen gözden geçirirsin; sildiğini Ctrl+Z geri getirir.',
    tryEyebrow: 'Burada dene',
    tryTitle: 'Büyüteci gezdir, kırpma karesini sürükle.',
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
    if (key && dict[key] !== undefined) {
      el.textContent = dict[key];
    }
  });
  // Ekran görüntüleri ve film, seçilen dilin arayüzünü gösterir
  document.querySelectorAll('[data-src-en]').forEach((el) => {
    const next = el.getAttribute(`data-src-${lang}`);
    if (next && el.getAttribute('src') !== next) el.setAttribute('src', next);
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
    // Keep baked static v0.4.0 links if offline or rate-limited
  }
}

initI18n();
initPreview();
initTabsAndShortcuts();
initReveal();
void hydrateLatestRelease();
