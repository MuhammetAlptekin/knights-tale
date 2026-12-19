# KNIGHT’S TALE
### 2D Top-Down Pixel Art RPG – Medieval Fantasy Adventure

**KNIGHT’S TALE**, orta çağ fantastik dünyasında geçen; keşif, savaş, görev tamamlama ve karakter gelişimi mekaniklerini bir araya getiren, JavaScript ve Phaser 3 kullanılarak geliştirilen 2D piksel sanat tarzında bir RPG oyunudur.

---

## 1. Proje Fikri ve Amacı

KNIGHT’S TALE projesinin temel fikri, oyunculara orta çağ döneminden esinlenen fantastik bir dünyada macera deneyimi sunmaktır. Oyuncu, bir şövalyeyi kontrol ederek farklı bölgeleri keşfeder, köylerdeki karakterlerle iletişim kurar, kendisine verilen görevleri tamamlar ve karşısına çıkan düşmanlarla mücadele eder.

Oyunun dünyası yalnızca savaş mekaniklerinden oluşmamaktadır. Keşif, hikâye anlatımı, karakterlerle etkileşim ve oyuncunun oyun içerisindeki ilerlemesi de deneyimin önemli parçalarını oluşturur. Oyuncunun farklı alanlara geçiş yapabilmesi, mağaraları keşfetmesi ve güçlü boss karakterleriyle karşılaşması oyunun macera yönünü desteklemektedir.

Projenin geliştirilmesindeki temel amaç, web tarayıcısı üzerinden oynanabilen, kendi oyun dünyasına, karakterlerine ve mekaniklerine sahip bir 2D RPG oluşturmaktır. Bu süreçte JavaScript ile programlama, Phaser 3 oyun motoru, sahne yönetimi, oyun mekaniği tasarımı ve kullanıcı arayüzü geliştirme konularında uygulamalı deneyim kazanılması hedeflenmiştir.

## 2. Oyunun Genel Yapısı

KNIGHT’S TALE, yukarıdan görünüşlü (Top-Down) bir kamera perspektifine sahiptir. Oyuncu karakteri oyun dünyasında serbestçe hareket ederek farklı alanları keşfedebilir.

Oyunun temel yapısını oluşturan sistemler şunlardır:

- **Karakter Kontrolü:** Oyuncunun şövalye karakterini hareket ettirmesi ve oyun dünyasıyla etkileşim kurması.
- **Savaş Mekanikleri:** Düşmanlarla yakın dövüş gerçekleştirilmesi ve saldırılardan kaçınılması.
- **Düşman Sistemi:** Oyuncuya karşı saldırı gerçekleştiren farklı düşman karakterlerinin bulunması.
- **Boss Savaşları:** Normal düşmanlardan daha güçlü ve özel saldırı mekaniklerine sahip karakterlerle mücadele edilmesi.
- **Görev Sistemi:** Oyuncunun hikâye doğrultusunda görevleri tamamlayarak ilerlemesi.
- **NPC Etkileşimleri:** Oyun dünyasındaki karakterlerle diyalog kurulması.
- **Envanter Sistemi:** Oyuncunun oyun içerisinde elde ettiği eşyaların yönetilmesi.
- **Kayıt Sistemi:** Oyuncunun ilerlemesinin saklanması ve daha sonra devam edilebilmesi.
- **Ses Sistemi:** Oyun atmosferine uygun müziklerin ve ses efektlerinin kullanılması.

## 3. Görsel Dil ve Tasarım Yaklaşımı

### 3.1. Genel Görsel Tarz

Oyunda 2D Top-Down Pixel Art tasarım anlayışı benimsenmiştir. Piksel sanat tarzı, özellikle eski dönem rol yapma oyunlarından ve retro macera oyunlarından esinlenmektedir.

Bu tasarım yaklaşımının tercih edilmesindeki temel neden, orta çağ atmosferini sade ancak karakteristik bir görsel dille yansıtabilmektir. Karakterler, düşmanlar, yapılar ve çevresel nesneler aynı piksel sanat estetiği içerisinde tasarlanmıştır.

