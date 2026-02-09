require("dotenv").config(); 

const express = require("express");
const mysql = require("mysql2");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const http = require("http"); 
const { Server } = require("socket.io"); 

const app = express();
const server = http.createServer(app); 

// ENV Değişkenleri 
const PORT = process.env.PORT; 
const CLIENT_URL = process.env.FRONTEND_URL;
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  console.error("HATALI KONFİGÜRASYON: .env dosyasında JWT_SECRET eksik!");
  process.exit(1);
}

// Socket.io Ayarları
const io = new Server(server, {
  cors: {
    origin: CLIENT_URL, 
    methods: ["GET", "POST"]
  }
});

let onlineUsers = new Map();

app.use(cors());
app.use(express.json());

// --------------------------------------------------
// 📌 Uploads klasörü
// --------------------------------------------------
const uploadDir = "./uploads";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// --------------------------------------------------
// 📌 Multer
// --------------------------------------------------
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "./uploads");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });

// --------------------------------------------------
// 📌 MySQL Bağlantısı 
// --------------------------------------------------
const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS, 
  database: process.env.DB_NAME
});

db.connect((err) => {
  if (err) {
    console.error("MySQL Bağlantı Hatası:", err);
    console.log("Lütfen .env dosyasındaki DB bilgilerini kontrol et.");
  } else {
    console.log("MySQL bağlantısı başarılı.");
  }
});

// --------------------------------------------------
// 📌 JWT Middleware
// --------------------------------------------------
function authenticateToken(req, res, next) {
  const token = req.headers["authorization"]?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "Token bulunamadı." });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: "Token geçersiz." });

    req.user = user;
    next();
  });
}
// ==========================================
// 1. CHAT SOCKET MANTIĞI 
// ==========================================
io.on("connection", (socket) => {
  console.log("Bir kullanıcı bağlandı:", socket.id);

  // A. Kullanıcı Girişi
  socket.on("add_user", (userId) => {
    onlineUsers.set(userId, socket.id);
    db.query("UPDATE users SET is_online = 1 WHERE id = ?", [userId]);
    io.emit("user_status_change", { userId, is_online: 1 });
    io.emit("get_users", Array.from(onlineUsers.keys()));
  });

  // B. Mesaj Gönderme
  socket.on("send_message", ({ sender_id, receiver_id, message }) => {
    const sql = "INSERT INTO messages (sender_id, receiver_id, message) VALUES (?, ?, ?)";
    db.query(sql, [sender_id, receiver_id, message], (err, result) => {
      if (!err) {
        const msgData = {
          id: result.insertId,
          sender_id,
          receiver_id,
          message,
          created_at: new Date(),
          is_read: 0
        };

        // 1. Alıcıya Gönder (Eğer online ise)
        const receiverSocketId = onlineUsers.get(receiver_id);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit("receive_message", msgData);
        }

        // 2. Gönderene de Gönder 
        const senderSocketId = onlineUsers.get(sender_id);
        if (senderSocketId) {
          io.to(senderSocketId).emit("receive_message", msgData);
        }
      }
    });
  });

  // C. Mesaj Okundu (Mavi Tik)
  socket.on("mark_read", ({ sender_id, receiver_id }) => {
    // DB'de güncelle
    db.query("UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ?", [sender_id, receiver_id]);
    
    // Mesajı gönderen kişiye haber ver (Mavi tik yansın)
    const senderSocketId = onlineUsers.get(sender_id);
    if (senderSocketId) {
      io.to(senderSocketId).emit("messages_read", { reader_id: receiver_id });
    }
  });

  // D. Çıkış
  socket.on("disconnect", () => {
    let disconnectedUserId;
    onlineUsers.forEach((value, key) => {
      if (value === socket.id) disconnectedUserId = key;
    });

    if (disconnectedUserId) {
      onlineUsers.delete(disconnectedUserId);
      db.query("UPDATE users SET is_online = 0, last_seen = NOW() WHERE id = ?", [disconnectedUserId]);
      io.emit("user_status_change", { userId: disconnectedUserId, is_online: 0, last_seen: new Date() });
    }
  });
});

// ======================
// 2. CHAT API ROTALARI
// ======================

// Konuşma Listesi
app.get("/api/chat/conversations", authenticateToken, (req, res) => {
  const userId = req.user.id;
  const sql = `
    SELECT DISTINCT u.id, u.username, u.first_name, u.last_name, u.avatar, u.is_online, u.last_seen,
    (SELECT message FROM messages WHERE (sender_id = u.id AND receiver_id = ?) OR (sender_id = ? AND receiver_id = u.id) ORDER BY created_at DESC LIMIT 1) as last_message,
    (SELECT created_at FROM messages WHERE (sender_id = u.id AND receiver_id = ?) OR (sender_id = ? AND receiver_id = u.id) ORDER BY created_at DESC LIMIT 1) as last_message_time,
    (SELECT COUNT(*) FROM messages WHERE sender_id = u.id AND receiver_id = ? AND is_read = 0) as unread_count
    FROM users u
    LEFT JOIN follows f ON f.following_id = u.id AND f.follower_id = ?
    LEFT JOIN messages m ON (m.sender_id = u.id AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = u.id)
    WHERE (f.follower_id IS NOT NULL AND f.status = 'accepted') OR (m.id IS NOT NULL) AND u.id != ?
    GROUP BY u.id ORDER BY last_message_time DESC, u.first_name ASC`;
  
  db.query(sql, [userId, userId, userId, userId, userId, userId, userId, userId, userId], (err, results) => {
    if (err) return res.status(500).json({ error: "Hata" });
    res.json(results);
  });
});

// Mesaj Geçmişi
app.get("/api/chat/:userId", authenticateToken, (req, res) => {
  const otherId = req.params.userId;
  const myId = req.user.id;
  const sql = `SELECT * FROM messages WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?) ORDER BY created_at ASC`;
  db.query(sql, [myId, otherId, otherId, myId], (err, results) => {
    if (err) return res.status(500).json({ error: "Hata" });
    // Mesajları çekerken okundu yap
    db.query("UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ?", [otherId, myId]);
    res.json(results);
  });
});

// Kullanıcı Arama
app.get("/api/chat/search", authenticateToken, (req, res) => {
    const q = req.query.q;
    if(!q) return res.json([]);
    const sql = `SELECT id, username, first_name, last_name, avatar FROM users WHERE (username LIKE ? OR first_name LIKE ? OR last_name LIKE ?) AND id != ? LIMIT 10`;
    const search = `%${q}%`;
    db.query(sql, [search, search, search, req.user.id], (err, results) => {
        if(err) return res.status(500).json({ error: "Hata" });
        res.json(results);
    });
});

// Mesaj Silme
app.delete("/api/messages/:id", authenticateToken, (req, res) => {
    const msgId = req.params.id;
    const userId = req.user.id;
    db.query("DELETE FROM messages WHERE id = ? AND sender_id = ?", [msgId, userId], (err, result) => {
        if(err) return res.status(500).json({error: "Hata"});
        if(result.affectedRows > 0) {
            io.emit("message_deleted", { msgId }); 
            res.json({ message: "Silindi" });
        } else {
            res.status(403).json({ message: "Yetkisiz" });
        }
    });
});

// Mesaj Düzenleme
app.put("/api/messages/:id", authenticateToken, (req, res) => {
    const msgId = req.params.id;
    const { newMessage } = req.body;
    const userId = req.user.id;
    db.query("UPDATE messages SET message = ? WHERE id = ? AND sender_id = ?", [newMessage, msgId, userId], (err, result) => {
        if(err) return res.status(500).json({error: "Hata"});
        if(result.affectedRows > 0) {
            io.emit("message_updated", { msgId, newMessage });
            res.json({ message: "Güncellendi" });
        } else {
            res.status(403).json({ message: "Yetkisiz" });
        }
    });
});

// Kullanıcı Durumu (Online/Offline)
app.get("/api/users/:id/status", authenticateToken, (req, res) => {
    db.query("SELECT is_online, last_seen FROM users WHERE id = ?", [req.params.id], (err, result) => {
        if(!err && result.length > 0) res.json(result[0]);
        else res.json({ is_online: 0, last_seen: null });
    });
});
// --------------------------------------------------
// 📌 REGISTER
// --------------------------------------------------
app.post("/api/register", async (req, res) => {
  const { name, surname, username, email, password, confirmPassword } = req.body;

  if (!name || !surname || !username || !email || !password)
    return res.status(400).json({ message: "Lütfen tüm alanları doldurun." });

  if (password !== confirmPassword)
    return res.status(400).json({ message: "Şifreler uyuşmuyor." });

  const checkSql = "SELECT * FROM users WHERE email = ? OR username = ?";
  db.query(checkSql, [email, username], async (err, results) => {
    if (results.length > 0)
      return res.status(400).json({ message: "Email veya kullanıcı adı kullanılıyor." });

    const hashed = await bcrypt.hash(password, 10);

    const insertSql = `
      INSERT INTO users (first_name, last_name, username, email, password)
      VALUES (?, ?, ?, ?, ?)
    `;

    db.query(insertSql, [name, surname, username, email, hashed], (err) => {
      if (err) return res.status(500).json({ message: "Kayıt sırasında hata oluştu." });

      res.json({ message: "Kayıt başarılı!" });
    });
  });
});

