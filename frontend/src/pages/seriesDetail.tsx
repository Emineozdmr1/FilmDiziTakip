import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api, { imageBaseUrl, backendApi } from "../services/api";
import { useTheme } from "../context/ThemeContext";
import { useTranslation } from "react-i18next";
import { 
  FiArrowLeft, FiStar, FiCalendar, FiCheck, FiChevronDown, FiChevronUp, 
  FiList, FiUsers, FiMessageSquare, FiTv, FiPlus, FiHeart, FiCheckCircle, FiLayers
} from "react-icons/fi";
import Reviews from "../components/Reviews"; 
import AddToListModal from "../components/AddToListModal"; 

export default function SeriesDetail() {
  const { themeClasses, baseClasses, isDark } = useTheme();
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const seasonsRef = useRef<HTMLDivElement>(null); 

  const [activeTab, setActiveTab] = useState<'episodes' | 'cast' | 'reviews'>('episodes');
  const [series, setSeries] = useState<any>(null);
  const [seasons, setSeasons] = useState<any[]>([]);
  const [cast, setCast] = useState<any[]>([]);
  const [watchedEpisodes, setWatchedEpisodes] = useState<string[]>([]);
  const [expandedSeason, setExpandedSeason] = useState<number | null>(null);
  const [seasonDetails, setSeasonDetails] = useState<any>({});
  
  const [providers, setProviders] = useState<any[]>([]); 
  const [providerLink, setProviderLink] = useState<string | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [isWatched, setIsWatched] = useState(false); 
  
  const [showListModal, setShowListModal] = useState(false);

  const [totalEpisodes, setTotalEpisodes] = useState(0);
  const [progress, setProgress] = useState(0);

  const apiLang = i18n.language === 'en' ? 'en-US' : 'tr-TR';

  useEffect(() => {
    window.scrollTo(0, 0);
    const fetchData = async () => {
      try {
        // TMDB İSTEKLERİ 
        const res = await api.get(`/tv/${id}`, { params: { language: apiLang } });
        setSeries(res.data);
        setSeasons(res.data.seasons);
        setTotalEpisodes(res.data.number_of_episodes); 

        if(res.data.seasons.length > 0) {
            const firstSeason = res.data.seasons.find((s:any) => s.season_number === 1) || res.data.seasons[0];
            toggleSeason(firstSeason.season_number); 
        }

        const resCredits = await api.get(`/tv/${id}/credits`, { params: { language: apiLang } });
        setCast(resCredits.data.cast.slice(0, 15));

        const resProviders = await api.get(`/tv/${id}/watch/providers`);
        const trProviders = resProviders.data.results.TR; 
        if (trProviders) {
          setProviders(trProviders.flatrate || []);
          setProviderLink(trProviders.link);
        }

        // BACKEND İSTEKLERİ 
        const token = localStorage.getItem("token");
        if (token) {
          const resWatched = await backendApi.get(`/series/${id}/watched`);
          setWatchedEpisodes(resWatched.data);

          const favCheck = await backendApi.get(`/favorites/check/${id}?mediaType=tv`);
          setIsFavorite(favCheck.data.isFavorite);
          
          const watchCheck = await backendApi.get(`/watchlist/check/${id}?mediaType=tv`);
          setInWatchlist(watchCheck.data.inWatchlist);
          
          const watchedCheck = await backendApi.get(`/watched/check/${id}?mediaType=tv`);
          setIsWatched(watchedCheck.data.isWatched);
        }
      } catch (err) { console.error(err); }
    };
    fetchData();
  }, [id, apiLang]);

  useEffect(() => {
    if (totalEpisodes > 0) {
        const percentage = Math.round((watchedEpisodes.length / totalEpisodes) * 100);
        setProgress(percentage);

        if (percentage >= 100 && !isWatched) {
            handleAutoFinish();
        }
    }
  }, [watchedEpisodes, totalEpisodes]);

  const handleAutoFinish = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
        await backendApi.post("/watched/toggle", {
            movieId: series.id, title: series.name, posterPath: imageBaseUrl + series.poster_path
        });
        setIsWatched(true);
    } catch (e) { console.error(e); }
  };

  const toggleList = async (endpoint: string, stateSetter: any, currentState: boolean) => {
    const token = localStorage.getItem("token");
    if (!token) return alert("Lütfen önce giriş yapın!");
    try {
      await backendApi.post(`/${endpoint}/toggle`, {
        movieId: series.id, 
        title: series.name, 
        posterPath: imageBaseUrl + series.poster_path,
        mediaType: 'tv' 
      });
      stateSetter(!currentState); 
    } catch (err) { console.error(err); }
  };

  const toggleSeason = async (seasonNumber: number) => {
    if (expandedSeason === seasonNumber) {
      setExpandedSeason(null);
      return;
    }
    setExpandedSeason(seasonNumber);
    if (!seasonDetails[seasonNumber]) {
      try {
        const res = await api.get(`/tv/${id}/season/${seasonNumber}`, { params: { language: apiLang } });
        setSeasonDetails((prev: any) => ({ ...prev, [seasonNumber]: res.data.episodes }));
      } catch (err) { console.error(err); }
    }
  };

  const handleWatchEpisode = async (seasonNum: number, episodeNum: number) => {
    const token = localStorage.getItem("token");
    if (!token) return alert("Giriş yapmalısın.");

    try {
      const key = `S${seasonNum}-E${episodeNum}`;
      const isWatchedNow = watchedEpisodes.includes(key);
      
      if (isWatchedNow) {
        setWatchedEpisodes(prev => prev.filter(k => k !== key));
      } else {
        setWatchedEpisodes(prev => [...prev, key]);
      }

      await backendApi.post("/series/watch", {
        series_id: id,
        season_number: seasonNum,
        episode_number: episodeNum
      });

    } catch (err) { console.error("Hata"); }
  };

  const scrollToSeasons = () => {
    setActiveTab('episodes');
    seasonsRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  if (!series) return <div className={`h-screen flex items-center justify-center ${baseClasses.text}`}>{t('common.loading')}</div>;

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen pb-20 transition-colors duration-500`}>
      
      {/* 🎬 HERO SECTION */}
      <div className="relative w-full h-[85vh] group">
        <div className="absolute inset-0">
          <img src={`${imageBaseUrl}${series.backdrop_path}`} className="w-full h-full object-cover brightness-[0.5]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
          <div className={`absolute top-0 bottom-0 left-0 w-full md:w-2/3 bg-gradient-to-r ${isDark ? 'from-black via-black/60' : 'from-slate-50 via-slate-50/60'} to-transparent`} />
        </div>
        
        <button onClick={() => navigate(-1)} className={`absolute top-24 left-6 z-50 p-3 rounded-full backdrop-blur-md transition border shadow-lg ${isDark ? 'bg-black/30 hover:bg-black/50 border-white/10 text-white' : 'bg-white/40 hover:bg-white/70 border-white/40 text-slate-900'}`}>
          <FiArrowLeft size={24} />
        </button>

        <div className="absolute bottom-0 left-0 w-full px-6 md:px-12 pb-12 flex flex-col md:flex-row gap-8 items-end z-20">
          <img src={`${imageBaseUrl}${series.poster_path}`} className="hidden md:block w-52 rounded-xl shadow-2xl border-2 border-white/20 transform hover:scale-105 transition duration-500" />

          <div className="flex-1 space-y-5">
            <h1 className={`text-4xl md:text-6xl font-black leading-tight drop-shadow-xl ${isDark ? 'text-white' : 'text-slate-900'}`}>{series.name}</h1>
            
            <div className={`flex flex-wrap items-center gap-4 text-sm md:text-base font-semibold ${isDark ? 'text-gray-300' : 'text-slate-700'}`}>
              <span className="flex items-center gap-1 text-yellow-500"><FiStar fill="currentColor" /> {series.vote_average.toFixed(1)}</span>
              <span className="flex items-center gap-1"><FiCalendar /> {series.first_air_date?.split("-")[0]}</span>
              <span className="flex items-center gap-1"><FiTv /> {series.number_of_seasons} {t('series.seasons')}</span>
              <div className="flex gap-2">
                {series.genres.map((g: any) => (
                  <span key={g.id} className={`px-2 py-0.5 rounded text-xs border backdrop-blur-sm ${isDark ? 'bg-white/5 border-white/20' : 'bg-black/5 border-black/10'}`}>{g.name}</span>
                ))}
              </div>
            </div>

            {/* 📊 PROGRESS BAR */}
            <div className="max-w-md">
                <div className="flex justify-between text-xs font-bold mb-1 opacity-80">
                    <span>İlerleme: %{progress}</span>
                    <span>{watchedEpisodes.length} / {totalEpisodes} Bölüm</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700 overflow-hidden">
                    <div className={`h-2.5 rounded-full transition-all duration-1000 ${progress === 100 ? 'bg-green-500' : 'bg-blue-500'}`} style={{ width: `${progress}%` }}></div>
                </div>
                {progress === 100 && <p className="text-xs text-green-500 font-bold mt-1">🎉 Tebrikler! Bu diziyi bitirdin.</p>}
            </div>

            {/* 📺 WATCH PROVIDERS */}
            {providers.length > 0 && (
              <div className="flex items-center gap-3 animate-fade-in">
                <span className={`text-xs font-bold uppercase tracking-wide ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>{t('movie.available_on')}:</span>
                <div className="flex gap-2">
                  {providers.map((provider: any) => (
                    <img key={provider.provider_id} src={`https://image.tmdb.org/t/p/original${provider.logo_path}`} className="w-8 h-8 rounded-lg shadow-sm cursor-pointer hover:scale-110 transition" onClick={() => providerLink && window.open(providerLink, "_blank")} />
                  ))}
                </div>
              </div>
            )}

            <p className={`max-w-3xl text-lg leading-relaxed line-clamp-3 font-medium opacity-90 ${isDark ? 'text-gray-200' : 'text-slate-800'}`}>{series.overview}</p>

            {/* 🔥 ACTION BUTTONS */}
            <div className="flex flex-wrap gap-4 pt-2 items-center">
                <button onClick={() => toggleList('watchlist', setInWatchlist, inWatchlist)} className={`flex items-center gap-2 border px-6 py-3.5 rounded-xl font-semibold transition backdrop-blur-md shadow-md ${inWatchlist ? "bg-green-600 border-green-600 text-white hover:bg-green-700" : isDark ? "bg-white/10 border-white/10 hover:bg-white/20 text-white" : "bg-white/60 border-slate-300 hover:bg-white text-slate-900"}`}>
                    {inWatchlist ? <FiCheck size={20} /> : <FiPlus size={20} />}
                    {inWatchlist ? t('movie.added_list') : t('movie.add_list')}
                </button>

                <div className="flex gap-3">
                    <button onClick={() => toggleList('watched', setIsWatched, isWatched)} className={`p-3.5 rounded-full border transition shadow-md flex items-center justify-center ${isWatched ? "bg-purple-600 border-purple-600 text-white hover:bg-purple-700" : isDark ? "bg-white/10 border-white/10 text-gray-300 hover:bg-white/20" : "bg-white/60 border-slate-300 text-slate-600 hover:bg-white"}`} title="Tümünü İzledim">
                        <FiCheckCircle size={24} />
                    </button>
                    <button onClick={() => toggleList('favorites', setIsFavorite, isFavorite)} className={`p-3.5 rounded-full border transition shadow-md flex items-center justify-center ${isFavorite ? "bg-red-600 border-red-600 text-white hover:bg-red-700" : isDark ? "bg-white/10 border-white/10 text-gray-300 hover:bg-white/20" : "bg-white/60 border-slate-300 text-slate-600 hover:bg-white"}`}>
                        <FiHeart size={24} fill={isFavorite ? "currentColor" : "none"} />
                    </button>

                    <button 
                      onClick={() => setShowListModal(true)}
                      className={`p-3.5 rounded-full border transition shadow-md flex items-center justify-center
                      ${isDark ? "bg-white/10 border-white/10 text-gray-300 hover:bg-white/20" : "bg-white/60 border-slate-300 text-slate-600 hover:bg-white"}`}
                      title="Koleksiyona Ekle"
                    >
                      <FiLayers size={24} />
                    </button>
                </div>

                <button onClick={scrollToSeasons} className={`ml-auto hidden md:flex items-center gap-2 px-6 py-3.5 rounded-xl font-bold text-white shadow-xl transition transform hover:scale-105 ${themeClasses.bg} ${themeClasses.bgHover}`}>
                    <FiList size={20} /> {t('series.seasons')}
                </button>
            </div>
          </div>
        </div>
      </div>

      {/* 🔘 TABS & CONTENT */}
      <div ref={seasonsRef} className={`sticky top-20 z-40 backdrop-blur-xl border-b transition-colors scroll-mt-24 ${isDark ? 'bg-black/80 border-white/10' : 'bg-white/90 border-gray-200'}`}>
        <div className="max-w-7xl mx-auto px-6 flex gap-8">
            <button onClick={() => setActiveTab('episodes')} className={`py-4 font-bold text-sm flex items-center gap-2 border-b-2 transition-all ${activeTab === 'episodes' ? `${themeClasses.text} ${themeClasses.border}` : 'border-transparent opacity-60 hover:opacity-100'}`}><FiList size={18} /> {t('series.episodes')}</button>
            <button onClick={() => setActiveTab('cast')} className={`py-4 font-bold text-sm flex items-center gap-2 border-b-2 transition-all ${activeTab === 'cast' ? `${themeClasses.text} ${themeClasses.border}` : 'border-transparent opacity-60 hover:opacity-100'}`}><FiUsers size={18} /> {t('movie.cast')}</button>
            <button onClick={() => setActiveTab('reviews')} className={`py-4 font-bold text-sm flex items-center gap-2 border-b-2 transition-all ${activeTab === 'reviews' ? `${themeClasses.text} ${themeClasses.border}` : 'border-transparent opacity-60 hover:opacity-100'}`}><FiMessageSquare size={18} /> {t('reviews.title')}</button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 mt-8 min-h-[50vh]">
        {activeTab === 'episodes' && (
            <div className="space-y-4 animate-fade-in">
            {seasons.map((season) => (
                <div key={season.id} className={`rounded-2xl border overflow-hidden transition-all ${isDark ? 'bg-gray-900/40 border-white/10' : 'bg-white border-slate-200 shadow-sm'}`}>
                <div onClick={() => toggleSeason(season.season_number)} className={`flex items-center justify-between p-5 cursor-pointer hover:bg-opacity-50 transition ${isDark ? 'hover:bg-white/5' : 'hover:bg-slate-50'}`}>
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-16 rounded-lg overflow-hidden bg-gray-700 shadow-sm">
                            {season.poster_path ? <img src={`${imageBaseUrl}${season.poster_path}`} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-xs opacity-50">N/A</div>}
                        </div>
                        <div>
                            <h3 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-slate-900'}`}>{season.name}</h3>
                            <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>{season.episode_count} {t('series.episodes')}</p>
                        </div>
                    </div>
                    {expandedSeason === season.season_number ? <FiChevronUp /> : <FiChevronDown />}
                </div>
                {expandedSeason === season.season_number && (
                    <div className={`border-t p-2 md:p-4 space-y-2 ${isDark ? 'border-white/10 bg-black/20' : 'border-slate-100 bg-slate-50'}`}>
                    {seasonDetails[season.season_number] ? (
                        seasonDetails[season.season_number].map((ep: any) => {
                        const isWatched = watchedEpisodes.includes(`S${season.season_number}-E${ep.episode_number}`);
                        return (
                            <div key={ep.id} className={`flex items-center justify-between p-3 rounded-xl transition group ${isWatched ? (isDark ? 'bg-green-900/20 border border-green-500/30' : 'bg-green-50 border border-green-200') : (isDark ? 'hover:bg-white/5' : 'bg-white hover:bg-gray-100 border border-transparent')}`}>
                                <div className="flex items-center gap-4 overflow-hidden">
                                    <div className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full bg-gray-500/20 text-xs font-bold opacity-60">{ep.episode_number}</div>
                                    <div className="min-w-0">
                                        <h4 className={`font-semibold text-sm truncate ${isWatched ? 'text-green-500' : (isDark ? 'text-gray-200' : 'text-slate-800')}`}>{ep.name}</h4>
                                        <p className="text-[10px] opacity-50 mt-0.5 line-clamp-1">{ep.overview || "..."}</p>
                                    </div>
                                </div>
                                <button onClick={() => handleWatchEpisode(season.season_number, ep.episode_number)} className={`flex-shrink-0 p-2 rounded-full transition-all duration-300 ${isWatched ? 'bg-green-500 text-white shadow-lg scale-110' : isDark ? 'bg-white/10 text-gray-400 hover:bg-white/20' : 'bg-gray-200 text-gray-500 hover:bg-gray-300'}`}>
                                    <FiCheck size={16} />
                                </button>
                            </div>
                        );
                        })
                    ) : <div className="text-center py-4 opacity-50 text-sm">{t('common.loading')}...</div>}
                    </div>
                )}
                </div>
            ))}
            </div>
        )}
        {activeTab === 'cast' && (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 animate-fade-in">
                {cast.map((actor) => (
                    <div 
                      key={actor.id} 
                      onClick={() => navigate(`/person/${actor.id}`)}
                      className={`rounded-xl overflow-hidden shadow-sm hover:shadow-md transition border cursor-pointer group ${isDark ? 'bg-gray-800 border-white/5' : 'bg-white border-slate-200'}`}
                    >
                        <div className="overflow-hidden">
                            <img src={actor.profile_path ? `${imageBaseUrl}${actor.profile_path}` : "/default-avatar.png"} className="w-full h-48 object-cover group-hover:scale-105 transition duration-300" loading="lazy" />
                        </div>
                        <div className="p-3 text-center">
                            <p className={`font-bold text-sm truncate ${isDark ? 'text-gray-200' : 'text-slate-800'}`}>{actor.name}</p>
                            <p className={`text-xs truncate ${isDark ? 'text-gray-500' : 'text-slate-500'}`}>{actor.character}</p>
                        </div>
                    </div>
                ))}
            </div>
        )}
        {activeTab === 'reviews' && (
            <div className="animate-fade-in">
                <Reviews 
                    movieId={Number(id)} 
                    movieTitle={series.name} 
                    mediaType="tv" 
                    moviePoster={series.poster_path} 
                />
            </div>
        )}
      </div>

      <AddToListModal 
        isOpen={showListModal} 
        onClose={() => setShowListModal(false)} 
        movieId={Number(id)} 
        mediaType="tv" 
      />

    </div>
  );
}