# 🎬 FilmDiziTakip - Yeni Nesil Sosyal Sinema Platformu

**FilmDiziTakip**, sinema tutkunlarının izledikleri içerikleri takip edebileceği, yapay zeka destekli öneriler alabileceği, arkadaşlarıyla anlık mesajlaşabileceği ve sinefil bilgilerini "Trivia" ile test edebileceği modern bir web uygulamasıdır.

Bu proje, **React (Vite)**, **Node.js**, **MySQL** ve **Socket.io** teknolojileri kullanılarak geliştirilmiştir.

---

## 🚀 Özellikler

### 🌟 Sosyal Etkileşim & İletişim
- **Canlı Sohbet (Real-time Chat):** Socket.io altyapısı ile kullanıcılar arası anlık mesajlaşma, "yazıyor..." ve "görüldü" özellikleri.
- **Takip Sistemi:** Arkadaşlarını takip et, kim ne izliyor anında haberdar ol.
- **Akış (Feed):** Takip ettiğin kişilerin yorumlarını, favorilerini ve izleme geçmişini ana sayfada gör.
- **Bildirimler:** Yeni mesaj, takip isteği veya yorum beğenisi geldiğinde anlık bildirimler.

### 🧠 Yapay Zeka & Keşif
- **"Ne İzlesem?" (Surprise Me):** Kararsız kaldığında tür ve puana göre rastgele, nokta atışı öneriler.
- **Akıllı Öneriler:** İzleme geçmişine ve favorilerine dayalı kişiselleştirilmiş film/dizi tavsiyeleri.
- **Detaylı Arama:** TMDB API entegrasyonu ile binlerce film ve dizi arasında hızlı arama.

### 🎮 Gamification (Oyunlaştırma)
- **Sinefil Arena (Trivia):** Sinema bilginizi ölçen yarışma modu.
- **Liderlik Tablosu:** En çok puanı toplayan kullanıcıların sıralaması.
- **Rozet Sistemi:** İzleme sayısına göre "Acemi", "Sinefil", "Eleştirmen" gibi rütbeler kazanma.
- **Detaylı İstatistikler:** Pasta ve çubuk grafiklerle (Recharts) favori türlerin ve izleme sürelerinin analizi.

### 📚 Kütüphane Yönetimi
- **Kişisel Listeler:** "Favoriler", "İzlenecekler" ve "İzlenenler" listeleri oluşturma.
- **Özel Koleksiyonlar:** Kullanıcıların kendi temalarına göre (örn: "Marvel Evreni") özel listeler yaratması.
- **Takvim:** Takip edilen dizilerin yeni bölümleri veya filmlerin vizyon tarihleri için geri sayım.

### ⚙️ Teknik Özellikler
- **Çoklu Dil Desteği (i18n):** Türkçe ve İngilizce dil seçenekleri.
- **Tema Desteği:** Dark/Light mod ve özelleştirilebilir renk temaları.
- **Responsive Tasarım:** Mobil ve masaüstü uyumlu modern arayüz (Tailwind CSS).
- **Admin Paneli:** Kullanıcı yönetimi, banlama ve içerik denetimi için özel panel.

---

## 🛠️ Kullanılan Teknolojiler

### Frontend (İstemci)
* ⚛️ **React.js** (Vite ile)
* 📘 **TypeScript**
* 🎨 **Tailwind CSS** (Tasarım)
* 🎭 **Framer Motion** (Animasyonlar)
* 📊 **Recharts** (Grafikler)
* 🌍 **i18next** (Dil Desteği)
* 🔌 **Socket.io Client**
* 📡 **Axios** (API İstekleri)

### Backend (Sunucu)
* 🟢 **Node.js**
* 🚂 **Express.js**
* 🗄️ **MySQL** (Veritabanı)
* 🔐 **JWT & Bcrypt** (Güvenlik)
* 🔌 **Socket.io** (WebSockets)
* 📂 **Multer** (Dosya Yükleme)

---