// -----------
// 📌 LOGIN 
// -----------
app.post("/api/login", (req, res) => {
  const { email, password } = req.body;

  const sql = "SELECT * FROM users WHERE email = ?";
  db.query(sql, [email], async (err, results) => {
    if (results.length === 0)
      return res.status(400).json({ message: "Kullanıcı bulunamadı." });

    const user = results[0];

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ message: "Şifre yanlış." });

    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: "7d" });

    res.json({
      message: "Giriş başarılı.",
      token,
      user: {
        id: user.id,
        name: user.first_name,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        role: user.role
      }
    });
  });
});

// -------------------
// 📌 PROFİL GETİR
// -------------------

app.get("/api/profile", authenticateToken, (req, res) => {
  const userId = req.user.id;

  const sql = `
    SELECT id, username, email, first_name, last_name, avatar, created_at, theme, language, color,
    (SELECT COUNT(*) FROM follows WHERE following_id = ?) as follower_count,
    (SELECT COUNT(*) FROM follows WHERE follower_id = ?) as following_count,
    (SELECT COUNT(*) FROM watched WHERE user_id = ?) as watched_count,
    (SELECT COUNT(*) FROM reviews WHERE user_id = ?) as review_count
    FROM users WHERE id = ?`;
  
  db.query(sql, [userId, userId, userId, userId, userId], (err, results) => {
    if (err) {
        console.error("Profil çekme hatası:", err);
        return res.status(500).json({ error: "Veritabanı hatası" });
    }
    if (results.length === 0) return res.status(404).json({ message: "Kullanıcı bulunamadı" });
    
    const user = results[0];

    //  ROZET HESAPLAMA MANTIĞI
    const badges = ['newbie']; // Herkes yeni üye
    if (user.watched_count >= 5) badges.push('watcher');   
    if (user.watched_count >= 20) badges.push('cinephile'); 
    if (user.review_count >= 3) badges.push('critic');      
    if (user.follower_count >= 5) badges.push('famous');    

    res.json({ user: { ...user, badges } });
  });
});
// ======================
// ⚙️ PROFİL GÜNCELLEME 
// ======================
app.put("/api/profile/edit", authenticateToken, upload.single("avatar"), (req, res) => {
  const { first_name, last_name, username, email, isPrivate } = req.body; 
  const avatar = req.file ? req.file.filename : null;
  
  const isPrivateInt = (isPrivate === 'true' || isPrivate === true || isPrivate === 1) ? 1 : 0;

  let sql, params;

  if (avatar) {
    // Avatar değiştiyse
    sql = "UPDATE users SET first_name=?, last_name=?, username=?, email=?, is_private=?, avatar=? WHERE id=?";
    params = [first_name, last_name, username, email, isPrivateInt, avatar, req.user.id];
  } else {
    // Avatar değişmediyse
    sql = "UPDATE users SET first_name=?, last_name=?, username=?, email=?, is_private=? WHERE id=?";
    params = [first_name, last_name, username, email, isPrivateInt, req.user.id];
  }

  db.query(sql, params, (err) => {
    if (err) {
        console.error("Güncelleme hatası:", err);
        return res.status(500).json({ message: "Güncelleme sırasında hata oluştu." });
    }
    res.json({ message: "Profil başarıyla güncellendi!" });
  });
});

// --------------------------------------------------
// 📌 ŞİFRE DEĞİŞTİR
// --------------------------------------------------
app.put("/api/change-password", authenticateToken, async (req, res) => {
  const { oldPassword, newPassword } = req.body;

  const sql = "SELECT password FROM users WHERE id = ?";
  db.query(sql, [req.user.id], async (err, results) => {
    const user = results[0];

    const match = await bcrypt.compare(oldPassword, user.password);
    if (!match) return res.status(400).json({ message: "Eski şifre yanlış." });

    const hashed = await bcrypt.hash(newPassword, 10);

    db.query("UPDATE users SET password = ? WHERE id = ?", [hashed, req.user.id], (err) => {
      if (err) return res.status(500).json({ message: "Şifre güncellenemedi." });

      res.json({ message: "Şifre başarıyla güncellendi!" });
    });
  });
});

// --------------------------------------------------
// 📌 Uploads klasörünü dışarı aç
// --------------------------------------------------
app.use("/uploads", express.static("uploads"));


// ----- DESTEK / TICKET ROUTES -----
// 1. Yeni Talep Oluştur
app.post("/api/tickets", authenticateToken, (req, res) => {
  const userId = req.user.id;
  const { subject, message } = req.body;

  if (!subject || !message) {
    return res.status(400).json({ message: "Başlık ve mesaj gereklidir." });
  }

  // Tablo: support_tickets
  const insertTicketSql = "INSERT INTO support_tickets (user_id, subject, status) VALUES (?, ?, 'open')";
  db.query(insertTicketSql, [userId, subject], (err, result) => {
    if (err) {
      console.error("Ticket oluşturma hatası:", err);
      return res.status(500).json({ message: "Ticket oluşturulamadı." });
    }

    const ticketId = result.insertId;
    
    // Tablo: support_messages (Sender: 'user')
    const insertMsgSql = "INSERT INTO support_messages (ticket_id, sender, message) VALUES (?, 'user', ?)";
    db.query(insertMsgSql, [ticketId, message], (err2) => {
      if (err2) {
        console.error("Ticket mesajı kaydetme hatası:", err2);
        return res.status(500).json({ message: "Ticket oluşturuldu ama mesaj kaydedilemedi." });
      }

      return res.json({ message: "Ticket oluşturuldu.", ticketId });
    });
  });
});

// 2. Kullanıcının Taleplerini Listele
app.get("/api/tickets", authenticateToken, (req, res) => {
  const userId = req.user.id;
  
  // Mesaj sayısını da getiren gelişmiş sorgu
  const sql = `
    SELECT t.id, t.subject, t.status, t.created_at, COUNT(m.id) as messages_count
    FROM support_tickets t
    LEFT JOIN support_messages m ON m.ticket_id = t.id
    WHERE t.user_id = ?
    GROUP BY t.id
    ORDER BY t.created_at DESC
  `;
  
  db.query(sql, [userId], (err, results) => {
    if (err) {
      console.error("Ticket listesi hatası:", err);
      return res.status(500).json({ message: "Ticketler alınamadı." });
    }
    res.json(results); 
  });
});

// 3. Talep Detayını ve Mesajları Getir
app.get("/api/tickets/:id", authenticateToken, (req, res) => {
  const userId = req.user.id;
  const ticketId = req.params.id;

  const ticketSql = "SELECT id, user_id, subject, status, created_at FROM support_tickets WHERE id = ?";
  db.query(ticketSql, [ticketId], (err, ticketRes) => {
    if (err || ticketRes.length === 0) {
      return res.status(404).json({ message: "Ticket bulunamadı." });
    }

    const ticket = ticketRes[0];
    
    // GÜVENLİK: Kullanıcı sadece kendi ticket'ını görebilir
    if (ticket.user_id !== userId) {
      return res.status(403).json({ message: "Bu ticket'ı görüntüleme yetkiniz yok." });
    }

    const messagesSql = "SELECT id, sender, message, created_at FROM support_messages WHERE ticket_id = ? ORDER BY created_at ASC";
    db.query(messagesSql, [ticketId], (err2, messages) => {
      if (err2) {
        return res.status(500).json({ message: "Mesajlar alınamadı." });
      }

      res.json({ ticket, messages });
    });
  });
});

// 4. Talebe Cevap Yaz (Reply)
app.post("/api/tickets/:id/reply", authenticateToken, (req, res) => {
  const userId = req.user.id;
  const ticketId = req.params.id;
  const { message } = req.body;

  if (!message) return res.status(400).json({ message: "Mesaj boş olamaz." });

  // Önce yetki kontrolü
  db.query("SELECT user_id FROM support_tickets WHERE id = ?", [ticketId], (err, rows) => {
    if (err || rows.length === 0) return res.status(404).json({ message: "Ticket bulunamadı." });
    if (rows[0].user_id !== userId) return res.status(403).json({ message: "Yetkiniz yok." });

    // Mesajı ekle (Sender: 'user')
    const insertSql = "INSERT INTO support_messages (ticket_id, sender, message) VALUES (?, 'user', ?)";
    db.query(insertSql, [ticketId, message], (err2) => {
      if (err2) return res.status(500).json({ message: "Mesaj gönderilemedi." });
      

      db.query("UPDATE support_tickets SET status = 'open' WHERE id = ?", [ticketId]);
      
      res.json({ message: "Mesaj gönderildi." });
    });
  });
});

// =========================
// ❤️ FAVORİLER İŞLEMLERİ 
// =========================

