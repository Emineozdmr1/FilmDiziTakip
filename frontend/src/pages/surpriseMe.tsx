import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api, { imageBaseUrl, backendApi } from "../services/api";
import { FiRefreshCw, FiInfo, FiFilter, FiStar, FiChevronDown, FiAlertCircle, FiX, FiFilm, FiTv, FiList, FiGlobe, FiTag } from "react-icons/fi";
import { useTheme } from "../context/ThemeContext";
import { useTranslation } from "react-i18next";
import confetti from "canvas-confetti"; 

export default function SurpriseMe() {
  const { themeClasses, baseClasses, color, isDark } = useTheme();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  //  MOD: 'discover' veya 'watchlist' 
  const [mode, setMode] = useState<'discover' | 'watchlist'>('discover');

  // Filtre State'leri
  const [mediaType, setMediaType] = useState<'movie' | 'tv'>('movie');
  const [genres, setGenres] = useState<any[]>([]);
  const [selectedGenre, setSelectedGenre] = useState<string>(""); 
  const [minRating, setMinRating] = useState<number>(7); 

  const [selectedResult, setSelectedResult] = useState<any>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const apiLang = i18n.language === 'en' ? 'en-US' : 'tr-TR';

  //  Tür Değişince Listeyi Yenile
  useEffect(() => {
    setSelectedGenre(""); // Tür değişince filtreyi sıfırla
    const endpoint = mediaType === 'movie' ? "/genre/movie/list" : "/genre/tv/list";
    api.get(endpoint, { params: { language: apiLang } })
      .then((res) => setGenres(res.data.genres))
      .catch((err) => console.error(err));
  }, [apiLang, mediaType]);

  const triggerToast = (message: string) => {
    setToastMessage(message);
    setShowToast(true);
    setTimeout(() => { setShowToast(false); }, 5000);
  };

  //  Yardımcı: Tür ID'lerini İsme Çevir
  const getGenreNames = (ids: number[]) => {
    if (!ids || !genres.length) return "";
    // Eşleşen türleri bul ve isimlerini al
    const names = ids.map(id => genres.find(g => g.id === id)?.name).filter(Boolean);
    return names.slice(0, 3).join(", "); // İlk 3 türü göster
  };

  const handleSurprise = async () => {
    setIsAnimating(true);
    setSelectedResult(null);
    setShowToast(false); 

    try {
      let results = [];

      //  MOD 1: LİSTEMDEN SEÇ 
      if (mode === 'watchlist') {
        const token = localStorage.getItem("token");
        if (!token) {
            triggerToast(t('surprise.toast.login_required'));
            setIsAnimating(false);
            return;
        }
        
        const res = await backendApi.get("/watchlist");
        
        results = res.data.filter((item: any) => item.media_type === mediaType);
        
        if (results.length === 0) {
            triggerToast(t('surprise.toast.empty_watchlist'));
            setIsAnimating(false);
            return;
        }
      } 
      
      //  MOD 2: KEŞFET 
      else {
          const endpoint = mediaType === 'movie' ? "/discover/movie" : "/discover/tv";
          
          // 1. ADIM: Önce kaç sayfa sonuç var onu öğrenelim (Page 1'i çek)
          const params = {
              language: apiLang,
              sort_by: "popularity.desc",
              include_adult: false,
              with_genres: selectedGenre, 
              "vote_average.gte": minRating,
              "vote_count.gte": 100 
          };

          const firstRes = await api.get(endpoint, { params: { ...params, page: 1 } });
          const totalPages = firstRes.data.total_pages;

          if (totalPages === 0) {
            triggerToast(t('surprise.toast.no_results'));
            setIsAnimating(false);
            return;
          }

          // 2. ADIM: Mantıklı bir rastgele sayfa seç
          const maxPage = Math.min(totalPages, 50); 
          const randomPage = Math.floor(Math.random() * maxPage) + 1;

          // 3. ADIM: O rastgele sayfayı çek
          const finalRes = await api.get(endpoint, { params: { ...params, page: randomPage } });
          results = finalRes.data.results;
      }

      // Son kontrol
      if (!results || results.length === 0) {
        triggerToast(t('surprise.toast.not_found'));
        setIsAnimating(false);
        return;
      }

      //  ANİMASYON EFEKTİ (Döndürme)
      let counter = 0;
      const interval = setInterval(() => {
        const tempItem = results[Math.floor(Math.random() * results.length)];
        setSelectedResult(tempItem);
        counter++;
        
        if (counter > 15) {
          clearInterval(interval);
          finalizeSelection(results);
        }
      }, 100);

    } catch (error) {
      console.error(error);
      setIsAnimating(false);
      triggerToast(t('common.error')); 
    }
  };

  const finalizeSelection = (results: any[]) => {
    const finalItem = results[Math.floor(Math.random() * results.length)];
    setSelectedResult(finalItem);
    setIsAnimating(false);
    
    // Konfeti patlat 
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#6366f1', '#ec4899', '#f59e0b']
    });
  };

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen relative overflow-y-auto flex flex-col items-center pt-32 pb-20 px-6 transition-colors duration-500`}>
      
      {/* AMBIENT BACKGROUND */}
      <div className={`absolute top-0 left-0 w-full h-full pointer-events-none z-0 transition-opacity duration-700
          ${isDark ? 'opacity-30' : 'opacity-10'} 
          bg-gradient-to-br ${themeClasses.from} via-transparent to-transparent blur-3xl`} 
      />
      
      {/* TOAST */}
      <div className={`fixed top-24 right-5 z-50 transition-all duration-500 transform ${showToast ? 'translate-x-0 opacity-100' : 'translate-x-10 opacity-0 pointer-events-none'}`}>
        <div className={`flex items-center gap-3 p-4 rounded-xl shadow-2xl border backdrop-blur-md max-w-sm
          ${isDark ? 'bg-red-900/80 border-red-500/30 text-white' : 'bg-white border-red-200 text-slate-800'}`}>
          <div className="bg-red-500 p-2 rounded-full text-white"><FiAlertCircle size={20} /></div>
          <div className="flex-1">
            <h4 className="font-bold text-sm">{t('surprise.toast.title')}</h4>
            <p className="text-xs opacity-90">{toastMessage}</p>
          </div>
          <button onClick={() => setShowToast(false)}><FiX size={18} /></button>
        </div>
      </div>

      <div className="relative z-10 max-w-4xl w-full text-center space-y-10">
        
        {/* BAŞLIK & MOD SEÇİMİ */}
        <div className="space-y-6">
          <h1 className={`text-4xl md:text-6xl font-extrabold tracking-tight drop-shadow-lg ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {t('surprise.title')}
          </h1>
          
          {/* TAB BUTONLARI */}
          <div className={`inline-flex p-1 rounded-2xl border ${isDark ? 'bg-black/40 border-white/10' : 'bg-white border-slate-200 shadow-sm'}`}>
              <button 
                onClick={() => setMode('discover')}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all
                ${mode === 'discover' 
                    ? `${themeClasses.bg} text-white shadow-lg` 
                    : `hover:bg-gray-100 dark:hover:bg-white/5 opacity-60 hover:opacity-100`}`}
              >
                  <FiGlobe /> {t('surprise.mode_discover')}
              </button>
              <button 
                onClick={() => setMode('watchlist')}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all
                ${mode === 'watchlist' 
                    ? `${themeClasses.bg} text-white shadow-lg` 
                    : `hover:bg-gray-100 dark:hover:bg-white/5 opacity-60 hover:opacity-100`}`}
              >
                  <FiList /> {t('surprise.mode_watchlist')}
              </button>
          </div>
        </div>

        {/* FİLTRELER KUTUSU */}
        <div className={`flex flex-col md:flex-row gap-6 p-6 rounded-3xl border backdrop-blur-xl max-w-4xl mx-auto shadow-xl ring-1 ring-white/10 transition-all
          ${isDark ? 'bg-gray-900/60 border-white/10' : 'bg-white/80 border-slate-200'}`}>
          
          {/* 1. Medya Türü */}
          <div className="flex-1 text-left space-y-2">
            <label className={`text-xs font-bold uppercase tracking-widest ml-1 ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
              {t('surprise.type_label')}
            </label>
            <div className={`relative flex items-center px-4 py-3 rounded-2xl border transition-all focus-within:ring-2 focus-within:${themeClasses.ring}
              ${isDark ? 'bg-black/30 border-white/10' : 'bg-white border-slate-300'}`}>
              {mediaType === 'movie' ? <FiFilm className="mr-3 text-lg opacity-50" /> : <FiTv className="mr-3 text-lg opacity-50" />}
              <select 
                className={`bg-transparent w-full outline-none appearance-none cursor-pointer text-sm font-medium ${isDark ? 'text-white' : 'text-slate-800'}`}
                value={mediaType}
                onChange={(e) => setMediaType(e.target.value as 'movie' | 'tv')}
              >
                <option value="movie" className="text-black">{t('surprise.type_movie')}</option>
                <option value="tv" className="text-black">{t('surprise.type_tv')}</option>
              </select>
              <FiChevronDown className="absolute right-4 pointer-events-none text-sm opacity-50" />
            </div>
          </div>

          {/* 2 & 3. Genre ve Rating  */}
          {mode === 'discover' && (
              <>
                <div className="flex-[1.5] text-left space-y-2">
                    <label className={`text-xs font-bold uppercase tracking-widest ml-1 ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                    {t('surprise.genre_label')}
                    </label>
                    <div className={`relative flex items-center px-4 py-3 rounded-2xl border transition-all focus-within:ring-2 focus-within:${themeClasses.ring}
                    ${isDark ? 'bg-black/30 border-white/10' : 'bg-white border-slate-300'}`}>
                    <FiFilter className="mr-3 text-lg opacity-50" />
                    <select 
                        className={`bg-transparent w-full outline-none appearance-none cursor-pointer text-sm font-medium ${isDark ? 'text-white' : 'text-slate-800'}`}
                        value={selectedGenre}
                        onChange={(e) => setSelectedGenre(e.target.value)}
                    >
                        <option value="" className="text-black">{t('surprise.any_genre')}</option>
                        {genres.map((g) => (
                        <option key={g.id} value={g.id} className="text-black">{g.name}</option>
                        ))}
                    </select>
                    <FiChevronDown className="absolute right-4 pointer-events-none text-sm opacity-50" />
                    </div>
                </div>

                <div className="flex-1 text-left space-y-2">
                    <label className={`text-xs font-bold uppercase tracking-widest ml-1 flex justify-between ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                    <span>{t('surprise.rating_label')}</span>
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${themeClasses.bg} text-white shadow`}>{minRating}+</span>
                    </label>
                    <div className={`flex items-center px-4 py-3 rounded-2xl border transition-all
                    ${isDark ? 'bg-black/30 border-white/10' : 'bg-white border-slate-300'}`}>
                    <FiStar className="mr-3 text-lg opacity-50" />
                    <input 
                        type="range" min="5" max="9" step="0.5"
                        value={minRating}
                        onChange={(e) => setMinRating(parseFloat(e.target.value))}
                        className="w-full h-2 bg-gray-200/50 rounded-lg appearance-none cursor-pointer accent-current opacity-90 hover:opacity-100"
                        style={{ accentColor: isDark ? 'white' : '#334155' }}
                    />
                    </div>
                </div>
              </>
          )}
        </div>

        {/* SONUÇ KARTI */}
        <div className="h-[480px] flex items-center justify-center perspective-[1200px] py-4">
          {selectedResult ? (
            <div className={`relative group w-72 md:w-80 rounded-3xl overflow-hidden shadow-2xl transition-all duration-700 ease-out preserve-3d cursor-pointer
              ${isAnimating ? 'scale-90 opacity-60 rotate-y-12 blur-sm' : 'scale-100 opacity-100 rotate-y-0 blur-0 hover:-translate-y-2 hover:shadow-2xl'}`}>
              
              {/* Poster Resmi */}
              <img 
                src={selectedResult.poster_path ? (selectedResult.poster_path.startsWith('http') ? selectedResult.poster_path : `${imageBaseUrl}${selectedResult.poster_path}`) : "/no-image.png"}
                alt={selectedResult.title || selectedResult.name}
                className="w-full h-[480px] object-cover"
              />
              
              {/* Overlay ve Bilgiler  */}
              {!isAnimating && (
                <div className="absolute inset-0 z-20 flex flex-col justify-end p-6 text-left bg-gradient-to-t from-black/90 via-black/40 to-transparent">
                  <div className="translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
                    
                    {/* TÜR ETİKETİ */}
                    <div className="flex flex-wrap gap-2 mb-2">
                        {selectedResult.genre_ids && getGenreNames(selectedResult.genre_ids) && (
                            <span className="text-[10px] bg-white/20 backdrop-blur-md text-white px-2 py-1 rounded font-bold flex items-center gap-1">
                                <FiTag size={10} /> {getGenreNames(selectedResult.genre_ids)}
                            </span>
                        )}
                    </div>

                    <h3 className="text-2xl font-bold text-white leading-tight drop-shadow-md mb-2 line-clamp-2">
                      {selectedResult.title || selectedResult.name}
                    </h3>
                    
                    {mode === 'discover' && (
                        <div className="flex items-center gap-1.5 text-yellow-400 font-bold mb-5 text-sm">
                        <FiStar fill="currentColor" /> {selectedResult.vote_average?.toFixed(1)}
                        </div>
                    )}
                    
                    <button 
                      onClick={() => navigate(`/${mediaType}/${selectedResult.movie_id || selectedResult.id}`)}
                      className={`w-full py-3.5 rounded-xl font-bold text-white text-sm shadow-lg flex items-center justify-center gap-2 transform transition-all duration-300 hover:scale-105 active:scale-95 ${themeClasses.bg} ${themeClasses.shadow}`}
                    >
                      <FiInfo size={18} /> {t('surprise.inspect')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            // BOŞ DURUM 
            <div className={`w-72 h-[400px] rounded-3xl border-2 border-dashed flex flex-col items-center justify-center gap-5 transition-all duration-500
              ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-300 bg-slate-50'}`}>
              <div className={`p-6 rounded-full bg-gradient-to-br ${themeClasses.from} ${themeClasses.to} bg-opacity-20 animate-pulse`}>
                <span className="text-5xl font-black text-white">?</span>
              </div>
              <span className={`text-xs font-bold uppercase tracking-widest ${isDark ? 'text-gray-500' : 'text-slate-400'}`}>
                {mode === 'discover' ? t('surprise.empty_state_discover') : t('surprise.empty_state_list')}
              </span>
            </div>
          )}
        </div>

        {/* SİHİRLİ BUTON */}
        <button 
          onClick={handleSurprise}
          disabled={isAnimating}
          className={`
            relative overflow-hidden group px-12 py-5 rounded-2xl font-bold text-xl text-white shadow-2xl 
            transition-all transform hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-3 mx-auto min-w-[280px]
            bg-gradient-to-r ${themeClasses.from} ${themeClasses.to}
            hover:shadow-${color}-500/40
            ${isAnimating ? 'opacity-75 cursor-not-allowed' : ''}
          `}
        >
          <div className="absolute top-0 left-0 w-full h-full bg-white/20 skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-in-out" />
          
          <FiRefreshCw className={`text-2xl relative z-10 ${isAnimating ? "animate-spin" : "group-hover:rotate-180 transition-transform duration-500"}`} />
          <span className="relative z-10 tracking-wide">
            {isAnimating 
                ? t('surprise.choosing') 
                : (mode === 'discover' ? t('surprise.surprise_me') : t('surprise.pick_from_list'))
            }
          </span>
        </button>

      </div>
    </div>
  );
}