import { useEffect, useState } from "react";
import api, { backendApi } from "../services/api";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import { FiClock, FiActivity, FiPieChart, FiTrendingUp, FiCalendar } from "react-icons/fi";
import { useTheme } from "../context/ThemeContext";
import { useTranslation } from "react-i18next";

export default function Stats() {
  const { baseClasses, themeClasses, isDark } = useTheme();
  const { t, i18n } = useTranslation();
  
  const [loading, setLoading] = useState(true);
  const [totalRuntime, setTotalRuntime] = useState(0); 
  const [genreData, setGenreData] = useState<any[]>([]);
  const [yearData, setYearData] = useState<any[]>([]); 
  const [totalMovies, setTotalMovies] = useState(0);

  // Grafik Renk Paleti 
  const COLORS = ['#6366F1', '#EC4899', '#F59E0B', '#10B981', '#8B5CF6', '#3B82F6'];

  const apiLang = i18n.language === 'en' ? 'en-US' : 'tr-TR';

  useEffect(() => {
    const calculateStats = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;

      try {
        setLoading(true);
        // 1. Veritabanından İzlenenleri Çek (Backend API ile)
        const res = await backendApi.get("/watched");
        
        const watchedList = res.data;
        setTotalMovies(watchedList.length);

        // 2. Detaylı Analiz (Performans için son 50 yapımı analiz ediyoruz)
        const limitedList = watchedList.slice(0, 50);
        
        let minutes = 0;
        const genreCounts: { [key: string]: number } = {};
        const yearCounts: { [key: string]: number } = {};

        await Promise.all(
          limitedList.map(async (item: any) => {
            try {
              // Film ise /movie, Dizi ise /tv endpoint'ine git (TMDB API)
              const endpoint = item.media_type === 'tv' ? `/tv/${item.movie_id}` : `/movie/${item.movie_id}`;
              
              const detailRes = await api.get(endpoint, { params: { language: apiLang } });
              const data = detailRes.data;

              // ⏱ Süre Hesaplama
              if (item.media_type === 'movie' && data.runtime) {
                  minutes += data.runtime; // Film süresi
              } else if (item.media_type === 'tv' && data.episode_run_time?.length > 0) {
                  // Dizi süresi (Bölüm süresi * Bölüm sayısı)
                  minutes += (data.episode_run_time[0] * (data.number_of_episodes || 1));
              }

              //  Tür Analizi
              data.genres.forEach((g: any) => {
                genreCounts[g.name] = (genreCounts[g.name] || 0) + 1;
              });

              //  Yıl Analizi 
              const date = data.release_date || data.first_air_date;
              if (date) {
                  const year = date.split("-")[0];
                  yearCounts[year] = (yearCounts[year] || 0) + 1;
              }

            } catch (err) { console.error("Detay çekilemedi:", item.movie_id); }
          })
        );

        setTotalRuntime(minutes);

        // Grafik 1: Türler (Pasta)
        const gData = Object.keys(genreCounts).map(key => ({
          name: key,
          value: genreCounts[key]
        })).sort((a, b) => b.value - a.value).slice(0, 6); // İlk 6 tür
        setGenreData(gData);

        // Grafik 2: Yıllar (Çubuk) - (Son 7 aktif yılı alalım ve sıralayalım)
        const yData = Object.keys(yearCounts).map(key => ({
            name: key,
            count: yearCounts[key]
        })).sort((a, b) => parseInt(a.name) - parseInt(b.name)).slice(-7); 
        setYearData(yData);

      } catch (err) {
        console.error("İstatistik hatası:", err);
      } finally {
        setLoading(false);
      }
    };

    calculateStats();
  }, [apiLang]);

  // Dakikayı Saat/Dakika formatına çeviren yardımcı
  const formatTime = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    // Basit bir formatlama, dil desteği eklenebilir ama "s" ve "dk" evrensel anlaşılır
    return `${h}s ${m}dk`; 
  };

  if (loading) return <div className={`min-h-screen flex items-center justify-center ${baseClasses.text} animate-pulse`}>{t('common.loading')}...</div>;

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen relative overflow-hidden transition-colors duration-500`}>
      
      {/* Arka Plan Dekoru */}
      <div className={`absolute top-0 left-0 w-full h-[600px] pointer-events-none z-0 opacity-30 bg-gradient-to-br ${themeClasses.from} via-transparent to-transparent`} />

      <div className="relative z-10 pt-32 pb-16 px-6 max-w-7xl mx-auto">
        
        {/* BAŞLIK ALANI */}
        <div className="mb-12">
            <h1 className="text-4xl md:text-5xl font-black mb-3 flex items-center gap-4">
            <div className={`p-3 rounded-2xl bg-gradient-to-r ${themeClasses.from} ${themeClasses.to} text-white shadow-lg`}>
                <FiActivity size={32} />
            </div>
            {t('stats.title')}
            </h1>
            <p className={`text-lg max-w-2xl ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
            {t('stats.desc')}
            </p>
        </div>

        {/*  1. BÖLÜM: ÖZET KARTLARI */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <StatCard 
            icon={<FiClock size={28} />} 
            title={t('stats.total_time')} 
            value={formatTime(totalRuntime)} 
            color="bg-indigo-500" 
            isDark={isDark} 
          />
          <StatCard 
            icon={<FiTrendingUp size={28} />} 
            title={t('stats.total_count')} 
            value={totalMovies} 
            color="bg-pink-500" 
            isDark={isDark} 
          />
          <StatCard 
            icon={<FiPieChart size={28} />} 
            title={t('stats.fav_genre')} 
            value={genreData.length > 0 ? genreData[0].name : "-"} 
            color="bg-orange-500" 
            isDark={isDark} 
          />
        </div>

        {/* 2. BÖLÜM: GRAFİKLER */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          
          {/* GRAFİK 1: TÜRLER (PASTA) */}
          <div className={`p-8 rounded-3xl border flex flex-col items-center h-[450px] relative overflow-hidden
            ${isDark ? 'bg-gray-900/60 border-white/10' : 'bg-white border-slate-200 shadow-xl'}`}>
            <h3 className="text-xl font-bold mb-2 w-full flex items-center gap-2">
                <span className="w-1.5 h-6 bg-indigo-500 rounded-full"></span> 
                {t('stats.top_genres')}
            </h3>
            
            <div className="w-full h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={genreData}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={120}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {genreData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', backgroundColor: isDark ? '#111827' : '#fff', border: isDark ? '1px solid #374151' : '1px solid #e5e7eb', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                    itemStyle={{ color: isDark ? '#fff' : '#000', fontWeight: 'bold' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            
            {/* Ortadaki Yazı */}
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none mt-4">
                <p className="text-xs opacity-50 uppercase tracking-widest font-bold">{t('stats.top') || "TOP"}</p>
                <p className="text-2xl font-black">{genreData.length > 0 ? genreData[0].name : ""}</p>
            </div>
          </div>

          {/* GRAFİK 2: YILLAR (ÇUBUK) */}
          <div className={`p-8 rounded-3xl border flex flex-col items-center h-[450px]
            ${isDark ? 'bg-gray-900/60 border-white/10' : 'bg-white border-slate-200 shadow-xl'}`}>
            <h3 className="text-xl font-bold mb-6 w-full flex items-center gap-2">
                <span className="w-1.5 h-6 bg-pink-500 rounded-full"></span> 
                {t('stats.years_dist') || "Yıllara Göre Dağılım"}
            </h3>
            
            <div className="w-full h-full pb-6">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={yearData}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.1} vertical={false} />
                        <XAxis 
                            dataKey="name" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{fill: isDark ? '#9CA3AF' : '#4B5563', fontSize: 12}} 
                            dy={10} 
                        />
                        <YAxis 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{fill: isDark ? '#9CA3AF' : '#4B5563', fontSize: 12}} 
                        />
                        <Tooltip 
                            cursor={{fill: isDark ? '#ffffff10' : '#00000005'}}
                            contentStyle={{ borderRadius: '12px', backgroundColor: isDark ? '#111827' : '#fff', border: isDark ? '1px solid #374151' : '1px solid #e5e7eb' }}
                        />
                        {/* Çubukların Rengi */}
                        <Bar dataKey="count" fill="#EC4899" radius={[10, 10, 0, 0]} barSize={40}>
                            {
                                yearData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))
                            }
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
          </div>

        </div>

        {/* 3. BÖLÜM: SİNEFİL SEVİYESİ (GAMIFICATION) */}
        <div className={`p-8 md:p-12 rounded-[2.5rem] border relative overflow-hidden
          ${isDark ? 'bg-gradient-to-r from-gray-900 via-gray-900 to-black border-white/10' : 'bg-gradient-to-r from-white via-slate-50 to-white border-slate-200 shadow-2xl'}`}>
          
          <div className={`absolute top-0 right-0 w-96 h-96 ${themeClasses.bg} opacity-10 blur-[100px] rounded-full pointer-events-none`}></div>

          <div className="relative z-10">
            <h3 className="text-3xl font-black mb-2">🎬 {t('stats.level')}</h3>
            <p className={`mb-8 max-w-lg ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                {totalMovies >= 50 ? t('stats.guru_msg') : t('stats.keep_watching')}
            </p>
            
            <div className="mb-6">
                <div className="flex justify-between mb-3 font-bold text-sm tracking-wider uppercase opacity-70">
                  <span>{t('stats.beginner')}</span>
                  <span>{t('stats.master')} ({totalMovies}/50)</span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-6 overflow-hidden border border-white/10">
                  <div className={`h-full ${themeClasses.bg} transition-all duration-1000 ease-out relative`} style={{ width: `${Math.min((totalMovies / 50) * 100, 100)}%` }}>
                      <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
                  </div>
                </div>
            </div>

            <div className={`inline-flex items-center gap-3 px-6 py-3 rounded-2xl border backdrop-blur-md
                ${isDark ? 'bg-white/5 border-white/10' : 'bg-white/60 border-slate-200'}`}>
               <span className="text-2xl">🍿</span>
               <p className="italic text-sm font-medium">
                 {/* Çeviride {{genre}} parametresini kullanıyoruz */}
                 {t('stats.genre_quote', { 
                    genre: genreData.length > 0 ? genreData[0].name : "..." 
                 })}
               </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

// Alt Bileşen: İstatistik Kartı
function StatCard({ icon, title, value, color, isDark }: any) {
    return (
        <div className={`p-6 rounded-2xl border flex items-center gap-5 shadow-lg transition-transform hover:-translate-y-1 duration-300
          ${isDark ? 'bg-gray-900/60 border-white/10' : 'bg-white border-slate-200'}`}>
          <div className={`p-4 rounded-2xl ${color} text-white shadow-lg shadow-${color}/30`}>
            {icon}
          </div>
          <div>
            <p className="text-xs opacity-60 uppercase tracking-wider font-bold mb-1">{title}</p>
            <h3 className="text-3xl font-black">{value}</h3>
          </div>
        </div>
    )
}