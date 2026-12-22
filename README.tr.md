<p align="center">
  <a href="README.md">English</a> ·
  <b>Türkçe</b>
</p>

<img alt="Mercek — 2.5x optik büyüteçli yerel Windows 11 ve Linux fotoğraf & video galerisi" src="docs/readme/cover.png" width="100%">

<h1 align="center">Mercek</h1>

<p align="center">
  <b>Windows 11 ve Linux için hızlı, yerel fotoğraf &amp; video galerisi, oynatıcı ve kesme/kırpma stüdyosu.</b><br>
  Dosya yöneticisinden herhangi bir dosyayı açın; klasördeki tüm fotoğraf ve videolar arasında <kbd>←</kbd> <kbd>→</kbd>, <kbd>Boşluk</kbd>, <kbd>C</kbd> ve <kbd>Z</kbd> ile akıcı biçimde gezinin.<br>
  Rust, Tauri v2, WebView2 (Windows) ve WebKitGTK (Linux) ile geliştirildi.
</p>

<table align="center">
  <tr>
    <td align="center" width="25%"><h3>~12 MB</h3>tek yerel ikili dosya (Win)<br><sub>Tauri v2 · Rust + WebView2 / WebKitGTK</sub></td>
    <td align="center" width="25%"><h3>Fotoğraf + Video</h3>tek kesintisiz klasör akışı<br><sub>10 görsel ve 6 video biçimi</sub></td>
    <td align="center" width="25%"><h3>Kayıpsız Kesme</h3>anında FFmpeg akış kopyalama<br><sub>kadraj kırpma ve biçim aktarımı</sub></td>
    <td align="center" width="25%"><h3>Sistem Entegrasyonu</h3>Windows HKCU · Linux .desktop<br><sub>MIME destekli AppImage &amp; .deb</sub></td>
  </tr>
</table>

<p align="center">
  <a href="https://github.com/sinandmrc7/mercek/releases/latest"><img alt="Son sürüm" src="https://img.shields.io/github/v/release/sinandmrc7/mercek?label=release&labelColor=232326&color=3d3d44"></a>
  <a href="https://github.com/sinandmrc7/mercek/actions/workflows/ci.yml"><img alt="CI durumu" src="https://github.com/sinandmrc7/mercek/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Windows 11 x64" src="https://img.shields.io/badge/Windows_11-x64-3d3d44?labelColor=232326">
  <img alt="Linux x86_64 Beta" src="https://img.shields.io/badge/Linux-x86__64_(Beta)-3d3d44?labelColor=232326">
  <a href="LICENSE"><img alt="GPL-3.0 lisansı" src="https://img.shields.io/badge/license-GPL--3.0-3d3d44?labelColor=232326"></a>
</p>

<p align="center">
  <a href="https://github.com/sinandmrc7/mercek/releases/latest"><img alt="Windows için İndir" src="https://img.shields.io/badge/Windows_i%C3%A7in_%C4%B0ndir-232326?style=for-the-badge&logo=windows11&logoColor=white"></a>
  <a href="https://github.com/sinandmrc7/mercek/releases/latest"><img alt="Linux (Beta) için İndir" src="https://img.shields.io/badge/Linux_(Beta)_%C4%B0ndir-232326?style=for-the-badge&logo=linux&logoColor=white"></a>
  <a href="https://sinandmrc7.github.io/mercek/"><img alt="Proje Sayfası" src="https://img.shields.io/badge/Proje_Sayfas%C4%B1-3d3d44?style=for-the-badge"></a>
</p>

> [!NOTE]
> **İmzasız ikili dosya notu:** Windows paketindeki `mercek.exe` henüz ticari bir kod imzalama sertifikasıyla imzalı değildir. İlk açılışta Windows SmartScreen *"Windows kişisel bilgisayarınızı korudu"* uyarısı gösterirse **Ek bilgi → Yine de çalıştır** seçebilir ya da kaynak koddan `Derle_ve_Ac.bat` ile kendiniz derleyebilirsiniz.

