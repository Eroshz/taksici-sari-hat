# Taksici: Sarı Hat

Yatay (**sensorLandscape**) 3D blok/voxel Türk Taksi Simülatörü — Three.js + TypeScript + Vite oyun çekirdeği ve çevrimdışı Native Kotlin `WebViewAssetLoader` Android APK kabuğu.

## İndirme (Android APK)

Hazır imzalı APK dosyasını telefonunuza tek tıkla indirmek için:

- **[taksici-sari-hat-v1.3.apk (~3.2 MB — Doğrudan İndir)](https://github.com/Eroshz/taksici-sari-hat/raw/v1.3.0/releases/taksici-sari-hat-v1.3.apk)**
- Sürüm notları: [Releases v1.3.0](https://github.com/Eroshz/taksici-sari-hat/releases/tag/v1.3.0) (Android 7.0+ / `minSdk 24`, `targetSdk 35`, çevrimdışı, v2/v3 imzalı)

## Özellikler

- **Net HD Grafikler & Piksel-Art Arayüz:** 2 kat yüksek çözünürlüklü prosedürel dokular, anizotropik filtreleme, mipmap, varsayılan Yüksek kalite, net HD aynalar (`384×144` / `256×172`), köşeli ve bevel'lı tam **piksel-art** buton/pedal/direksiyon/ikon takımı.
- **360° Kokpit İçi Serbest Bakış & Geniş Görüş Açısı:** Parmakla sürükleyerek taksi içinde etrafa, yan camlara ve arka koltuğa bakma (`±135°` yatay, `-26°..+30°` dikey, çift dokun veya `◎ ORTALA` ile merkeze dönüş; klavyede `Q`/`X`/`V`). Tam 360° kabin içi (tavan, tavan lambası, B/C sütunları, ön yolcu koltuğu, kapı panelleri, el freni), **3 gerçek zamanlı ayna**, **otomatik vites atma animasyonu** ve **yolcu alma/indirme animasyonu**.
- **Özgün Taksi Döngüsü:** Canlı **3D Taksimetre** (Gündüz / Akşamüstü / Gece `+%30` tarife + VIP çarpanı), sokaktan el kaldıran yolcular, kararlı geri sayımlı **Taksi Durağı Telsizi** (`KABUL / SABİT / PAS`, kabul sonrası mavi `ÇAĞRI` işaretiyle alma noktasına sürüş), sürüş içi diyalog seçimleri, hız radarı, akaryakıt istasyonları ve **Makas Kombosu**.
- **4 Şehir Bölgesi:** Çarşı Meydanı, Sahil Bulvarı, Viyadük & Tünel, Havalimanı Yolu.
- **Garaj & Kariyer:** *Klasik Kuş*, *Şehir Sedanı*, *Turkuaz Konfor (VIP +%40)*, *Sarı Fırtına Turbo*; motor/fren/depo yükseltmeleri, özel plaka, satın alınabilir ayna süsü ve korna tipleri, günlük görevler.
- **Tamamen Çevrimdışı:** Reklamsız, internet izni istemez; sadece titreşim (`VIBRATE`) izni kullanır.

## Kaynaktan APK Derleme

```bash
bash scripts/build-apk.sh
```

Birim testlerini çalıştırmak için:

```bash
npm --prefix web run test
```
