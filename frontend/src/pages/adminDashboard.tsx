import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { backendApi } from "../services/api"; 
import { 
    FiUsers, FiActivity, FiLogOut, FiShield, 
    FiSearch, FiLock, FiUnlock, FiCheckCircle, FiAlertCircle, 
    FiMessageSquare, FiGrid, FiBell, FiTrash2, FiCheckSquare, FiClock, FiStar, FiX, FiAlertTriangle, FiSend, FiUser 
} from "react-icons/fi";
import { useTheme } from "../context/ThemeContext";

const SERVER_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { isDark, themeClasses, baseClasses } = useTheme();

  // Genel State'ler
  const [stats, setStats] = useState({ total_users: 0, online_users: 0, total_reviews: 0, open_tickets: 0 });
  const [users, setUsers] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]); 
  const [tickets, setTickets] = useState<any[]>([]); 
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'users' | 'reviews' | 'tickets'>('dashboard');
  const [searchTerm, setSearchTerm] = useState("");
  const [currentTime, setCurrentTime] = useState(new Date());

  //  TICKET SOHBET MODALI STATE'İ
  const [ticketModal, setTicketModal] = useState<{ show: boolean, ticket: any, messages: any[] }>({
      show: false, ticket: null, messages: []
  });
  const [replyMessage, setReplyMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  //  TOAST BİLDİRİM STATE'İ
  const [toast, setToast] = useState<{ show: boolean, message: string, type: 'success' | 'error' }>({
      show: false, message: '', type: 'success'
  });

  // 🛑 ONAY MODALI STATE'İ
  const [confirmModal, setConfirmModal] = useState<{ 
      show: boolean; title: string; message: string; onConfirm: () => void; isDanger?: boolean 
  }>({ show: false, title: '', message: '', onConfirm: () => {}, isDanger: false });

  // --- YARDIMCI FONKSİYONLAR ---
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
      setToast({ show: true, message, type });
      setTimeout(() => setToast(prev => ({ ...prev, show: false })), 3000);
  };

  const askConfirmation = (title: string, message: string, onConfirm: () => void, isDanger = false) => {
      setConfirmModal({ show: true, title, message, onConfirm, isDanger });
  };

  const executeConfirm = () => {
      confirmModal.onConfirm();
      setConfirmModal(prev => ({ ...prev, show: false }));
  };

  // Saat
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Mesajlaşma penceresi açıldığında otomatik aşağı kaydır
  useEffect(() => {
    if (ticketModal.show && messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [ticketModal.messages, ticketModal.show]);

  // Verileri Çek
  const fetchData = async () => {
      try {
        const [statsRes, usersRes, reviewsRes, ticketsRes] = await Promise.all([
            backendApi.get("/admin/stats"),
            backendApi.get("/admin/users"),
            backendApi.get("/admin/reviews"),
            backendApi.get("/admin/tickets")
        ]);

        setStats(statsRes.data);
        setUsers(usersRes.data);
        setReviews(reviewsRes.data);
        setTickets(ticketsRes.data);
        setLoading(false);
      } catch (error) {
        console.error("Hata:", error);
        navigate("/home"); 
      }
  };

  useEffect(() => { fetchData(); }, [navigate]);

  // --- TICKET DETAYLARINI GETİR VE MODALI AÇ ---
  const handleOpenTicket = async (ticketId: number) => {
      try {
          const res = await backendApi.get(`/admin/tickets/${ticketId}`);
          setTicketModal({ show: true, ticket: res.data.ticket, messages: res.data.messages });
      } catch (e) { showToast("Talep detayları alınamadı.", "error"); }
  };

  // --- CEVAP GÖNDER ---
  const handleSendReply = async (e: React.FormEvent) => {
      e.preventDefault();
      if(!replyMessage.trim()) return;

      try {
          await backendApi.post(`/admin/tickets/${ticketModal.ticket.id}/reply`, { message: replyMessage });
          
          // Mesajı anlık olarak listeye ekle
          const newMsg = {
              id: Date.now(),
              sender: 'admin',
              message: replyMessage,
              created_at: new Date().toISOString()
          };
          setTicketModal(prev => ({ ...prev, messages: [...prev.messages, newMsg] }));
          setReplyMessage("");
      } catch(e) { showToast("Mesaj gönderilemedi.", "error"); }
  };

  // --- DİĞER İŞLEMLER ---
  const toggleBan = (userId: number, currentStatus: number) => {
      const action = currentStatus === 1 ? "yasağını kaldırmak" : "yasaklamak";
      askConfirmation("Kullanıcı Durumu", `Bu kullanıcıyı ${action} istediğine emin misin?`, () => processBan(userId, currentStatus), currentStatus !== 1);
  };
  const processBan = async (userId: number, currentStatus: number) => {
      try {
          const newStatus = currentStatus === 1 ? false : true; 
          await backendApi.post(`/admin/users/${userId}/ban`, { isBanned: newStatus });
          setUsers(users.map(u => u.id === userId ? { ...u, is_banned: newStatus ? 1 : 0 } : u));
          showToast(newStatus ? "Kullanıcı yasaklandı." : "Kullanıcı yasağı kaldırıldı.", "success");
      } catch(e) { showToast("İşlem başarısız.", "error"); }
  };

  const handleDeleteReview = (id: number) => {
      askConfirmation("Yorumu Sil", "Bu yorumu kalıcı olarak silmek istediğine emin misin?", () => processDeleteReview(id), true);
  };
  const processDeleteReview = async (id: number) => {
      try {
          await backendApi.delete(`/admin/reviews/${id}`);
          setReviews(reviews.filter(r => r.id !== id));
          setStats(prev => ({...prev, total_reviews: prev.total_reviews - 1}));
          showToast("Yorum başarıyla silindi.", "success");
      } catch(e) { showToast("Hata oluştu.", "error"); }
  };

  const handleCloseTicket = (id: number) => {
      askConfirmation("Talebi Kapat", "Bu destek talebini 'Çözüldü' olarak işaretleyip kapatmak istiyor musun?", () => processCloseTicket(id), false);
  };
  const processCloseTicket = async (id: number) => {
      try {
          await backendApi.put(`/admin/tickets/${id}/close`, {});
          
          setTickets(tickets.filter(t => t.id !== id));
          setStats(prev => ({...prev, open_tickets: prev.open_tickets - 1}));
          setTicketModal(prev => ({...prev, show: false})); 
          showToast("Talep kapatıldı ve çözüldü işaretlendi.", "success");
      } catch(e) { showToast("İşlem başarısız.", "error"); }
  };

  const filteredUsers = users.filter(u => u.username.toLowerCase().includes(searchTerm.toLowerCase()) || u.email.toLowerCase().includes(searchTerm.toLowerCase()));

  if (loading) return <div className={`min-h-screen flex items-center justify-center ${baseClasses.bg}`}>Yükleniyor...</div>;

  return (
    <div className={`flex h-screen font-sans overflow-hidden transition-colors duration-500 ${baseClasses.bg} ${baseClasses.text} relative`}>
      
      {/* 🗨️ TICKET SOHBET MODALI */}
      {ticketModal.show && ticketModal.ticket && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
              <div className={`w-full max-w-2xl h-[600px] flex flex-col rounded-3xl shadow-2xl border overflow-hidden
                  ${isDark ? 'bg-[#1a1a1a] border-white/10' : 'bg-white border-gray-200'}`}>
                  
                  {/* Modal Header */}
                  <div className={`p-4 border-b flex justify-between items-center ${isDark ? 'bg-black/40 border-white/10' : 'bg-gray-50 border-slate-200'}`}>
                      <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${themeClasses.bg}`}>
                              {ticketModal.ticket.username?.charAt(0).toUpperCase()}
                          </div>
                          <div>
                              <h3 className="font-bold text-sm">{ticketModal.ticket.subject}</h3>
                              <p className="text-xs opacity-60">{ticketModal.ticket.username} • {ticketModal.ticket.email}</p>
                          </div>
                      </div>
                      <div className="flex items-center gap-2">
                          <button onClick={() => handleCloseTicket(ticketModal.ticket.id)} className="px-3 py-1.5 bg-green-500/10 text-green-500 hover:bg-green-500/20 rounded-lg text-xs font-bold transition border border-green-500/20">
                              Çözüldü Olarak İşaretle
                          </button>
                          <button onClick={() => setTicketModal({ show: false, ticket: null, messages: [] })} className="p-2 hover:bg-white/10 rounded-full transition"><FiX size={20}/></button>
                      </div>
                  </div>

                  {/* Mesaj Alanı */}
                  <div className={`flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar ${isDark ? 'bg-[#111]' : 'bg-slate-50'}`}>
                      {ticketModal.messages.map((msg, index) => {
                          const sender = msg.sender ? msg.sender.toLowerCase().trim() : '';
                          const isAdmin = sender !== 'user'; 
                          
                          return (
                              <div key={index} className={`flex gap-3 ${isAdmin ? 'justify-end' : 'justify-start'}`}>
                                  {/* Kullanıcı Avatarı (Solda) */}
                                  {!isAdmin && (
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs text-gray-500 flex-shrink-0 border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-slate-200'}`}>
                                        <FiUser/>
                                    </div>
                                  )}
                                  
                                  {/* Mesaj Balonu */}
                                  <div className={`max-w-[70%] p-3 rounded-2xl text-sm leading-relaxed shadow-sm
                                      ${isAdmin 
                                          ? `${themeClasses.bg} text-white rounded-br-none` // Admin (Sağ) - Renkli
                                          : isDark 
                                            ? 'bg-gray-800 text-gray-200 rounded-bl-none border border-white/5' // Kullanıcı (Sol) - Koyu
                                            : 'bg-white text-gray-800 border border-slate-200 rounded-bl-none' // Kullanıcı (Sol) - Açık
                                      }`}>
                                      <p>{msg.message}</p>
                                      <p className={`text-[10px] mt-1 text-right ${isAdmin ? 'text-white/70' : 'opacity-50'}`}>
                                          {new Date(msg.created_at).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}
                                          {isAdmin && " • Admin"}
                                      </p>
                                  </div>

                                  {/* Admin Avatarı (Sağda) */}
                                  {isAdmin && (
                                    <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center text-xs text-white flex-shrink-0 shadow-md">
                                        <FiShield/>
                                    </div>
                                  )}
                              </div>
                          )
                      })}
                      <div ref={messagesEndRef} />
                  </div>

                  {/* Input Alanı */}
                  <form onSubmit={handleSendReply} className={`p-4 border-t ${isDark ? 'bg-black/40 border-white/10' : 'bg-white border-slate-200'}`}>
                      <div className="flex gap-2">
                          <input 
                              type="text" 
                              placeholder="Yanıtını yaz..." 
                              value={replyMessage}
                              onChange={(e) => setReplyMessage(e.target.value)}
                              className={`flex-1 px-4 py-3 rounded-xl outline-none text-sm transition
                              ${isDark ? 'bg-white/5 border border-white/10 focus:border-red-500/50 text-white' : 'bg-slate-100 border-transparent focus:bg-white focus:ring-1 focus:ring-red-500'}`}
                          />
                          <button type="submit" className={`p-3 rounded-xl text-white transition shadow-lg hover:scale-105 ${themeClasses.bg}`}>
                              <FiSend size={18} />
                          </button>
                      </div>
                  </form>
              </div>
          </div>
      )}

      {/* 🛑 ONAY MODALI */}
      {confirmModal.show && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
              <div className={`w-full max-w-md p-6 rounded-2xl shadow-2xl border transform transition-all scale-100
                  ${isDark ? 'bg-[#1a1a1a] border-white/10' : 'bg-white border-gray-200'}`}>
                  <div className="flex items-start gap-4">
                      <div className={`p-3 rounded-full flex-shrink-0 ${confirmModal.isDanger ? 'bg-red-500/10 text-red-500' : 'bg-blue-500/10 text-blue-500'}`}><FiAlertTriangle size={24} /></div>
                      <div>
                          <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{confirmModal.title}</h3>
                          <p className={`mt-1 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{confirmModal.message}</p>
                      </div>
                  </div>
                  <div className="flex justify-end gap-3 mt-6">
                      <button onClick={() => setConfirmModal(prev => ({ ...prev, show: false }))} className={`px-4 py-2 rounded-lg text-sm font-medium ${isDark ? 'bg-white/5 hover:bg-white/10 text-gray-300' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}`}>Vazgeç</button>
                      <button onClick={executeConfirm} className={`px-4 py-2 rounded-lg text-sm font-bold text-white shadow-lg ${confirmModal.isDanger ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'}`}>Evet, Onayla</button>
                  </div>
              </div>
          </div>
      )}

      {/* 🔔 TOAST */}
      <div className={`fixed top-5 right-5 z-[100] transition-all duration-500 transform ${toast.show ? 'translate-x-0 opacity-100' : 'translate-x-10 opacity-0 pointer-events-none'}`}>
          <div className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl border backdrop-blur-md min-w-[300px] ${toast.type === 'success' ? (isDark ? 'bg-green-900/90 border-green-500/30 text-white' : 'bg-white border-green-200 text-green-800') : (isDark ? 'bg-red-900/90 border-red-500/30 text-white' : 'bg-white border-red-200 text-red-800')}`}>
              <div className={`p-1.5 rounded-full ${toast.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>{toast.type === 'success' ? <FiCheckCircle size={18} /> : <FiAlertCircle size={18} />}</div>
              <div className="flex-1"><h4 className="font-bold text-sm">{toast.type === 'success' ? 'Başarılı' : 'Hata'}</h4><p className="text-xs opacity-90">{toast.message}</p></div>
              <button onClick={() => setToast(prev => ({ ...prev, show: false }))} className="opacity-60 hover:opacity-100"><FiX size={18}/></button>
          </div>
      </div>

      {/* 🟢 SIDEBAR */}
      <aside className={`w-72 border-r flex flex-col z-50 shadow-2xl relative transition-colors duration-300 ${isDark ? 'bg-black/40 border-white/5' : 'bg-white border-slate-200'}`}>
        <div className={`p-8 flex items-center gap-4 ${isDark ? 'border-b border-white/5' : 'border-b border-slate-100'}`}>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-lg text-white ${themeClasses.bg}`}><FiShield className="text-xl" /></div>
            <div><h1 className="font-black text-xl tracking-tight leading-none">FilmTakip</h1><p className={`text-[10px] font-bold uppercase tracking-widest mt-1 opacity-50`}>Admin v2.0</p></div>
        </div>
        <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto custom-scrollbar">
            <p className="text-[10px] font-bold opacity-50 uppercase tracking-wider mb-2 px-4">Genel</p>
            <NavButton active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<FiGrid />} label="Dashboard" themeClasses={themeClasses} isDark={isDark} />
            <NavButton active={activeTab === 'users'} onClick={() => setActiveTab('users')} icon={<FiUsers />} label="Kullanıcılar" themeClasses={themeClasses} isDark={isDark} />
            <p className="text-[10px] font-bold opacity-50 uppercase tracking-wider mt-8 mb-2 px-4">Yönetim</p>
            <NavButton active={activeTab === 'reviews'} onClick={() => setActiveTab('reviews')} icon={<FiMessageSquare />} label="Yorumlar" themeClasses={themeClasses} isDark={isDark} />
            <NavButton active={activeTab === 'tickets'} onClick={() => setActiveTab('tickets')} icon={<FiAlertCircle />} label="Destek" badge={stats.open_tickets > 0 ? stats.open_tickets : undefined} themeClasses={themeClasses} isDark={isDark} />
        </nav>
        <div className={`p-4 border-t ${isDark ? 'border-white/5 bg-black/20' : 'border-slate-100 bg-slate-50'}`}>
            <button onClick={() => navigate('/home')} className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl transition font-medium text-sm group ${isDark ? 'text-gray-400 hover:text-white hover:bg-white/5' : 'text-slate-500 hover:text-slate-800 hover:bg-white border border-slate-200 shadow-sm'}`}><FiLogOut className="group-hover:-translate-x-1 transition-transform"/> Siteye Dön</button>
        </div>
      </aside>

      {/* 🔵 MAIN CONTENT */}
      <main className={`flex-1 flex flex-col h-full relative overflow-hidden transition-colors duration-500 ${isDark ? 'bg-gradient-to-br from-[#050505] to-[#0a0a0a]' : 'bg-slate-50'}`}>
        <header className={`h-20 border-b flex items-center justify-between px-8 md:px-12 backdrop-blur-md z-40 sticky top-0 transition-colors duration-300 ${isDark ? 'bg-[#050505]/80 border-white/5' : 'bg-white/80 border-slate-200'}`}>
            <div><h2 className="text-lg font-bold capitalize">{activeTab === 'users' ? 'Kullanıcı Yönetimi' : activeTab === 'reviews' ? 'Son Yorumlar' : activeTab === 'tickets' ? 'Destek Talepleri' : 'Genel Bakış'}</h2><p className="text-xs opacity-50">{currentTime.toLocaleDateString()} • {currentTime.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p></div>
            <div className="flex items-center gap-4"><button className={`p-2.5 rounded-full transition relative ${isDark ? 'bg-white/5 hover:bg-white/10 text-gray-400' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'}`}><FiBell size={20} />{stats.open_tickets > 0 && <span className={`absolute top-2 right-2 w-2 h-2 rounded-full ${themeClasses.bg}`}></span>}</button><div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shadow-lg ${themeClasses.bg}`}>A</div></div>
        </header>

        <div className="flex-1 overflow-y-auto p-8 md:p-12 scroll-smooth">
            <div className="max-w-7xl mx-auto space-y-8 animate-fade-in-up">
                
                {/* DASHBOARD TAB */}
                {activeTab === 'dashboard' && (
                    <>
                        <div className={`rounded-3xl border p-8 relative overflow-hidden shadow-xl ${isDark ? 'bg-gradient-to-r from-gray-900 to-black border-white/10' : 'bg-white border-slate-200'}`}>
                            {isDark && <div className={`absolute right-0 top-0 w-64 h-64 blur-[80px] opacity-20 ${themeClasses.bg}`}></div>}
                            <h3 className="text-2xl font-bold relative z-10">Tekrar Hoşgeldin, Yönetici! 👋</h3>
                            <p className="opacity-60 mt-2 max-w-xl relative z-10">Sistem sorunsuz çalışıyor.</p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            <StatCard title="Toplam Üye" value={stats.total_users} icon={<FiUsers/>} color="blue" isDark={isDark} />
                            <StatCard title="Aktif Şimdi" value={stats.online_users} icon={<FiActivity/>} color="green" isDark={isDark} />
                            <StatCard title="Yorumlar" value={stats.total_reviews} icon={<FiMessageSquare/>} color="purple" isDark={isDark} />
                            <StatCard title="Talepler" value={stats.open_tickets} icon={<FiAlertCircle/>} color="orange" isDark={isDark} />
                        </div>
                    </>
                )}

                {/* USERS TAB */}
                {activeTab === 'users' && (
                    <div className={`border rounded-3xl overflow-hidden shadow-xl ${isDark ? 'bg-[#0a0a0a] border-white/5' : 'bg-white border-slate-200'}`}>
                        <div className={`p-6 border-b flex justify-between items-center gap-4 ${isDark ? 'border-white/5' : 'border-slate-100'}`}>
                            <h3 className="font-bold text-lg">Kullanıcı Listesi</h3>
                            <div className="relative w-full md:w-72"><FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 opacity-50" /><input type="text" placeholder="Ara..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className={`w-full border rounded-xl py-2.5 pl-10 pr-4 text-sm outline-none transition ${isDark ? 'bg-[#111] border-white/10 text-white focus:border-white/30' : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-slate-400'}`} /></div>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className={`text-xs uppercase font-bold tracking-wider ${isDark ? 'bg-white/5 text-gray-400' : 'bg-slate-50 text-slate-500'}`}><tr><th className="p-6">Kullanıcı</th><th className="p-6">Rol</th><th className="p-6">Durum</th><th className="p-6 text-right">İşlem</th></tr></thead>
                                <tbody className={`divide-y ${isDark ? 'divide-white/5' : 'divide-slate-100'}`}>
                                    {filteredUsers.map(user => (
                                        <tr key={user.id} className={`transition group ${isDark ? 'hover:bg-white/5' : 'hover:bg-slate-50'}`}>
                                            <td className="p-6"><div className="flex items-center gap-4"><div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shadow-lg ${user.role === 'admin' ? themeClasses.bg : 'bg-gray-500'}`}>{user.username.charAt(0).toUpperCase()}</div><div><div className="font-bold text-sm">{user.username}</div><div className="text-xs opacity-50">{user.email}</div></div></div></td>
                                            <td className="p-6">{user.role === 'admin' ? <span className={`px-3 py-1 rounded-lg text-xs font-bold border ${isDark ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' : 'bg-purple-100 text-purple-600 border-purple-200'}`}>YÖNETİCİ</span> : <span className={`px-3 py-1 rounded-lg text-xs font-bold border ${isDark ? 'bg-white/5 text-gray-400 border-white/10' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>ÜYE</span>}</td>
                                            <td className="p-6">{user.is_banned === 1 ? <span className="flex items-center gap-2 text-red-500 text-xs font-bold bg-red-500/10 px-3 py-1 rounded-lg w-fit border border-red-500/20"><FiLock/> YASAKLI</span> : <span className="flex items-center gap-2 text-green-500 text-xs font-bold bg-green-500/10 px-3 py-1 rounded-lg w-fit border border-green-500/20"><FiCheckCircle/> AKTİF</span>}</td>
                                            <td className="p-6 text-right">{user.role !== 'admin' && <button onClick={() => toggleBan(user.id, user.is_banned)} className={`p-2.5 rounded-xl transition shadow-lg hover:scale-105 active:scale-95 ${user.is_banned === 1 ? 'bg-green-600 hover:bg-green-500 text-white' : isDark ? 'bg-white/10 text-white hover:bg-red-600' : 'bg-slate-200 text-slate-600 hover:bg-red-500 hover:text-white'}`}>{user.is_banned === 1 ? <FiUnlock size={18}/> : <FiLock size={18}/>}</button>}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* REVIEWS TAB */}
                {activeTab === 'reviews' && (
                    <div className="grid grid-cols-1 gap-4">
                        {reviews.length === 0 ? <div className="p-12 text-center opacity-50 border rounded-3xl border-dashed">Yorum yok.</div> : reviews.map(review => (
                            <div key={review.id} className={`p-6 rounded-2xl border transition flex gap-4 ${isDark ? 'bg-[#0a0a0a] border-white/5 hover:border-white/10' : 'bg-white border-slate-200 hover:border-slate-300'}`}>
                                <div className="w-12 h-12 rounded-full bg-gray-700 flex items-center justify-center font-bold text-white flex-shrink-0">
                                    {review.avatar ? (
                                        
                                        <img src={`${SERVER_URL}/uploads/${review.avatar}`} alt="avatar" className="w-full h-full object-cover rounded-full"/>
                                    ) : (
                                        review.username?.charAt(0).toUpperCase()
                                    )}
                                </div>
                                <div className="flex-1">
                                    <div className="flex justify-between items-start">
                                        <div><h4 className="font-bold text-sm">{review.username} <span className="opacity-50 font-normal">→ {review.movie_title || "Bilinmeyen Film"}</span></h4><div className="flex items-center gap-2 text-xs opacity-50 mt-1"><span className="text-yellow-500 flex items-center gap-1"><FiStar fill="currentColor"/> {review.rating}</span><span>•</span><span>{new Date(review.created_at).toLocaleDateString()}</span></div></div>
                                        <button onClick={() => handleDeleteReview(review.id)} className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg transition"><FiTrash2/></button>
                                    </div>
                                    <p className={`mt-3 text-sm opacity-80 leading-relaxed p-3 rounded-lg border ${isDark ? 'bg-white/5 border-white/5' : 'bg-slate-50 border-slate-100'}`}>{review.comment}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* TICKETS TAB */}
                {activeTab === 'tickets' && (
                    <div className="grid grid-cols-1 gap-4">
                        {tickets.length === 0 ? <div className="p-12 text-center opacity-50 border rounded-3xl border-dashed">Bekleyen destek talebi yok.</div> : tickets.map(ticket => (
                            <div key={ticket.id} className={`p-6 rounded-2xl border relative overflow-hidden ${isDark ? 'bg-[#0a0a0a] border-white/5' : 'bg-white border-slate-200'}`}>
                                <div className="absolute top-0 left-0 w-1 h-full bg-orange-500"></div>
                                <div className="flex justify-between items-start mb-4">
                                    <div><h4 className="font-bold text-lg">{ticket.subject}</h4><div className="flex items-center gap-2 text-xs opacity-60 mt-1"><FiUsers size={12}/> {ticket.username} ({ticket.email}) <span className="mx-1">•</span> <FiClock size={12}/> {new Date(ticket.created_at).toLocaleDateString()}</div></div>
                                    <button onClick={() => handleOpenTicket(ticket.id)} className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 text-blue-500 hover:bg-blue-500/20 border border-blue-500/20 rounded-lg transition text-xs font-bold">
                                        <FiMessageSquare/> Detay & Yanıtla
                                    </button>
                                </div>
                                <p className={`text-sm opacity-80 p-4 rounded-xl border border-dashed ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>{ticket.message || "Mesaj içeriği bulunamadı."}</p>
                            </div>
                        ))}
                    </div>
                )}

            </div>
        </div>
      </main>
    </div>
  );
}

// --- ALT BİLEŞENLER ---
function NavButton({ active, onClick, icon, label, badge, themeClasses, isDark }: any) {
    return (
        <button onClick={onClick} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-sm group relative overflow-hidden ${active ? `${themeClasses.bg} text-white shadow-lg` : isDark ? 'text-gray-400 hover:bg-white/5 hover:text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'}`}>
            <span className={`text-lg relative z-10`}>{icon}</span><span className="relative z-10">{label}</span>
            {badge && <span className="ml-auto bg-white text-black text-[10px] font-bold px-1.5 py-0.5 rounded shadow-sm relative z-10">{badge}</span>}
        </button>
    );
}

function StatCard({ title, value, icon, color, isDark }: any) {
    const colors: any = { blue: "text-blue-500 bg-blue-500", green: "text-green-500 bg-green-500", purple: "text-purple-500 bg-purple-500", orange: "text-orange-500 bg-orange-500" };
    return (
        <div className={`p-6 rounded-2xl border relative overflow-hidden group transition-all shadow-lg hover:-translate-y-1 ${isDark ? 'bg-[#0a0a0a] border-white/5 hover:border-white/10' : 'bg-white border-slate-100 hover:border-slate-200'}`}>
            <div className={`absolute top-4 right-4 p-2 rounded-lg opacity-80 ${isDark ? 'bg-white/5' : 'bg-slate-100'} ${colors[color].split(" ")[0]}`}>{icon}</div>
            <p className="opacity-60 text-xs font-bold uppercase tracking-wider mb-2">{title}</p><h3 className="text-3xl font-black">{value}</h3>
            <div className={`w-full h-1 mt-4 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-slate-100'}`}><div className={`h-full ${colors[color].split(" ")[1]} w-[60%] group-hover:w-full transition-all duration-1000`}></div></div>
        </div>
    );
}