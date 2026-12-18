KNIGHT’S TALE
2D Top-Down Pixel Art RPG | Medieval Fantasy Adventure

KNIGHT’S TALE, JavaScript ve Phaser 3 kullanılarak geliştirilen, orta çağ fantastik dünyasında geçen 2D rol yapma oyunudur. Oyuncular; köyleri keşfeder, NPC'lerle etkileşime girer, görevleri tamamlar, düşmanlarla savaşır ve güçlü bosslarla karşılaşır.



KNIGHT’S TALE – Live Demo
İçindekiler
- Proje Hakkında
- Oyun Özellikleri
- Kullanılan Teknolojiler
- Proje Dosya Yapısı
- Kod Örnekleri
- Kurulum
- Oyunu Çalıştırma
- Build İşlemi
- Oyun Kontrolleri
- Kayıt Sistemi
- Geliştirici
Proje Hakkında
KNIGHT’S TALE, keşif, savaş, görev tamamlama ve karakter gelişimi üzerine kurulu bir RPG projesidir.

Oyun dünyası farklı bölgelerden oluşur. Oyuncular köyleri, mağaraları ve özel alanları keşfederek hikâyede ilerler. NPC karakterleriyle etkileşime girerek görevler alabilir, düşmanlarla mücadele edebilir ve oyun içindeki ilerlemelerini kaydedebilir.

Proje, web tarayıcısı üzerinden oynanabilecek şekilde geliştirilmiştir.
Oyun Özellikleri
Keşif ve Harita Sistemi
- 2D top-down kamera perspektifi
- Farklı oyun bölgeleri ve haritalar
- Köy, mağara ve özel alanlar
- Bölümler arasında sahne geçişleri
- Mini harita sistemi
Savaş Sistemi
- Oyuncu yakın dövüş sistemi
- Düşman saldırıları
- Boss savaşları
- Saldırı ve hasar mekanikleri
- Savaş efektleri ve animasyonlar
Görev Sistemi
- Hikâyeye bağlı görev ilerlemesi
- NPC üzerinden etkileşim
- Görev tamamlama ve ödül mekanikleri
Karakter ve Envanter
- Oyuncu karakteri
- Eşya ve envanter yönetimi
- Oyun içi mağazalar
- Karakter ilerlemesi
Ses ve Atmosfer
- Bölgelere özel arka plan müzikleri
- Savaş ve etkileşim sesleri
- Çevresel atmosfer efektleri
- Oyun içi arayüz ve ayarlar
Kullanılan Teknolojiler
Teknoloji	Kullanım Alanı
JavaScript	Oyun mekanikleri ve programlama
Phaser 3	2D oyun motoru
Vite	Geliştirme sunucusu ve derleme
HTML5	Web tabanlı oyun altyapısı
CSS3	Arayüz tasarımı
LocalStorage	Yerel kayıt sistemi

Kod Örnekleri
1. Phaser Oyun Başlatma
Dosya: src/main.js
import Phaser from 'phaser';


Phaser kütüphanesi oyunun temel motorunu sağlar. Sahne yönetimi, fizik, animasyon ve oyun döngüsü bu altyapı üzerinden yürütülür.
2. Oyuncu Sistemi
Dosya: src/entities/Knight.js

Knight sınıfı oyuncu karakterinin oyun içerisindeki davranışlarını yönetir. Hareket, saldırı ve karakter etkileşimleri bu sınıf içerisinde düzenlenir.
3. Düşman ve Boss Sistemi
Dosyalar:
- src/entities/CaveBoss.js
- src/entities/DarkOverlordBoss.js
Boss sınıfları özel düşman davranışlarını ve boss karşılaşmalarını yönetir.
4. Harita Sistemi
Dosyalar:
- src/map/VillageMap.js
- src/map/CaveMap.js
- src/map/PortalMap.js
Harita dosyaları oyun bölgelerinin oluşturulmasını ve çevresel düzenlemeleri sağlar.
5. Kayıt Sistemi
Dosya: src/systems/SaveManager.js

SaveManager oyun ilerlemesinin kaydedilmesi ve tekrar yüklenmesi için kullanılan sistemdir.
6. Müzik Sistemi
Dosya: src/systems/MusicManager.js

MusicManager oyun sahnelerine ve oyun durumuna bağlı müzik yönetimini sağlar.
Kurulum
Projeyi bilgisayarınıza indirmek için:
git clone https://github.com/MuhammetAlptekin/knights-tale.git


Proje klasörüne geçin:
cd knights-tale


Gerekli paketleri yükleyin:
npm install


Oyunu Çalıştırma
Geliştirme sunucusunu başlatın:
npm run dev


Terminalde gösterilen yerel adresi tarayıcıda açarak oyunu çalıştırabilirsiniz.
Build İşlemi
Production sürümünü oluşturmak için:
npm run build


Bu işlem sonucunda dist/ klasörü oluşturulur.

Build edilmiş sürümü yerel ortamda önizlemek için:
npm run preview


Oyun Kontrolleri
Tuş	İşlev
WASD	Karakter hareketi
Q	Kaçınma
CTRL	Kalkan
Kayıt Sistemi
Oyun ilerlemesi yerel kayıt altyapısı üzerinden yönetilir.
- Oyuncu ilerlemesinin saklanması
- Kayıt verilerinin tekrar yüklenmesi
- Yerel kayıt yönetimi
- JSON kayıt işlemleri
Kayıt sistemi tarayıcı tabanlıdır. Bu nedenle kayıtlar farklı tarayıcılar veya cihazlar arasında otomatik olarak senkronize edilmez.
Geliştirici
Muhammet Alperen Alptekin
- Öğrenci Numarası: 24YÖBİ1007
- GitHub: MuhammetAlptekin
- Proje: KNIGHT’S TALE
