import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api, { imageBaseUrl, backendApi } from "../services/api";
import { FiInfo, FiPlay, FiChevronLeft, FiChevronRight, FiStar, FiCalendar, FiTrendingUp, FiAward, FiActivity, FiCompass, FiMonitor, FiClock } from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { useTheme } from "../context/ThemeContext";
import ActivityCard from "../components/ActivityCard";

export default function Home() {
  const { themeClasses, baseClasses, isDark } = useTheme();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  // 🔘 SEKME STATE'İ (Varsayılan: discover)
  const [activeTab, setActiveTab] = useState<'discover' | 'feed'>('discover');

  // 🎬 MOVIE & TV DATA (KEŞFET)
  const [trending, setTrending] = useState<any[]>([]);
  const [popular, setPopular] = useState<any[]>([]);
  const [upcoming, setUpcoming] = useState<any[]>([]);
  const [popularSeries, setPopularSeries] = useState<any[]>([]);
  
  // 👇 YENİ: İZLEMEYE DEVAM ET LİSTESİ
  const [continueWatching, setContinueWatching] = useState<any[]>([]);

  const [bannerMovies, setBannerMovies] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  // 🌊 FEED DATA (AKIŞ)
  const [activities, setActivities] = useState<any[]>([]);
  const [feedLoading, setFeedLoading] = useState(false);

  const apiLang = i18n.language === 'en' ? 'en-US' : 'tr-TR';

  // 1. KEŞFET VERİLERİNİ ÇEK
  useEffect(() => {
    if (activeTab === 'discover') {
      const fetchData = async () => {
        try {
          // Trend Filmler 
          const resTrending = await api.get("/trending/movie/day", { params: { language: apiLang } });
          setTrending(resTrending.data.results);
          setBannerMovies(resTrending.data.results.slice(0, 6));

          // Popüler Filmler
          const resPopular = await api.get("/movie/popular", { params: { language: apiLang } });
          setPopular(resPopular.data.results);

          // Yakında Vizyonda
          const resUpcoming = await api.get("/movie/upcoming", { params: { language: apiLang } });
          setUpcoming(resUpcoming.data.results);

          // Popüler Diziler
          const resSeries = await api.get("/tv/popular", { params: { language: apiLang } });
          setPopularSeries(resSeries.data.results);

          const token = localStorage.getItem("token");
          if (token) {
             const resContinue = await backendApi.get("/series/continue");
             
             if (resContinue.data.length > 0) {
               const detailedSeries = await Promise.all(
                 resContinue.data.map(async (item: any) => {
                   const tmdbRes = await api.get(`/tv/${item.series_id}`, { params: { language: apiLang } });
                   return tmdbRes.data;
                 })
               );
               setContinueWatching(detailedSeries);
             }
          }

        } catch (error) {
          console.error("Veri çekme hatası:", error);
        }
      };
      fetchData();
    }
  }, [apiLang, activeTab]);

  // 2. AKIŞ VERİLERİNİ ÇEK
  useEffect(() => {
    if (activeTab === 'feed') {
      const token = localStorage.getItem("token");
      if (!token) return;

      setFeedLoading(true);
      
      backendApi.get("/feed")
        .then(res => {
          if (Array.isArray(res.data)) {
            setActivities(res.data);
          } else {
            console.error("Beklenmedik veri formatı:", res.data);
            setActivities([]);
          }
          setFeedLoading(false);
        })
        .catch(err => {
          console.error(err);
          setFeedLoading(false);
        });
    }
  }, [activeTab]);

  // Banner Animasyonu
  useEffect(() => {
    if (bannerMovies.length === 0) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % bannerMovies.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [bannerMovies]);

  const bannerMovie = bannerMovies[currentIndex];

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen pb-20 transition-colors duration-500 overflow-x-hidden`}>

      {/* 🌟 1. SEKMELER (HEADER ALTINDA) */}
      <div className={`pt-24 pb-4 px-6 md:px-12 flex flex-col md:flex-row items-center justify-between gap-6 border-b ${isDark ? 'border-white/5' : 'border-gray-100'}`}>
        <div>
          <h1 className={`text-2xl md:text-3xl font-black tracking-tighter ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {activeTab === 'discover' ? t('home.discover_title') : t('home.feed_title')}
          </h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
            {activeTab === 'discover' ? "Dünyanın en popüler yapımlarını keşfet." : "Arkadaşların neler izliyor, nelerden bahsediyor?"}
          </p>
        </div>

        {/* TAB BUTONLARI */}
        <div className={`flex p-1 rounded-xl border ${isDark ? 'bg-black/20 border-white/10' : 'bg-slate-100 border-slate-200'}`}>
          <button
            onClick={() => setActiveTab('discover')}
            className={`flex items-center gap-2 px-5 py-2 rounded-lg font-bold text-sm transition-all
              ${activeTab === 'discover'
                ? `${themeClasses.bg} text-white shadow-lg`
                : isDark ? 'text-gray-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
          >
            <FiCompass /> Keşfet
          </button>
          <button
            onClick={() => setActiveTab('feed')}
            className={`flex items-center gap-2 px-5 py-2 rounded-lg font-bold text-sm transition-all
              ${activeTab === 'feed'
                ? `${themeClasses.bg} text-white shadow-lg`
                : isDark ? 'text-gray-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
          >
            <FiActivity /> Akış
          </button>
        </div>
      </div>

      {/* ===================== */}
      {/* 🌍 2. İÇERİK ALANI */}
      {/* ===================== */}

      {/* A) KEŞFET MODU */}
      {activeTab === 'discover' && (
        <>
          {/* BANNER */}
          {bannerMovie ? (
            <div className="relative w-full h-[65vh] group overflow-hidden mt-4 mx-auto max-w-[95%] rounded-3xl shadow-2xl">
              <div className="absolute inset-0">
                <div key={bannerMovie.id} className="absolute inset-0 animate-fade-in">
                  <img
                    src={`${imageBaseUrl}${bannerMovie.backdrop_path}`}
                    alt={bannerMovie.title}
                    className="w-full h-full object-cover transition-transform duration-[15s] ease-out scale-105 brightness-[0.7]"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-90" />
              </div>

              <div className="absolute bottom-12 left-8 md:left-16 max-w-2xl space-y-4 z-10">
                <h1 className="text-3xl md:text-5xl font-bold text-white drop-shadow-lg">
                  {bannerMovie.title || bannerMovie.name}
                </h1>
                <p className="text-sm md:text-base text-gray-200 line-clamp-2 drop-shadow-md">
                  {bannerMovie.overview}
                </p>
                <div className="flex gap-3 pt-2">
                  <button onClick={() => navigate(`/movie/${bannerMovie.id}`)} className={`flex items-center gap-2 px-6 py-3 rounded-xl ${themeClasses.bg} ${themeClasses.bgHover} text-white font-bold shadow-lg transition transform hover:scale-105`}>
                    <FiPlay fill="currentColor" /> {t('home.play')}
                  </button>
                  <button onClick={() => navigate(`/movie/${bannerMovie.id}`)} className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md text-white font-bold border border-white/30 transition">
                    <FiInfo /> {t('home.details')}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className={`flex h-[50vh] items-center justify-center ${baseClasses.text}`}>{t('common.loading')}</div>
          )}

          {/* LİSTELER */}
          <div className="relative z-20 px-6 md:px-12 space-y-12 mt-12">

            {/* İZLEMEYE DEVAM ET (Sadece liste doluysa göster) */}
            {continueWatching.length > 0 && (
              <MovieRow 
                title="İzlemeye Devam Et" 
                icon={<FiClock />} 
                movies={continueWatching} 
                type="tv" 
              />
            )}

            {/* Trend Filmler */}
            <MovieRow title={t('home.trending')} icon={<FiTrendingUp />} movies={trending} type="movie" />

            {/* Popüler Filmler */}
            <MovieRow title={t('home.popular')} icon={<FiAward />} movies={popular} type="movie" />

            {/* Popüler Diziler */}
            <MovieRow
              title={t('home.popular_series') || "Popüler Diziler"}
              icon={<FiMonitor />}
              movies={popularSeries}
              type="tv"
            />

            {/* Yakında Gelecekler */}
            <MovieRow title={t('home.upcoming')} icon={<FiCalendar />} movies={upcoming} type="movie" />
          </div>
        </>
      )}

      {/* B) FEED MODE */}
      {activeTab === 'feed' && (
        <div className="max-w-2xl mx-auto mt-8 px-4 min-h-[50vh]">
          {feedLoading ? (
            <div className="text-center py-20 animate-pulse">{t('common.loading')}</div>
          ) : activities.length > 0 ? (
            activities.map((act: any, index) => (
              <ActivityCard key={index} activity={act} />
            ))
          ) : (
            <div className="text-center py-20 opacity-50 flex flex-col items-center">
              <div className={`p-6 rounded-full mb-4 ${isDark ? 'bg-white/5' : 'bg-slate-100'}`}>
                <FiActivity className="text-4xl opacity-50" />
              </div>
              <h3 className="text-xl font-bold">Henüz bir hareketlilik yok.</h3>
              <p className="mt-2 text-sm max-w-xs">Arkadaşlarını takip etmeye başla veya kendin bir şeyler izleyip yorum yap!</p>
            </div>
          )}
        </div>
      )}

    </div>
  );
}

// ==========================================
// 🧱 PRO ROW BİLEŞENİ (Film ve Dizi Destekli)
// ==========================================
function MovieRow({ title, icon, movies, type = 'movie' }: { title: string; icon: any; movies: any[]; type?: 'movie' | 'tv' }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { themeClasses, isDark } = useTheme();

  const slide = (offset: number) => {
    if (rowRef.current) {
      rowRef.current.scrollLeft += offset;
    }
  };

  return (
    <div className="space-y-4 group/row overflow-hidden">
      <div className="flex items-center gap-2 px-1 border-l-4 pl-3 border-current" style={{ borderColor: isDark ? 'white' : 'black' }}>
        <span className={`${themeClasses.text} text-xl`}>{icon}</span>
        <h2 className={`text-xl md:text-2xl font-bold tracking-tight ${isDark ? 'text-gray-100' : 'text-slate-800'}`}>
          {title}
        </h2>
      </div>

      <div className="relative group overflow-hidden py-4 -my-4">
        <button
          onClick={() => slide(-800)}
          className={`absolute -left-4 top-0 bottom-0 z-40 w-16 hidden md:group-hover:flex items-center justify-center transition-all duration-300 opacity-0 group-hover:opacity-100
            ${isDark ? 'bg-gradient-to-r from-black via-black/80 to-transparent text-white' : 'bg-gradient-to-r from-slate-50 via-slate-50/80 to-transparent text-slate-800'}`}
        >
          <FiChevronLeft className="text-4xl drop-shadow-md transform hover:scale-110 transition" />
        </button>

        <div
          ref={rowRef}
          className="flex overflow-x-scroll overflow-y-hidden space-x-4 pb-4 pt-2 scrollbar-hide scroll-smooth px-1"
        >
          {movies.map((item) => (
            <div
              key={item.id}
              // 👇 AKILLI YÖNLENDİRME
              onClick={() => navigate(`/${type}/${item.id}`)}
              className={`min-w-[160px] md:min-w-[220px] h-[240px] md:h-[330px] 
              rounded-xl overflow-hidden relative cursor-pointer 
              transition-all duration-300 hover:scale-[1.03] hover:z-30 hover:-translate-y-1
              ${isDark ? 'bg-gray-800 shadow-lg shadow-black/50' : 'bg-white shadow-xl shadow-slate-200'}`}
            >
              <img
                src={item.poster_path ? `${imageBaseUrl}${item.poster_path}` : "/no-image.png"}
                // Dizi ise 'name', film ise 'title'
                alt={item.title || item.name}
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-black/60 opacity-0 hover:opacity-100 transition-all duration-300 flex flex-col justify-center items-center p-4 text-center backdrop-blur-[2px]">
                <h3 className="font-bold text-base text-white mb-2 line-clamp-2">
                  {item.title || item.name}
                </h3>
                <div className="flex items-center gap-1 text-yellow-400 text-sm font-bold">
                  <FiStar fill="currentColor" /> {item.vote_average ? item.vote_average.toFixed(1) : "N/A"}
                </div>
                <div className={`mt-3 w-12 h-12 rounded-full flex items-center justify-center text-white shadow-lg transform hover:scale-110 transition ${themeClasses.bg}`}>
                  <FiPlay size={20} fill="currentColor" className="ml-1" />
                </div>
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={() => slide(800)}
          className={`absolute -right-4 top-0 bottom-0 z-40 w-16 hidden md:group-hover:flex items-center justify-center transition-all duration-300 opacity-0 group-hover:opacity-100
            ${isDark ? 'bg-gradient-to-l from-black via-black/80 to-transparent text-white' : 'bg-gradient-to-l from-slate-50 via-slate-50/80 to-transparent text-slate-800'}`}
        >
          <FiChevronRight className="text-4xl drop-shadow-md transform hover:scale-110 transition" />
        </button>
      </div>
    </div>
  );
}