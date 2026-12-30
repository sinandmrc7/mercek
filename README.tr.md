<p align="center"><a href="README.md">English</a> · <b>Türkçe</b></p>

<p align="center">
  <a href="https://sinandmrc7.github.io/mercek/?lang=tr#film"><img src="docs/readme/film.tr.webp" width="100%" alt="On beş saniyede Mercek: büyüteç, klasörde gezinme, videoyu 10 MB'a sığdırma, benzer kareleri ayıklama"></a>
</p>

<h1 align="center"><img src="docs/assets/icon-256.png" width="44" align="center" alt=""> Mercek</h1>

<p align="center">
  Windows 11 ve Linux için fotoğraf ve video görüntüleyici.<br>
  Bir dosyayı aç, klasörün tamamında <kbd>←</kbd> <kbd>→</kbd> ile gez.
</p>

<p align="center">
  <a href="https://github.com/sinandmrc7/mercek/releases/latest"><b>İndir</b></a> &nbsp;·&nbsp;
  <a href="https://sinandmrc7.github.io/mercek/?lang=tr">Web sitesi ve sesli film</a> &nbsp;·&nbsp;
  <a href="CHANGELOG.md">Neler değişti</a>
</p>

<p align="center">
  <a href="https://github.com/sinandmrc7/mercek/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/sinandmrc7/mercek?label=release&labelColor=232326&color=3d3d44"></a>
  <a href="https://github.com/sinandmrc7/mercek/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/sinandmrc7/mercek/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="GPL-3.0" src="https://img.shields.io/badge/license-GPL--3.0-3d3d44?labelColor=232326"></a>
</p>

Aynı günün fotoğrafları ve videoları çoğu zaman aynı klasöre düşer. Mercek hepsini tek sırada gösterir; kırpmak, kesmek, karşılaştırmak ve ayıklamak için başka program açman gerekmez. Yerel bir uygulamadır (Rust + Tauri), Windows kurulumu yaklaşık 3 MB'tır ve dosyaların bilgisayarından çıkmaz.

<table>
  <tr>
    <td width="50%"><img src="docs/readme/akis.tr.jpg" alt="Tek klasör, tek sıra"><br><b>Tek klasör, tek sıra</b><br>Fotoğraflar ve videolar yan yana, beklediğin sırada: <code>img_2</code>, <code>img_10</code>'dan önce gelir.</td>
    <td width="50%"><img src="docs/readme/buyutec.tr.jpg" alt="Z ile büyüteç"><br><b><kbd>Z</kbd> ile büyüteç</b><br>Fotoğrafın üstünde basılı tut. Tekerlekle 2× ile 6× arasında yaklaş, tıklayınca ortadaki rengi kopyala.</td>
  </tr>
  <tr>
    <td><img src="docs/readme/kesme.tr.jpg" alt="Videoyu sığacak kadar kes"><br><b>Videoyu sığacak kadar kes</b><br>Uçlarını sürükle, 10, 16, 25 ya da 50 MB seç, kopyasını kaydet. Aslına dokunulmaz.</td>
    <td><img src="docs/readme/benzerler.tr.jpg" alt="Birbirine benzeyenleri bul"><br><b>Birbirine benzeyenleri bul</b><br>Peş peşe çekilmiş ve küçültülmüş kareler gruplanır. En büyüğü seçim dışında kalır; neyin gideceğine sen karar verirsin.</td>
  </tr>
</table>

Bunlar da var: iki fotoğrafı yan yana karşılaştırma (<kbd>K</kbd>), silmeyi geri alma (<kbd>Ctrl</kbd>+<kbd>Z</kbd>), toplu taşıma ve kopyalama, her fotoğrafın renk paleti ve çekim bilgileri (<kbd>I</kbd>), kaldığı yerden süren video, video karesini PNG kaydetme, slayt gösterisi, Türkçe ve İngilizce arayüz.

## Kurulum

