import React, { useState, useEffect, useRef } from "react";
import { backendApi } from "../services/api";
import { FiBell, FiUserPlus, FiHeart, FiInfo, FiTrash2, FiMessageCircle, FiHeadphones } from "react-icons/fi"; 
import { useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";

const SERVER_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

export default function NotificationBell() {
  const { isDark, themeClasses } = useTheme();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Dışarı tıklama kontrolü
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Bildirimleri Çek
  const fetchNotifications = async () => {
    try {
      const res = await backendApi.get("/notifications");
      
      // Gelen veriye frontend tarafında 'uiStatus' ekliyoruz
      const dataWithState = res.data.map((n: any) => ({ ...n, uiStatus: 'pending' }));
      setNotifications(dataWithState);
      
      const unread = res.data.filter((n: any) => n.is_read === 0).length;
      setUnreadCount(unread);
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000); 
    return () => clearInterval(interval);
  }, []);

  const handleOpen = async () => {
    setShowDropdown(!showDropdown);
    if (unreadCount > 0) {
      await backendApi.put("/notifications/read", {});
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({...n, is_read: 1})));
    }
  };

  // Silme İşlemi
  const handleDelete = async (e: React.MouseEvent, id: number) => {
      e.stopPropagation();
      try {
          await backendApi.delete(`/notifications/${id}`);
          setNotifications(prev => prev.filter(n => n.id !== id));
      } catch (error) { console.error("Silinemedi", error); }
  };

  const handleClearAll = async () => {
      try {
          await backendApi.delete("/notifications");
          setNotifications([]);
      } catch (error) { console.error("Temizlenemedi", error); }
  };

  //  İSTEĞİ KABUL ET
  const handleAcceptRequest = async (e: React.MouseEvent, notificationId: number, senderId: number) => {
      e.stopPropagation();
      
      setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, uiStatus: 'accepted' } : n));

      try {
          await backendApi.post("/users/accept-follow", { followerId: senderId });
      } catch (error) {
          console.error("Hata:", error);
          setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, uiStatus: 'pending' } : n));
      }
  };

  //  İSTEĞİ REDDET
  const handleRejectRequest = async (e: React.MouseEvent, notificationId: number, senderId: number) => {
      e.stopPropagation();
      
      setNotifications(prev => prev.filter(n => n.id !== notificationId));

      try {
          await backendApi.post("/users/reject-follow", { followerId: senderId });
      } catch (error) { console.error("Hata:", error); }
  };

  // GERİ TAKİP ET
  const handleFollowBack = async (e: React.MouseEvent, senderId: number, notificationId: number) => {
      e.stopPropagation();
      
      setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, uiStatus: 'following' } : n));

      try {
          // ✅ GÜNCELLEME: Header yok, URL kısaldı
          await backendApi.post(`/users/${senderId}/follow`, {});
      } catch (error) { console.error(error); }
  };

  //  YÖNLENDİRME MANTIĞI
  const handleNotificationClick = (notif: any) => {
      // İstekse işlem yapma (butonlar var)
      if (notif.type === 'request' || notif.type === 'follow_request') return;

      setShowDropdown(false);
      
      // 1. Destek Cevabı -> Destek Detay Sayfasına
      if (notif.type === 'ticket_reply') {
          // related_id burada ticket_id'dir (Backend'de öyle ayarladık)
          navigate(`/support/tickets/${notif.related_id || notif.movie_id}`); 
      }
      // 2. Takip -> Profil
      else if (notif.type === 'follow') {
          navigate(`/user/${notif.sender_id}`);
      } 
      // 3. Yorum/Beğeni -> Film/Dizi Detay
      else if ((notif.type === 'comment' || notif.type === 'like') && notif.movie_id) {
          const type = notif.media_type || 'movie'; 
          navigate(`/${type}/${notif.movie_id}`);
      } 
      // 4. Fallback -> Profil
      else {
          navigate(`/user/${notif.sender_id}`);
      }
  };

  const getIcon = (type: string) => {
      switch(type) {
          case 'like': return <div className="bg-red-100 dark:bg-red-900/30 p-1.5 rounded-full"><FiHeart className="text-red-500 fill-current" size={12} /></div>;
          case 'request': return <div className="bg-blue-100 dark:bg-blue-900/30 p-1.5 rounded-full"><FiUserPlus className="text-blue-500" size={12} /></div>;
          case 'follow': return <div className="bg-green-100 dark:bg-green-900/30 p-1.5 rounded-full"><FiUserPlus className="text-green-500" size={12} /></div>;
          case 'comment': return <div className="bg-indigo-100 dark:bg-indigo-900/30 p-1.5 rounded-full"><FiMessageCircle className="text-indigo-500 fill-current" size={12} /></div>;
          
          //  Destek Cevabı (Kulaklık)
          case 'ticket_reply': return <div className="bg-orange-100 dark:bg-orange-900/30 p-1.5 rounded-full"><FiHeadphones className="text-orange-500" size={12} /></div>;
          
          default: return <div className="bg-gray-100 dark:bg-gray-800 p-1.5 rounded-full"><FiInfo className="text-gray-500" size={12} /></div>;
      }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      
      {/* ZİL BUTONU */}
      <button 
        onClick={handleOpen} 
        className={`relative p-2.5 rounded-full transition-all duration-300 group
        ${isDark ? "hover:bg-white/10 text-gray-300 hover:text-white" : "hover:bg-gray-100 text-gray-600 hover:text-black"}
        ${showDropdown ? (isDark ? 'bg-white/10 text-white' : 'bg-gray-200 text-black') : ''}`}
      >
        <FiBell size={22} className={`transition-transform group-hover:rotate-12 ${unreadCount > 0 ? 'animate-wiggle' : ''}`} />
        
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 w-5 h-5 bg-red-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full shadow-md border-2 border-white dark:border-black animate-scale-in">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* DROPDOWN */}
      {showDropdown && (
        <div className={`absolute right-0 mt-3 w-80 sm:w-96 rounded-2xl shadow-2xl border overflow-hidden z-50 animate-fade-in origin-top-right
          ${isDark ? 'bg-[#1a1a1a] border-white/10' : 'bg-white border-gray-100'}`}>
          
          <div className={`px-4 py-3 border-b flex justify-between items-center ${isDark ? 'border-white/5 bg-white/5' : 'border-gray-100 bg-gray-50'}`}>
            <h3 className="font-bold text-sm">Bildirimler</h3>
            {notifications.length > 0 && (
                <button onClick={handleClearAll} className="text-xs font-medium text-red-500 hover:text-red-600 hover:underline transition">
                    Tümünü Temizle
                </button>
            )}
          </div>

          <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center opacity-50">
                  <div className={`p-4 rounded-full mb-3 ${isDark ? 'bg-white/5' : 'bg-gray-100'}`}>
                    <FiBell size={32} className="opacity-40" />
                  </div>
                  <p className="text-sm font-medium">Henüz bir bildirim yok.</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div 
                  key={notif.id} 
                  onClick={() => handleNotificationClick(notif)}
                  className={`group relative flex gap-4 p-4 cursor-pointer transition-all border-b border-transparent last:border-0
                  ${isDark 
                    ? `hover:bg-white/5 ${notif.is_read === 0 ? 'bg-indigo-500/10 border-l-4 border-l-indigo-500' : 'border-white/5'}` 
                    : `hover:bg-gray-50 ${notif.is_read === 0 ? 'bg-indigo-50 border-l-4 border-l-indigo-500' : 'border-gray-100'}`
                  }`}
                >
                  <div className="relative flex-shrink-0">
                    {notif.avatar ? (
                        <img src={`${SERVER_URL}/uploads/${notif.avatar}`} className="w-10 h-10 rounded-full object-cover shadow-sm" />
                    ) : (
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shadow-sm bg-gradient-to-br ${themeClasses.from} ${themeClasses.to}`}>
                            {notif.username?.charAt(0).toUpperCase()}
                        </div>
                    )}
                    <div className="absolute -bottom-1 -right-1 shadow-sm">
                        {getIcon(notif.type)}
                    </div>
                  </div>

                  <div className="flex-1 min-w-0 pr-6">
                    <p className={`text-sm leading-snug ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
                      <span className="font-bold hover:underline">{notif.username}</span> 
                      {notif.uiStatus === 'accepted' || notif.uiStatus === 'following' 
                        ? ' isteğini kabul ettin.' 
                        : ` ${notif.message}`}
                    </p>
                    <p className={`text-[10px] mt-1.5 font-medium ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        {new Date(notif.created_at).toLocaleDateString()}
                    </p>

                    {/* BUTONLAR (Sadece Takip İstekleri İçin) */}
                    {(notif.type === 'request' || notif.type === 'follow_request') && (
                        <div className="mt-3 animate-fade-in-up">
                            {(!notif.uiStatus || notif.uiStatus === 'pending') && (
                                <div className="flex gap-2">
                                    <button 
                                        onClick={(e) => handleAcceptRequest(e, notif.id, notif.sender_id)}
                                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-1.5 rounded-lg transition shadow-sm active:scale-95"
                                    >
                                        Onayla
                                    </button>
                                    <button 
                                        onClick={(e) => handleRejectRequest(e, notif.id, notif.sender_id)}
                                        className={`flex-1 text-xs font-bold py-1.5 rounded-lg transition border active:scale-95
                                        ${isDark ? 'border-white/20 hover:bg-white/10 text-gray-300' : 'border-gray-300 hover:bg-gray-100 text-gray-600'}`}
                                    >
                                        Sil
                                    </button>
                                </div>
                            )}
                            {notif.uiStatus === 'accepted' && (
                                <div className="flex gap-2">
                                    <button 
                                        onClick={(e) => handleFollowBack(e, notif.sender_id, notif.id)}
                                        className="flex-1 bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold py-1.5 rounded-lg transition shadow-sm active:scale-95"
                                    >
                                        Sen de Takip Et
                                    </button>
                                </div>
                            )}
                            {notif.uiStatus === 'following' && (
                                <button className={`w-full text-xs font-bold py-1.5 rounded-lg border cursor-default
                                    ${isDark ? 'border-white/10 bg-white/5 text-gray-400' : 'border-gray-200 bg-gray-100 text-gray-500'}`}>
                                    Takip Ediliyor
                                </button>
                            )}
                        </div>
                    )}
                  </div>
                  
                  {notif.is_read === 0 && (
                      <div className="absolute top-4 right-4 w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></div>
                  )}

                  {/* Sil Butonu (Normal Bildirimler İçin) */}
                  {notif.type !== 'request' && notif.type !== 'follow_request' && (
                      <button 
                        onClick={(e) => handleDelete(e, notif.id)}
                        className={`absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full transition-all opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100 shadow-md
                        ${isDark ? 'bg-gray-800 text-red-400 hover:bg-red-900/30' : 'bg-white text-red-500 hover:bg-red-50'}`}
                        title="Bildirimi Sil"
                      >
                          <FiTrash2 size={16} />
                      </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}