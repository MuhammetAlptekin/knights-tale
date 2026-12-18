# KNIGHT’S TALE – Profesyonel ve Detaylı README.md Hazırlama

Mevcut `README.md` dosyasını baştan sona yeniden düzenle. Amacım, KNIGHT’S TALE projesini GitHub üzerinde tanıtan, teknik detaylarını açıklayan, kod örnekleri içeren ve profesyonel görünen kapsamlı bir README hazırlamak.

**ÖNEMLİ:** Öncelikle projedeki mevcut dosyaları ve kodları incele. Gerçekten uygulanmış özellikleri anlat. Henüz tamamlanmamış veya kaynak kodunda bulunmayan özellikleri varmış gibi gösterme. Kod örneklerini doğrudan mevcut projeden al; örnek kodları uydurma.

## 1. Proje Başlığı ve Tanıtım

- Proje adı: KNIGHT’S TALE
- Tür: 2D Top-Down Pixel Art RPG
- Tema: Medieval Fantasy / Adventure
- Teknolojiler: Phaser 3, JavaScript, Vite, HTML5, CSS3
- Platform: Web Browser
- Dil: Türkçe

Başlık altında oyunu anlatan etkileyici ama kısa bir tanıtım yazısı oluştur.

## 2. Proje Görselleri

README içerisinde aşağıdaki görseller için bölümler oluştur:

- Ana menü
- Köy ve açık dünya
- Savaş sistemi
- Mağara ve boss savaşları
- Envanter ve oyun arayüzü

Henüz mevcut olmayan ekran görüntülerini uydurma. Görselleri daha sonra ekleyebilmem için `screenshots/` klasörünü ve örnek Markdown görsel alanlarını hazırla. Görsel dosyası yoksa kırık görsel bağlantısı bırakma.

## 3. Oyunun Özellikleri

Kaynak kodlarını inceleyerek mevcut özellikleri detaylandır:

- Oyuncu hareket sistemi
- Savaş ve kılıç saldırıları
- Düşman yapay zekâsı
- Boss savaşları
- NPC ve diyalog sistemi
- Görev sistemi
- Envanter ve eşya sistemi
- Mağazalar
- Harita ve farklı bölgeler
- Mağara ve özel alanlar
- Ses ve müzik sistemi
- Mini harita
- Oyuncu arayüzü
- Kayıt ve yükleme sistemi
- Ölüm ve yeniden doğma sistemi
- Oyun ayarları

Her özelliğin ne işe yaradığını birkaç cümleyle açıkla. Yalnızca gerçekten mevcut olanları yaz.

## 4. Kullanılan Teknolojiler

Her teknolojinin projede hangi amaçla kullanıldığını açıkla.

Örnek:

| Teknoloji | Kullanım Amacı |
|---|---|
| JavaScript | Oyun mekanikleri ve programlama |
| Phaser 3 | 2D oyun motoru |
| Vite | Geliştirme sunucusu ve build işlemleri |
| HTML5 | Web tabanlı oyun yapısı |
| CSS3 | Arayüz stilleri |

Projede gerçekten kullanılan diğer kütüphaneleri de ekle.

## 5. Proje Dosya Yapısı

Gerçek klasör yapısını inceleyerek README içerisinde ağaç görünümünde göster.

Örnek:

