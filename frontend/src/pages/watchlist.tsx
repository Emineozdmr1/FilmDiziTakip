import { useEffect, useState } from "react";
import api, { imageBaseUrl, backendApi } from "../services/api";
import { useNavigate } from "react-router-dom";
import { FiBookmark, FiTrash2, FiPlay, FiArrowRight, FiInfo, FiFilm, FiTv } from "react-icons/fi";
import { useTranslation } from "react-i18next"; 
import { useTheme } from "../context/ThemeContext"; 

export default function Watchlist() {
  const { themeClasses, baseClasses, isDark } = useTheme(); 
  const { t, i18n } = useTranslation(); 
  
  const [watchlist, setWatchlist] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const [settings, setSettings] = useState({
    viewMode: "grid",       
    ambientMode: true, 
    cardDensity: "normal",  
  });

  const apiLang = i18n.language === 'en' ? 'en-US' : 'tr-TR';

  useEffect(() => {
    const fetchWatchlist = async () => {
      try {
        setLoading(true);
        const res = await backendApi.get("/watchlist");
        const rawList = res.data;

        // Çift Kayıtları Temizle
        const uniqueRawList = Array.from(new Map(rawList.map((item:any) => [item.movie_id, item])).values());

        const enrichedList = await Promise.all(
          uniqueRawList.map(async (item: any) => {
            try {
              const type = item.media_type || 'movie'; 
              
              try {
                  const detailRes = await api.get(`/${type}/${item.movie_id}`, { params: { language: apiLang } });
                  return {
                    ...item,
                    title: type === 'movie' ? detailRes.data.title : detailRes.data.name,
                    poster_path: detailRes.data.poster_path,
                    release_date: type === 'movie' ? detailRes.data.release_date : detailRes.data.first_air_date,
                    media_type: type
                  };
              } catch (firstErr) {
                  const otherType = type === 'movie' ? 'tv' : 'movie';
                  const retryRes = await api.get(`/${otherType}/${item.movie_id}`, { params: { language: apiLang } });
                  return {
                    ...item,
                    title: otherType === 'movie' ? retryRes.data.title : retryRes.data.name,
                    poster_path: retryRes.data.poster_path,
                    release_date: otherType === 'movie' ? retryRes.data.release_date : retryRes.data.first_air_date,
                    media_type: otherType 
                  };
              }
            } catch (err) {
              return null; 
            }
          })
        );

        setWatchlist(enrichedList.filter(item => item !== null));

      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchWatchlist();

    const savedSettings = localStorage.getItem("appSettings");
    if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        setSettings({ ...parsed, ambientMode: parsed.ambientMode !== undefined ? parsed.ambientMode : true });
    }
  }, [apiLang]); 

  const handleRemove = async (e: any, movieId: number, mediaType: string) => {
    e.stopPropagation();
    
    setWatchlist(prev => prev.filter(m => m.movie_id !== movieId));

    try {
      await backendApi.post("/watchlist/toggle", {
        movieId: movieId,
        mediaType: mediaType 
      });
    } catch (err) {
      console.error("Silinemedi", err);
    }
  };

  const getGridClass = () => {
    if (settings.viewMode === "list") return "flex flex-col space-y-4";
    return settings.cardDensity === "compact"
      ? "grid grid-cols-3 md:grid-cols-5 lg:grid-cols-7 gap-4"
      : "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8";
  };

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen relative overflow-hidden transition-colors duration-500`}>
      
      {settings.ambientMode && (
        <>
            <div className={`absolute top-[-10%] left-1/2 -translate-x-1/2 w-[80%] h-[500px] rounded-full pointer-events-none z-0 transition-all duration-1000 blur-[100px]
                ${isDark ? 'opacity-40' : 'opacity-30'} 
                bg-gradient-to-b ${themeClasses.from} to-transparent`} 
            />
            <div className={`absolute top-0 left-0 w-full h-[400px] pointer-events-none z-0 transition-opacity duration-1000
                ${isDark ? 'opacity-20' : 'opacity-10'}
                bg-gradient-to-b ${themeClasses.from} via-transparent to-transparent`}
            />
        </>
      )}
      
      <div className="relative z-10 pt-32 pb-12 px-6 max-w-7xl mx-auto">
        
        {/* HEADER */}
        <div className={`flex flex-col md:flex-row items-end justify-between gap-4 mb-12 border-b pb-6 
          ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
          <div className="flex items-center gap-5">
            <div className={`p-5 bg-gradient-to-br ${themeClasses.from} ${themeClasses.to} rounded-2xl shadow-2xl ${themeClasses.shadow} text-white`}>
              <FiBookmark className="text-4xl" />
            </div>
            <div>
              <h1 className={`text-4xl md:text-5xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {t('sidebar.watchlist')} 
              </h1>
              <p className={`mt-2 text-lg ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                {t('favorites.content_count', { count: watchlist.length })} • {settings.viewMode === "list" ? t('favorites.view_list') : t('favorites.view_grid')}
              </p>
            </div>
          </div>
        </div>

        {/* LOADING & EMPTY STATE */}
        {loading ? (
          <div className="text-center mt-20 text-xl animate-pulse opacity-60">{t('common.loading')}</div>
        ) : watchlist.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-6 border-2 
              ${isDark ? 'bg-white/5 border-white/10 text-gray-600' : 'bg-slate-100 border-slate-200 text-slate-400'}`}>
              <FiBookmark size={40} />
            </div>
            <h2 className="text-3xl font-bold opacity-80">{t('common.empty_list')}</h2>
            <p className={`mt-3 max-w-md ${isDark ? 'text-gray-500' : 'text-slate-500'}`}>
               {t('common.empty_desc')}
            </p>
            <button onClick={() => navigate("/home")} className={`mt-8 px-8 py-4 ${themeClasses.bg} ${themeClasses.bgHover} rounded-xl font-bold text-white transition shadow-lg flex items-center gap-2`}>
              {t('common.discover')} <FiArrowRight />
            </button>
          </div>
        ) : (
          
          /* İÇERİK LİSTESİ */
          <div className={getGridClass()}>
            {watchlist.map((item) => (
              
              settings.viewMode === "list" ? (
                // LİSTE GÖRÜNÜMÜ
                <div 
                  key={item.movie_id}
                  onClick={() => navigate(`/${item.media_type}/${item.movie_id}`)}
                  className={`flex items-center gap-4 border p-4 rounded-xl cursor-pointer transition group shadow-sm hover:shadow-md
                    ${isDark 
                      ? 'bg-gray-900/60 border-white/10 hover:bg-white/5' 
                      : 'bg-white border-slate-200 hover:bg-slate-50'}`}
                >
                  <img 
                    src={item.poster_path?.startsWith('http') ? item.poster_path : `${imageBaseUrl}${item.poster_path}`} 
                    className="w-20 h-28 object-cover rounded-lg shadow-md" 
                  />
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <h3 className={`text-xl font-bold group-hover:${themeClasses.text} transition truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>
                            {item.title}
                        </h3>
                        <span className={`text-[10px] px-2 py-0.5 rounded border uppercase font-bold flex items-center gap-1
                            ${item.media_type === 'movie' 
                                ? 'border-blue-500/30 text-blue-500 bg-blue-500/10' 
                                : 'border-purple-500/30 text-purple-500 bg-purple-500/10'}`}>
                            {item.media_type === 'movie' ? <FiFilm /> : <FiTv />}
                            {item.media_type === 'movie' ? 'Film' : 'Dizi'}
                        </span>
                    </div>
                    <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-slate-500'}`}>
                        {new Date(item.release_date).getFullYear()}
                    </p>
                  </div>

                  <div className="flex gap-3 opacity-0 group-hover:opacity-100 transition px-4">
                    <button className={`p-3 ${themeClasses.bg} rounded-full hover:scale-110 text-white shadow-lg ${themeClasses.shadow}`}>
                      <FiPlay fill="currentColor" />
                    </button>
                    {/*  GÜNCELLEME: item.media_type parametresi eklendi */}
                    <button 
                      onClick={(e) => handleRemove(e, item.movie_id, item.media_type)}
                      className="p-3 bg-white/10 rounded-full hover:bg-red-600 hover:text-white text-gray-400 transition"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </div>
              ) : (
                // GRID (KART) GÖRÜNÜMÜ
                <div 
                  key={item.movie_id} 
                  className={`group relative rounded-2xl overflow-hidden cursor-pointer border transition-all duration-500 hover:scale-[1.03] hover:shadow-2xl
                    ${isDark 
                      ? `bg-gray-900 border-white/5 hover:border-${themeClasses.border}/50` 
                      : `bg-white border-slate-100 shadow-xl shadow-slate-200 hover:shadow-${themeClasses.shadow}`}`}
                  onClick={() => navigate(`/${item.media_type}/${item.movie_id}`)}
                >
                  <div className="aspect-[2/3] w-full relative">
                      <img
                        src={item.poster_path?.startsWith('http') ? item.poster_path : `${imageBaseUrl}${item.poster_path}`}
                        alt={item.title}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                      
                      <div className={`absolute top-2 right-2 p-1.5 rounded-lg text-white shadow-lg backdrop-blur-md
                        ${item.media_type === 'movie' ? 'bg-blue-600/80' : 'bg-purple-600/80'}`}>
                        {item.media_type === 'movie' ? <FiFilm size={14} /> : <FiTv size={14} />}
                      </div>
                  </div>

                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 opacity-0 group-hover:opacity-100 transition-all duration-300 z-20 p-4 backdrop-blur-[2px]">
                      <h3 className="text-center font-bold text-lg text-white drop-shadow-md line-clamp-2 px-2">
                       {item.title}
                      </h3>
                      
                      <div className="flex items-center gap-3">
                          <button className={`p-3 ${themeClasses.bg} rounded-full backdrop-blur-md transition text-white shadow-lg hover:scale-110`}>
                            <FiPlay size={24} fill="currentColor" />
                          </button>
                          {/* GÜNCELLEME: item.media_type parametresi eklendi */}
                          <button 
                            onClick={(e) => handleRemove(e, item.movie_id, item.media_type)}
                            className="p-3 bg-white/20 hover:bg-red-600 rounded-full backdrop-blur-md transition shadow-lg text-white border border-white/20" 
                          >
                            <FiTrash2 size={24} />
                          </button>
                      </div>
                  </div>
                </div>
              )
            ))}
          </div>
        )}
      </div>
    </div>
  );
}