// 1. FAVORİ EKLE / ÇIKAR 
app.post("/api/favorites/toggle", authenticateToken, (req, res) => {
 
  const { movieId, title, posterPath, mediaType } = req.body;
  const userId = req.user.id;
  
  const type = mediaType || 'movie';

  db.query(
    "SELECT * FROM favorites WHERE user_id = ? AND movie_id = ? AND media_type = ?",
    [userId, movieId, type],
    (err, results) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "Veritabanı hatası." });
      }

      if (results.length > 0) {
       
        db.query(
          "DELETE FROM favorites WHERE user_id = ? AND movie_id = ? AND media_type = ?",
          [userId, movieId, type],
          () => res.json({ message: "Favorilerden çıkarıldı. 💔", isFavorite: false })
        );
      } else {
        
        db.query(
          "INSERT INTO favorites (user_id, movie_id, title, poster_path, media_type) VALUES (?, ?, ?, ?, ?)",
          [userId, movieId, title, posterPath, type],
          () => res.json({ message: "Favorilere eklendi! ❤️", isFavorite: true })
        );
      }
    }
  );
});

// 2. FAVORİ DURUMUNU KONTROL ET 
app.get("/api/favorites/check/:movieId", authenticateToken, (req, res) => {
  
  const type = req.query.mediaType || 'movie'; 

  db.query(
    "SELECT * FROM favorites WHERE user_id = ? AND movie_id = ? AND media_type = ?",
    [req.user.id, req.params.movieId, type],
    (err, results) => {
      if (err) return res.status(500).json({ error: err });
      res.json({ isFavorite: results.length > 0 });
    }
  );
});

// 3. KULLANICININ FAVORİLERİNİ LİSTELE
app.get("/api/favorites", authenticateToken, (req, res) => {
 
  db.query(
    "SELECT movie_id, title, poster_path, media_type, created_at FROM favorites WHERE user_id = ? ORDER BY created_at DESC",
    [req.user.id],
    (err, results) => {
      if (err) return res.status(500).json({ message: "Liste alınamadı." });
      res.json(results);
    }
  );
});

// ==================
// 📌 İZLEME LİSTESİ 
// ==================

// 1. İzleme Listesine Ekle/Çıkar
app.post("/api/watchlist/toggle", authenticateToken, (req, res) => {
  // 👇 mediaType bilgisini de alıyoruz
  const { movieId, title, posterPath, mediaType } = req.body;
  const userId = req.user.id;
  const type = mediaType || 'movie';

  // Sorgularken ve Silerken TÜR bilgisine de bakıyoruz
  db.query(
    "SELECT * FROM watchlist WHERE user_id = ? AND movie_id = ? AND media_type = ?",
    [userId, movieId, type],
    (err, results) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "Veritabanı hatası." });
      }

      if (results.length > 0) {
        // VARSA -> SİL (Tür eşleşmesiyle sil)
        db.query(
          "DELETE FROM watchlist WHERE user_id = ? AND movie_id = ? AND media_type = ?",
          [userId, movieId, type],
          () => res.json({ message: "Listeden kaldırıldı.", inWatchlist: false })
        );
      } else {
        // YOKSA -> EKLE (Tür bilgisiyle kaydet)
        db.query(
          "INSERT INTO watchlist (user_id, movie_id, title, poster_path, media_type) VALUES (?, ?, ?, ?, ?)",
          [userId, movieId, title, posterPath, type],
          () => res.json({ message: "İzleme listesine eklendi! 📌", inWatchlist: true })
        );
      }
    }
  );
});

// 2. İzleme Listesi Durum Kontrolü
app.get("/api/watchlist/check/:movieId", authenticateToken, (req, res) => {
  const type = req.query.mediaType || 'movie';
  
  db.query(
    "SELECT * FROM watchlist WHERE user_id = ? AND movie_id = ? AND media_type = ?", 
    [req.user.id, req.params.movieId, type], 
    (err, results) => {
      if (err) return res.status(500).json({ error: err });
      res.json({ inWatchlist: results.length > 0 });
    }
  );
});

// 3. İzleme Listesini Getir
app.get("/api/watchlist", authenticateToken, (req, res) => {
  
  db.query(
    "SELECT movie_id, title, poster_path, media_type, created_at FROM watchlist WHERE user_id = ? ORDER BY created_at DESC", 
    [req.user.id], 
    (err, results) => {
      if (err) return res.status(500).json({ message: "Liste alınamadı." });
      res.json(results);
    }
  );
});

// =================
// ✅ İZLENENLER 
// =================

// 1. İzledim / İzlemedim 
app.post("/api/watched/toggle", authenticateToken, (req, res) => {
  const { movieId, title, posterPath, mediaType } = req.body;
  const userId = req.user.id;
  const type = mediaType || 'movie';

  db.query(
    "SELECT * FROM watched WHERE user_id = ? AND movie_id = ? AND media_type = ?",
    [userId, movieId, type],
    (err, results) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "Veritabanı hatası." });
      }

      if (results.length > 0) {
        // SİL
        db.query(
          "DELETE FROM watched WHERE user_id = ? AND movie_id = ? AND media_type = ?", 
          [userId, movieId, type], 
          () => res.json({ message: "İzlenenlerden kaldırıldı.", isWatched: false })
        );
      } else {
        // EKLE
        db.query(
          "INSERT INTO watched (user_id, movie_id, title, poster_path, media_type) VALUES (?, ?, ?, ?, ?)",
          [userId, movieId, title, posterPath, type], 
          () => res.json({ message: "İzlenenlere eklendi! ✅", isWatched: true })
        );
      }
    }
  );
});

// 2. Durum Kontrolü
app.get("/api/watched/check/:movieId", authenticateToken, (req, res) => {
  const type = req.query.mediaType || 'movie';

  db.query(
    "SELECT * FROM watched WHERE user_id = ? AND movie_id = ? AND media_type = ?", 
    [req.user.id, req.params.movieId, type], 
    (err, results) => {
      if (err) return res.status(500).json({ error: err });
      res.json({ isWatched: results.length > 0 });
    }
  );
});

// 3. İzlediklerimi Listele
app.get("/api/watched", authenticateToken, (req, res) => {
 
  db.query(
    "SELECT movie_id, title, poster_path, media_type, created_at FROM watched WHERE user_id = ? ORDER BY created_at DESC", 
    [req.user.id], 
    (err, results) => {
      if (err) return res.status(500).json({ message: "Liste alınamadı." });
      res.json(results);
    }
  );
});
// --------------------------------------------------
// 📊 KULLANICI İSTATİSTİKLERİ (SAYAÇLAR)
// --------------------------------------------------
app.get("/api/user/stats", authenticateToken, (req, res) => {
  const userId = req.user.id;

  // 3 Farklı tablodan sayıları (COUNT) çekiyoruz
  const sql = `
    SELECT 
      (SELECT COUNT(*) FROM favorites WHERE user_id = ?) AS favCount,
      (SELECT COUNT(*) FROM watchlist WHERE user_id = ?) AS watchListCount,
      (SELECT COUNT(*) FROM watched WHERE user_id = ?) AS watchedCount
  `;

  db.query(sql, [userId, userId, userId], (err, results) => {
    if (err) {
      console.error("Stats hatası:", err);
      return res.status(500).json({ message: "Veri alınamadı." });
    }
    res.json(results[0]);
  });
});

// =====================
// 💬 YORUM İŞLEMLERİ
// =====================

app.get("/api/reviews/:movieId", authenticateToken, (req, res) => {
  const { movieId } = req.params;
  const myUserId = req.user.id;

  const sql = `
    SELECT 
      r.*, 
      u.username, u.first_name, u.last_name, u.avatar,
      (SELECT COUNT(*) FROM review_likes WHERE review_id = r.id) as like_count,
      (SELECT COUNT(*) FROM review_likes WHERE review_id = r.id AND user_id = ?) as is_liked
    FROM reviews r 
    JOIN users u ON r.user_id = u.id 
    WHERE r.movie_id = ? 
    ORDER BY r.created_at DESC
  `;

  db.query(sql, [myUserId, movieId], (err, results) => {
    if (err) {
        console.error(err);
        return res.status(500).json({ error: "Veritabanı hatası" });
    }
    
    const formatted = results.map(row => ({
        ...row,
        is_liked: row.is_liked > 0,
        is_spoiler: row.is_spoiler === 1
    }));
    
    res.json(formatted);
  });
});

// 2. Yorum Ekle (POST) 
app.post("/api/reviews", authenticateToken, (req, res) => {
  
  const { movie_id, rating, comment, movie_title, movie_poster, poster_path, isSpoiler, mediaType } = req.body; 
  const user_id = req.user.id;

  const type = mediaType || 'movie';
  const title = movie_title || 'Bilinmeyen Başlık';
  
  const poster = movie_poster || poster_path || ''; 

  const sql = "INSERT INTO reviews (user_id, movie_id, rating, comment, movie_title, movie_poster, is_spoiler, media_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
  
  db.query(sql, [user_id, movie_id, rating, comment, title, poster, isSpoiler ? 1 : 0, type], (err, result) => {
    if (err) {
        console.error("Yorum ekleme hatası:", err);
        return res.status(500).json({ error: "Hata" });
    }
    res.json({ message: "Yorum eklendi!", id: result.insertId });
  });
});

