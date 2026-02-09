import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api, { imageBaseUrl } from "../services/api"; 
import { FiPlay, FiUsers, FiTrendingUp, FiAward, FiCheck, FiArrowRight, FiSmartphone, FiMonitor } from "react-icons/fi";
import { useTheme } from "../context/ThemeContext";

// Yedek Posterler
const FALLBACK_POSTERS = [
    "https://image.tmdb.org/t/p/w500/q6y0Go1KrJlZaChPpJRphyvey09.jpg",
    "https://image.tmdb.org/t/p/w500/1E5baAaEse26fej7uHjgFoIPjQv.jpg",
    "https://image.tmdb.org/t/p/w500/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg",
    "https://image.tmdb.org/t/p/w500/rAiYTfKGqDCRIIqo664sY9XZIvQ.jpg",
    "https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg",
    "https://image.tmdb.org/t/p/w500/t6HIqrRAclMCA60NsSmeqe9RmNV.jpg",
];

// 🔢 SAYAÇ BİLEŞENİ
const AnimatedCounter = ({ end, duration = 2000, suffix = "" }: { end: number, duration?: number, suffix?: string }) => {
    const [count, setCount] = useState(0);
    const countRef = useRef<HTMLSpanElement>(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting) {
                setIsVisible(true);
                observer.disconnect();
            }
        });
        if (countRef.current) observer.observe(countRef.current);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (!isVisible) return;
        let start = 0;
        const increment = end / (duration / 16); 
        const timer = setInterval(() => {
            start += increment;
            if (start >= end) {
                setCount(end);
                clearInterval(timer);
            } else {
                setCount(start);
            }
        }, 16);
        return () => clearInterval(timer);
    }, [isVisible, end, duration]);

    const displayValue = end % 1 !== 0 ? count.toFixed(1) : Math.floor(count).toLocaleString();
    return <span ref={countRef}>{displayValue}{suffix}</span>;
};

