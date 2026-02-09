import { FiStar, FiHeart, FiMessageSquare, FiCheckCircle } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { useTranslation } from "react-i18next"; 

// Resimler için sunucu adresi
const SERVER_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";
const TMDB_IMAGE_URL = "https://image.tmdb.org/t/p/w200";

export default function ActivityCard({ activity }: { activity: any }) {
  const { isDark } = useTheme(); 
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  // Aktivite tipine göre ikon ve renk paleti
  const getActivityInfo = () => {
    switch (activity.type) {
      case 'review':
        return { 
          icon: <FiMessageSquare className="text-blue-500" />, 
          text: t('feed.reviewed') || "bir inceleme yazdı", 
          badge: "bg-blue-500/10 text-blue-600 border-blue-200 dark:border-blue-500/20"
        };
      case 'favorite':
        return { 
          icon: <FiHeart className="text-rose-500 fill-rose-500" />, 
          text: t('feed.favorited') || "favorilerine ekledi", 
          badge: "bg-rose-500/10 text-rose-600 border-rose-200 dark:border-rose-500/20"
        };
      case 'watched':
        return { 
          icon: <FiCheckCircle className="text-emerald-500" />, 
          text: t('feed.watched') || "izledi", 
          badge: "bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:border-emerald-500/20"
        };
      default:
        return { icon: null, text: "", badge: "" };
    }
  };

  const info = getActivityInfo();

  // Profil için SABİT Renkler
  const staticProfileGradient = "bg-gradient-to-br from-indigo-500 to-violet-600";

  return (
    <div className={`group relative p-5 rounded-3xl border transition-all duration-500 hover:-translate-y-1 hover:shadow-xl
      ${isDark 
        ? 'bg-gray-900/40 border-white/5 hover:border-white/10 hover:bg-gray-900/60' 
        : 'bg-white border-slate-100 hover:border-slate-200 shadow-sm'}`}>
      
      {/* Sol Kenar Çizgisi (Aktivite Rengine Göre) */}
      <div className={`absolute left-0 top-6 bottom-6 w-1 rounded-r-full transition-opacity opacity-0 group-hover:opacity-100
        ${activity.type === 'review' ? 'bg-blue-500' : activity.type === 'favorite' ? 'bg-rose-500' : 'bg-emerald-500'}`} 
      />

      <div className="flex gap-5">
        
        {/*  AVATAR */}
        <div 
          onClick={() => navigate(`/user/${activity.user_id}`)}
          className="relative flex-shrink-0 cursor-pointer"
        >
          <div className={`w-14 h-14 rounded-2xl overflow-hidden shadow-md ring-4 ring-opacity-50 transition-transform group-hover:scale-105
            ${isDark ? 'ring-black' : 'ring-white'}`}>
            {activity.avatar ? (
              <img src={`${SERVER_URL}/uploads/${activity.avatar}`} className="w-full h-full object-cover" />
            ) : (
              <div className={`w-full h-full flex items-center justify-center font-bold text-white text-xl ${staticProfileGradient}`}>
                {activity.username.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          {/* Küçük Aktivite İkonu */}
          <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700`}>
            <div className="scale-75">{info.icon}</div>
          </div>
        </div>

        {/*  İÇERİK */}
        <div className="flex-1 min-w-0 pt-1">
          
          {/* Header */}
          <div className="flex justify-between items-start mb-3">
            <div className="text-sm">
              <span 
                onClick={() => navigate(`/user/${activity.user_id}`)}
                className={`font-bold text-base cursor-pointer hover:underline ${isDark ? 'text-white' : 'text-slate-900'}`}
              >
                {activity.username}
              </span>
              <span className={`mx-1.5 text-xs font-medium uppercase tracking-wide ${isDark ? 'text-gray-500' : 'text-slate-400'}`}>
                {info.text}
              </span>
            </div>
            
            <span className="text-[10px] font-semibold opacity-40 bg-gray-100 dark:bg-white/5 px-2 py-1 rounded-md">
              {new Date(activity.created_at).toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'tr-TR', { day:'numeric', month:'short' })}
            </span>
          </div>

          {/*  FİLM KARTI */}
          <div className={`flex gap-4 p-3 rounded-2xl border transition-all cursor-pointer group/movie
            ${isDark 
              ? 'bg-black/20 border-white/5 hover:bg-white/5 hover:border-white/10' 
              : 'bg-slate-50 border-slate-100 hover:bg-white hover:shadow-md'}`}
            onClick={() => navigate(`/movie/${activity.movie_id}`)}
          >
            {/* Film Posteri */}
            <div className="w-12 h-16 flex-shrink-0 rounded-lg overflow-hidden shadow-sm relative">
              <img 
                src={activity.movie_poster?.startsWith('http') ? activity.movie_poster : `${TMDB_IMAGE_URL}${activity.movie_poster}`} 
                className="w-full h-full object-cover transition-transform duration-500 group-hover/movie:scale-110"
                loading="lazy"
              />
            </div>
            
            <div className="flex-1 flex flex-col justify-center gap-1.5 min-w-0">
              <h4 className={`font-bold text-sm truncate pr-4 ${isDark ? 'text-gray-200 group-hover/movie:text-white' : 'text-slate-700 group-hover/movie:text-black'}`}>
                {activity.movie_title}
              </h4>

              {/* İçerik Detayı */}
              {activity.type === 'review' ? (
                <>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 text-amber-400 font-bold text-xs">
                        <FiStar fill="currentColor" /> {activity.score}
                    </div>
                    <span className="text-[10px] opacity-30">|</span>
                    <p className={`text-xs italic truncate flex-1 ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                        "{activity.content}"
                    </p>
                  </div>
                </>
              ) : (
                <div className={`flex items-center gap-1.5 text-[10px] font-bold px-2 py-1 rounded-md w-fit border ${info.badge}`}>
                  {info.icon} 
                  <span className="uppercase tracking-wider">{activity.type === 'favorite' ? 'Favori' : 'İzledi'}</span>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}