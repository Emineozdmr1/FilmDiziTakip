import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api, { imageBaseUrl } from "../services/api";
import { FiCalendar, FiMapPin, FiStar, FiArrowLeft } from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { useTheme } from "../context/ThemeContext";

export default function PersonDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { themeClasses, baseClasses, isDark } = useTheme();
  const { i18n } = useTranslation();
  
  const [person, setPerson] = useState<any>(null);
  const [credits, setCredits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const apiLang = i18n.language === 'en' ? 'en-US' : 'tr-TR';

  useEffect(() => {
    const fetchPersonData = async () => {
      setLoading(true);
      try {
        // 1. Kişi Detaylarını Çek (TMDB)
        const personRes = await api.get(`/person/${id}`, {
            params: { language: apiLang }
        });
        
        // 2. Oynadığı Filmleri Çek (Combined Credits: Hem Film Hem Dizi)
        const creditsRes = await api.get(`/person/${id}/combined_credits`, {
            params: { language: apiLang }
        });

        setPerson(personRes.data);

        // Filmleri tarihe göre sırala (Yeniden eskiye)
        const sortedCredits = creditsRes.data.cast
            .filter((c: any) => c.poster_path && (c.release_date || c.first_air_date))
            .sort((a: any, b: any) => {
                const dateA = new Date(a.release_date || a.first_air_date).getTime();
                const dateB = new Date(b.release_date || b.first_air_date).getTime();
                return dateB - dateA;
            });

        setCredits(sortedCredits);

      } catch (error) {
        console.error("Kişi bilgisi alınamadı", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPersonData();
    window.scrollTo(0, 0); 
  }, [id, apiLang]);

  if (loading) return <div className="text-center mt-20 animate-pulse">Yükleniyor...</div>;
  if (!person) return <div className="text-center mt-20">Kişi bulunamadı.</div>;

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen relative transition-colors duration-500`}>
      
      {/* Geri Dön Butonu */}
      <button 
        onClick={() => navigate(-1)}
        className="fixed top-24 left-6 z-50 p-3 rounded-full bg-black/30 backdrop-blur-md text-white hover:bg-black/50 transition"
      >
        <FiArrowLeft size={24} />
      </button>

      {/* Üst Kısım: Fotoğraf ve Biyo */}
      <div className="relative pt-32 pb-12 px-6 max-w-6xl mx-auto flex flex-col md:flex-row gap-10">
        
        {/* Profil Resmi */}
        <div className="flex-shrink-0 mx-auto md:mx-0">
            <div className={`w-64 h-96 rounded-2xl overflow-hidden shadow-2xl border-4 ${themeClasses.border}`}>
                <img 
                    src={person.profile_path ? `${imageBaseUrl}${person.profile_path}` : "https://via.placeholder.com/300x450?text=No+Image"} 
                    alt={person.name} 
                    className="w-full h-full object-cover"
                />
            </div>
        </div>

        {/* Bilgiler */}
        <div className="flex-1 text-center md:text-left">
            <h1 className="text-4xl md:text-5xl font-black mb-4">{person.name}</h1>
            
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-6 text-sm opacity-80 mb-6">
                {person.birthday && (
                    <div className="flex items-center gap-2">
                        <FiCalendar className={themeClasses.text} />
                        <span>{new Date(person.birthday).toLocaleDateString()}</span>
                    </div>
                )}
                {person.place_of_birth && (
                    <div className="flex items-center gap-2">
                        <FiMapPin className={themeClasses.text} />
                        <span>{person.place_of_birth}</span>
                    </div>
                )}
                <div className="flex items-center gap-2">
                    <FiStar className={themeClasses.text} />
                    <span>Popülerlik: {person.popularity.toFixed(0)}</span>
                </div>
            </div>

            <h3 className="text-xl font-bold mb-2 border-b inline-block pb-1 border-gray-700">Biyografi</h3>
            <p className={`leading-relaxed text-sm md:text-base ${isDark ? 'text-gray-300' : 'text-slate-600'}`}>
                {person.biography || "Biyografi bilgisi bulunmuyor."}
            </p>
        </div>
      </div>

      {/* Filmografi (Grid) */}
      <div className="px-6 pb-20 max-w-7xl mx-auto">
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
            <span className={`w-2 h-8 rounded-full ${themeClasses.bg}`}></span>
            Filmografi ({credits.length})
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
            {credits.map((item) => (
                <div 
                    key={item.id} 
                    onClick={() => navigate(`/${item.media_type}/${item.id}`)}
                    className="group cursor-pointer"
                >
                    <div className="relative rounded-xl overflow-hidden shadow-lg mb-3 aspect-[2/3]">
                        <img 
                            src={item.poster_path ? `${imageBaseUrl}${item.poster_path}` : "https://via.placeholder.com/200x300"} 
                            alt={item.title || item.name}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                        <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-md text-white text-xs font-bold px-2 py-1 rounded">
                            {item.vote_average?.toFixed(1)}
                        </div>
                    </div>
                    <h4 className={`font-bold text-sm truncate group-hover:${themeClasses.text} transition`}>
                        {item.title || item.name}
                    </h4>
                    <p className="text-xs opacity-60">
                        {item.character ? `rol: ${item.character}` : 'Kadroda'}
                    </p>
                </div>
            ))}
        </div>
      </div>

    </div>
  );
}