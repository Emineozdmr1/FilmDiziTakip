import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api, { imageBaseUrl, backendApi } from "../services/api";
import { useTheme } from "../context/ThemeContext"; 
import Reviews from "../components/Reviews"; 
import { useTranslation } from "react-i18next"; 
import AddToListModal from "../components/AddToListModal"; 
import { 
  FiPlay, FiPlus, FiCheck, FiClock, FiStar, FiCalendar, 
  FiArrowLeft, FiChevronLeft, FiChevronRight, FiHeart, FiCheckCircle, FiLayers
} from "react-icons/fi";

export default function MovieDetail() {
  const { themeClasses, baseClasses, isDark } = useTheme(); 
  const { t, i18n } = useTranslation(); 
  const { id } = useParams(); 
  const navigate = useNavigate();
  const castRef = useRef<HTMLDivElement>(null);

  const [movie, setMovie] = useState<any>(null);
  const [cast, setCast] = useState<any[]>([]);
  const [trailer, setTrailer] = useState<string | null>(null);
  const [providers, setProviders] = useState<any[]>([]); 
  const [providerLink, setProviderLink] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Liste Durumları
  const [isFavorite, setIsFavorite] = useState(false);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [isWatched, setIsWatched] = useState(false); 
  
  //  Koleksiyona Ekleme Modalı State'i
  const [showListModal, setShowListModal] = useState(false);

  const apiLang = i18n.language === 'en' ? 'en-US' : 'tr-TR';

  useEffect(() => {
    window.scrollTo(0, 0);
    const fetchData = async () => {
      try {
        // TMDB İSTEKLERİ 
        const resMovie = await api.get(`/movie/${id}`, { params: { language: apiLang } });
        setMovie(resMovie.data);

        const resCredits = await api.get(`/movie/${id}/credits`, { params: { language: apiLang } });
        setCast(resCredits.data.cast.slice(0, 15));

        const resVideos = await api.get(`/movie/${id}/videos`, { params: { language: apiLang } });
        const officialTrailer = resVideos.data.results.find(
          (vid: any) => vid.type === "Trailer" && vid.site === "YouTube"
        );
        if (officialTrailer) {
            setTrailer(officialTrailer.key);
        } else {
            const fallbackVideos = await api.get(`/movie/${id}/videos`, { params: { language: 'en-US' } });
            const fallbackTrailer = fallbackVideos.data.results.find((vid: any) => vid.type === "Trailer" && vid.site === "YouTube");
            if (fallbackTrailer) setTrailer(fallbackTrailer.key);
        }

        // Watch Providers (Nerede İzlenir?)
        const resProviders = await api.get(`/movie/${id}/watch/providers`);
        const trProviders = resProviders.data.results.TR; 
        
        if (trProviders) {
          setProviders(trProviders.flatrate || []);
          setProviderLink(trProviders.link);
        } else {
          setProviders([]);
          setProviderLink(null);
        }

        // BACKEND İSTEKLERİ 
        const token = localStorage.getItem("token");
        if (token) {
          const favCheck = await backendApi.get(`/favorites/check/${id}?mediaType=movie`);
          setIsFavorite(favCheck.data.isFavorite);
          
          const watchCheck = await backendApi.get(`/watchlist/check/${id}?mediaType=movie`);
          setInWatchlist(watchCheck.data.inWatchlist);
          
          const watchedCheck = await backendApi.get(`/watched/check/${id}?mediaType=movie`);
          setIsWatched(watchedCheck.data.isWatched);
        }
      } catch (error) {
        console.error("Hata:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, apiLang]);

  const toggleList = async (endpoint: string, stateSetter: any, currentState: boolean) => {
    const token = localStorage.getItem("token");
    if (!token) return alert("Lütfen önce giriş yapın!");
    try {
      await backendApi.post(`/${endpoint}/toggle`, {
        movieId: movie.id, 
        title: movie.title, 
        posterPath: imageBaseUrl + movie.poster_path,
        mediaType: 'movie' 
      });
      stateSetter(!currentState); 
    } catch (err) { console.error(err); }
  };

  const slideCast = (offset: number) => {
    if (castRef.current) castRef.current.scrollLeft += offset;
  };

  if (loading) return <div className={`flex h-screen items-center justify-center ${baseClasses.text}`}>{t('common.loading')}</div>;
  if (!movie) return <div className={`flex h-screen items-center justify-center ${baseClasses.text}`}>{t('movie.not_found')}</div>;

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen pb-20 transition-colors duration-500`}>
      
      {/* 🎬 HERO SECTION */}
      <div className="relative w-full h-[85vh] md:h-[80vh] group">
        <div className="absolute inset-0">
          <img
            src={`${imageBaseUrl}${movie.backdrop_path}`}
            alt={movie.title}
            className="w-full h-full object-cover brightness-[0.7]"
          />
          <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-black/50 to-transparent z-10" />
          <div className={`absolute bottom-0 left-0 right-0 h-[500px] bg-gradient-to-t z-10 
            ${isDark ? 'from-black via-black/90 via-black/40' : 'from-slate-50 via-slate-50/95 via-slate-50/50'} to-transparent`} 
          />
          <div className={`absolute top-0 bottom-0 left-0 w-full md:w-2/3 bg-gradient-to-r z-10
            ${isDark ? 'from-black/90 via-black/40' : 'from-slate-50/90 via-slate-50/40'} to-transparent`} 
          />
        </div>

        <button 
          onClick={() => navigate(-1)}
          className={`absolute top-24 left-6 z-50 p-3 rounded-full backdrop-blur-md transition border shadow-lg
          ${isDark ? 'bg-black/30 hover:bg-black/50 border-white/10 text-white' : 'bg-white/40 hover:bg-white/70 border-white/40 text-slate-900'}`}
        >
          <FiArrowLeft size={24} />
        </button>

        <div className="absolute bottom-12 left-0 w-full px-6 md:px-12 flex flex-col md:flex-row gap-8 items-end z-20">
          
          <img 
            src={`${imageBaseUrl}${movie.poster_path}`} 
            className={`hidden md:block w-52 rounded-xl shadow-2xl border-2 transform hover:scale-105 transition duration-500
            ${isDark ? 'border-white/10 shadow-black/50' : 'border-white/50 shadow-slate-400/50'}`}
          />

          <div className="flex-1 space-y-5">
            <h1 className={`text-4xl md:text-6xl font-black leading-tight tracking-tight drop-shadow-xl ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {movie.title}
            </h1>

            <div className={`flex flex-wrap items-center gap-4 text-sm md:text-base font-semibold ${isDark ? 'text-gray-300' : 'text-slate-700'}`}>
              <span className="flex items-center gap-1 text-yellow-500 drop-shadow-sm">
                <FiStar fill="currentColor" /> {movie.vote_average.toFixed(1)}
              </span>
              <span className="flex items-center gap-1">
                <FiCalendar /> {movie.release_date?.split("-")[0]}
              </span>
              <span className="flex items-center gap-1">
                <FiClock /> {movie.runtime} {t('movie.runtime_min')}
              </span>
              <div className="flex gap-2">
                {movie.genres.map((g: any) => (
                  <span key={g.id} className={`px-2 py-0.5 rounded text-xs border backdrop-blur-sm
                    ${isDark ? 'bg-white/5 border-white/20' : 'bg-black/5 border-black/10'}`}>
                    {g.name}
                  </span>
                ))}
              </div>
            </div>

            {/* PLATFORM LOGOLARI */}
            {providers.length > 0 && (
              <div className="flex items-center gap-3 animate-fade-in">
                <span className={`text-xs font-bold uppercase tracking-wide ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                  {t('movie.available_on')}:
                </span>
                <div className="flex gap-2">
                  {providers.map((provider: any) => (
                    <img 
                      key={provider.provider_id}
                      src={`https://image.tmdb.org/t/p/original${provider.logo_path}`}
                      alt={provider.provider_name}
                      title={provider.provider_name}
                      className="w-8 h-8 rounded-lg shadow-sm border border-white/10 hover:scale-110 transition cursor-pointer"
                      onClick={() => providerLink && window.open(providerLink, "_blank")}
                    />
                  ))}
                </div>
              </div>
            )}

            <p className={`max-w-3xl text-lg leading-relaxed line-clamp-4 md:line-clamp-none font-medium opacity-90 ${isDark ? 'text-gray-200' : 'text-slate-800'}`}>
              {movie.overview}
            </p>

            {/* AKSİYON BUTONLARI */}
            <div className="flex flex-wrap gap-4 pt-2 items-center">
              
              {trailer && (
                <a 
                  href={`https://www.youtube.com/watch?v=${trailer}`} 
                  target="_blank" 
                  rel="noreferrer"
                  className={`flex items-center gap-2 ${themeClasses.bg} ${themeClasses.bgHover} text-white px-8 py-3.5 rounded-xl font-bold transition shadow-xl hover:scale-105`}
                >
                  <FiPlay fill="currentColor" /> {t('movie.trailer')}
                </a>
              )}
              
              <button 
                onClick={() => toggleList('watchlist', setInWatchlist, inWatchlist)}
                className={`flex items-center gap-2 border px-6 py-3.5 rounded-xl font-semibold transition backdrop-blur-md shadow-md
                  ${inWatchlist 
                    ? "bg-green-600 border-green-600 text-white hover:bg-green-700" 
                    : isDark ? "bg-white/10 border-white/10 hover:bg-white/20 text-white" : "bg-white/60 border-slate-300 hover:bg-white text-slate-900"
                  }`}
              >
                {inWatchlist ? <FiCheck size={20} /> : <FiPlus size={20} />}
                {inWatchlist ? t('movie.added_list') : t('movie.add_list')}
              </button>

              <div className="flex gap-3">
                <button 
                  onClick={() => toggleList('watched', setIsWatched, isWatched)}
                  className={`p-3.5 rounded-full border transition shadow-md flex items-center justify-center
                    ${isWatched 
                      ? "bg-purple-600 border-purple-600 text-white hover:bg-purple-700" 
                      : isDark ? "bg-white/10 border-white/10 text-gray-300 hover:bg-white/20" : "bg-white/60 border-slate-300 text-slate-600 hover:bg-white"
                    }`}
                >
                  <FiCheckCircle size={24} />
                </button>

                <button 
                  onClick={() => toggleList('favorites', setIsFavorite, isFavorite)}
                  className={`p-3.5 rounded-full border transition shadow-md flex items-center justify-center
                    ${isFavorite 
                      ? "bg-red-600 border-red-600 text-white hover:bg-red-700" 
                      : isDark ? "bg-white/10 border-white/10 text-gray-300 hover:bg-white/20" : "bg-white/60 border-slate-300 text-slate-600 hover:bg-white"
                    }`}
                >
                  <FiHeart size={24} fill={isFavorite ? "currentColor" : "none"} />
                </button>

                {/*  LİSTEYE EKLE BUTONU */}
                <button 
                  onClick={() => setShowListModal(true)}
                  className={`p-3.5 rounded-full border transition shadow-md flex items-center justify-center
                  ${isDark ? "bg-white/10 border-white/10 text-gray-300 hover:bg-white/20" : "bg-white/60 border-slate-300 text-slate-600 hover:bg-white"}`}
                  title="Koleksiyona Ekle"
                >
                  <FiLayers size={24} />
                </button>
              </div>

            </div>
          </div>
        </div>
      </div>

      {/* OYUNCULAR SLIDER */}
      <div className="max-w-7xl mx-auto px-6 mt-16 space-y-6">
        <div className="flex items-center gap-3">
           <div className={`w-1.5 h-8 rounded-full ${themeClasses.bg}`}></div>
           <h2 className={`text-2xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-800'}`}>
             {t('movie.cast')}
           </h2>
        </div>
        
        <div className="relative group">
          <button 
            onClick={() => slideCast(-300)}
            className={`absolute left-0 top-0 bottom-0 z-40 p-2 hidden group-hover:flex items-center justify-center transition w-12 h-full opacity-0 group-hover:opacity-100 rounded-l-xl
            ${isDark ? 'bg-gradient-to-r from-black via-black/80 to-transparent text-white' : 'bg-gradient-to-r from-slate-50 via-slate-50/80 to-transparent text-slate-800'}`}
          >
            <FiChevronLeft className="text-4xl" />
          </button>

          <div 
            ref={castRef}
            className="flex gap-4 overflow-x-scroll pb-6 scrollbar-hide scroll-smooth px-1"
          >
            {cast.map((actor) => (
              <div 
                key={actor.id} 
                onClick={() => navigate(`/person/${actor.id}`)}
                className="min-w-[110px] md:min-w-[130px] flex flex-col gap-3 group/actor cursor-pointer"
              >
                <div className={`rounded-xl overflow-hidden shadow-lg transition transform group-hover/actor:scale-105 ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
                    <img 
                    src={actor.profile_path ? `${imageBaseUrl}${actor.profile_path}` : "https://via.placeholder.com/150x200?text=No+Image"} 
                    className="w-full h-36 md:h-44 object-cover"
                    loading="lazy"
                    />
                </div>
                <div className="text-center px-1">
                  <p className={`font-bold text-sm truncate ${isDark ? 'text-gray-200' : 'text-slate-800'}`}>{actor.name}</p>
                  <p className={`text-xs truncate ${isDark ? 'text-gray-500' : 'text-slate-500'}`}>{actor.character}</p>
                </div>
              </div>
            ))}
          </div>

          <button 
            onClick={() => slideCast(300)}
            className={`absolute right-0 top-0 bottom-0 z-40 p-2 hidden group-hover:flex items-center justify-center transition w-12 h-full opacity-0 group-hover:opacity-100 rounded-r-xl
            ${isDark ? 'bg-gradient-to-l from-black via-black/80 to-transparent text-white' : 'bg-gradient-to-l from-slate-50 via-slate-50/80 to-transparent text-slate-800'}`}
          >
            <FiChevronRight className="text-4xl" />
          </button>
        </div>
      </div>

      {/* 📝 YORUMLAR BÖLÜMÜ */}
      <div className="max-w-7xl mx-auto px-6">
        <Reviews 
          movieId={Number(id)} 
          movieTitle={movie.title} 
          mediaType="movie" 
          moviePoster={movie.poster_path} 
        />
      </div>

      {/* 👇 LİSTEYE EKLEME MODALI */}
      <AddToListModal 
        isOpen={showListModal} 
        onClose={() => setShowListModal(false)} 
        movieId={Number(id)} 
        mediaType="movie" 
      />

    </div>
  );
}