import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { imageBaseUrl, backendApi } from "../services/api";
import { FiCalendar, FiClock, FiFilm, FiTv, FiAlertCircle } from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { useTheme } from "../context/ThemeContext";

export default function Calendar() {
  const { themeClasses, baseClasses, isDark } = useTheme();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const [upcomingItems, setUpcomingItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const apiLang = i18n.language === 'en' ? 'en-US' : 'tr-TR';

  useEffect(() => {
    const fetchCalendarData = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;

      try {
        setLoading(true);
        
        const res = await backendApi.get("/calendar/ids");
        const watchlist = res.data;

        const promises = watchlist.map(async (item: any) => {
          try {
            // Önce Film mi Dizi mi anlamaya çalış
            let detailData;
            let type = 'tv';
            let releaseDate = null;
            let nextEpisode = null;

            try {
               const tvRes = await api.get(`/tv/${item.movie_id}`, { params: { language: apiLang } });
               detailData = tvRes.data;
               // Dizinin bir sonraki bölümü var mı?
               if (detailData.next_episode_to_air) {
                 nextEpisode = detailData.next_episode_to_air;
                 releaseDate = nextEpisode.air_date;
               }
            } catch (err) {
               // Dizi değilse Film olarak dene
               const movieRes = await api.get(`/movie/${item.movie_id}`, { params: { language: apiLang } });
               detailData = movieRes.data;
               type = 'movie';
               // Filmin vizyon tarihi gelecek mi?
               if (new Date(detailData.release_date) > new Date()) {
                 releaseDate = detailData.release_date;
               }
            }

            // Eğer gelecekte bir tarih varsa listeye ekle
            if (releaseDate && new Date(releaseDate) >= new Date()) {
              return {
                id: item.movie_id,
                title: type === 'movie' ? detailData.title : detailData.name,
                poster_path: detailData.poster_path,
                backdrop_path: detailData.backdrop_path,
                date: releaseDate,
                type: type,
                episode_info: nextEpisode 
              };
            }
            return null;

          } catch (e) {
            return null;
          }
        });

        const results = await Promise.all(promises);
        
        // Null olanları temizle ve tarihe göre (Yakından uzağa) sırala
        const sorted = results
          .filter(item => item !== null)
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

        setUpcomingItems(sorted);

      } catch (err) {
        console.error("Takvim hatası", err);
      } finally {
        setLoading(false);
      }
    };

    fetchCalendarData();
  }, [apiLang]);

  // Tarihi güzelleştir 
  const formatDate = (dateString: string) => {
    const options: any = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'tr-TR', options);
  };

  // Geri sayım 
  const getDaysLeft = (dateString: string) => {
    const diff = new Date(dateString).getTime() - new Date().getTime();
    const days = Math.ceil(diff / (1000 * 3600 * 24));
    return days === 0 ? t('calendar.today') : `${days} ${t('calendar.days_left')}`;
  };

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen relative overflow-hidden transition-colors duration-500`}>
      
      {/* Arka Plan Işığı */}
      <div className={`absolute top-0 left-1/2 -translate-x-1/2 w-[80%] h-[500px] rounded-full pointer-events-none z-0 blur-[100px] opacity-20 bg-gradient-to-b ${themeClasses.from} to-transparent`} />

      <div className="relative z-10 pt-32 pb-12 px-6 max-w-5xl mx-auto">
        
        <div className="flex items-center gap-4 mb-10">
            <div className={`p-4 rounded-2xl ${isDark ? 'bg-white/10' : 'bg-slate-200'} backdrop-blur-md`}>
                <FiCalendar className="text-3xl" />
            </div>
            <div>
                {/*  Çeviri: Başlık */}
                <h1 className="text-4xl font-black">{t('calendar.title')}</h1>
                {/*  Çeviri: Alt Başlık */}
                <p className={`text-lg ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                    {t('calendar.subtitle')}
                </p>
            </div>
        </div>

        {loading ? (
           <div className="text-center mt-20 text-xl animate-pulse opacity-60">{t('common.loading')}</div>
        ) : upcomingItems.length === 0 ? (
            <div className={`flex flex-col items-center justify-center p-12 border rounded-3xl text-center
                ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-white'}`}>
                <FiAlertCircle size={48} className="mb-4 opacity-50" />
                {/*  Çeviri: Boş Durum Başlığı */}
                <h3 className="text-xl font-bold">{t('calendar.empty_title')}</h3>
                {/*  Çeviri: Boş Durum Açıklaması */}
                <p className="opacity-60 mt-2 max-w-md">{t('calendar.empty_desc')}</p>
                <button onClick={() => navigate('/home')} className={`mt-6 px-6 py-3 rounded-xl font-bold text-white shadow-lg ${themeClasses.bg}`}>
                    {t('calendar.discover_btn')}
                </button>
            </div>
        ) : (
            <div className="space-y-6">
                {upcomingItems.map((item, index) => (
                    <div 
                        key={index}
                        onClick={() => navigate(`/${item.type}/${item.id}`)}
                        className={`group relative flex flex-col md:flex-row items-center gap-6 p-6 rounded-3xl border cursor-pointer transition-all duration-300 hover:scale-[1.01] hover:shadow-2xl
                        ${isDark 
                            ? 'bg-gray-900/60 border-white/10 hover:bg-gray-900' 
                            : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'}`}
                    >
                        {/* Görsel */}
                        <div className="relative w-full md:w-48 h-32 md:h-28 rounded-xl overflow-hidden shadow-lg flex-shrink-0">
                            <img 
                                src={item.backdrop_path ? `${imageBaseUrl}${item.backdrop_path}` : `${imageBaseUrl}${item.poster_path}`} 
                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                            />
                            <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition" />
                        </div>

                        {/* Bilgiler */}
                        <div className="flex-1 text-center md:text-left w-full">
                            <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
                                {/*  Çeviri: Tür Etiketi */}
                                <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border flex items-center gap-1
                                    ${item.type === 'movie' ? 'text-blue-500 border-blue-500/30' : 'text-purple-500 border-purple-500/30'}`}>
                                    {item.type === 'movie' ? <FiFilm /> : <FiTv />} {item.type === 'movie' ? t('calendar.type_movie') : t('calendar.type_tv')}
                                </span>
                                {item.episode_info && (
                                    <span className="text-xs font-bold bg-white/10 px-2 py-0.5 rounded text-gray-400">
                                        {/*  Çeviri: Sezon Bölüm  */}
                                        {t('calendar.season_episode', { season: item.episode_info.season_number, episode: item.episode_info.episode_number })}
                                    </span>
                                )}
                            </div>
                            
                            <h3 className={`text-2xl font-bold mb-1 group-hover:${themeClasses.text} transition`}>
                                {item.title}
                            </h3>
                            <p className="opacity-60 text-sm line-clamp-1">
                                {item.episode_info ? item.episode_info.name : t('calendar.release_date')}
                            </p>
                        </div>

                        {/* Tarih ve Sayaç */}
                        <div className={`flex flex-col items-center justify-center min-w-[140px] px-6 py-4 rounded-2xl border
                            ${isDark ? 'bg-black/40 border-white/5' : 'bg-slate-50 border-slate-200'}`}>
                            <span className={`text-sm font-bold ${themeClasses.text} mb-1`}>
                                {getDaysLeft(item.date)}
                            </span>
                            <div className="flex items-center gap-2 opacity-80 text-sm">
                                <FiClock />
                                <span>{new Date(item.date).toLocaleDateString()}</span>
                            </div>
                        </div>

                    </div>
                ))}
            </div>
        )}

      </div>
    </div>
  );
}