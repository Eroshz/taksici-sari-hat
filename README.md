# Taksici: Sarı Hat

Yatay (**sensorLandscape**) 3D blok/voxel Türk Taksi Simülatörü — Three.js + TypeScript + Vite oyun çekirdeği ve çevrimdışı Native Kotlin `WebViewAssetLoader` Android APK kabuğu.

## İndirme (Android APK)

Hazır imzalı APK dosyasını telefonunuza tek tıkla indirmek için:

- **[taksici-sari-hat-v1.1.apk (~3.1 MB — Doğrudan İndir)](https://github.com/Eroshz/taksici-sari-hat/raw/v1.1.0/releases/taksici-sari-hat-v1.1.apk)**
- Sürüm notları: [Releases v1.1.0](https://github.com/Eroshz/taksici-sari-hat/releases/tag/v1.1.0) (Android 7.0+ / `minSdk 24`, `targetSdk 35`, çevrimdışı, v2/v3 imzalı)

## Özellikler

- **Yatay 3D Kokpit & Dış Kamera:** Panoramik ön cam, dönen 3D direksiyon ve sürücü kolları, merkezli hareketli analog kadranlar, **otomatik vites atma animasyonu** (3D orta konsol vites kolu, direksiyondan vitese uzanan sağ el/kol animasyonu, devir düşüşü, canlı devir çubuğu ve hareketli `AUTO` vites rozeti), sallanan Nazar Boncuğu / Tesbih / Zar ve **3 gerçek zamanlı ayna** (dikiz + sol/sağ yan aynalar).
- **Özgün Taksi Döngüsü:** Canlı **3D Taksimetre** (Gündüz / Akşamüstü / Gece `+%30` tarife + VIP çarpanı), sokaktan el kaldıran yolcular, **Taksi Durağı Telsizi** (`KABUL / SABİT / PAS`), sürüş içi diyalog seçimleri (klima, radyo, güzergâh), hız radarı, akaryakıt istasyonları ve **Makas Kombosu**.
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