Oyun dünyasında köyler, kaleler, mağaralar, orman alanları ve fantastik bölgeler gibi farklı mekânlar bulunmaktadır. Her bölgenin kendi atmosferine sahip olması ve oyuncunun bulunduğu alanı görsel olarak ayırt edebilmesi amaçlanmıştır.

### 3.2. Renk Paleti

Oyunun renk paleti, orta çağ ve fantastik dünya temasını destekleyecek şekilde oluşturulmuştur. Farklı bölgelerde farklı renk tonları kullanılarak çevresel çeşitlilik sağlanmıştır.

| Renk | Kullanım Alanı |
|---|---|
| Kahverengi | Ahşap yapılar, toprak ve doğal çevre |
| Gri | Taş duvarlar, kaleler ve mağaralar |
| Yeşil | Doğal alanlar ve bitki örtüsü |
| Beyaz | Kar ve kış atmosferi |
| Açık mavi | Soğuk çevre atmosferi ve bazı görsel detaylar |
| Kırmızı | Çatı, bayrak ve mimari vurgular |
| Koyu tonlar | Mağaralar, karanlık alanlar ve boss bölgeleri |

Özellikle kar temalı alanlarda beyaz ve açık mavi tonlarının kullanılmasıyla diğer bölgelerden farklı bir atmosfer oluşturulmuştur. Mağara ve boss alanlarında ise daha koyu renkler tercih edilerek tehlike ve mücadele hissi desteklenmiştir.

### 3.3. Karakter ve Çevre Tasarımı

Oyuncu karakteri bir şövalye olarak tasarlanmıştır. Oyuncunun hareket, saldırı ve diğer etkileşimleri oyun içerisindeki animasyonlarla desteklenmektedir.

NPC karakterleri, düşmanlar, hayvanlar ve bosslar farklı sınıflar üzerinden yönetilmektedir. Böylece her karakterin kendine ait davranış ve özelliklerinin bulunması sağlanmıştır.

Çevre tasarımında ise köy evleri, kaleler, taş yapılar, yollar, mağara alanları ve çeşitli dekoratif nesneler kullanılmıştır. Ayrıca çevresel atmosferi güçlendirmek için duman ve diğer görsel efekt sistemlerinden yararlanılmıştır.

### 3.4. Yazı Tipleri ve Kullanıcı Arayüzü

Oyunun kullanıcı arayüzü, genel görsel tasarımla uyumlu olacak şekilde hazırlanmıştır. Menü ekranları, envanter, mini harita, görev bilgileri ve oyun içi göstergeler oyuncunun ihtiyaç duyduğu bilgilere kolayca ulaşmasını amaçlamaktadır.

Arayüz tasarımında okunabilirlik ve kullanım kolaylığı ön planda tutulmuştur. Oyun ekranının gereksiz bilgilerle doldurulmaması ve oyuncunun dikkatinin oyun dünyasında kalması hedeflenmiştir.

Yazı tipleri ve metin stilleri de oyun atmosferini bozmayacak şekilde düzenlenmiştir.

## 4. Görsellerin Üretilmesi ve Kullanımı

Projede kullanılan görsel içerikler, piksel sanat tasarım anlayışına uygun olarak hazırlanmıştır. Karakterler, çevre nesneleri ve harita detaylarında görsel bütünlük sağlanması hedeflenmiştir.

Proje içerisinde bulunan `src/assets/PixelArtGenerator.js` dosyası, piksel sanat görsellerinin oluşturulmasıyla ilgili yardımcı işlevler için kullanılmaktadır.

Görsel üretimi ve düzenleme sürecinde dikkat edilen temel noktalar şunlardır:

- Karakter ve çevre tasarımlarının aynı görsel stile sahip olması.
- Oyun dünyasının orta çağ temasını yansıtması.
- Farklı bölgelerin renk ve atmosfer bakımından birbirinden ayrılması.
- Karakterlerin ve nesnelerin oyun içerisinde kolayca tanınabilmesi.
- Görsel efektlerin oyun atmosferini desteklemesi.
- Harita ve çevre tasarımlarının oynanabilir alanlarla uyumlu olması.