```text
knights-tale/
│
├── public/
│   └── assets/
│
├── src/
│   ├── assets/
│   ├── data/
│   ├── entities/
│   ├── map/
│   ├── scenes/
│   ├── systems/
│   ├── ui/
│   └── main.js
│
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

Bu yalnızca örnektir. Gerçek dosya ve klasör isimlerini kullan. Her ana klasörün görevini açıkla.

## 6. Kod Örnekleri

Bu bölüm özellikle detaylı olsun. Projedeki gerçek kaynak kodlarını inceleyerek aşağıdaki başlıklara uygun kısa ve anlaşılır kod örnekleri ekle:

### Phaser oyun başlatma
- Oyun konfigürasyonu
- Phaser.Game oluşturulması
- Scene tanımlamaları

### Oyuncu sistemi
- Oyuncu sınıfı
- Hareket mekanizması
- Kontrollerin işlenmesi

### Düşman sistemi
- Düşman sınıfı
- Oyuncuyu takip etme veya saldırma mantığı (mevcutsa)

### Görev sistemi
- Görev verilerinin yönetimi
- Görev ilerlemesinin kaydedilmesi (mevcutsa)

### Kayıt sistemi
- LocalStorage kullanımı
- Oyunun kaydedilmesi ve yüklenmesi (mevcutsa)

### Sahne yönetimi
- Sahne değiştirme
- Köy, mağara veya diğer bölgeler arasında geçiş (mevcutsa)

Her kod örneğinin altında:
- Kodun hangi dosyada bulunduğunu yaz.
- Ne yaptığını açıkla.
- Önemli satırların görevini belirt.

Kodları gereksiz yere uzatma. Gerçek kaynak kodundan alınmış, çalışır ve temsil edici örnekler kullan.

## 7. Kurulum ve Çalıştırma

Projeyi bilgisayarına indiren birinin oyunu çalıştırabilmesi için adım adım anlat.

```bash
git clone https://github.com/MuhammetAlptekin/knights-tale.git
cd knights-tale
npm install
npm run dev
```

Geliştirme sunucusunu başlatma ve tarayıcıdan açma işlemini açıkla.

## 8. Production Build

Oyunun dağıtım sürümünü oluşturmak için:

```bash
npm run build
```

Oluşturulan `dist/` klasörünün ne işe yaradığını açıkla.

İsteğe bağlı olarak yerel önizleme komutunu da ekle:

```bash
npm run preview
```

Komutların `package.json` içerisinde gerçekten bulunduğunu doğrula.

## 9. Canlı Demo

GitHub Pages bağlantısını ekle:

https://muhammetalptekin.github.io/knights-tale/

Bağlantıyı **Play KNIGHT’S TALE** şeklinde göster.

## 10. Kayıt Sistemi ve Veri Yönetimi

Kaynak kodlarını inceleyerek kayıt sisteminin çalışma mantığını anlat.

- Kayıtların nerede tutulduğu
- LocalStorage kullanılıp kullanılmadığı
- JSON dışa aktarma ve içe aktarma desteği
- Oyuncu ilerlemesinin hangi verileri içerdiği
- Kayıt sisteminin sınırlamaları

Gerçekte desteklenmeyen özellikleri yazma.

## 11. Kontroller

Oyundaki gerçek tuş atamalarını kaynak kodundan kontrol ederek tablo oluştur.

| Tuş | Görev |
|---|---|
| WASD | Hareket |
| Mouse | Saldırı / etkileşim |
| Q | Kaçınma |
| CTRL | Kalkan |

Bunlar örnektir. Gerçek kontrolleri doğrula ve yalnızca çalışanları listele.

## 12. Geliştirici ve Proje İmzası

README'nin sonuna özel bir imza bölümü ekle.

**Geliştirici:** Muhammet Alperen Alptekin  
**Öğrenci Numarası:** 24YÖBİ1007  
**Proje:** KNIGHT’S TALE  
**GitHub:** MuhammetAlptekin

Şu tarz bir kapanış metni kullan:

"KNIGHT’S TALE, oyun geliştirme, JavaScript ve Phaser 3 teknolojileri kullanılarak geliştirilmiş 2D bir RPG projesidir. Bu proje, oyun geliştirme alanındaki teknik becerileri geliştirmek ve web tabanlı oyun deneyimi oluşturmak amacıyla hazırlanmıştır."

En altta ortalanmış şekilde şu imzayı göster:

```text
KNIGHT’S TALE
Developed by Muhammet Alperen Alptekin
24YÖBİ1007
```

## 13. Tasarım ve Yazım Kuralları

- README tamamen Türkçe olsun.
- GitHub Markdown biçimini kullan.
- Başlıklar düzenli ve hiyerarşik olsun.
- Kod bloklarında doğru programlama dili belirt.
- Tabloları okunabilir şekilde düzenle.
- Gereksiz emoji kullanma.
- Profesyonel, sade ve teknik bir görünüm oluştur.
- İçindekiler bölümü ekle ve başlıklara bağlantı ver.
- Projenin gerçek özelliklerini doğru anlat.
- Uzun ama gereksiz tekrar içermeyen bir dokümantasyon hazırla.

**Son işlem:** Yalnızca `README.md` dosyasını düzenle. Oyun kodlarına, oyun mekaniklerine, ayarlara veya diğer dosyalara dokunma. Son olarak README içerisindeki bağlantıları, komutları, dosya yollarını ve kod örneklerini mevcut projeyle karşılaştırarak kontrol et.
