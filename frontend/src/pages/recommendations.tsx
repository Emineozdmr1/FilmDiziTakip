import { useEffect, useState } from "react";
import api, { imageBaseUrl, backendApi } from "../services/api";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext"; 
import { useTranslation } from "react-i18next"; 
import { FiStar, FiRefreshCw, FiInfo, FiLayers, FiArrowRight, FiFilm, FiTv, FiAward } from "react-icons/fi";

export default function Recommendations() {
  const { themeClasses, baseClasses, isDark } = useTheme(); 
  const { t, i18n } = useTranslation(); 
  
  const [movies, setMovies] = useState<any[]>([]);
  const [basedOn, setBasedOn] = useState<any>(null); 
  const [loading, setLoading] = useState(true);
  const [mediaType, setMediaType] = useState<'movie' | 'tv'>('movie'); 
  const [userBadges, setUserBadges] = useState<string[]>([]); 

  const navigate = useNavigate();

  const [settings, setSettings] = useState({
    viewMode: "grid",       
    ambientMode: true, 
    cardDensity: "normal",  
  });

  const apiLang = i18n.language === 'en' ? 'en-US' : 'tr-TR';

  const fetchBadges = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
        const res = await backendApi.get("/profile");
        setUserBadges(res.data.user.badges || []);
    } catch (error) {
        console.error("Rozetler alınamadı", error);
    }
  };

  const fetchRecommendations = async () => {
    setLoading(true);
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      const favRes = await backendApi.get("/favorites");

      const allFavorites = favRes.data;
      let validFavorite = null;
      let attempts = 0;

      while (!validFavorite && attempts < 5 && allFavorites.length > 0) {
        const randomFav = allFavorites[Math.floor(Math.random() * allFavorites.length)];
        try {
          const checkRes = await api.get(`/${mediaType}/${randomFav.movie_id}`, { params: { language: apiLang } });
          validFavorite = {
            ...randomFav,
            title: mediaType === 'movie' ? checkRes.data.title : checkRes.data.name,
            id: checkRes.data.id
          };
        } catch (e) {}
        attempts++;
      }

      if (validFavorite) {
        setBasedOn(validFavorite);
        const recRes = await api.get(`/${mediaType}/${validFavorite.id}/recommendations`, {
            params: { language: apiLang }
        });
        setMovies(recRes.data.results);
      } else {
        setBasedOn(null);
        const popRes = await api.get(`/${mediaType}/popular`, {
            params: { language: apiLang }
        });
        setMovies(popRes.data.results);
      }

    } catch (error) {
      console.error("Öneri hatası:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
    fetchBadges();
    const savedSettings = localStorage.getItem("appSettings");
    if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        setSettings({ ...parsed, ambientMode: parsed.ambientMode !== undefined ? parsed.ambientMode : true });
    }
  }, [apiLang, mediaType]);

  const getGridClass = () => {
    if (settings.viewMode === "list") return "flex flex-col space-y-4";
    return settings.cardDensity === "compact"
      ? "grid grid-cols-3 md:grid-cols-5 lg:grid-cols-7 gap-4"
      : "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8";
  };

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen relative overflow-hidden transition-colors duration-500`}>
      
      {/* 🌟 AMBIENT BACKGROUND */}
      {/* settings.ambientMode true ise gösterir */}
      {settings.ambientMode && (
        <>
            {/* 1. Ana Parlama  */}
            <div className={`absolute top-[-10%] left-1/2 -translate-x-1/2 w-[80%] h-[500px] rounded-full pointer-events-none z-0 transition-all duration-1000 blur-[100px]
                ${isDark ? 'opacity-40' : 'opacity-30'} 
                bg-gradient-to-b ${themeClasses.from} to-transparent`} 
            />
            
            {/* 2. İkincil Hafif Işık  */}
            <div className={`absolute top-0 left-0 w-full h-[400px] pointer-events-none z-0 transition-opacity duration-1000
                ${isDark ? 'opacity-20' : 'opacity-10'}
                bg-gradient-to-b ${themeClasses.from} via-transparent to-transparent`}
            />
        </>
      )}
      
      <div className="relative z-10 pt-32 pb-12 px-6 max-w-7xl mx-auto">
        
        {/* HEADER & TÜR SEÇİMİ */}
        <div className={`flex flex-col md:flex-row items-end justify-between gap-6 mb-12 border-b pb-6 
          ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
          
          <div className="flex items-center gap-5">
            <div className={`p-5 bg-gradient-to-br ${themeClasses.from} ${themeClasses.to} rounded-2xl shadow-2xl ${themeClasses.shadow} text-white`}>
              <FiStar className="text-4xl" />
            </div>
            <div>
              <h1 className={`text-4xl md:text-5xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {t('recommendations.title')}
              </h1>
              
              {basedOn ? (
                <p className={`mt-2 text-lg flex items-center gap-2 ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                  {t('recommendations.because')} <span className={`${themeClasses.text} font-bold italic`}>"{basedOn.title}"</span> {t('recommendations.liked')}
                </p>
              ) : (
                <p className={`mt-2 text-lg ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                  {t('recommendations.no_fav_desc')}
                </p>
              )}

              {userBadges.includes('cinephile') && (
                  <div className={`mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold border animate-pulse
                    ${isDark 
                        ? 'bg-yellow-500/10 border-yellow-500/40 text-yellow-400 shadow-[0_0_15px_rgba(234,179,8,0.3)]' 
                        : 'bg-yellow-50 border-yellow-300 text-yellow-700 shadow-sm'}`}>
                      <FiAward className="text-lg" /> 
                      <span>Sinefil Özel Koleksiyonu</span>
                  </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className={`flex p-1 rounded-xl border ${isDark ? 'bg-black/20 border-white/10' : 'bg-slate-100 border-slate-200'}`}>
                <button 
                  onClick={() => setMediaType('movie')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all
                  ${mediaType === 'movie' 
                    ? `${themeClasses.bg} text-white shadow-lg` 
                    : isDark ? 'text-gray-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  <FiFilm /> Film
                </button>
                <button 
                  onClick={() => setMediaType('tv')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all
                  ${mediaType === 'tv' 
                    ? `${themeClasses.bg} text-white shadow-lg` 
                    : isDark ? 'text-gray-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  <FiTv /> Dizi
                </button>
            </div>

            <button 
                onClick={fetchRecommendations}
                className={`flex items-center gap-2 px-6 py-3 border rounded-xl transition text-sm font-semibold backdrop-blur-md hover:${themeClasses.text} shadow-sm
                ${isDark 
                    ? 'bg-white/10 border-white/10 hover:bg-white/20 text-white' 
                    : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'}`}
            >
                <FiRefreshCw className={loading ? "animate-spin" : ""} />
                {t('recommendations.refresh')}
            </button>
          </div>
        </div>

        {/* LOADING & LİSTE */}
        {loading ? (
          <div className="text-center mt-20 text-xl animate-pulse opacity-60">
            {t('common.loading')}
          </div>
        ) : (
          <div className={getGridClass()}>
            {movies
              .filter(m => m.poster_path)
              .map((movie) => (
              
              settings.viewMode === "list" ? (
                <div 
                  key={movie.id}
                  onClick={() => navigate(`/${mediaType}/${movie.id}`)} 
                  className={`flex items-center gap-4 border p-4 rounded-xl cursor-pointer transition group shadow-sm hover:shadow-md
                    ${isDark 
                      ? 'bg-gray-900/60 border-white/10 hover:bg-white/5' 
                      : 'bg-white border-slate-200 hover:bg-slate-50'}`}
                >
                  <img src={`${imageBaseUrl}${movie.poster_path}`} className="w-20 h-28 object-cover rounded-lg shadow-md" />
                  
                  <div className="flex-1 min-w-0">
                    <h3 className={`text-xl font-bold group-hover:${themeClasses.text} transition truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        {movie.title || movie.name}
                    </h3>
                    <div className={`flex items-center gap-2 text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                      <span className="flex items-center gap-1 text-yellow-500"><FiStar fill="currentColor" /> {movie.vote_average.toFixed(1)}</span>
                      <span>•</span>
                      <span>{(movie.release_date || movie.first_air_date)?.split("-")[0]}</span>
                    </div>
                    <p className={`text-sm mt-2 line-clamp-1 ${isDark ? 'text-gray-500' : 'text-slate-400'}`}>{movie.overview}</p>
                  </div>

                  <div className="px-4">
                    <button className={`p-3 rounded-full hover:scale-110 shadow-lg transition
                      ${isDark ? 'bg-white/10 text-gray-400 hover:text-white' : 'bg-slate-100 text-slate-500 hover:text-slate-900 hover:bg-slate-200'}`}>
                      <FiArrowRight />
                    </button>
                  </div>
                </div>
              ) : (
                <div 
                  key={movie.id} 
                  className={`group relative rounded-2xl overflow-hidden cursor-pointer border transition-all duration-500 hover:scale-[1.03] hover:shadow-2xl
                    ${isDark 
                      ? `bg-gray-900 border-white/5 hover:border-${themeClasses.border}/50` 
                      : `bg-white border-slate-100 shadow-xl shadow-slate-200 hover:shadow-${themeClasses.shadow}`}`}
                  onClick={() => navigate(`/${mediaType}/${movie.id}`)}
                >
                  <div className="aspect-[2/3] w-full relative">
                      <img
                        src={`${imageBaseUrl}${movie.poster_path}`}
                        alt={movie.title || movie.name}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                      
                      <div className={`absolute top-2 right-2 p-1.5 rounded-lg text-white shadow-lg backdrop-blur-md
                        ${mediaType === 'movie' ? 'bg-blue-600/80' : 'bg-purple-600/80'}`}>
                        {mediaType === 'movie' ? <FiFilm size={14} /> : <FiTv size={14} />}
                      </div>
                  </div>

                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 opacity-0 group-hover:opacity-100 transition-all duration-300 z-20 p-4 backdrop-blur-[2px]">
                      <h3 className="text-center font-bold text-lg text-white drop-shadow-md line-clamp-2 px-2">
                       {movie.title || movie.name}
                      </h3>
                      
                      <div className="flex items-center gap-2 text-yellow-400 font-bold bg-black/50 px-3 py-1 rounded-full backdrop-blur-md">
                        <FiStar fill="currentColor" /> {movie.vote_average.toFixed(1)}
                      </div>

                      <button className={`mt-2 px-6 py-2 ${themeClasses.bg} ${themeClasses.bgHover} text-white font-bold rounded-full transition shadow-lg flex items-center gap-2`}>
                        <FiInfo /> {t('home.details')}
                      </button>
                  </div>
                </div>
              )
            ))}
          </div>
        )}
        
        {!basedOn && !loading && (
          <div className={`mt-12 p-6 border rounded-2xl flex items-center gap-4 max-w-2xl mx-auto
            ${isDark 
              ? 'bg-white/5 border-white/10 text-gray-300' 
              : 'bg-white border-slate-200 shadow-lg text-slate-700'}`}>
            <FiLayers className="text-3xl opacity-50" />
            <div>
              <h4 className="font-bold text-lg">{t('recommendations.personalize_title')}</h4>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                {t('recommendations.personalize_desc')}
              </p>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}