// 3. Yorum Beğen / Beğenmekten Vazgeç 
app.post("/api/reviews/:id/like", authenticateToken, (req, res) => {
    const reviewId = req.params.id;
    const userId = req.user.id; 

    // Önce beğendi mi diye kontrol et
    db.query("SELECT * FROM review_likes WHERE user_id = ? AND review_id = ?", [userId, reviewId], (err, results) => {
        if (err) return res.status(500).json({ error: "Sunucu hatası" });

        if (results.length > 0) {
            // Zaten beğenmiş -> SİL (Unlike)
            db.query("DELETE FROM review_likes WHERE user_id = ? AND review_id = ?", [userId, reviewId], () => {
                
                res.json({ status: "unliked", message: "Beğeni geri alındı." });
            });
        } else {
            // Beğenmemiş -> EKLE (Like)
            db.query("INSERT INTO review_likes (user_id, review_id) VALUES (?, ?)", [userId, reviewId], () => {
                
                // 🔔 BİLDİRİM GÖNDERME BÖLÜMÜ 🔔
               
                db.query("SELECT user_id, comment FROM reviews WHERE id = ?", [reviewId], (err2, rows) => {
                    if (!err2 && rows.length > 0) {
                        const reviewOwnerId = rows[0].user_id; 
                        
                        const commentSnippet = rows[0].comment.substring(0, 20) + (rows[0].comment.length > 20 ? "..." : "");

                        // 2. Eğer kullanıcı kendi yorumunu beğenmediyse bildirim at
                        if (reviewOwnerId !== userId) {
                            const notifSql = `
                                INSERT INTO notifications (user_id, sender_id, type, message, related_id) 
                                VALUES (?, ?, 'like', ?, ?)
                            `;
                            const message = `yorumunu beğendi: "${commentSnippet}"`;
                            
                            db.query(notifSql, [reviewOwnerId, userId, message, reviewId], (notifErr) => {
                                if (notifErr) console.error("Bildirim hatası:", notifErr);
                            });
                        }
                    }
                });

                res.json({ status: "liked", message: "Yorum beğenildi." });
            });
        }
    });
});

// 4. Yorum Sil (DELETE)
app.delete("/api/reviews/:id", authenticateToken, (req, res) => {
  const reviewId = req.params.id;
  const user_id = req.user.id;

  const sql = "DELETE FROM reviews WHERE id = ? AND user_id = ?";

  db.query(sql, [reviewId, user_id], (err, result) => {
    if (err) return res.status(500).json({ error: "Silme işlemi başarısız" });

    if (result.affectedRows === 0) {
      return res.status(403).json({ message: "Bu yorumu silmeye yetkiniz yok veya yorum bulunamadı." });
    }

    res.json({ message: "Yorum silindi." });
  });
});

// 5. Yorum Güncelle (PUT) 
app.put("/api/reviews/:id", authenticateToken, (req, res) => {
  const reviewId = req.params.id;
  const user_id = req.user.id;
  const { rating, comment, isSpoiler } = req.body;

  const sql = "UPDATE reviews SET rating = ?, comment = ? WHERE id = ? AND user_id = ?";

  db.query(sql, [rating, comment, reviewId, user_id], (err, result) => {
    if (err) return res.status(500).json({ error: "Güncelleme hatası" });

    if (result.affectedRows === 0) {
      return res.status(403).json({ message: "Yetkisiz işlem veya yorum bulunamadı." });
    }

    res.json({ message: "Yorum güncellendi!" });
  });
});
// ==========================================
// 💬 SADECE BENİM YORUMLARIM 
// ==========================================
app.get("/api/reviews/user/me", authenticateToken, (req, res) => {
  const userId = req.user.id;
  
  // Kullanıcının yaptığı tüm yorumları çekiyoruz
  const sql = `
    SELECT * FROM reviews 
    WHERE user_id = ? 
    ORDER BY created_at DESC
  `;

  db.query(sql, [userId], (err, results) => {
    if (err) return res.status(500).json({ error: "Hata" });
    res.json(results);
  });
});
// ==========================================
// 💬 YORUMA CEVAP (REPLY) SİSTEMİ 
// ==========================================

// 1. Bir yorumun cevaplarını getir (Like sayısı ve durumuyla birlikte)
app.get("/api/reviews/:reviewId/replies", authenticateToken, (req, res) => {
  const { reviewId } = req.params;
  const userId = req.user.id;

  const sql = `
    SELECT 
        rr.*, 
        u.username, u.avatar,
        (SELECT COUNT(*) FROM reply_likes WHERE reply_id = rr.id) as like_count,
        (SELECT COUNT(*) FROM reply_likes WHERE reply_id = rr.id AND user_id = ?) as is_liked
    FROM review_replies rr
    JOIN users u ON rr.user_id = u.id
    WHERE rr.review_id = ?
    ORDER BY rr.created_at ASC
  `;

  db.query(sql, [userId, reviewId], (err, results) => {
    if (err) return res.status(500).json({ error: "Hata" });
    
   
    const formatted = results.map(r => ({
        ...r,
        is_liked: r.is_liked > 0
    }));
    
    res.json(formatted);
  });
});

// 2. Cevabı Beğen / Vazgeç 
app.post("/api/replies/:replyId/like", authenticateToken, (req, res) => {
    const { replyId } = req.params;
    const userId = req.user.id;

    // Önce beğendi mi kontrol et
    db.query("SELECT * FROM reply_likes WHERE user_id = ? AND reply_id = ?", [userId, replyId], (err, results) => {
        if (err) return res.status(500).json({ error: "Hata" });

        if (results.length > 0) {
            // Zaten beğenmiş -> SİL (Unlike)
            db.query("DELETE FROM reply_likes WHERE user_id = ? AND reply_id = ?", [userId, replyId], () => {
                res.json({ status: "unliked", message: "Beğeni geri alındı." });
            });
        } else {
            // Beğenmemiş -> EKLE (Like)
            db.query("INSERT INTO reply_likes (user_id, reply_id) VALUES (?, ?)", [userId, replyId], () => {
                
                // 🔔 CEVABI YAZANA BİLDİRİM GÖNDER
                db.query("SELECT user_id, comment FROM review_replies WHERE id = ?", [replyId], (err2, rows) => {
                    if (!err2 && rows.length > 0) {
                        const replyOwnerId = rows[0].user_id;
                        
                        // Kendine bildirim atma
                        if (replyOwnerId !== userId) {
                            // Yorumu kısalt
                            const shortComment = rows[0].comment.length > 20 ? rows[0].comment.substring(0, 20) + "..." : rows[0].comment;
                            const msg = `cevabını beğendi: "${shortComment}"`;
                      
                            
                            db.query(
                                "INSERT INTO notifications (user_id, sender_id, type, message, related_id) VALUES (?, ?, 'reply_like', ?, ?)", 
                                [replyOwnerId, userId, msg, replyId]
                            );
                        }
                    }
                });

                res.json({ status: "liked", message: "Cevap beğenildi." });
            });
        }
    });
});

// 3. Yorumun altına cevap yaz 
app.post("/api/reviews/:reviewId/replies", authenticateToken, (req, res) => {
  const { reviewId } = req.params;
  const { comment, targetUserId } = req.body; 
  const userId = req.user.id; 

  if (!comment) return res.status(400).json({ message: "Yorum boş olamaz." });

  const sql = "INSERT INTO review_replies (review_id, user_id, comment) VALUES (?, ?, ?)";
  
  db.query(sql, [reviewId, userId, comment], (err, result) => {
    if (err) return res.status(500).json({ error: "Hata" });
    
    if (targetUserId && targetUserId !== userId) {
        // Hedef kişiye bildirim
        const notifMsg = `senin bir yanıtına cevap verdi.`;
        const notifSql = "INSERT INTO notifications (user_id, sender_id, type, message, related_id) VALUES (?, ?, 'comment', ?, ?)";
        db.query(notifSql, [targetUserId, userId, notifMsg, reviewId]);
    } 
    else {
        // Ana yorum sahibini bul ve ona at 
        const findOwnerSql = "SELECT user_id FROM reviews WHERE id = ?";
        db.query(findOwnerSql, [reviewId], (err2, rows) => {
            if (!err2 && rows.length > 0 && rows[0].user_id !== userId) {
                 const notifSql = "INSERT INTO notifications (user_id, sender_id, type, message, related_id) VALUES (?, ?, 'comment', ?, ?)";
                 db.query(notifSql, [rows[0].user_id, userId, 'yorumuna cevap verdi.', reviewId]);
            }
        });
    }

    res.json({ message: "Cevap eklendi!", id: result.insertId });
  });
});