## 5. Kullanılan Teknolojiler ve Kütüphaneler

Projenin geliştirilmesinde web tabanlı oyun geliştirmeye uygun teknolojiler tercih edilmiştir.

### 5.1. JavaScript

JavaScript, projenin temel programlama dilidir. Oyuncu hareketleri, düşman davranışları, savaş mekanikleri, görev yönetimi, sahne geçişleri ve oyun içi sistemlerin büyük bölümü JavaScript ile geliştirilmiştir.

Nesne yönelimli programlama yaklaşımından yararlanılarak oyuncu, düşman ve NPC gibi oyun nesneleri ayrı sınıflar üzerinden yönetilmiştir.

### 5.2. Phaser 3

Phaser 3, projenin temel 2D oyun motorudur. Oyun sahnelerinin oluşturulması, karakterlerin ekrana çizilmesi, animasyonların yönetilmesi, fizik işlemleri ve kullanıcı etkileşimleri için kullanılmaktadır.

Phaser 3 sayesinde oyun dünyası ve oyun mekanikleri tarayıcı üzerinde çalışabilecek şekilde geliştirilmiştir.

### 5.3. Vite

Vite, projenin geliştirme ortamını ve derleme işlemlerini yönetmek için kullanılmaktadır.

Geliştirme sürecinde yerel sunucu oluşturulmasını, JavaScript dosyalarının yönetilmesini ve oyunun dağıtım sürümünün hazırlanmasını sağlar.

### 5.4. HTML5 ve CSS3

HTML5, oyunun tarayıcı ortamında çalışmasını sağlayan temel web altyapısında kullanılmaktadır. CSS3 ise web sayfasının ve arayüzün görsel düzenlemelerinde görev almaktadır.

### 5.5. LocalStorage

LocalStorage, tarayıcı içerisinde yerel veri saklamak için kullanılan web teknolojisidir. Projedeki kayıt sistemi kapsamında oyuncunun oyun ilerlemesinin saklanması amacıyla kullanılmaktadır.

### Teknoloji Tablosu

| Teknoloji | Projedeki Görevi |
|---|---|
| JavaScript | Oyun mantığı ve mekanikler |
| Phaser 3 | 2D oyun motoru |
| Vite | Geliştirme ve derleme ortamı |
| HTML5 | Web altyapısı |
| CSS3 | Arayüz düzenlemeleri |
| LocalStorage | Yerel veri saklama |

## 6. Proje Dosya Yapısı ve Modüler Mimari

Proje, farklı oyun sistemlerinin birbirinden ayrılmasını sağlayan modüler bir dosya yapısına sahiptir. Bu yapı, kodların daha düzenli tutulmasına ve geliştirme sürecinde ilgili sistem üzerinde bağımsız çalışılmasına yardımcı olmaktadır.