> [!TIP]
> **İsteğe bağlı FFmpeg:** Fotoğraflar ve standart video oynatma ek kurulum olmadan çalışır. Video küçük resimleri, ayrıntılı `ffprobe` kodek/FPS bilgileri ve uygulama içi video kesme, kadraj kırpma ve dışa aktarım için FFmpeg kurmanız yeterlidir (Windows: `winget install Gyan.FFmpeg`, Debian/Ubuntu: `sudo apt install ffmpeg`).

---

## Neden Mercek?

Windows Fotoğraflar uygulaması fotoğraf ve videoların bir arada bulunduğu klasörlerde ağırlaşır, düzenleme araçlarını ayrı ekranlara böler ve klavye odaklı akışı bozar. Mercek bu sürtünmeyi tek bir araçta toplamak için tasarlandı:

- **Mod değiştirmeden karışık klasör gezintisi:** Fotoğraflar ve videolar doğal sıralamayla tek akışta listelenir. Dosya Gezgini'nden bir dosya açtığınızda tüm klasörde kesintisiz gezinebilirsiniz.
- **Tek örnek (single-instance) el değiştirme:** Gezgin'de başka bir dosyaya çift tıkladığınızda yeni pencere açmak yerine, yerel nonce doğrulamalı soket üzerinden mevcut Mercek penceresine aktarır.
- **Sessiz Akromatik Liquid Glass:** Arka plandaki medyanın parlaklığına uyum sağlayan yarı saydam yüzeyler, çerçevesiz sürüklenebilir başlık çubuğu ve yerel Windows 11 pencere denetimleri.
- **Dahili kırpma ve kesme stüdyosu:** Ağır video/fotoğraf yazılımlarını açmadan 3×3 kadraj kırpma, kayıpsız video kesme ve modern biçimlere dışa aktarım.

---

## Özellikler