// 4. Cevabı sil 
app.delete("/api/replies/:replyId", authenticateToken, (req, res) => {
    const { replyId } = req.params;
    const userId = req.user.id;
    const sql = "DELETE FROM review_replies WHERE id = ? AND user_id = ?";
    db.query(sql, [replyId, userId], (err, result) => {
        if(err) return res.status(500).json({ error: "Hata" });
        if(result.affectedRows === 0) return res.status(403).json({ message: "Yetkisiz işlem." });
        res.json({ message: "Cevap silindi." });
    });
});

// ==========================================
// 👤 KULLANICI PROFİLİ 
// ==========================================
app.get("/api/users/:id", authenticateToken, (req, res) => {
  const profileId = req.params.id;
  const myId = req.user.id;

  const sqlUser = `
    SELECT u.id, u.username, u.first_name, u.last_name, u.avatar, u.created_at, u.is_private,
    (SELECT COUNT(*) FROM follows WHERE following_id = u.id AND status = 'accepted') as follower_count,
    (SELECT COUNT(*) FROM follows WHERE follower_id = u.id AND status = 'accepted') as following_count,
    (SELECT status FROM follows WHERE follower_id = ? AND following_id = u.id) as follow_status,
    (SELECT COUNT(*) FROM watched WHERE user_id = u.id) as watched_count,
    (SELECT COUNT(*) FROM reviews WHERE user_id = u.id) as review_count
    FROM users u 
    WHERE u.id = ?
  `;

  db.query(sqlUser, [myId, profileId], (err, userResult) => {
    if (err) {
        console.error("SQL Hatası:", err);
        return res.status(500).json({ error: "Veritabanı hatası" });
    }

    if (userResult.length === 0) {
        return res.status(404).json({ message: "Kullanıcı bulunamadı" });
    }

    const user = userResult[0];
    const isMe = (myId == profileId); 
    
    // Takip Durumu Kontrolü
    const isFollowing = user.follow_status === 'accepted'; 
    const isPending = user.follow_status === 'pending'; 

    // GİZLİLİK KONTROLÜ
    if (user.is_private === 1 && !isMe && !isFollowing) {
        return res.json({
            user: { 
                ...user, 
                is_following: isFollowing, 
                is_pending: isPending 
            },
            favorites: [],
            reviews: [],
            lists: [],
            isPrivateProfile: true 
        });
    }

    // --- PROFİL AÇIKSA İÇERİKLERİ ÇEK ---

    const sqlFavorites = "SELECT movie_id, title, poster_path, media_type FROM favorites WHERE user_id = ? ORDER BY created_at DESC LIMIT 10";
    
    const sqlReviews = `
      SELECT id, movie_id, movie_title, movie_poster, media_type, rating, comment, created_at, is_spoiler 
      FROM reviews 
      WHERE user_id = ? 
      ORDER BY created_at DESC LIMIT 5
    `;

    let sqlLists = `
      SELECT id, title, description, is_public, created_at,
      (SELECT COUNT(*) FROM list_items WHERE list_id = lists.id) as item_count 
      FROM lists 
      WHERE user_id = ?
    `;
    
    if (!isMe) { sqlLists += " AND is_public = 1"; }
    sqlLists += " ORDER BY created_at DESC";

    const badges = ['newbie'];
    if (user.watched_count >= 5) badges.push('watcher');
    if (user.watched_count >= 20) badges.push('cinephile');
    if (user.review_count >= 3) badges.push('critic');
    if (user.follower_count >= 5) badges.push('famous');

    db.query(sqlFavorites, [profileId], (errFav, favResult) => {
      if(errFav) console.error(errFav);

      db.query(sqlReviews, [profileId], (errRev, reviewResult) => {
        if(errRev) console.error(errRev);

        db.query(sqlLists, [profileId], (errList, listResult) => {
            if(errList) console.error(errList);
            
            const formattedReviews = reviewResult ? reviewResult.map(r => ({ ...r, is_spoiler: r.is_spoiler === 1 })) : [];

            res.json({
              user: { 
                  ...user, 
                  is_following: isFollowing, 
                  is_pending: isPending, 
                  badges 
              }, 
              favorites: favResult || [],
              reviews: formattedReviews,
              lists: listResult || [],
              isPrivateProfile: false 
            });
        });
      });
    });
  });
});
// ✅ TAKİP İSTEĞİNİ KABUL ET
app.post("/api/users/accept-follow", authenticateToken, (req, res) => {
    const { followerId } = req.body;
    const myId = req.user.id;

    // 1. Follows tablosundaki durumu güncelle
    const sql = "UPDATE follows SET status = 'accepted' WHERE follower_id = ? AND following_id = ?";
    
    db.query(sql, [followerId, myId], (err, result) => {
        if(err) return res.status(500).json({ error: "Hata" });

        db.query("DELETE FROM notifications WHERE sender_id = ? AND user_id = ? AND type = 'request'", [followerId, myId]);

        res.json({ message: "İstek kabul edildi." });
    });
});

// ❌ TAKİP İSTEĞİNİ REDDET
app.post("/api/users/reject-follow", authenticateToken, (req, res) => {
    const { followerId } = req.body;
    const myId = req.user.id;

    // Kaydı sil
    const sql = "DELETE FROM follows WHERE follower_id = ? AND following_id = ?";
    
    db.query(sql, [followerId, myId], (err, result) => {
        if(err) return res.status(500).json({ error: "Hata" });
        
        // Bildirimi de sil
        db.query("DELETE FROM notifications WHERE sender_id = ? AND user_id = ? AND type = 'request'", [followerId, myId]);

        res.json({ message: "İstek reddedildi." });
    });
});
// ====================
// ➕ TAKİP ETME 
// ====================
app.post("/api/users/:id/follow", authenticateToken, (req, res) => {
  const targetId = req.params.id; 
  const myId = req.user.id;        

  if (targetId == myId) return res.status(400).json({ message: "Kendini takip edemezsin." });

  db.query("SELECT is_private FROM users WHERE id = ?", [targetId], (err, users) => {
      if (err || users.length === 0) return res.status(500).json({ error: "Kullanıcı bulunamadı." });

      const isPrivate = users[0].is_private === 1;
      
      const status = isPrivate ? 'pending' : 'accepted';
      const notifType = isPrivate ? 'request' : 'follow';
      const notifMessage = isPrivate ? 'seni takip etmek istiyor. 🔒' : 'seni takip etmeye başladı! 🎉';

      // 2. Follows tablosuna ekle
      const sqlFollow = "INSERT IGNORE INTO follows (follower_id, following_id, status) VALUES (?, ?, ?)";
      
      db.query(sqlFollow, [myId, targetId, status], (err2, result) => {
          if (err2) return res.status(500).json({ error: "Hata oluştu" });

          // Eğer kayıt başarılıysa Bildirim Gönder
          if (result.affectedRows > 0) {
              const sqlNotif = `
                  INSERT INTO notifications (user_id, sender_id, type, message) 
                  VALUES (?, ?, ?, ?)
              `;
              db.query(sqlNotif, [targetId, myId, notifType, notifMessage]);
          }

          res.json({ 
              message: isPrivate ? "İstek gönderildi." : "Takip edildi.", 
              status: status 
          });
      });
  });
});
// Bildirimleri Getir 
app.get("/api/notifications", authenticateToken, (req, res) => {
  const userId = req.user.id;
  
  const sql = `
    SELECT n.*, u.username, u.avatar,
           COALESCE(r.movie_id, r_via_reply.movie_id) as movie_id,
           COALESCE(r.media_type, r_via_reply.media_type) as media_type
    FROM notifications n
    JOIN users u ON n.sender_id = u.id
    
    -- Ana Yorum bağlantısı (Yorum yapıldıysa veya Ana yorum beğenildiyse)
    LEFT JOIN reviews r ON (n.type = 'comment' OR n.type = 'like') AND n.related_id = r.id
    
    -- Cevap bağlantısı (Cevap beğenildiyse - related_id burada reply_id'dir)
    LEFT JOIN review_replies rr ON n.type = 'reply_like' AND n.related_id = rr.id
    LEFT JOIN reviews r_via_reply ON rr.review_id = r_via_reply.id
    
    WHERE n.user_id = ?
    ORDER BY n.created_at DESC
  `;
  
  db.query(sql, [userId], (err, results) => {
    if (err) {
        console.error(err);
        return res.status(500).json({ error: "Hata" });
    }
    res.json(results);
  });
});

// Bildirimleri Okundu İşaretle
app.put("/api/notifications/read", authenticateToken, (req, res) => {
  const userId = req.user.id;
  const sql = "UPDATE notifications SET is_read = 1 WHERE user_id = ?";
  db.query(sql, [userId], (err) => {
    if (err) return res.status(500).json({ error: "Hata" });
    res.json({ message: "Okundu" });
  });
});

// Bildirim Sil 
app.delete("/api/notifications/:id", authenticateToken, (req, res) => {
  const notifId = req.params.id;
  const userId = req.user.id;

  const sql = "DELETE FROM notifications WHERE id = ? AND user_id = ?";
  
  db.query(sql, [notifId, userId], (err, result) => {
    if (err) return res.status(500).json({ error: "Silinemedi" });
    res.json({ message: "Bildirim silindi." });
  });
});

