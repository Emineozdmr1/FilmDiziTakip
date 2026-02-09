import { useEffect, useState } from "react";
import { backendApi } from "../services/api";
import { useTheme } from "../context/ThemeContext"; 
import { useTranslation } from "react-i18next"; 
import { FiUser, FiMail, FiCalendar, FiAtSign, FiUpload, FiHeart, FiPlayCircle, FiCheckCircle, FiEdit3, FiLock, FiMessageSquare, FiList, FiArrowRight } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import UserListModal from "../components/UserListModal"; 
import BadgeList from "../components/BadgeList"; 

const SERVER_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

export default function Profile() {
  const { themeClasses, baseClasses, color, isDark } = useTheme(); 
  const { t, i18n } = useTranslation(); 
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState<any>({ favCount: 0, watchListCount: 0, watchedCount: 0 });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // MODAL STATE'LERİ
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<"followers" | "following">("followers");

  useEffect(() => {
    const fetchData = async () => {
        try {
            // 1. Profil Verisi
            const userRes = await backendApi.get("/profile");
            setUser(userRes.data.user);

            // 2. İstatistikler
            const statsRes = await backendApi.get("/user/stats");
            setStats(statsRes.data);

        } catch (error) {
            console.error("Profil yüklenirken hata:", error);
        } finally {
            setLoading(false);
        }
    };

    fetchData();
  }, []);

  const handleAvatarClick = () => {
    document.getElementById("avatarInput")?.click();
  };

  if (loading || !user) return <div className={`p-10 text-center animate-pulse ${baseClasses.text}`}>{t('common.loading')}</div>;

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen relative overflow-hidden transition-colors duration-500`}>
      
      {/* LİSTE MODALI */}
      <UserListModal 
        isOpen={showModal} 
        onClose={() => setShowModal(false)} 
        type={modalType} 
        userId={user.id} 
        isMe={true} 
      />

      {/* AMBIENT BACKGROUND */}
      <div className={`absolute top-0 left-0 w-full h-[600px] pointer-events-none z-0 transition-opacity duration-700
          ${isDark ? 'opacity-40' : 'opacity-20'} 
          bg-gradient-to-b ${themeClasses.from} via-transparent to-transparent`} 
      />

      <div className="relative z-10 pt-32 pb-12 px-6 max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">

        {/* ============================= */}
        {/* SOL PANEL: AVATAR & KONTROL */}
        {/* ============================= */}
        <div className="md:col-span-1">
          <div className={`sticky top-32 backdrop-blur-xl border rounded-3xl p-8 shadow-2xl flex flex-col items-center text-center transition-all duration-300
            ${isDark ? 'bg-gray-900/60 border-white/10' : 'bg-white border-slate-200 shadow-slate-200'}`}>
            
            <div className="relative group mb-4">
              {user.avatar ? (
                 <img 
                   src={`${SERVER_URL}/uploads/${user.avatar}`} 
                   className={`w-40 h-40 rounded-full object-cover border-4 ${themeClasses.border} shadow-2xl transition-transform duration-500 group-hover:scale-105`}
                 />
              ) : (
                <div onClick={handleAvatarClick} className={`w-40 h-40 rounded-full bg-gradient-to-br ${themeClasses.from} ${themeClasses.to} flex items-center justify-center text-6xl font-bold shadow-xl cursor-pointer transition-transform duration-500 group-hover:scale-105 text-white`}>
                  {user.first_name.charAt(0).toUpperCase()}
                </div>
              )}
              
              <button onClick={handleAvatarClick} className={`absolute bottom-2 right-2 bg-white text-black p-3 rounded-full hover:scale-110 transition shadow-lg ${themeClasses.textHover}`}>
                <FiUpload size={20} />
              </button>
              <input id="avatarInput" type="file" className="hidden" accept="image/*" />
            </div>

            <h2 className={`text-3xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{user.first_name} {user.last_name}</h2>
            <p className={`text-sm font-medium mt-1 opacity-80 ${themeClasses.text}`}>@{user.username}</p>

            {/* ROZETLER */}
            <BadgeList badges={user.badges} />

            {/* TAKİPÇİ İSTATİSTİKLERİ */}
            <div className="flex justify-center gap-6 my-6 w-full border-t border-b border-white/10 py-4">
                <div onClick={() => { setModalType("followers"); setShowModal(true); }} className="cursor-pointer hover:opacity-70 transition p-2 rounded-lg hover:bg-white/5">
                    <span className="block font-bold text-xl">{user.follower_count || 0}</span>
                    <span className="text-xs opacity-60">Takipçi</span>
                </div>
                <div onClick={() => { setModalType("following"); setShowModal(true); }} className="cursor-pointer hover:opacity-70 transition p-2 rounded-lg hover:bg-white/5">
                    <span className="block font-bold text-xl">{user.following_count || 0}</span>
                    <span className="text-xs opacity-60">Takip</span>
                </div>
            </div>

            {/* Aksiyon Butonları */}
            <div className="w-full space-y-3 mt-2">
              <button 
                onClick={() => navigate("/profile-edit")} 
                className={`w-full ${themeClasses.bg} ${themeClasses.bgHover} py-3.5 rounded-xl font-bold text-white transition flex items-center justify-center gap-2 shadow-lg`}
              >
                <FiEdit3 /> {t('profile.edit_profile')} 
              </button>
              
              <button 
                onClick={() => navigate("/change-password")} 
                className={`w-full py-3.5 rounded-xl font-bold transition flex items-center justify-center gap-2 border
                ${isDark ? 'bg-transparent border-white/10 text-gray-400 hover:text-white' : 'bg-transparent border-slate-200 text-slate-500 hover:text-slate-800'}`}
              >
                <FiLock /> {t('profile.change_password')} 
              </button>
            </div>
          </div>
        </div>

        {/* ============================= */}
        {/* SAĞ PANEL: İSTATİSTİK & DETAY */}
        {/* ============================= */}
        <div className="md:col-span-2 space-y-8">
          
          {/*  İSTATİSTİK KUTULARI */}
          <div className="grid grid-cols-3 gap-4">
            <div onClick={() => navigate("/favorites")} className={`backdrop-blur-md p-6 rounded-2xl border text-center transition-all duration-300 cursor-pointer group transform hover:-translate-y-1 ${isDark ? 'bg-gray-900/60 border-red-500/20 hover:bg-red-500/10 hover:border-red-500' : 'bg-white border-red-100 hover:bg-red-50 hover:border-red-300 shadow-sm'}`}>
              <FiHeart className="text-red-500 text-3xl mx-auto mb-3 group-hover:scale-110 transition-transform" />
              <div className={`text-3xl font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>{stats.favCount}</div>
              <div className="text-[10px] md:text-xs text-red-400 uppercase tracking-widest font-bold mt-1">{t('profile.stats.favorite')}</div>
            </div>

            <div onClick={() => navigate("/watchlist")} className={`backdrop-blur-md p-6 rounded-2xl border text-center transition-all duration-300 cursor-pointer group transform hover:-translate-y-1 ${isDark ? 'bg-gray-900/60 border-green-500/20 hover:bg-green-500/10 hover:border-green-500' : 'bg-white border-green-100 hover:bg-green-50 hover:border-green-300 shadow-sm'}`}>
              <FiPlayCircle className="text-green-500 text-3xl mx-auto mb-3 group-hover:scale-110 transition-transform" />
              <div className={`text-3xl font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>{stats.watchListCount}</div>
              <div className="text-[10px] md:text-xs text-green-400 uppercase tracking-widest font-bold mt-1">{t('profile.stats.watchlist')}</div>
            </div>

            <div onClick={() => navigate("/watched")} className={`backdrop-blur-md p-6 rounded-2xl border text-center transition-all duration-300 cursor-pointer group transform hover:-translate-y-1 ${isDark ? 'bg-gray-900/60 border-purple-500/20 hover:bg-purple-500/10 hover:border-purple-500' : 'bg-white border-purple-100 hover:bg-purple-50 hover:border-purple-300 shadow-sm'}`}>
              <FiCheckCircle className="text-purple-500 text-3xl mx-auto mb-3 group-hover:scale-110 transition-transform" />
              <div className={`text-3xl font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>{stats.watchedCount}</div>
              <div className="text-[10px] md:text-xs text-purple-400 uppercase tracking-widest font-bold mt-1">{t('profile.stats.watched')}</div>
            </div>
          </div>

          {/*  HIZLI ERİŞİM & ETKİLEŞİM PANELİ */}
          <div className="grid grid-cols-2 gap-4">
              {/* Yorumlarım */}
              <div 
                onClick={() => navigate('/my-reviews')}
                className={`p-5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between group
                ${isDark 
                    ? 'bg-gray-900/60 border-white/10 hover:bg-white/10' 
                    : 'bg-white border-slate-200 hover:shadow-md'}`}
              >
                  <div className="flex items-center gap-3">
                      <div className={`p-3 rounded-xl ${isDark ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
                          <FiMessageSquare size={20} />
                      </div>
                      <div>
                          <h4 className="font-bold">Yorumlarım</h4>
                          <p className="text-xs opacity-60">Yazdığın tüm incelemeler</p>
                      </div>
                  </div>
                  <FiArrowRight className="opacity-0 group-hover:opacity-100 transition-all transform -translate-x-2 group-hover:translate-x-0" />
              </div>

              {/* Koleksiyonlarım */}
              <div 
                onClick={() => navigate('/lists')}
                className={`p-5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between group
                ${isDark 
                    ? 'bg-gray-900/60 border-white/10 hover:bg-white/10' 
                    : 'bg-white border-slate-200 hover:shadow-md'}`}
              >
                  <div className="flex items-center gap-3">
                      <div className={`p-3 rounded-xl ${isDark ? 'bg-orange-500/20 text-orange-400' : 'bg-orange-50 text-orange-600'}`}>
                          <FiList size={20} />
                      </div>
                      <div>
                          <h4 className="font-bold">Koleksiyonlar</h4>
                          <p className="text-xs opacity-60">Oluşturduğun listeler</p>
                      </div>
                  </div>
                  <FiArrowRight className="opacity-0 group-hover:opacity-100 transition-all transform -translate-x-2 group-hover:translate-x-0" />
              </div>
          </div>

          {/* 📝 HESAP DETAYLARI */}
          <div className={`backdrop-blur-md border rounded-3xl p-8 shadow-2xl transition-colors duration-300
            ${isDark ? 'bg-gray-900/60 border-white/10' : 'bg-white border-slate-200'}`}>
            <h3 className={`text-xl font-bold mb-6 flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              <span className={`w-1 h-6 ${themeClasses.bg} rounded-full`}></span>
              {t('profile.details.title')} 
            </h3>
            
            <div className="space-y-4">
              <ProfileItem icon={<FiUser />} label={t('profile.details.name')} value={`${user.first_name} ${user.last_name}`} themeClasses={themeClasses} isDark={isDark} />
              <ProfileItem icon={<FiAtSign />} label={t('profile.details.username')} value={`@${user.username}`} themeClasses={themeClasses} isDark={isDark} />
              <ProfileItem icon={<FiMail />} label={t('profile.details.email')} value={user.email} themeClasses={themeClasses} isDark={isDark} />
              <ProfileItem icon={<FiCalendar />} label={t('profile.details.date')} value={new Date(user.created_at).toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'tr-TR', { year: 'numeric', month: 'long', day: 'numeric' })} themeClasses={themeClasses} isDark={isDark} />
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

// Alt Bileşen
function ProfileItem({ icon, label, value, themeClasses, isDark }: any) {
  return (
    <div className={`flex items-center gap-4 p-4 rounded-xl border transition group
      ${isDark ? 'bg-white/5 border-white/5 hover:border-white/20' : 'bg-slate-50 border-slate-100 hover:border-slate-300'}`}>
      <div className={`p-3 rounded-lg text-xl transition group-hover:scale-110
        ${isDark ? `bg-black/40 ${themeClasses.text}` : `bg-white shadow-sm ${themeClasses.text}`}`}>
        {icon}
      </div>
      <div>
        <p className={`text-xs uppercase font-semibold ${isDark ? 'text-gray-500' : 'text-slate-400'}`}>{label}</p>
        <p className={`font-medium text-lg ${isDark ? 'text-gray-200' : 'text-slate-800'}`}>{value}</p>
      </div>
    </div>
  );
}