```text
knights-tale/
│
├── public/
│
├── src/
│   ├── assets/
│   │   └── PixelArtGenerator.js
│   │
│   ├── data/
│   │   ├── items.js
│   │   └── shops.js
│   │
│   ├── entities/
│   │   ├── Animal.js
│   │   ├── CaveBoss.js
│   │   ├── CompanionGuard.js
│   │   ├── DarkOverlordBoss.js
│   │   ├── Knight.js
│   │   ├── NPC.js
│   │   └── entity.js
│   │
│   ├── map/
│   │   ├── CaveMap.js
│   │   ├── PortalMap.js
│   │   └── VillageMap.js
│   │
│   ├── scenes/
│   │   ├── CaveScene.js
│   │   ├── CreditsScene.js
│   │   ├── InteriorScene.js
│   │   ├── MainMenuScene.js
│   │   ├── PortalRealmScene.js
│   │   ├── ThroneRoomScene.js
│   │   ├── UIScene.js
│   │   └── VillageScene.js
│   │
│   ├── systems/
│   │   ├── BossBalance.js
│   │   ├── ChimneySmokeSystem.js
│   │   ├── CinematicDialogueManager.js
│   │   ├── GameState.js
│   │   ├── MusicManager.js
│   │   ├── ProjectileSystem.js
│   │   ├── SaveManager.js
│   │   ├── SoundFX.js
│   │   └── WorldAtmosphere.js
│   │
│   ├── ui/
│   │   ├── CinematicDialogueUI.js
│   │   ├── DeathScreenUI.js
│   │   ├── GameHUD.js
│   │   ├── InventoryUI.js
│   │   ├── MinimapUI.js
│   │   ├── PauseMenuUI.js
│   │   ├── SettingsModal.js
│   │   └── ShopUI.js
│   │
│   └── main.js
│
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

### Klasörlerin Görevleri

**assets:** Görsel üretimiyle ilgili yardımcı dosyaları içerir.

**data:** Oyun içerisinde kullanılan eşya ve mağaza verilerini barındırır.

**entities:** Oyuncu, NPC, hayvan, düşman ve boss gibi oyun karakterlerinin sınıflarını içerir.

**map:** Oyun bölgelerinin harita yapılarını oluşturur.

**scenes:** Ana menü, köy, mağara, iç mekânlar ve diğer oyun sahnelerinin yönetildiği bölümdür.

**systems:** Kayıt, müzik, ses, oyun durumu, atmosfer ve diğer temel oyun sistemlerini içerir.

**ui:** Envanter, mini harita, oyun HUD sistemi, duraklatma menüsü ve mağaza gibi kullanıcı arayüzü bileşenlerini barındırır.

**main.js:** Oyunun başlangıç dosyasıdır.

## 7. Kodlama ve Yazılım Mimarisi

Projede oyun sistemlerinin birbirinden ayrılması için sınıf tabanlı ve modüler bir yazılım yaklaşımı kullanılmıştır.

Örneğin oyuncu, düşman ve NPC karakterleri ayrı dosyalarda tanımlanmıştır. Bu sayede karakterlerin özellikleri ve davranışları kendi sınıfları içerisinde yönetilebilir.

### 7.1. Oyuncu Sınıfı

`src/entities/Knight.js` dosyasında bulunan Knight sınıfı, oyuncu karakterinin temel yapısını ve davranışlarını yönetir.

Oyuncu sınıfının ayrı tutulması sayesinde karakter hareketleri, saldırı davranışları ve oyuncuya ait diğer özellikler tek bir yapı üzerinden düzenlenebilir.

### 7.2. Düşman ve Boss Sınıfları

`src/entities/` klasörü içerisinde bulunan düşman ve boss sınıfları, oyun dünyasındaki farklı karakterleri temsil eder.

`CaveBoss.js` ve `DarkOverlordBoss.js` gibi dosyalar, özel boss karakterlerinin yönetilmesi için ayrı yapılar sunmaktadır.

### 7.3. Sahne Yönetimi

Phaser 3 Scene yapısı kullanılarak oyun farklı sahnelere ayrılmıştır.

Örneğin:

- `MainMenuScene.js`: Ana menü.
- `VillageScene.js`: Köy bölgesi.
- `CaveScene.js`: Mağara bölgesi.
- `InteriorScene.js`: İç mekânlar.
- `PortalRealmScene.js`: Portal dünyası.
- `ThroneRoomScene.js`: Taht odası.
- `CreditsScene.js`: Kapanış ve jenerik ekranı.

Bu yaklaşım, oyun dünyasının farklı bölümlerinin bağımsız şekilde yönetilmesine yardımcı olmaktadır.

### 7.4. Kayıt ve Oyun Durumu

`SaveManager.js` kayıt işlemlerini yönetirken `GameState.js` oyun durumuyla ilgili verilerin yönetilmesinde kullanılmaktadır.

Bu sistemlerin ayrı dosyalarda bulunması, kayıt işlemlerinin oyun mekaniklerinden bağımsız şekilde düzenlenmesini sağlar.

## 8. Oyun Atmosferi ve Ses Tasarımı

KNIGHT’S TALE içerisinde ses ve müzik kullanımı, oyuncunun oyun dünyasına daha fazla bağlanmasını sağlamak amacıyla tasarlanmıştır.

Müzik sistemi, farklı oyun bölgelerine ve durumlarına uygun müziklerin yönetilmesini sağlar. Savaş, mağara, köy ve diğer alanlarda atmosferi destekleyen ses içerikleri bulunmaktadır.

`MusicManager.js` müzik yönetiminden, `SoundFX.js` ise ses efektleriyle ilgili işlemlerden sorumludur.

`WorldAtmosphere.js` ve `ChimneySmokeSystem.js` gibi sistemler ise çevresel atmosferin güçlendirilmesine yardımcı olur.

Bu sistemler sayesinde oyun yalnızca görsel olarak değil, ses ve çevre efektleri bakımından da kendi atmosferini oluşturmayı hedeflemektedir.

## 9. Kurulum ve Çalıştırma

Projeyi yerel bilgisayarınızda çalıştırabilmek için öncelikle Node.js ve npm kurulu olmalıdır.

### 9.1. Projeyi İndirme

Terminal veya CMD üzerinden aşağıdaki komutu çalıştırın:

```bash
git clone https://github.com/MuhammetAlptekin/knights-tale.git
```

### 9.2. Proje Klasörüne Girme

```bash
cd knights-tale
```

### 9.3. Gerekli Paketleri Yükleme

```bash
npm install
```

### 9.4. Geliştirme Sunucusunu Başlatma

```bash
npm run dev
```

Terminalde görüntülenen yerel adres üzerinden oyun tarayıcıda açılabilir.

## 10. Build ve Dağıtım

Projenin dağıtıma hazır sürümünü oluşturmak için aşağıdaki komut kullanılır:

```bash
npm run build
```

Bu işlem sonucunda `dist/` klasörü oluşturulur. Bu klasör, oyunun production ortamında çalıştırılması için gerekli derlenmiş dosyaları içerir.

Oluşturulan sürümü yerel ortamda kontrol etmek için:

```bash
npm run preview
```

Proje GitHub Pages üzerinden yayınlanmaktadır.

**Canlı Oyun:** [KNIGHT’S TALE](https://muhammetalptekin.github.io/knights-tale/)

**GitHub Deposu:** [github.com/MuhammetAlptekin/knights-tale](https://github.com/MuhammetAlptekin/knights-tale)

## 11. Geliştirme Sürecinde Kullanılan Yaklaşım

Projenin geliştirilmesi sırasında oyun sistemleri ayrı modüller hâlinde ele alınmıştır. Öncelikle oyun altyapısı ve sahneler oluşturulmuş, ardından karakterler, haritalar, savaş mekanikleri, kullanıcı arayüzü ve diğer sistemler geliştirilmiştir.

Geliştirme sürecinde dikkat edilen temel konular:

- Kodların modüler ve düzenli olması.
- Oyun sistemlerinin birbirinden ayrılması.
- Farklı sahnelerin bağımsız yönetilmesi.
- Kullanıcı arayüzünün oyun dünyasıyla uyumlu olması.
- Oyun atmosferinin görsel ve işitsel unsurlarla desteklenmesi.
- Web tarayıcısında çalışabilecek bir yapı oluşturulması.

## 12. Geliştirici Bilgileri ve Proje İmzası

**Proje Adı:** KNIGHT’S TALE

**Proje Türü:** 2D Top-Down Pixel Art RPG

**Geliştirici:** Muhammet Alperen Alptekin

**Öğrenci Numarası:** 24YÖBİ1007

**Programlama Dili:** JavaScript

**Oyun Motoru:** Phaser 3

**GitHub:** [MuhammetAlptekin](https://github.com/MuhammetAlptekin)

---

<div align="center">

# KNIGHT’S TALE

**Developed by Muhammet Alperen Alptekin**

**24YÖBİ1007**

*Medieval Fantasy. Adventure. Survival.*

</div>