// (Opsiyonel) Tümünü Sil
app.delete("/api/notifications", authenticateToken, (req, res) => {
    const userId = req.user.id;
    const sql = "DELETE FROM notifications WHERE user_id = ?";
    db.query(sql, [userId], (err) => {
        if(err) return res.status(500).json({ error: "Hata"});
        res.json({ message: "Tümü temizlendi."});
    });
});

// Takipten Çık
app.delete("/api/users/:id/follow", authenticateToken, (req, res) => {
  const targetId = req.params.id;
  const myId = req.user.id;

  const sql = "DELETE FROM follows WHERE follower_id = ? AND following_id = ?";
  db.query(sql, [myId, targetId], (err, result) => {
    if (err) return res.status(500).json({ error: "Hata oluştu" });
    res.json({ message: "Takipten çıkıldı." });
  });
});
// ==========================================
// 👥 TAKİP LİSTELERİ VE YÖNETİMİ
// ==========================================

// 1. Bir kullanıcının TAKİPÇİLERİNİ getir
app.get("/api/users/:id/followers", authenticateToken, (req, res) => {
  const userId = req.params.id;
  const sql = `
    SELECT u.id, u.username, u.first_name, u.last_name, u.avatar 
    FROM follows f 
    JOIN users u ON f.follower_id = u.id 
    WHERE f.following_id = ?`;
  
  db.query(sql, [userId], (err, results) => {
    if (err) return res.status(500).json({ error: "Hata" });
    res.json(results);
  });
});

// 2. Bir kullanıcının TAKİP ETTİKLERİNİ getir
app.get("/api/users/:id/following", authenticateToken, (req, res) => {
  const userId = req.params.id;
  const sql = `
    SELECT u.id, u.username, u.first_name, u.last_name, u.avatar 
    FROM follows f 
    JOIN users u ON f.following_id = u.id 
    WHERE f.follower_id = ?`;
  
  db.query(sql, [userId], (err, results) => {
    if (err) return res.status(500).json({ error: "Hata" });
    res.json(results);
  });
});

// 3. Takipçiyi Çıkar 
app.delete("/api/users/followers/:id", authenticateToken, (req, res) => {
  const followerIdToRemove = req.params.id; 
  const myId = req.user.id; 

  // Beni takip edenler listesinden o kişiyi sil
  const sql = "DELETE FROM follows WHERE follower_id = ? AND following_id = ?";
  
  db.query(sql, [followerIdToRemove, myId], (err, result) => {
    if (err) return res.status(500).json({ error: "Hata" });
    res.json({ message: "Takipçi çıkarıldı." });
  });
});

// ==========================================
// 🌊 ANA SAYFA AKIŞI 
// ==========================================

app.get("/api/feed", authenticateToken, (req, res) => {
  const myId = req.user.id;

  const sql = `
    SELECT 
      'review' as type, 
      r.id, r.user_id, u.username, u.avatar, 
      r.movie_id, r.movie_title, r.movie_poster, 
      r.rating as score, r.comment as content, 
      r.created_at
    FROM reviews r
    JOIN users u ON r.user_id = u.id
    WHERE r.user_id IN (SELECT following_id FROM follows WHERE follower_id = ?)

    UNION ALL

    SELECT 
      'favorite' as type, 
      f.id, f.user_id, u.username, u.avatar, 
      f.movie_id, f.title as movie_title, f.poster_path as movie_poster, 
      NULL as score, NULL as content, 
      f.created_at
    FROM favorites f
    JOIN users u ON f.user_id = u.id
    WHERE f.user_id IN (SELECT following_id FROM follows WHERE follower_id = ?)

    UNION ALL

    SELECT 
      'watched' as type, 
      w.id, w.user_id, u.username, u.avatar, 
      w.movie_id, w.title as movie_title, w.poster_path as movie_poster, 
      NULL as score, NULL as content, 
      w.created_at
    FROM watched w
    JOIN users u ON w.user_id = u.id
    WHERE w.user_id IN (SELECT following_id FROM follows WHERE follower_id = ?)

    ORDER BY created_at DESC
    LIMIT 50;
  `;

  db.query(sql, [myId, myId, myId], (err, results) => {
    if (err) {
        console.error(err);
        return res.status(500).json({ error: "Akış yüklenemedi" });
    }
    res.json(results);
  });
});
// ==========================================
// 📺 DİZİ / BÖLÜM TAKİBİ
// ==========================================

// 1. Bir bölümü izlendi/izlenmedi yap 
app.post("/api/series/watch", authenticateToken, (req, res) => {
  const { series_id, season_number, episode_number } = req.body;
  const user_id = req.user.id;

  // Önce bu bölüm izlenmiş mi bakalım
  const checkSql = "SELECT * FROM watched_episodes WHERE user_id = ? AND series_id = ? AND season_number = ? AND episode_number = ?";
  
  db.query(checkSql, [user_id, series_id, season_number, episode_number], (err, results) => {
    if (err) return res.status(500).json({ error: "Hata" });

    if (results.length > 0) {
      // Zaten izlenmiş -> SİL 
      const deleteSql = "DELETE FROM watched_episodes WHERE id = ?";
      db.query(deleteSql, [results[0].id], (e) => {
        if (e) return res.status(500).json({ error: "Silinemedi" });
        res.json({ status: "removed" }); 
      });
    } else {
      // İzlenmemiş -> EKLE 
      const insertSql = "INSERT INTO watched_episodes (user_id, series_id, season_number, episode_number) VALUES (?, ?, ?, ?)";
      db.query(insertSql, [user_id, series_id, season_number, episode_number], (e) => {
        if (e) return res.status(500).json({ error: "Eklenemedi" });
        res.json({ status: "added" }); 
      });
    }
  });
});

// 2. Bir dizinin izlenen bölümlerini getir
app.get("/api/series/:id/watched", authenticateToken, (req, res) => {
  const seriesId = req.params.id;
  const userId = req.user.id;

  const sql = "SELECT season_number, episode_number FROM watched_episodes WHERE user_id = ? AND series_id = ?";
  
  db.query(sql, [userId, seriesId], (err, results) => {
    if (err) return res.status(500).json({ error: "Hata" });
    const watchedMap = results.map(row => `S${row.season_number}-E${row.episode_number}`);
    res.json(watchedMap);
  });
});
// ==========================================
// 🍿 İZLEMEYE DEVAM ET 
// ==========================================

app.get("/api/series/continue", authenticateToken, (req, res) => {
  const userId = req.user.id;

  const sql = `
    SELECT DISTINCT series_id 
    FROM watched_episodes 
    WHERE user_id = ? 
    AND series_id NOT IN (SELECT movie_id FROM watched WHERE user_id = ?)
    ORDER BY created_at DESC 
    LIMIT 10
  `;

  db.query(sql, [userId, userId], (err, results) => {
    if (err) return res.status(500).json({ error: "Hata" });
    res.json(results);
  });
});
// ==========================================
// ⚙️ KULLANICI AYARLARI GÜNCELLEME
// ==========================================
app.put("/api/user/settings", authenticateToken, (req, res) => {
  const userId = req.user.id;
  
  const { theme, language, color } = req.body; 

  const sql = "UPDATE users SET theme = ?, language = ?, color = ? WHERE id = ?";
  
  db.query(sql, [theme, language, color, userId], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "Ayarlar güncellenemedi." });
    }
    res.json({ message: "Ayarlar başarıyla kaydedildi! 🎉" });
  });
});
// ==========================================
// 📅 TAKVİM İÇİN WATCHLIST ID'LERİ
// ==========================================
app.get("/api/calendar/ids", authenticateToken, (req, res) => {
  const userId = req.user.id;
  
  // Sadece izleme listesindekileri getiriyoruz
  const sql = "SELECT movie_id, title, poster_path FROM watchlist WHERE user_id = ?";
  
  db.query(sql, [userId], (err, results) => {
    if (err) return res.status(500).json({ error: "Veritabanı hatası" });
    // Bize sadece ID listesi ve temel bilgiler lazım
    res.json(results);
  });
});
// =====================
// 📝 ÖZEL LİSTELER 
// =====================

// 1. Yeni Liste Oluştur
app.post("/api/lists", authenticateToken, (req, res) => {
  const { title, description, isPublic } = req.body;
  const userId = req.user.id;

  const sql = "INSERT INTO lists (user_id, title, description, is_public) VALUES (?, ?, ?, ?)";
  db.query(sql, [userId, title, description, isPublic ? 1 : 0], (err, result) => {
    if (err) return res.status(500).json({ error: "Liste oluşturulamadı." });
    res.json({ message: "Liste oluşturuldu!", listId: result.insertId });
  });
});

// 2. Kullanıcının Listelerini Getir
app.get("/api/users/:id/lists", authenticateToken, (req, res) => {
  const targetUserId = req.params.id;
  const myId = req.user.id;

  // Eğer kendi profilimse hepsini, başkasıysa sadece public olanları getir
  let sql = "SELECT * FROM lists WHERE user_id = ?";
  if (targetUserId != myId) {
    sql += " AND is_public = 1";
  }
  sql += " ORDER BY created_at DESC";

  db.query(sql, [targetUserId], (err, results) => {
    if (err) return res.status(500).json({ error: "Hata" });
    
    res.json(results);
  });
});

