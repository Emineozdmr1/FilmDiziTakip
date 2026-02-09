import { useEffect, useState } from "react";
import { backendApi } from "../services/api";
import { useNavigate } from "react-router-dom";
import { FiMessageSquare, FiStar, FiArrowLeft, FiFilm, FiTv, FiTrash2, FiEdit2, FiFilter, FiCalendar } from "react-icons/fi";
import { useTheme } from "../context/ThemeContext";
import { imageBaseUrl } from "../services/api";

export default function MyReviews() {
  const { themeClasses, baseClasses, isDark } = useTheme();
  const navigate = useNavigate();
  
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'movie' | 'tv'>('all');

  // TMDB Resim Sunucusu
  const TMDB_URL = "https://image.tmdb.org/t/p/w500";

  useEffect(() => {
    const fetchReviews = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
          setLoading(false);
          return;
      }

      try {
        const res = await backendApi.get("/reviews/user/me");
        setReviews(res.data);
      } catch (err) { console.error(err); } 
      finally { setLoading(false); }
    };
    fetchReviews();
  }, []);

  //  RESİM DÜZELTME FONKSİYONU 
  const getPoster = (path: string) => {
      
      if (!path || path === '0' || path === 'null') {
          return "https://via.placeholder.com/300x450?text=No+Poster"; 
      }
    
      if (path.startsWith("http")) return path; 
      
      return `${TMDB_URL}${path}`; 
  };

  const filteredReviews = reviews.filter(r => {
      if (filter === 'all') return true;
      return r.media_type === filter;
  });

  const averageRating = reviews.length > 0 
    ? (reviews.reduce((acc, curr) => acc + curr.rating, 0) / reviews.length).toFixed(1) 
    : 0;

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen relative overflow-hidden transition-colors duration-500`}>
      
      {/* Arka Plan */}
      <div className={`absolute top-0 left-0 w-full h-[500px] pointer-events-none z-0 transition-opacity duration-700
          ${isDark ? 'opacity-20' : 'opacity-10'} 
          bg-gradient-to-b ${themeClasses.from} via-transparent to-transparent`} 
      />

      <div className="relative z-10 pt-32 px-6 pb-12 max-w-5xl mx-auto">
        
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
                <button 
                    onClick={() => navigate("/profile")} 
                    className={`mb-4 flex items-center gap-2 px-4 py-2 rounded-xl transition opacity-60 hover:opacity-100
                    ${isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-slate-100 hover:bg-slate-200'}`}
                >
                    <FiArrowLeft /> Profile Dön
                </button>
                <h1 className="text-4xl font-black flex items-center gap-3 tracking-tight">
                    <FiMessageSquare className={themeClasses.text} /> 
                    Sinema Günlüğüm
                </h1>
                <p className="opacity-60 mt-2 text-sm">
                    İzlediklerin hakkında düşündüklerin ve verdiğin puanlar.
                </p>
            </div>

            {/* İstatistik */}
            {!loading && reviews.length > 0 && (
                <div className={`flex items-center gap-6 p-4 rounded-2xl border backdrop-blur-md
                    ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <div className="text-center px-2">
                        <div className="text-2xl font-bold">{reviews.length}</div>
                        <div className="text-[10px] opacity-50 uppercase font-bold">Yorum</div>
                    </div>
                    <div className="w-px h-8 bg-current opacity-10"></div>
                    <div className="text-center px-2">
                        <div className="text-2xl font-bold flex items-center gap-1 text-yellow-500">
                            <FiStar fill="currentColor" /> {averageRating}
                        </div>
                        <div className="text-[10px] opacity-50 uppercase font-bold">Ort. Puan</div>
                    </div>
                </div>
            )}
        </div>

        {/* FİLTRE */}
        <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2 scrollbar-hide">
            {[
                { key: 'all', label: 'Tümü', icon: <FiFilter /> },
                { key: 'movie', label: 'Filmler', icon: <FiFilm /> },
                { key: 'tv', label: 'Diziler', icon: <FiTv /> }
            ].map((tab) => (
                <button
                    key={tab.key}
                    onClick={() => setFilter(tab.key as any)}
                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all whitespace-nowrap
                    ${filter === tab.key 
                        ? `${themeClasses.bg} text-white shadow-lg shadow-indigo-500/20` 
                        : `${isDark ? 'bg-white/5 hover:bg-white/10 text-gray-400' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'}`}`}
                >
                    {tab.icon} {tab.label}
                </button>
            ))}
        </div>

        {/* LİSTE */}
        {loading ? (
            <div className="flex flex-col items-center justify-center py-20 opacity-50 animate-pulse">
                <div className="w-12 h-12 bg-gray-500/20 rounded-full mb-4"></div>
                <p>Yorumlar yükleniyor...</p>
            </div>
        ) : filteredReviews.length === 0 ? (
            <div className={`flex flex-col items-center justify-center py-24 border-2 border-dashed rounded-[2rem] opacity-60 text-center
                ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-300 bg-slate-50'}`}>
                <FiMessageSquare className="text-5xl mb-4 opacity-50" />
                <h3 className="text-xl font-bold">Bu kategoride yorum yok</h3>
                <p className="text-sm opacity-60 mt-1">İzlediğin bir yapıma gidip ilk yorumunu yazmaya ne dersin?</p>
            </div>
        ) : (
            <div className="grid grid-cols-1 gap-6">
                {filteredReviews.map((review) => (
                    <div 
                        key={review.id} 
                        className={`group relative flex flex-col md:flex-row gap-6 p-5 rounded-[2rem] border transition-all duration-300 hover:shadow-xl hover:-translate-y-1
                        ${isDark ? 'bg-gray-900/60 border-white/10 hover:border-white/20' : 'bg-white border-slate-100 hover:border-slate-200 shadow-sm'}`}
                    >
                        
                        {/* 🎬 POSTER ALANI  */}
                        <div 
                            onClick={() => navigate(`/${review.media_type || 'movie'}/${review.movie_id}`)}
                            className="relative w-full md:w-32 md:h-48 h-64 flex-shrink-0 rounded-2xl overflow-hidden cursor-pointer shadow-lg group-hover:shadow-2xl transition-all"
                        >
                            {/* Resim Fonksiyonu Burada Kullanıldı */}
                            <img 
                                src={getPoster(review.movie_poster)} 
                                className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700" 
                                onError={(e: any) => { e.target.src = "https://via.placeholder.com/300x450?text=No+Image" }}
                            />
                            {/* Tür Etiketi */}
                            <div className="absolute top-2 left-2 px-2 py-1 bg-black/60 backdrop-blur-md rounded-lg text-white text-[10px] font-bold flex items-center gap-1">
                                {review.media_type === 'tv' ? <><FiTv /> DİZİ</> : <><FiFilm /> FİLM</>}
                            </div>
                        </div>

                        {/* İÇERİK ALANI */}
                        <div className="flex-1 flex flex-col">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h3 
                                        onClick={() => navigate(`/${review.media_type || 'movie'}/${review.movie_id}`)}
                                        className="text-xl font-bold cursor-pointer hover:underline decoration-2 decoration-indigo-500 underline-offset-4 line-clamp-1"
                                    >
                                        {review.movie_title || "Başlık Yok"}
                                    </h3>
                                    <div className="flex items-center gap-3 mt-1 text-xs opacity-50 font-medium">
                                        <span className="flex items-center gap-1"><FiCalendar /> {new Date(review.created_at).toLocaleDateString()}</span>
                                        {review.is_spoiler && <span className="text-red-500 font-bold border border-red-500/30 px-1.5 rounded">SPOILER</span>}
                                    </div>
                                </div>
                                
                                {/* Puan */}
                                <div className={`flex flex-col items-center justify-center w-12 h-12 rounded-xl font-black text-lg border
                                    ${review.rating >= 7 
                                        ? 'bg-green-500/10 text-green-500 border-green-500/20' 
                                        : review.rating >= 5 
                                            ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' 
                                            : 'bg-red-500/10 text-red-500 border-red-500/20'
                                    }`}>
                                    {review.rating}
                                </div>
                            </div>

                            <div className={`mt-4 mb-4 text-sm leading-relaxed p-4 rounded-xl border flex-1
                                ${isDark ? 'bg-black/20 border-white/5 text-gray-300' : 'bg-slate-50 border-slate-100 text-slate-600'}`}>
                                <p className="italic">"{review.comment}"</p>
                            </div>

                            {/* Görsel Butonlar */}
                            <div className="flex items-center justify-end gap-3 mt-auto opacity-0 group-hover:opacity-100 transition-opacity">
                                <button className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold rounded-lg border border-transparent hover:bg-blue-500/10 hover:text-blue-500 transition">
                                    <FiEdit2 /> Düzenle
                                </button>
                                <button className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold rounded-lg border border-transparent hover:bg-red-500/10 hover:text-red-500 transition">
                                    <FiTrash2 /> Sil
                                </button>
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