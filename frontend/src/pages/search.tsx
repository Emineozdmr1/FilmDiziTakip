import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import api, { imageBaseUrl } from "../services/api";
import { FiSearch, FiFrown, FiInfo, FiFilm, FiTv } from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { useTheme } from "../context/ThemeContext";

export default function Search() {
  const { themeClasses, baseClasses, isDark } = useTheme();
  const { t, i18n } = useTranslation();
  
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q");
  const navigate = useNavigate();

  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const apiLang = i18n.language === 'en' ? 'en-US' : 'tr-TR';

  useEffect(() => {
    if (!query) return;
    
    setLoading(true);
    
    //  MULTI SEARCH KULLANIYORUZ (Film + Dizi)
    api.get(`/search/multi?query=${query}`, {
        params: { language: apiLang }
    })
      .then((res) => {
        // Sadece film ve dizileri al, kişileri (person) filtrele
        const filtered = res.data.results.filter((item: any) => 
            (item.media_type === 'movie' || item.media_type === 'tv') && item.poster_path
        );
        setResults(filtered);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [query, apiLang]);

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen pt-28 px-6 pb-20 relative overflow-hidden transition-colors duration-500`}>
      
      {/* 🌟 AMBIENT BACKGROUND */}
      <div className={`absolute top-0 left-0 w-full h-[500px] pointer-events-none z-0 transition-opacity duration-700
          ${isDark ? 'opacity-60' : 'opacity-30'} 
          bg-gradient-to-b ${themeClasses.from} via-transparent to-transparent`} 
      />

      <div className="max-w-7xl mx-auto relative z-10">
        
        {/* Başlık */}
        <div className={`mb-8 border-b pb-4 flex items-center gap-4 ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
          <div className={`p-4 rounded-full border shadow-lg ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-slate-200'}`}>
              <FiSearch className={`${themeClasses.text} text-2xl`} />
          </div>
          <h1 className={`text-3xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {t('search.title')} <span className={`${isDark ? 'text-gray-400' : 'text-slate-500'} italic font-medium`}>"{query}"</span>
          </h1>
        </div>

        {/* Yükleniyor */}
        {loading ? (
          <div className="text-center mt-20 text-lg animate-pulse opacity-60">{t('search.loading')}</div>
        ) : results.length === 0 ? (
          
          /* Sonuç Yoksa */
          <div className="flex flex-col items-center justify-center py-20 opacity-70">
            <FiFrown size={80} className={`mb-4 ${themeClasses.text}`} />
            <h2 className={`text-2xl font-bold ${isDark ? 'text-gray-400' : 'text-slate-600'}`}>{t('search.no_result_title')}</h2>
            <p className={`${isDark ? 'text-gray-500' : 'text-slate-500'}`}>{t('search.no_result_desc')}</p>
          </div>

        ) : (
          
          /* Sonuçlar (Grid) */
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
            {results.map((item) => (
              <div 
                key={item.id} 
                className={`group relative rounded-2xl overflow-hidden cursor-pointer transition-all duration-500 hover:scale-[1.03] hover:shadow-2xl
                  ${isDark 
                    ? `bg-gray-900 border border-white/5 hover:border-${themeClasses.border}/30` 
                    : `bg-white border border-slate-100 shadow-xl shadow-slate-200 hover:shadow-${themeClasses.shadow}`}`}
                //  TÜRÜNE GÖRE YÖNLENDİRME
                onClick={() => navigate(`/${item.media_type}/${item.id}`)}
              >
                <div className="aspect-[2/3] w-full relative">
                  <img
                    src={`${imageBaseUrl}${item.poster_path}`}
                    alt={item.title || item.name}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition duration-300" />
                  
                  {/* TÜR ETİKETİ (Film mi Dizi mi?) */}
                  <div className={`absolute top-2 right-2 px-2 py-1 rounded text-[10px] font-bold text-white shadow-md flex items-center gap-1
                    ${item.media_type === 'movie' ? 'bg-blue-600' : 'bg-purple-600'}`}>
                    {item.media_type === 'movie' ? <><FiFilm /> Film</> : <><FiTv /> Dizi</>}
                  </div>
                </div>
                
                {/* Overlay */}
                <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center opacity-0 group-hover:opacity-100 transition duration-300 z-20 backdrop-blur-[2px]">
                    <h3 className="font-bold text-lg text-white mb-2 drop-shadow-md line-clamp-2">
                        {item.title || item.name}
                    </h3>
                    <div className="flex items-center gap-2 text-yellow-400 text-sm font-bold bg-black/50 px-3 py-1 rounded-full backdrop-blur-md mb-4">
                      ⭐ {item.vote_average?.toFixed(1) || "N/A"}
                    </div>
                    
                    <button className={`px-6 py-2 ${themeClasses.bg} ${themeClasses.bgHover} rounded-full text-white text-sm font-bold flex items-center gap-2 transition shadow-lg transform hover:scale-105`}>
                      <FiInfo /> {t('home.details')}
                    </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}