// 3. Bir Listeye Film Ekle
app.post("/api/lists/:id/items", authenticateToken, (req, res) => {
  const listId = req.params.id;
  const { movieId, mediaType } = req.body;
  const userId = req.user.id;

  // Önce listenin sahibi ben miyim kontrol et
  db.query("SELECT user_id FROM lists WHERE id = ?", [listId], (err, rows) => {
    if (err || rows.length === 0) return res.status(404).json({ message: "Liste bulunamadı." });
    if (rows[0].user_id !== userId) return res.status(403).json({ message: "Yetkisiz işlem." });

    const sqlInsert = "INSERT INTO list_items (list_id, movie_id, media_type) VALUES (?, ?, ?)";
    db.query(sqlInsert, [listId, movieId, mediaType || 'movie'], (err2) => {
        if (err2) {
            if(err2.errno === 1062) return res.status(400).json({ message: "Bu içerik zaten listede var." });
            return res.status(500).json({ error: "Eklenemedi." });
        }
        res.json({ message: "Listeye eklendi!" });
    });
  });
});

// 4. Listenin Detayını ve İçindeki Filmleri Getir
app.get("/api/lists/:id", authenticateToken, (req, res) => {
  const listId = req.params.id;

  const sqlList = "SELECT * FROM lists WHERE id = ?";
  const sqlItems = "SELECT * FROM list_items WHERE list_id = ? ORDER BY added_at DESC";

  db.query(sqlList, [listId], (err, listRes) => {
    if (err || listRes.length === 0) return res.status(404).json({ message: "Liste yok." });
    
    db.query(sqlItems, [listId], (err2, itemsRes) => {
        if (err2) return res.status(500).json({ error: "İçerik alınamadı." });
        res.json({ list: listRes[0], items: itemsRes });
    });
  });
});
// 5. Listeyi Sil 
app.delete("/api/lists/:id", authenticateToken, (req, res) => {
  const listId = req.params.id;
  const userId = req.user.id;

  // Sadece sahibi silebilir
  db.query("DELETE FROM lists WHERE id = ? AND user_id = ?", [listId, userId], (err, result) => {
    if (err) return res.status(500).json({ error: "Silinemedi." });
    if (result.affectedRows === 0) return res.status(403).json({ message: "Yetkisiz işlem." });
    res.json({ message: "Liste silindi." });
  });
});

// 6. Listeden Bir Öğeyi Çıkar 
app.delete("/api/lists/items/:id", authenticateToken, (req, res) => {
  const itemId = req.params.id; 
  const userId = req.user.id;

  const sqlCheck = `
    DELETE li FROM list_items li
    JOIN lists l ON li.list_id = l.id
    WHERE li.id = ? AND l.user_id = ?
  `;

  db.query(sqlCheck, [itemId, userId], (err, result) => {
    if (err) return res.status(500).json({ error: "Silinemedi." });
    if (result.affectedRows === 0) return res.status(403).json({ message: "Yetkisiz." });
    res.json({ message: "Öğe çıkarıldı." });
  });
});
// 7. Listeyi Güncelle 
app.put("/api/lists/:id", authenticateToken, (req, res) => {
  const listId = req.params.id;
  const userId = req.user.id;
  const { title, description, isPublic } = req.body;

  // Önce yetki kontrolü 
  const sqlCheck = "SELECT * FROM lists WHERE id = ? AND user_id = ?";
  
  db.query(sqlCheck, [listId, userId], (err, results) => {
    if (err || results.length === 0) return res.status(403).json({ message: "Yetkisiz işlem." });

    // Güncelleme sorgusu
    const sqlUpdate = "UPDATE lists SET title = ?, description = ?, is_public = ? WHERE id = ?";
    
    db.query(sqlUpdate, [title, description, isPublic ? 1 : 0, listId], (updateErr) => {
        if (updateErr) return res.status(500).json({ error: "Güncellenemedi." });
        res.json({ message: "Liste güncellendi!" });
    });
  });
});
// ==========================================
// 🔔 TAKİP İSTEKLERİ YÖNETİMİ 
// ==========================================

// 1. Bekleyen İstekleri Getir
app.get("/api/users/requests/pending", authenticateToken, (req, res) => {
    const myId = req.user.id;
    const sql = `
        SELECT u.id, u.username, u.first_name, u.last_name, u.avatar 
        FROM follows f
        JOIN users u ON f.follower_id = u.id
        WHERE f.following_id = ? AND f.status = 'pending'
    `;
    db.query(sql, [myId], (err, results) => {
        if (err) return res.status(500).json({ error: "Hata" });
        res.json(results);
    });
});

// 2. İsteği Kabul Et
app.post("/api/users/requests/:followerId/accept", authenticateToken, (req, res) => {
    const myId = req.user.id;
    const followerId = req.params.followerId;

    const sql = "UPDATE follows SET status = 'accepted' WHERE follower_id = ? AND following_id = ?";
    db.query(sql, [followerId, myId], (err) => {
        if (err) return res.status(500).json({ error: "Hata" });
        
        const notifSql = "INSERT INTO notifications (user_id, sender_id, type, message) VALUES (?, ?, 'info', 'takip isteğini kabul etti. ✅')";
        db.query(notifSql, [followerId, myId]);

        res.json({ message: "Kabul edildi." });
    });
});