**Windows 11.** [Son sürümden](https://github.com/sinandmrc7/mercek/releases/latest) `…-windows-x64-setup.exe` dosyasını indir. Yönetici izni istemez. Kurmadan kullanmak istersen taşınabilir `.zip` dosyasını al.

> Dosyalar henüz imzalı değil; ilk açılışta SmartScreen uyarabilir: **Ek bilgi → Yine de çalıştır**. Her sürümün yanında karşılaştırman için `SHA256SUMS.txt` bulunur.

**Linux x86_64 (beta).** Aynı sayfadan AppImage ya da `.deb` paketini al:

```bash
chmod +x Mercek-*-linux-x86_64.AppImage && ./Mercek-*-linux-x86_64.AppImage
# ya da
sudo apt install ./Mercek-*-linux-amd64.deb
```

Video kesme ve kırpma işini **FFmpeg** yapar. Windows paketlerinin içinde gelir ([gyan.dev](https://www.gyan.dev/ffmpeg/builds/) GPL v3 derlemesi; lisansı ve kaynak bağlantısı `ffmpeg` klasöründe), ayrıca kurman gerekmez. Linux'ta `sudo apt install ffmpeg` ile kurulur, yalnız izlemek için gerekmez. Linux'ta panoya kopyalamak için `wl-clipboard` (Wayland) veya `xclip` (X11) da gerekir.

## Güncelleme

0.4.0'dan itibaren Mercek kendini güncelleyebilir: **Ayarlar → Güncelleme**. Yeni sürümü bu depodan indirir, `SHA256SUMS.txt` ile doğrular, programı değiştirir ve baktığın dosyayı yeniden açar. Bir şey ters giderse elindeki sürüm yerinde kalır. `.deb` paketinde bunun yerine indirme sayfası açılır.

Mercek günde bir kez GitHub'dan son sürüm numarasını sorar. Aynı yerden kapatabilirsin.

## Bilmeye değer tuşlar

| | |
| :--- | :--- |
| <kbd>←</kbd> <kbd>→</kbd> | Önceki, sonraki dosya |
| <kbd>G</kbd> · <kbd>T</kbd> · <kbd>I</kbd> | Izgara · film şeridi · dosya bilgisi |
| <kbd>Z</kbd> (basılı) | Büyüteç |
| <kbd>C</kbd> | Fotoğrafı kırp, videoyu kes |
| <kbd>P</kbd> · <kbd>K</kbd> | Dosyayı seç · iki fotoğrafı karşılaştır |
| <kbd>Boşluk</kbd> · <kbd>,</kbd> <kbd>.</kbd> | Oynat · bir kare ilerle |
| <kbd>Ctrl</kbd>+<kbd>C</kbd> | Fotoğrafı ya da videodaki kareyi kopyala |
| <kbd>Delete</kbd> · <kbd>Ctrl</kbd>+<kbd>Z</kbd> | Geri Dönüşüm Kutusu · geri getir |
| <kbd>?</kbd> | Bütün kısayollar, uygulamanın içinde |

<details>
<summary>Bütün kısayollar</summary>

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

</details>

<details>
<summary>Desteklenen biçimler</summary>

| Kategori | Uzantılar |
| :--- | :--- |
| **Fotoğraf Görüntüleme** | `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.bmp`, `.avif`, `.svg`, `.ico`, `.jfif` |
| **Video Oynatma** | `.mp4`, `.webm`, `.mov`, `.m4v`, `.mkv`, `.ogv` |
| **Fotoğraf Aktarımı** | `.png`, `.jpg` / `.jpeg` / `.jfif`, `.webp`, `.bmp`, `.tiff` / `.tif`, `.gif`, `.ico` |
| **Video Aktarımı** | `.mp4`, `.mov`, `.m4v`, `.mkv` (kayıpsız kopya veya H.264/AAC), `.webm` (VP9/Opus), `.gif` (palet optimize 15 fps) |

</details>

## Kaynaktan derleme

[Rust](https://rustup.rs/) (stable) ve [Node.js](https://nodejs.org/) 22+ gerekir. Ubuntu/Debian'da ayrıca `libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf xdg-utils`.

```bash
git clone https://github.com/sinandmrc7/mercek.git
cd mercek
npm install
npx tauri build
```

Windows'ta `Derle_ve_Ac.bat` testleri çalıştırır, derler ve uygulamayı açar.

## Gizlilik ve güvenlik

Telemetri, hesap ve çökme raporu yok. Ağa yalnız yukarıdaki sürüm sorgusu ve sen güncelleme istediğinde indirme için çıkar.

<details>
<summary>Nasıl çalışıyor</summary>

- **`mercek://` protokolü** ([`protocol.rs`](src-tauri/src/protocol.rs)) yerel dosyaları en çok 2 MiB'lık parçalarla okur; büyük videolar belleğe kopyalanmadan hızlı sarılır.
- **Yol denetimi** ([`media.rs`](src-tauri/src/media.rs)): okunan, adı değişen, taşınan, silinen ve dışa aktarılan her kaynak, senin açtığın bir klasörün içinde ve izinli uzantıda olmak zorundadır.
- **Tek pencere** ([`single_instance.rs`](src-tauri/src/single_instance.rs)): açılan ikinci dosya, rastgele anahtarla korunan yerel bir bağlantıyla açık pencereye geçer.
- **Güncelleyici** ([`updater.rs`](src-tauri/src/updater.rs)) yalnız bu deponun sürüm dosyalarını HTTPS üzerinden alır ve SHA-256 ile doğrular. Dosyalar ayrı bir anahtarla imzalanmaz.
- **Benzerler** ([`similar.rs`](src-tauri/src/similar.rs)) küçük bir görsel özet, renk ve oranı karşılaştırır; hepsi bilgisayarında olur.

</details>

Hata bildirimi ve katkılar açık: [CONTRIBUTING](CONTRIBUTING.md) · [SECURITY](SECURITY.md). Mercek, [GPL-3.0](LICENSE) lisanslı özgür yazılımdır.
