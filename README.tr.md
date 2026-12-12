<p align="center">
  <a href="README.md">English</a> ·
  <b>Türkçe</b>
</p>

<p align="center">
  <img src="src-tauri/icons/128x128@2x.png" alt="Mercek simgesi" width="88" height="88">
</p>

<h1 align="center">Mercek</h1>

<p align="center">
  <b>Windows 11 için hızlı, yerel fotoğraf &amp; video galerisi, oynatıcı ve kesme/kırpma stüdyosu.</b><br>
  Gezgin'den herhangi bir dosyayı açın; klasördeki tüm fotoğraf ve videolar arasında <kbd>←</kbd> <kbd>→</kbd>, <kbd>Boşluk</kbd>, <kbd>C</kbd> ve <kbd>Z</kbd> ile akıcı biçimde gezinin.<br>
  Rust, Tauri v2 ve WebView2 ile geliştirildi.
</p>

<table align="center">
  <tr>
    <td align="center" width="25%"><h3>~12 MB</h3>tek yerel Windows ikili dosyası<br><sub>Tauri v2 · Rust + WebView2</sub></td>
    <td align="center" width="25%"><h3>Fotoğraf + Video</h3>tek kesintisiz klasör akışı<br><sub>10 görsel ve 6 video biçimi</sub></td>
    <td align="center" width="25%"><h3>Kayıpsız Kesme</h3>anında FFmpeg akış kopyalama<br><sub>kadraj kırpma ve biçim aktarımı</sub></td>
    <td align="center" width="25%"><h3>HKCU Kurulum</h3>Windows 11 Varsayılan Uygulama<br><sub>yönetici yetkisi gerekmez · tek betikle kaldır</sub></td>
  </tr>
</table>

<p align="center">
  <a href="https://github.com/sinandmrc7/mercek/releases/latest"><img alt="Son sürüm" src="https://img.shields.io/github/v/release/sinandmrc7/mercek?label=release&labelColor=232326&color=3d3d44"></a>
  <img alt="Windows 11 x64" src="https://img.shields.io/badge/Windows_11-x64-3d3d44?labelColor=232326">
  <img alt="Tauri v2 + Rust" src="https://img.shields.io/badge/Tauri_v2-Rust_%2B_TypeScript-3d3d44?labelColor=232326">
  <a href="LICENSE"><img alt="GPL-3.0 lisansı" src="https://img.shields.io/badge/license-GPL--3.0-3d3d44?labelColor=232326"></a>
</p>

<p align="center">
  <a href="https://github.com/sinandmrc7/mercek/releases/latest"><img alt="Windows için İndir" src="https://img.shields.io/badge/Windows_i%C3%A7in_%C4%B0ndir-232326?style=for-the-badge&logo=windows11&logoColor=white"></a>
  <a href="https://sinandmrc7.github.io/mercek/"><img alt="Proje Sayfası" src="https://img.shields.io/badge/Proje_Sayfas%C4%B1-3d3d44?style=for-the-badge"></a>
</p>

> [!NOTE]
> **İmzasız ikili dosya notu:** Release paketindeki `mercek.exe` henüz ticari bir kod imzalama sertifikasıyla imzalı değildir. İlk açılışta Windows SmartScreen *"Windows kişisel bilgisayarınızı korudu"* uyarısı gösterirse **Ek bilgi → Yine de çalıştır** seçebilir ya da kaynak koddan `Derle_ve_Ac.bat` ile kendiniz derleyebilirsiniz.

> [!TIP]
> **İsteğe bağlı FFmpeg:** Fotoğraflar ve standart HTML5/WebView2 video oynatma hiçbir ek kurulum gerektirmeden çalışır. Video küçük resimleri, ayrıntılı `ffprobe` kodek/FPS bilgileri ve uygulama içi video kesme, kadraj kırpma ve dışa aktarım için FFmpeg (`winget install Gyan.FFmpeg`) kurmanız yeterlidir.

---

## Neden Mercek?

Windows Fotoğraflar uygulaması fotoğraf ve videoların bir arada bulunduğu klasörlerde ağırlaşır, düzenleme araçlarını ayrı ekranlara böler ve klavye odaklı akışı bozar. Mercek bu sürtünmeyi tek bir araçta toplamak için tasarlandı:

- **Mod değiştirmeden karışık klasör gezintisi:** Fotoğraflar ve videolar doğal sıralamayla tek akışta listelenir. Dosya Gezgini'nden bir dosya açtığınızda tüm klasörde kesintisiz gezinebilirsiniz.
- **Tek örnek (single-instance) el değiştirme:** Gezgin'de başka bir dosyaya çift tıkladığınızda yeni pencere açmak yerine, yerel nonce doğrulamalı soket üzerinden mevcut Mercek penceresine aktarır.
- **Quiet Achromatic Liquid Glass:** Arka plandaki medyanın parlaklığına uyum sağlayan yarı saydam yüzeyler, çerçevesiz sürüklenebilir başlık çubuğu ve yerel Windows 11 pencere denetimleri.
- **Dahili kırpma ve kesme stüdyosu:** Ağır video/fotoğraf yazılımlarını açmadan 3×3 kadraj kırpma, kayıpsız video kesme ve modern biçimlere dışa aktarım.

---

## Özellikler

### Galeri ve Gezinti
- **Birleşik klasör taraması:** Doğal sayısal sıralama (`img_2`, `img_10`'dan önce), tür filtreleri (Tümü / Fotoğraflar / Videolar) ve ızgarada anlık arama (`Ctrl+F`).
- **Izgara görünümü (`G`) ve alt şerit (`T`):** `%LOCALAPPDATA%\mercek\thumbs` disk önbelleğiyle hızlı küçük resimler.
- **Slayt gösterisi (`S`)**, pencereyi üstte tutma iğnesi, tam ekran (`F11`), güvenli yeniden adlandırma (`F2`) ve Geri Dönüşüm Kutusu'na gönderme (`Delete`).

### Fotoğraf Görüntüleyici ve Optik Büyüteç
- Akıcı **yakınlaştırma ve kaydırma**, tek tuşla pencereye sığdırma (`F` / `0`) ve `%100` gerçek boyut (`1`).
- Önizlemede `90°` döndürme (`R` / `Shift+R`) ve yatay/dikey çevirme (`H` / `V`).
- **Mercek Büyüteç (`Z` basılı tut):** Fare tekerleğiyle `2.0×`–`6.0×` arasında ayarlanabilen artı göstergeli optik yakın inceleme.
- **Tek tuşla panoya kopyalama (`Ctrl+C`):** Hem fotoğraflar hem duraklatılmış video kareleri için çalışır.

### Video Oynatıcı ve Hareketli Kare Önizleme
- Büyük dosyalarda takılmasız sarma için 2 MiB parça sınırıyla asenkron **`mercek://` HTTP `206 Partial Content`** akışı.
- **Dinamik en-boy oranlı zaman çubuğu önizlemesi:** Çubuk üzerinde gezinirken dikey (`9:16`), kare (`1:1`) veya yatay (`16:9`) videonun kendi oranına uygun anlık kare gösterir.
- Kare kare ilerleme (`,` / `.`), `±5 sn` atlama (`J` / `L` veya `Shift+←` / `→`), döngü (`O`), oynatma hızı seçimi ve **Geçerli Kareyi PNG Kaydet (`Shift+S`)**.

### Dahili Kırpma ve Video Kesme Stüdyosu (`C`)
- **Fotoğraf kırpma ve aktarım:** 8 tutamaçlı 3×3 kadraj kutusu, oran ön ayarları (`Serbest`, `16:9`, `9:16`, `1:1`, `4:5`), döndürme/çevirme işlemlerini diske işleyerek `Ctrl+Shift+S` ile Farklı Kaydet.
- **Video kesme ve kadraj kırpma:** `I` / `O` tuşlarıyla başlangıç-bitiş işaretlemeli 10 karelik zaman şeridi, kadrajsız kesimlerde kayıpsız `-c copy` modu veya otomatik çift piksel hizalamalı `libx264` / `libvpx-vp9` kodlama.
- **Canlı FFmpeg ilerleme ve iptal:** Video alanını karartmadan araç çubuğunda ve üst ortada gerçek zamanlı ilerleme yüzdesi ile tek tıkla **İptal**.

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
| | `J` / `L` veya `Shift+←` / `→` | `5 sn` geri / ileri |
| | `,` / `.` | Önceki / sonraki kare |
| | `M` / `O` | Sesi kapat / Döngü |
| | `Shift+S` | Geçerli kareyi PNG kaydet |
| **Düzenleme & Dosya** | `C` | Kırpma / Video Kesme stüdyosu |
| | `I` / `O` (kesme modunda) | Başlangıç / Bitiş noktasını oynatıcı konumuna al |
| | `Ctrl+C` | Fotoğrafı veya video karesini panoya kopyala |
| | `Ctrl+Shift+S` | Farklı Kaydet / Dışa Aktar |
| | `Ctrl+Shift+C` | Tam dosya yolunu kopyala |
| | `F2` / `Delete` | Yeniden adlandır / Geri Dönüşüm Kutusu'na gönder |
| | `?` / `F1` / `Esc` | Kısayollar penceresi / Açık katmanı kapat |

---

## Kurulum

### 1. Hazır Windows Sürümü (Önerilen)
1. [Son Sürüm (Latest Release)](https://github.com/sinandmrc7/mercek/releases/latest) sayfasından `Mercek-v0.1.0-windows-x64.zip` paketini indirin.
2. Arşivi çıkarıp `mercek.exe` dosyasını doğrudan çalıştırın **veya** Mercek'i Windows 11 Varsayılan Uygulamalar listesine kaydedin (yalnızca kullanıcı düzeyinde `HKCU`, yönetici izni gerektirmez):
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\Varsayilan_Yap.ps1
   ```
   Bu betik uygulamayı `%LOCALAPPDATA%\Programs\Mercek\mercek.exe` konumuna kopyalar, Başlat Menüsü kısayolu oluşturur, desteklenen uzantıları `HKCU` altında kaydeder ve hangi uzantıları Mercek'in açacağını seçebilmeniz için Windows Varsayılan Uygulamalar ekranını açar.
3. Kurulumu ve tüm `HKCU` kayıtlarını istediğiniz zaman temizce kaldırmak için:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\Varsayilan_Kaldir.ps1
   ```

### 2. İsteğe Bağlı FFmpeg Kurulumu
```powershell
winget install Gyan.FFmpeg
```
Kurulumdan sonra `ffmpeg` ve `ffprobe` araçlarının `PATH` üzerinden tanınması için Mercek'i yeniden başlatın.

### 3. Kaynak Koddan Derleme
**Gereksinimler (Windows 11):**
- [Rust](https://rustup.rs/) (kararlı MSVC toolchain)
- [Node.js](https://nodejs.org/) 20+
- Microsoft Edge WebView2 Runtime (Windows 11'de yerleşik gelir)

```powershell
git clone https://github.com/sinandmrc7/mercek.git
cd mercek
npm install
npx tauri build --no-bundle
```
Alternatif olarak `Derle_ve_Ac.bat` dosyasını çalıştırarak Rust birim testlerini doğrulayabilir, release ikili dosyasını derleyip `%LOCALAPPDATA%\Programs\Mercek\mercek.exe` konumunu güncelleyebilirsiniz.

---

## Mimari ve Güvenlik

- **Özel `mercek://` protokolü (`src-tauri/src/protocol.rs`):** Yerel medyayı belleğe kopyalamadan, parça başına en fazla 2 MiB sınırıyla asenkron HTTP byte-range akışı ve önbellekli küçük resim sunar.
- **Kanonik yol sınırı (`src-tauri/src/media.rs`):** Her `/media`, `/thumb`, yeniden adlandırma, çöp kutusu ve dışa aktarma isteği `AllowedRoots` (`fs::canonicalize` + uzantı beyaz listesi) üzerinden doğrulanır.
- **Tek örnek IPC (`src-tauri/src/single_instance.rs`):** `%LOCALAPPDATA%\mercek\instance.lock` içinde oturuma özel rastgele hex nonce ile korunan yerel loopback TCP dinleyicisi.
- **Sıfır telemetri:** Analitik, arka plan ağ çağrısı veya dış hata raporlaması yoktur.

---

## Katkı ve Lisans

Sorun bildirimleri ve pull request'ler memnuniyetle karşılanır. Değişiklik göndermeden önce lütfen doğrulayın:
```powershell
npm run build
cd src-tauri && cargo test
```

Mercek, [GNU General Public License v3.0](LICENSE) altında sunulan özgür ve açık kaynaklı bir yazılımdır.