// 3. İsteği Reddet
app.delete("/api/users/requests/:followerId/decline", authenticateToken, (req, res) => {
    const myId = req.user.id;
    const followerId = req.params.followerId;

    const sql = "DELETE FROM follows WHERE follower_id = ? AND following_id = ?";
    db.query(sql, [followerId, myId], (err) => {
        if (err) return res.status(500).json({ error: "Hata" });
        res.json({ message: "Reddedildi." });
    });
});
// ==========================================
// 🔍 ARAMA (KULLANICI BULMA) 
// ==========================================
app.get("/api/search/users", authenticateToken, (req, res) => {
  const query = req.query.q; 

  if (!query || query.length < 2) {
    return res.json([]); 
  }

  const sql = `
    SELECT id, username, first_name, last_name, avatar 
    FROM users 
    WHERE username LIKE ? 
    OR first_name LIKE ? 
    OR last_name LIKE ?
    OR CONCAT(first_name, ' ', last_name) LIKE ?
    LIMIT 5
  `;
  
  const searchTerm = `%${query}%`; 

  db.query(sql, [searchTerm, searchTerm, searchTerm, searchTerm], (err, results) => {
    if (err) {
        console.error("Arama Hatası:", err);
        return res.status(500).json({ error: "Arama hatası" });
    }
    res.json(results);
  });
});
// ==========================================
// 🧬 SİNEMA RUH EŞİ HESAPLAYICI
// ==========================================
app.get("/api/users/:id/match", authenticateToken, async (req, res) => {
  const targetUserId = req.params.id; 
  const myUserId = req.user.id;       

  if (targetUserId == myUserId) return res.json({ score: 100 });

  const getUserContents = (uId) => {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT movie_id, media_type FROM favorites WHERE user_id = ?
        UNION
        SELECT movie_id, media_type FROM watched WHERE user_id = ?
        UNION
        SELECT movie_id, media_type FROM watchlist WHERE user_id = ?
      `;
      db.query(sql, [uId, uId, uId], (err, results) => {
        if (err) reject(err);
        else {
            const contentSet = new Set(results.map(r => `${r.media_type}-${r.movie_id}`));
            resolve(contentSet);
        }
      });
    });
  };

  try {
    // İki kullanıcının verilerini aynı anda çek 
    const [mySet, targetSet] = await Promise.all([
      getUserContents(myUserId),
      getUserContents(targetUserId)
    ]);

    if (mySet.size === 0 || targetSet.size === 0) {
      return res.json({ score: 0, commonCount: 0 }); 
    }

    let commonCount = 0;
    mySet.forEach(item => {
        if (targetSet.has(item)) commonCount++;
    });
    
    const uniqueTotal = new Set([...mySet, ...targetSet]).size;

    const matchScore = Math.round((commonCount / uniqueTotal) * 100);

    res.json({ score: matchScore, commonCount: commonCount });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Hesaplama hatası" });
  }
});
// ==========================================
// 🎮 GAMIFICATION API 
// ==========================================
app.post("/api/trivia/score", authenticateToken, (req, res) => {
    const { score } = req.body;
    const userId = req.user.id;
    
    const sql = "INSERT INTO trivia_scores (user_id, score) VALUES (?, ?)";
    db.query(sql, [userId, score], (err) => {
        if(err) return res.status(500).json({error: "Hata"});
        res.json({message: "Skor kaydedildi!"});
    });
});
// ==========================================
// 🛡️ GÜVENLİK (BLOCK & REPORT)
// ==========================================

// 1. Kullanıcıyı Engelle
app.post("/api/users/block", authenticateToken, (req, res) => {
    const { targetId } = req.body;
    const myId = req.user.id;

    const sql = "INSERT INTO blocked_users (blocker_id, blocked_id) VALUES (?, ?)";
    db.query(sql, [myId, targetId], (err) => {
        if (err) {
            // Zaten engelliyse hata vermesin, sessizce geçsin
            if(err.errno === 1062) return res.json({ message: "Zaten engelli." });
            return res.status(500).json({ error: "Hata oluştu." });
        }
        
        db.query("DELETE FROM follows WHERE (follower_id = ? AND following_id = ?) OR (follower_id = ? AND following_id = ?)", 
            [myId, targetId, targetId, myId]);

        res.json({ message: "Kullanıcı engellendi. Artık sana yazamaz." });
    });
});

// 2. Kullanıcıyı Şikayet Et
app.post("/api/users/report", authenticateToken, (req, res) => {
    const { targetId, reason } = req.body;
    const myId = req.user.id;

    const sql = "INSERT INTO user_reports (reporter_id, reported_id, reason) VALUES (?, ?, ?)";
    db.query(sql, [myId, targetId, reason], (err) => {
        if (err) return res.status(500).json({ error: "Raporlanamadı." });
        res.json({ message: "Şikayetiniz alındı. İncelenecektir." });
    });
});

// 🛡️ ADMIN MIDDLEWARE (Güvenlik Duvarı)
const verifyAdmin = (req, res, next) => {
  // Önce token kontrolü (authenticateToken middleware'inden geçmiş olmalı)
  if (!req.user) return res.status(401).json({ message: "Giriş yapmalısınız." });

  const sql = "SELECT role FROM users WHERE id = ?";
  db.query(sql, [req.user.id], (err, results) => {
    if (err || results.length === 0) return res.status(500).json({ error: "Yetki kontrolü yapılamadı." });
    
    if (results[0].role === 'admin') {
      next(); 
    } else {
      res.status(403).json({ message: "Bu alana giriş yetkiniz yok!" });
    }
  });
};

// ==========================================
// 👑 ADMIN API ROTALARI
// ==========================================

// 1. Dashboard İstatistikleri 
app.get("/api/admin/stats", authenticateToken, verifyAdmin, (req, res) => {
  const sql = `
    SELECT 
      (SELECT COUNT(*) FROM users) as total_users,
      (SELECT COUNT(*) FROM users WHERE is_online = 1) as online_users,
      (SELECT COUNT(*) FROM reviews) as total_reviews,
      (SELECT COUNT(*) FROM support_tickets WHERE status = 'open') as open_tickets
  `;
  
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: "Veri çekilemedi." });
    res.json(results[0]);
  });
});

// 2. Tüm Kullanıcıları Listele
app.get("/api/admin/users", authenticateToken, verifyAdmin, (req, res) => {
  const sql = "SELECT id, username, email, role, is_banned, created_at FROM users ORDER BY created_at DESC";
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: "Hata" });
    res.json(results);
  });
});

// 3. Kullanıcıyı Banla / Banı Kaldır
app.post("/api/admin/users/:id/ban", authenticateToken, verifyAdmin, (req, res) => {
  const { isBanned } = req.body; 
  const userId = req.params.id;
  
  const sql = "UPDATE users SET is_banned = ? WHERE id = ?";
  db.query(sql, [isBanned ? 1 : 0, userId], (err) => {
    if (err) return res.status(500).json({ error: "İşlem başarısız." });
    res.json({ message: isBanned ? "Kullanıcı yasaklandı 🚫" : "Yasak kaldırıldı ✅" });
  });
});
// ==========================================
// 🛡️ ADMIN: YORUMLARI GETİR & SİL
// ==========================================
app.get("/api/admin/reviews", authenticateToken, verifyAdmin, (req, res) => {
  const sql = `
    SELECT 
      r.id, 
      r.comment, 
      r.rating, 
      r.movie_title, 
      r.created_at, 
      u.username, 
      u.avatar 
    FROM reviews r 
    JOIN users u ON r.user_id = u.id 
    ORDER BY r.created_at DESC 
    LIMIT 50`; 
  
  db.query(sql, (err, results) => {
    if (err) {
        console.error("Yorum Getirme Hatası:", err);
        return res.status(500).json({ error: "Hata" });
    }
    res.json(results);
  });
});

app.delete("/api/admin/reviews/:id", authenticateToken, verifyAdmin, (req, res) => {
  const sql = "DELETE FROM reviews WHERE id = ?";
  db.query(sql, [req.params.id], (err) => {
    if (err) return res.status(500).json({ error: "Silinemedi" });
    res.json({ message: "Yorum silindi." });
  });
});

// ==================================================================
// 🛡️ ADMIN DESTEK SİSTEMİ (LİSTELEME, KAPATMA, DETAY & CEVAP)
// ==================================================================

// 1. DESTEK TALEPLERİNİ LİSTELE (Dashboard için)
app.get("/api/admin/tickets", authenticateToken, verifyAdmin, (req, res) => {
  const sql = `
    SELECT 
      t.id, 
      t.subject, 
      t.status, 
      t.created_at, 
      u.username, 
      u.email,
      (SELECT message FROM support_messages WHERE ticket_id = t.id ORDER BY created_at ASC LIMIT 1) as message
    FROM support_tickets t 
    JOIN users u ON t.user_id = u.id 
    WHERE t.status = 'open' 
    ORDER BY t.created_at DESC`;
  
  db.query(sql, (err, results) => {
    if (err) {
        console.error("Destek Talebi Hatası:", err);
        return res.status(500).json({ error: "Hata" });
    }
    res.json(results);
  });
});

// 2. TALEBİ KAPAT (Çözüldü Olarak İşaretle)
app.put("/api/admin/tickets/:id/close", authenticateToken, verifyAdmin, (req, res) => {
  const sql = "UPDATE support_tickets SET status = 'closed' WHERE id = ?";
  db.query(sql, [req.params.id], (err) => {
    if (err) return res.status(500).json({ error: "Kapatılamadı" });
    res.json({ message: "Talep kapatıldı." });
  });
});

// 3. TEK BİR TALEBİN DETAYINI VE MESAJLARINI GETİR 
app.get("/api/admin/tickets/:id", authenticateToken, verifyAdmin, (req, res) => {
  const ticketId = req.params.id;

  // A) Talebin Başlığı ve Kullanıcı Bilgisi
  const sqlTicket = `
    SELECT t.id, t.subject, t.status, t.created_at, u.username, u.email, u.avatar 
    FROM support_tickets t 
    JOIN users u ON t.user_id = u.id 
    WHERE t.id = ?`;
  
  // B) O talebe ait TÜM mesajlar 
  const sqlMessages = `
    SELECT * FROM support_messages 
    WHERE ticket_id = ? 
    ORDER BY created_at ASC`;

  db.query(sqlTicket, [ticketId], (err, ticketRes) => {
    if (err) return res.status(500).json({ error: "Veritabanı hatası (Ticket)" });
    if (ticketRes.length === 0) return res.status(404).json({ error: "Talep bulunamadı" });

    db.query(sqlMessages, [ticketId], (err2, messagesRes) => {
      if (err2) return res.status(500).json({ error: "Veritabanı hatası (Mesajlar)" });
      
      res.json({ ticket: ticketRes[0], messages: messagesRes });
    });
  });
});
// ==========================================
// 🛡️ ADMIN: TALEBE CEVAP YAZ (+ BİLDİRİM GÖNDER)
// ==========================================
app.post("/api/admin/tickets/:id/reply", authenticateToken, verifyAdmin, (req, res) => {
  const ticketId = req.params.id;
  const { message } = req.body;

  if (!message) return res.status(400).json({ error: "Mesaj boş olamaz" });

  // 1. Mesajı Kaydet
  const sqlMsg = "INSERT INTO support_messages (ticket_id, sender, message) VALUES (?, 'admin', ?)";
  
  db.query(sqlMsg, [ticketId, message], (err) => {
    if (err) return res.status(500).json({ error: "Mesaj gönderilemedi" });
    
    // 2. Kullanıcının ID'sini bul ve BİLDİRİM GÖNDER 🔔
    const sqlFindUser = "SELECT user_id FROM support_tickets WHERE id = ?";
    db.query(sqlFindUser, [ticketId], (err2, result) => {
        if (!err2 && result.length > 0) {
            const userId = result[0].user_id;
            const notifMsg = `destek talebine cevap verdi: "${message.substring(0, 30)}..."`; 
            
            // Bildirim Ekleme 
            const sqlNotif = "INSERT INTO notifications (user_id, sender_id, type, message, related_id) VALUES (?, ?, 'ticket_reply', ?, ?)";
            db.query(sqlNotif, [userId, req.user.id, notifMsg, ticketId]);
        }
    });

    res.json({ message: "Cevap başarıyla gönderildi" });
  });
});

server.listen(5000, () => console.log("🚀 Server & Socket.io çalışıyor: http://localhost:5000"));
