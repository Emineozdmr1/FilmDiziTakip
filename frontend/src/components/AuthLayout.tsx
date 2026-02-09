import { useState, useEffect } from "react";
import api from "../services/api";

const FALLBACK_POSTERS = [
  "https://image.tmdb.org/t/p/original/q6y0Go1KrJlZaChPpJRphyvey09.jpg",
  "https://image.tmdb.org/t/p/original/t6HIqrRAclMCA60NsSmeqe9RmNV.jpg",
  "https://image.tmdb.org/t/p/original/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg",
  "https://image.tmdb.org/t/p/original/rAiYTfKGqDCRIIqo664sY9XZIvQ.jpg",
  "https://image.tmdb.org/t/p/original/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg",
  "https://image.tmdb.org/t/p/original/1E5baAaEse26fej7uHjgFoIPjQv.jpg",
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const [row1, setRow1] = useState<string[]>(FALLBACK_POSTERS);
  const [row2, setRow2] = useState<string[]>(FALLBACK_POSTERS);

  //  Filmleri Çek
  useEffect(() => {
    const fetchMovies = async () => {
      try {
        const res = await api.get("/trending/movie/week");
        
        if (res.data.results?.length > 0) {
          const posters = res.data.results
            .filter((m: any) => m.poster_path)
            .map((m: any) => `https://image.tmdb.org/t/p/w780${m.poster_path}`);

          const shuffled = posters.sort(() => 0.5 - Math.random());
          const half = Math.ceil(shuffled.length / 2);
          
          // Sonsuz döngü hissi için listeyi kopyalayarak uzatıyoruz
          setRow1([...shuffled.slice(0, half), ...shuffled.slice(0, half)]); 
          setRow2([...shuffled.slice(half), ...shuffled.slice(half)]); 
        }
      } catch (err) { console.error("Poster hatası"); }
    };
    fetchMovies();
  }, []);

  return (
    <div className="relative w-full min-h-screen overflow-hidden bg-[#020202] flex items-center justify-center font-sans">
      
      {/*  DİNAMİK ARKA PLAN (Sadece burada var) */}
      <div className="absolute inset-0 z-0 flex flex-col justify-center gap-8 select-none pointer-events-none overflow-hidden">
        {/* Satır 1 (Sola Kayar) */}
        <div className="flex gap-8 animate-marquee-left w-max opacity-40">
          {row1.map((src, i) => (
            <div key={`r1-${i}`} className="relative flex-shrink-0">
                <img src={src} className="w-64 h-96 object-cover rounded-2xl shadow-2xl grayscale hover:grayscale-0 transition duration-500" />
            </div>
          ))}
        </div>
        {/* Satır 2 (Sağa Kayar) */}
        <div className="flex gap-8 animate-marquee-right w-max opacity-40">
          {row2.map((src, i) => (
            <div key={`r2-${i}`} className="relative flex-shrink-0">
                <img src={src} className="w-64 h-96 object-cover rounded-2xl shadow-2xl grayscale hover:grayscale-0 transition duration-500" />
            </div>
          ))}
        </div>
      </div>

      {/*  KARANLIK PERDE & GRADIENT */}
      <div className="absolute inset-0 bg-black/60 z-0" />
      <div className="absolute inset-0 bg-radial-gradient z-0 pointer-events-none" />

      {/*  İÇERİK (Login veya Register Formu Buraya Gelecek) */}
      <div className="relative z-10 w-full max-w-[480px] p-4 animate-fade-in-up">
        {children}
      </div>

      {/*  CSS Styles */}
      <style>{`
        @keyframes marquee-left { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
        @keyframes marquee-right { 0% { transform: translateX(-50%); } 100% { transform: translateX(0); } }
        .animate-marquee-left { animation: marquee-left 80s linear infinite; }
        .animate-marquee-right { animation: marquee-right 80s linear infinite; }
        
        .animate-fade-in-up { animation: fadeInUp 0.8s cubic-bezier(0.16, 1, 0.3, 1); }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }

        .animate-shake { animation: shake 0.5s cubic-bezier(.36,.07,.19,.97) both; }
        @keyframes shake { 10%, 90% { transform: translate3d(-1px, 0, 0); } 20%, 80% { transform: translate3d(2px, 0, 0); } 30%, 50%, 70% { transform: translate3d(-4px, 0, 0); } 40%, 60% { transform: translate3d(4px, 0, 0); } }

        .bg-radial-gradient { background: radial-gradient(circle, rgba(0,0,0,0) 0%, #000000 100%); }
      `}</style>
    </div>
  );
}