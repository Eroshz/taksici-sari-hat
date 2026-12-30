# Taksici: Sarı Hat

Yatay (**sensorLandscape**) 3D blok/voxel Türk Taksi Simülatörü — Three.js + TypeScript + Vite oyun çekirdeği ve çevrimdışı Native Kotlin `WebViewAssetLoader` Android APK kabuğu.

## İndirme (Android APK)

Hazır imzalı APK dosyasını telefonunuza tek tıkla indirmek için:

- **[taksici-sari-hat-v1.2.apk (~3.2 MB — Doğrudan İndir)](https://github.com/Eroshz/taksici-sari-hat/raw/v1.2.0/releases/taksici-sari-hat-v1.2.apk)**
- Sürüm notları: [Releases v1.2.0](https://github.com/Eroshz/taksici-sari-hat/releases/tag/v1.2.0) (Android 7.0+ / `minSdk 24`, `targetSdk 35`, çevrimdışı, v2/v3 imzalı)

## Özellikler

- **Geniş Görüş Açılı Yatay 3D Kokpit & Dış Kamera:** Genişletilmiş panoramik FOV (`78°+` kokpit / `68°+` dış), inceltilmiş A-sütunları, yüksek konumlandırılmış **3 gerçek zamanlı ayna**, büyütülmüş **3D + dokunmatik direksiyon**, merkezli hareketli analog kadranlar ve **otomatik vites atma animasyonu** (3D orta konsol vites kolu, direksiyondan vitese uzanan sağ el/kol animasyonu, devir düşüşü, canlı RPM çubuğu ve hareketli `AUTO` vites rozeti).
- **Yolcu Alma / İndirme Animasyonu:** Açılan menteşeli arka sağ kapı, kaldırımdan taksiye yürüyen ve inerken el sallayan eklemli voxel yolcular, dikiz aynasında arka koltuğa oturma animasyonu, kapı açma/kapatma sesleri ve süspansiyon esnemesi.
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