### Galeri ve Gezinti
- **Birleşik klasör taraması:** Doğal sayısal sıralama (`img_2`, `img_10`'dan önce), tür filtreleri (Tümü / Fotoğraflar / Videolar) ve ızgarada anlık arama (`Ctrl+F`).
- **Izgara görünümü (`G`) ve alt şerit (`T`):** `%LOCALAPPDATA%\mercek\thumbs` disk önbelleğiyle hızlı küçük resimler, **canlı klasör izleme** (yeni dosya geldiğinde bildirim) ve **son 5 klasör** geçmişi.
- **Oturum çoklu seçim ve toplu işlem:** Izgarada kartları hover/`Ctrl`/`Shift` ile seçin (görüntüleyicide `P`, tümü `Ctrl+A`); toplu taşıma, kopyalama, çöp kutusu veya **2 Fotoğraf Karşılaştırma (`K`)** başlatın.
- **Slayt gösterisi (`S`)**, pencereyi üstte tutma iğnesi, tam ekran (`F11`), güvenli yeniden adlandırma (`F2`), Geri Dönüşüm Kutusu'na gönderme (`Delete`) ve **Silmeyi Geri Al (`Ctrl+Z`)**.

### Fotoğraf Görüntüleyici ve Optik Büyüteç
- Akıcı **yakınlaştırma ve kaydırma**, tek tuşla pencereye sığdırma (`F` / `0`) ve `%100` gerçek boyut (`1`).
- Önizlemede `90°` döndürme (`R` / `Shift+R`) ve yatay/dikey çevirme (`H` / `V`).
- **Mercek Büyüteç (`Z` basılı tut):** Fare tekerleğiyle `2.0×`–`6.0×` arasında ayarlanabilen nişangahlı optik inceleme, merkez piksel **`#HEX` renk okuma** ve sol tıkla kopyalama.
- **2 Fotoğraf Karşılaştırma (`K`):** Eşzamanlı zoom/pan destekli yan yana veya perde (split) karşılaştırma, takas (`X`), mod değiştirme (`Tab`/`Boşluk`) ve bölme içi silme.
- **Tek tuşla panoya kopyalama (`Ctrl+C`):** Hem fotoğraflar hem duraklatılmış video kareleri için çalışır.

### Video Oynatıcı ve Hareketli Kare Önizleme
- Büyük dosyalarda takılmasız sarma için 2 MiB parça sınırıyla asenkron **`mercek://` HTTP `206 Partial Content`** akışı.
- **VLC tarzı fare tekerleğiyle ses kontrolü (`±%5`):** Video üzerinde tekerleği çevirerek anlık cam ses göstergesiyle sesi ayarlayın (varsayılan açık; `⋯` menüsünden kapatılabilir).
- **Dinamik en-boy oranlı zaman çubuğu önizlemesi:** Çubuk üzerinde gezinirken dikey (`9:16`), kare (`1:1`) veya yatay (`16:9`) videonun kendi oranına uygun anlık kare gösterir.
- Kare kare ilerleme (`,` / `.`), `±5 sn` atlama (`J` / `L` veya `Shift+←` / `→`), döngü (`O`), oynatma hızı seçimi ve **Geçerli Kareyi PNG Kaydet (`Shift+S`)**.

### Dahili Kırpma ve Video Kesme Stüdyosu (`C`)
- **Fotoğraf kırpma ve aktarım:** 8 tutamaçlı 3×3 kadraj kutusu, oran ön ayarları (`Serbest`, `Orijinal`, `16:9`, `9:16`, `4:3`, `1:1`, `4:5`), döndürme/çevirme işlemlerini diske işleyerek `Ctrl+Shift+S` ile Farklı Kaydet.
- **Video kesme, kadraj kırpma ve ses kaldırma:** `I` / `O` tuşlarıyla başlangıç-bitiş işaretlemeli 10 karelik zaman şeridi, **Sesi Kaldır (`-an`)** seçeneği, kadrajsız kesimlerde kayıpsız `-c copy` modu veya otomatik çift piksel hizalamalı `libx264` / `libvpx-vp9` kodlama.
- **Canlı FFmpeg ilerleme ve iptal:** Video alanını karartmadan araç çubuğunda ve üst ortada gerçek zamanlı ilerleme yüzdesi ile tek tıkla **İptal**.

### Sessiz Akromatik Liquid Glass
- **Uyumlu yüzen denetimler:** Yarı saydam yüzeyler medyanın parlaklığına uyum sağlar; fotoğraf/video alt çubuğunda Kopyala, Farklı Kaydet, **Silme (Çöp Kutusu)** ve üst çubukta **Ayarlar (`Ctrl+,`)** tek tıkla elinizin altındadır.
- **Uygulama içi Ayarlar (`Ctrl+,`):** Windows Varsayılan Uygulama kaydını yönetin (taşınan `.exe` konumunu otomatik algılar), **canlı TR/EN arayüz dilini** (`auto`/`tr`/`en`) değiştirin, tekerlekle ses kontrolünü açıp kapatın ve FFmpeg kurulum durumunu görün.
- **Sol alt medya bilgi şeridi:** `BİÇİM · GENİŞLİK × YÜKSEKLİK · BOYUT` özetini köşede gösterir ve tıklandığında dahili **EXIF bilgili** (JPEG/WebP kamera, lens, ISO, enstantane, diyafram, tarih) dosya bilgi çekmecesini (`I`) açar.

---

## Desteklenen Biçimler

| Kategori | Uzantılar |
| :--- | :--- |
| **Fotoğraf Görüntüleme** | `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.bmp`, `.avif`, `.svg`, `.ico`, `.jfif` |
| **Video Oynatma** | `.mp4`, `.webm`, `.mov`, `.m4v`, `.mkv`, `.ogv` |
| **Fotoğraf Aktarımı** | `.png`, `.jpg` / `.jpeg` / `.jfif`, `.webp`, `.bmp`, `.tiff` / `.tif`, `.gif`, `.ico` |
| **Video Aktarımı** | `.mp4`, `.mov`, `.m4v`, `.mkv` (kayıpsız kopya veya H.264/AAC), `.webm` (VP9/Opus), `.gif` (palet optimize 15 fps) |

---

## Klavye Kısayolları

| Bağlam | Tuş | İşlev |
| :--- | :--- | :--- |
| **Gezinti** | `←` / `→` | Klasördeki önceki / sonraki dosya |
| | `Home` / `End` | İlk / son dosya |
| | `G` / `T` / `I` | Izgara / Alt şerit / Bilgi paneli |
| | `Ctrl+F` | Klasör içinde ara |
| | `Ctrl+O` / `Ctrl+Shift+O` | Dosya aç / Klasör aç |
| | `F5` / `F11` | Klasörü yenile / Tam ekran |
| **Fotoğraf** | `R` / `Shift+R` | 90° sağa / sola döndür |
| | `H` / `V` | Yatay / dikey çevir |
| | `F` / `0` / `1` | Pencereye sığdır / `%100` gerçek boyut |
| | `Z` (basılı tut) + Tekerlek | Mercek büyüteç (`2.0×`–`6.0×`) |
| | `S` | Slayt gösterisi |
| **Video** | `Boşluk` | Oynat / Duraklat |
| | `Tekerlek` | Ses düzeyi (`±%5`, `⋯` menüsünden aç/kapat) |
| | `J` / `L` veya `Shift+←` / `→` | `5 sn` geri / ileri |
| | `,` / `.` | Önceki / sonraki kare |
| | `M` / `O` | Sesi kapat / Döngü |
| | `Shift+S` | Geçerli kareyi PNG kaydet |
| **Düzenleme & Dosya** | `C` | Kırpma / Video Kesme stüdyosu |
| | `I` / `O` (kesme modunda) | Başlangıç / Bitiş noktasını oynatıcı konumuna al |
| | `Ctrl+C` | Fotoğrafı veya video karesini panoya kopyala |
| | `Ctrl+Shift+S` | Farklı Kaydet / Dışa Aktar |
| | `Ctrl+Shift+C` | Tam dosya yolunu kopyala |
| | `P` / `K` | Seçime ekle-çıkar / 2 fotoğraf Karşılaştır |
| | `F2` / `Delete` / `Ctrl+Z` | Yeniden adlandır / Çöp Kutusu / Silmeyi Geri Al |
| | `Ctrl+,` | Ayarlar penceresi (Dil, Varsayılan Uygulama, Tekerlek Sesi, FFmpeg) |
| | `?` / `F1` / `Esc` | Kısayollar penceresi / Açık katmanı kapat |

---

## Kurulum

### 1. Windows 11 (Kurulum Sihirbazı ve Taşınabilir Sürüm)
1. **Önerilen Kurulum (Setup):** [Son Sürüm (Latest Release)](https://github.com/sinandmrc7/mercek/releases/latest) sayfasından `Mercek-v0.3.0-windows-x64-setup.exe` dosyasını indirip çalıştırın.
   - Yönetici izni gerektirmeden `%LOCALAPPDATA%\Mercek` altına kurulur; Başlat Menüsü, Masaüstü kısayolu ve temiz kaldırma desteği içerir.
   - Kurulum bitiminde `HKCU` dosya ilişkilendirmesini otomatik yazar ve fotoğraf/video uzantılarını seçmeniz için doğrudan Windows 11 Varsayılan Uygulamalar ekranını açmayı teklif eder.
2. **Taşınabilir ZIP (İsteğe bağlı):** Kurulumsuz kullanmak isterseniz `Mercek-v0.3.0-windows-x64-portable.zip` arşivini açıp `mercek.exe` dosyasını çalıştırabilirsiniz.
3. **Uygulama İçi Ayarlar (`Ctrl+,`):** Sağ üst araç çubuğundaki dişli simgesiyle veya `Ctrl+,` ile **Ayarlar** penceresini açıp taşınan `.exe` yolunu güncelleyebilir, varsayılan kaydı kaldırabilir, tekerlekle ses kontrolünü açıp kapatabilir ve FFmpeg durumunu kontrol edebilirsiniz.

### 2. Linux x86_64 (Beta — AppImage ve .deb)
1. [Son Sürüm (Latest Release)](https://github.com/sinandmrc7/mercek/releases/latest) sayfasından taşınabilir `.AppImage` ya da Debian/Ubuntu `.deb` paketini indirin:
   ```bash
   # Taşınabilir AppImage (GStreamer medya eklentilerini içinde taşır)
   chmod +x Mercek-v0.3.0-linux-x86_64.AppImage
   ./Mercek-v0.3.0-linux-x86_64.AppImage

   # Debian / Ubuntu (.desktop ve MIME dosya ilişkilendirmeleri dahil)
   sudo apt install ./Mercek-v0.3.0-linux-amd64.deb
   ```
2. **Tam özellik uyumu için isteğe bağlı Linux araçları:**
   - **FFmpeg** (video küçük resimleri, `ffprobe` bilgisi, kesme/kırpma): `sudo apt install ffmpeg`
   - **Panoya kopyalama (`Ctrl+C`):** Wayland için `sudo apt install wl-clipboard`, X11 için `sudo apt install xclip`
   - **`.deb` için video kodekleri:** Dağıtımınızda MP4/H.264 oynatma için gerekirse `gstreamer1.0-plugins-good`, `gstreamer1.0-plugins-bad` ve `gstreamer1.0-libav` paketlerini kurun (AppImage bunları dahili olarak taşır).

### 3. Kaynak Koddan Derleme
**Gereksinimler:**
- **Tüm platformlar:** [Rust](https://rustup.rs/) (kararlı) + [Node.js](https://nodejs.org/) 22+
- **Windows 11:** Microsoft Edge WebView2 Runtime (Windows 11'de yerleşik gelir)
- **Ubuntu / Debian:**
  ```bash
  sudo apt install libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf xdg-utils
  ```

```bash
git clone https://github.com/sinandmrc7/mercek.git
cd mercek
npm install
npx tauri build
```
Windows'ta alternatif olarak `Derle_ve_Ac.bat` dosyasını çalıştırarak Rust birim testlerini doğrulayabilir, release ikili dosyasını derleyip kurulu `%LOCALAPPDATA%\Mercek\mercek.exe` (Setup) veya `%LOCALAPPDATA%\Programs\Mercek\mercek.exe` konumunu güncelleyebilirsiniz.

---

## Mimari ve Güvenlik

- **Özel `mercek://` protokolü (`src-tauri/src/protocol.rs`):** Yerel medyayı belleğe kopyalamadan, parça başına en fazla 2 MiB sınırıyla asenkron HTTP byte-range akışı ve önbellekli küçük resim (Windows'ta `%LOCALAPPDATA%\mercek\thumbs`, Linux'ta `$XDG_CACHE_HOME/mercek/thumbs`) sunar.
- **Kanonik yol sınırı (`src-tauri/src/media.rs`):** Her `/media`, `/thumb`, yeniden adlandırma, çöp kutusu, taşıma/kopyalama kaynağı ve FFmpeg dışa aktarım kaynağı `AllowedRoots` (kullanıcının açtığı klasörler) ve uzantı beyaz listesi üzerinden doğrulanır.
- **Tek örnek IPC (`src-tauri/src/single_instance.rs`):** İşletim sisteminin kriptografik rastgele üreteci (`getrandom`) ile oluşturulan hex nonce ile korunan yerel loopback TCP dinleyicisi (Windows'ta `%LOCALAPPDATA%\mercek\instance.lock`, Linux'ta `0600` izinli `$XDG_RUNTIME_DIR/mercek/instance.lock`).
- **Sıfır telemetri:** Analitik, arka plan ağ çağrısı veya dış hata raporlaması yoktur.

---

## Katkı ve Lisans

Sorun bildirimleri ve pull request'ler memnuniyetle karşılanır — ayrıntılar için [CONTRIBUTING.md](CONTRIBUTING.md), [CHANGELOG.md](CHANGELOG.md) ve [SECURITY.md](SECURITY.md) dosyalarına bakın. Değişiklik göndermeden önce lütfen doğrulayın:
```powershell
npm run build
cargo test --manifest-path src-tauri/Cargo.toml
```

Mercek, [GNU General Public License v3.0](LICENSE) altında sunulan özgür ve açık kaynaklı bir yazılımdır.