export default function Landing() {
  const navigate = useNavigate();
  const { isDark } = useTheme();
  
  const [scrolled, setScrolled] = useState(false);
  const [posters, setPosters] = useState<{ col1: string[], col2: string[], col3: string[], col4: string[] }>({ col1: [], col2: [], col3: [], col4: [] });
  const revealRefs = useRef<(HTMLDivElement | null)[]>([]);

  // 🎬 API Çekme İşlemi
  useEffect(() => {
    const fetchPosters = async () => {
        try {
            const res = await api.get("/trending/movie/week");
            
            const results = res.data.results;
            const paths = results.map((m: any) => m.poster_path ? `${imageBaseUrl}${m.poster_path}` : null).filter(Boolean);
            const combinedPaths = [...paths, ...FALLBACK_POSTERS, ...paths]; 
            const chunkSize = Math.ceil(combinedPaths.length / 4);
            
            setPosters({
                col1: combinedPaths.slice(0, chunkSize),
                col2: combinedPaths.slice(chunkSize, chunkSize * 2),
                col3: combinedPaths.slice(chunkSize * 2, chunkSize * 3),
                col4: combinedPaths.slice(chunkSize * 3)
            });
        } catch (err) {
            console.error("Poster hatası:", err);
            setPosters({ col1: FALLBACK_POSTERS, col2: FALLBACK_POSTERS, col3: FALLBACK_POSTERS, col4: FALLBACK_POSTERS });
        }
    };
    fetchPosters();
  }, []);
  
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) entry.target.classList.add('active-reveal');
        });
    }, { threshold: 0.1 });

    revealRefs.current.forEach((el) => el && observer.observe(el));
    return () => {
        window.removeEventListener("scroll", handleScroll);
        observer.disconnect();
    };
  }, [posters]); 

  const addToRefs = (el: HTMLDivElement | null) => {
    if (el && !revealRefs.current.includes(el)) revealRefs.current.push(el);
  };

  return (
    <div className={`min-h-screen font-sans selection:bg-red-500 selection:text-white overflow-x-hidden relative
      ${isDark ? 'bg-[#050505] text-white' : 'bg-white text-slate-900'}`}>
      
      {/* 🌫️ NOISE TEXTURE (Profesyonel Dokunuş) */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.04] z-[1] mix-blend-overlay" 
           style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }}>
      </div>

      {/* 💎 NAVBAR */}
      <nav className={`fixed top-0 left-0 w-full z-50 transition-all duration-700 border-b
        ${scrolled 
            ? (isDark ? 'bg-black/70 border-white/5 backdrop-blur-xl py-3 shadow-2xl' : 'bg-white/80 border-slate-200 backdrop-blur-xl py-3 shadow-lg') 
            : 'bg-transparent border-transparent py-6'
        }`}>
        <div className="max-w-7xl mx-auto px-6 flex justify-between items-center">
            <div className="flex items-center gap-3 cursor-pointer group" onClick={() => window.scrollTo({top:0, behavior:'smooth'})}>
                <div className="w-10 h-10 bg-gradient-to-br from-red-600 to-red-800 rounded-xl flex items-center justify-center text-white shadow-lg shadow-red-600/20 group-hover:rotate-6 transition-transform duration-300">
                    <FiPlay fill="currentColor" className="ml-0.5 text-xl" />
                </div>
                <span className={`font-black text-xl tracking-tighter ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    FilmTakip
                </span>
            </div>
            <div className="flex items-center gap-4">
                <button onClick={() => navigate('/login')} className={`hidden sm:block text-sm font-bold hover:opacity-70 transition ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    Giriş Yap
                </button>
                <button onClick={() => navigate('/register')} className="bg-white text-black px-6 py-2.5 rounded-full text-xs md:text-sm font-bold transition hover:bg-gray-100 shadow-xl hover:shadow-white/20 transform hover:-translate-y-0.5 border border-transparent">
                    Kayıt Ol
                </button>
            </div>
        </div>
      </nav>

      {/* 🎬 HERO SECTION (SİNEMATİK POSTER DUVARI) */}
      <header className="relative w-full min-h-screen flex items-center justify-center px-4 pt-20 overflow-hidden">
        
        {/* Hareketli Arka Plan */}
        {/* OPACITY %65 YAPILDI - RESİMLER ÇOK DAHA NET */}
        <div className="absolute inset-0 z-0 flex justify-between gap-4 md:gap-8 items-start opacity-65 -rotate-2 scale-110 pointer-events-none select-none w-full">
            <div className="flex flex-col gap-6 animate-scroll-up w-full">
                {[...posters.col1, ...posters.col1].map((src, i) => (
                    <img key={i} src={src} className="w-full rounded-xl shadow-2xl transition duration-700 object-cover aspect-[2/3]" />
                ))}
            </div>
            <div className="flex flex-col gap-6 animate-scroll-down mt-[-150px] w-full">
                {[...posters.col2, ...posters.col2].map((src, i) => (
                    <img key={i} src={src} className="w-full rounded-xl shadow-2xl transition duration-700 object-cover aspect-[2/3]" />
                ))}
            </div>
            <div className="flex flex-col gap-6 animate-scroll-up w-full">
                {[...posters.col3, ...posters.col3].map((src, i) => (
                    <img key={i} src={src} className="w-full rounded-xl shadow-2xl transition duration-700 object-cover aspect-[2/3]" />
                ))}
            </div>
             <div className="hidden lg:flex flex-col gap-6 animate-scroll-down mt-[-100px] w-full">
                {[...posters.col4, ...posters.col4].map((src, i) => (
                    <img key={i} src={src} className="w-full rounded-xl shadow-2xl transition duration-700 object-cover aspect-[2/3]" />
                ))}
            </div>
        </div>

        {/* 🌓 KENAR PERDELERİ (HOVER EFEKTLİ VIGNETTE) */}
        {/* Sol Perde */}
        <div className={`absolute top-0 left-0 h-full w-24 md:w-48 z-[2] transition-all duration-700 ease-in-out hover:w-64
            ${isDark ? 'bg-gradient-to-r from-[#050505] to-transparent' : 'bg-gradient-to-r from-white to-transparent'}`}>
        </div>
        {/* Sağ Perde */}
        <div className={`absolute top-0 right-0 h-full w-24 md:w-48 z-[2] transition-all duration-700 ease-in-out hover:w-64
            ${isDark ? 'bg-gradient-to-l from-[#050505] to-transparent' : 'bg-gradient-to-l from-white to-transparent'}`}>
        </div>
        
        {/* Alt & Üst Maske (Metinler için) */}
        <div className={`absolute inset-0 bg-gradient-to-t ${isDark ? 'from-[#050505] via-[#050505]/80 to-[#050505]/40' : 'from-white via-white/80 to-white/40'} z-[1]`}></div>
        <div className={`absolute inset-0 bg-gradient-to-b ${isDark ? 'from-[#050505]/70 to-transparent' : 'from-white/70 to-transparent'} h-40 z-[1]`}></div>

        {/* Ana İçerik */}
        <div className="relative z-10 max-w-4xl mx-auto text-center flex flex-col items-center">
            
            {/* Etiket */}
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-[11px] font-bold uppercase tracking-widest mb-8 animate-fade-in-up backdrop-blur-md shadow-lg transition hover:scale-105 cursor-default
                ${isDark ? 'border-white/20 bg-black/40 text-gray-200' : 'border-black/10 bg-white/60 text-gray-700'}`}>
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.5)]"></span>
                Yeni Nesil Platform
            </div>
            
            {/* Başlık (Arkasına Glow Eklendi - Okunabilirlik İçin) */}
            <div className="relative">
                {/* Glow Efekti */}
                <div className={`absolute -inset-10 blur-3xl opacity-50 rounded-full ${isDark ? 'bg-black' : 'bg-white'}`}></div>
                
                <h1 className="relative text-5xl md:text-7xl font-black mb-6 tracking-tighter leading-[1.1] animate-scale-up drop-shadow-2xl">
                    Sinema Tutkunu <br/>
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500 animate-gradient-x">
                        Sosyalleştir.
                    </span>
                </h1>
            </div>
            
            {/* Alt Metin */}
            <p className={`relative text-base md:text-xl mb-10 max-w-lg mx-auto leading-relaxed font-medium animate-fade-in-up delay-100 drop-shadow-md ${isDark ? 'text-gray-300' : 'text-slate-800'}`}>
                Sadece izlemek yetmez. Arkadaşlarını takip et, yapay zeka ile keşfet, listelerini oluştur ve sinefil rütbeni yükselt.
            </p>

            {/* Butonlar */}
            <div className="flex flex-col sm:flex-row gap-4 w-full justify-center animate-fade-in-up delay-200">
                <button onClick={() => navigate('/register')} className="group px-10 py-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-bold text-sm transition-all shadow-[0_0_20px_rgba(220,38,38,0.4)] hover:shadow-[0_0_30px_rgba(220,38,38,0.6)] hover:-translate-y-1 flex items-center justify-center gap-3">
                    <div className="bg-white/20 p-1.5 rounded-full group-hover:bg-white text-red-600 transition-colors">
                        <FiPlay className="fill-current text-white group-hover:text-red-600" size={12} />
                    </div>
                    Hemen Başla
                </button>
                <button onClick={() => navigate('/login')} className={`px-10 py-4 rounded-2xl font-bold text-sm transition border flex items-center justify-center gap-2 backdrop-blur-sm
                    ${isDark ? 'border-white/20 text-white hover:bg-white/10' : 'border-slate-300 text-slate-900 bg-white/50 hover:bg-white'}`}>
                    Zaten Üyeyim <FiArrowRight className="group-hover:translate-x-1 transition-transform"/>
                </button>
            </div>

            {/* 🔢 CANLI SAYAÇLAR */}
            <div className={`mt-24 grid grid-cols-3 gap-8 md:gap-16 pt-10 border-t w-full animate-fade-in-up delay-300 backdrop-blur-sm rounded-3xl px-4
                ${isDark ? 'border-white/10 bg-black/20' : 'border-black/10 bg-white/30'}`}>
                
                <div className="flex flex-col items-center">
                    <h4 className={`text-3xl md:text-4xl font-black tabular-nums ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        <AnimatedCounter end={12500} suffix="+" />
                    </h4>
                    <p className="text-[10px] md:text-xs uppercase font-bold tracking-widest opacity-60 mt-1">Kullanıcı</p>
                </div>
                
                <div className="flex flex-col items-center">
                    <h4 className={`text-3xl md:text-4xl font-black tabular-nums ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        <AnimatedCounter end={500000} suffix="+" />
                    </h4>
                    <p className="text-[10px] md:text-xs uppercase font-bold tracking-widest opacity-60 mt-1">İnceleme</p>
                </div>
                
                <div className="flex flex-col items-center">
                    <h4 className={`text-3xl md:text-4xl font-black tabular-nums flex items-center gap-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        <AnimatedCounter end={4.9} duration={1500} />
                        <span className="text-yellow-500 text-2xl">★</span>
                    </h4>
                    <p className="text-[10px] md:text-xs uppercase font-bold tracking-widest opacity-60 mt-1">App Puanı</p>
                </div>

            </div>
        </div>
      </header>

      {/* 🧩 FEATURES SECTION */}
      <section className={`py-32 px-6 relative z-20 ${isDark ? 'bg-[#050505]' : 'bg-slate-50'}`}>
        <div className="max-w-6xl mx-auto">
            <div ref={addToRefs} className="text-center mb-24 reveal-item">
                <h2 className="text-3xl md:text-5xl font-black tracking-tight mb-4">Tek Platform, Tüm Evren</h2>
                <p className={`text-lg opacity-60 max-w-2xl mx-auto ${isDark ? 'text-gray-400' : 'text-slate-600'}`}>
                    Letterboxd, IMDb ve Netflix'in en iyi özelliklerini tek bir yerde topladık.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <FeatureCard 
                    addToRefs={addToRefs}
                    delay="0ms"
                    icon={<FiUsers className="text-blue-500"/>}
                    title="Sosyal Keşif"
                    desc="Arkadaşların ne izliyor? Akış ekranında yorumları, beğenileri ve listeleri anlık takip et."
                    isDark={isDark}
                />
                <FeatureCard 
                    addToRefs={addToRefs}
                    delay="100ms"
                    icon={<FiTrendingUp className="text-green-500"/>}
                    title="Yapay Zeka"
                    desc="Ruh haline ve zevkine göre nokta atışı film önerileri al. Algoritma seni tanıyor."
                    isDark={isDark}
                />
                <FeatureCard 
                    addToRefs={addToRefs}
                    delay="200ms"
                    icon={<FiAward className="text-yellow-500"/>}
                    title="Gamification"
                    desc="İzledikçe puan kazan, Liderlik Tablosunda yüksel ve 'Sinefil' rozetini kap."
                    isDark={isDark}
                />
                <FeatureCard 
                    addToRefs={addToRefs}
                    delay="300ms"
                    icon={<FiMonitor className="text-purple-500"/>}
                    title="İstatistikler"
                    desc="Hangi türü daha çok seviyorsun? Kaç saatini ekrana gömdün? Detaylı analiz."
                    isDark={isDark}
                />
                <FeatureCard 
                    addToRefs={addToRefs}
                    delay="400ms"
                    icon={<FiCheck className="text-red-500"/>}
                    title="Takip Listesi"
                    desc="İzlediklerini işaretle, izleyeceklerini listele. Hiçbir yapımı kaçırma."
                    isDark={isDark}
                />
                <FeatureCard 
                    addToRefs={addToRefs}
                    delay="500ms"
                    icon={<FiSmartphone className="text-orange-500"/>}
                    title="Her Yerde"
                    desc="Telefon, tablet veya bilgisayar. Tüm cihazlarında senkronize deneyim."
                    isDark={isDark}
                />
            </div>
        </div>
      </section>

      {/* 🚀 CTA SECTION */}
      <section className="py-32 px-6 text-center relative overflow-hidden">
        <div className={`absolute inset-0 opacity-40 ${isDark ? 'bg-gradient-to-t from-red-900/20 via-transparent to-transparent' : 'bg-gradient-to-t from-red-100 via-transparent to-transparent'}`}></div>
        <div ref={addToRefs} className="relative z-10 max-w-3xl mx-auto reveal-item">
            <h2 className="text-4xl md:text-6xl font-black mb-8 tracking-tighter">Sinema Dünyasına Dalış Yap</h2>
            <p className="text-lg opacity-60 mb-12 max-w-xl mx-auto">Kredi kartı gerekmez. Reklam yok. Sadece saf sinema keyfi.</p>
            
            <button onClick={() => navigate('/register')} className="px-16 py-6 bg-white text-black hover:bg-gray-100 rounded-full font-black text-lg transition shadow-[0_0_40px_rgba(255,255,255,0.3)] hover:shadow-[0_0_60px_rgba(255,255,255,0.5)] transform hover:-translate-y-2 hover:scale-105">
                ÜCRETSİZ HESAP OLUŞTUR
            </button>
        </div>
      </section>

      {/* ✨ CSS STYLES & ANIMATIONS */}
      <style>{`
        @keyframes scroll-up {
            0% { transform: translateY(0); }
            100% { transform: translateY(-50%); }
        }
        @keyframes scroll-down {
            0% { transform: translateY(-50%); }
            100% { transform: translateY(0); }
        }
        /* Hız 160s olarak ayarlandı - Çok Yavaş ve Sinematik */
        .animate-scroll-up { animation: scroll-up 160s linear infinite; }
        .animate-scroll-down { animation: scroll-down 160s linear infinite; }

        /* Scroll Reveal Sınıfları */
        .reveal-item {
            opacity: 0;
            transform: translateY(30px);
            transition: all 0.8s cubic-bezier(0.5, 0, 0, 1);
        }
        .active-reveal {
            opacity: 1;
            transform: translateY(0);
        }
        
        /* Gradient Animation */
        @keyframes gradient-x {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
        }
        .animate-gradient-x {
            background-size: 200% 200%;
            animation: gradient-x 5s ease infinite;
        }
      `}</style>

    </div>
  );
}

// 📦 ÖZELLİK KARTI BİLEŞENİ (Hover Efektli & Glassmorphism)
function FeatureCard({ icon, title, desc, isDark, addToRefs, delay }: any) {
    return (
        <div 
            ref={addToRefs}
            style={{ transitionDelay: delay }}
            className={`reveal-item p-8 rounded-[2rem] border transition-all duration-300 hover:-translate-y-2 group cursor-default
            ${isDark 
                ? 'bg-white/[0.03] border-white/5 hover:border-white/10 hover:bg-white/[0.06] backdrop-blur-sm' 
                : 'bg-white border-slate-100 shadow-sm hover:shadow-xl'}`}
        >
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 text-2xl transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6
                ${isDark ? 'bg-black/40 shadow-inner border border-white/5' : 'bg-gray-100'}`}>
                {icon}
            </div>
            <h3 className="text-xl font-bold mb-3 group-hover:text-red-500 transition-colors">{title}</h3>
            <p className="text-sm opacity-60 leading-relaxed">{desc}</p>
        </div>
    )
}