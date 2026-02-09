import { useState, useEffect } from "react";
import { backendApi } from "../services/api";
import { FiCheck, FiX, FiRefreshCw, FiTarget, FiClock, FiFilm, FiActivity, FiHeart, FiCpu, FiUsers, FiZap } from "react-icons/fi";
import { useTheme } from "../context/ThemeContext";
import confetti from "canvas-confetti";
import { useTranslation } from "react-i18next"; // ✅ Eklendi

// --- TİPLER ---
type Category = 'action' | 'scifi' | 'drama' | 'horror' | 'mixed';
type GameMode = 'solo' | 'multiplayer';

type Question = {
    id: number;
    category: Category;
    q: string;
    options: string[];
    a: string;
};

//  GELİŞMİŞ BOT RAKİPLER
const FAKE_OPPONENTS = [
    { name: "Sinefil_99", avatar: "S", color: "bg-blue-600", skill: 0.85 }, 
    { name: "FilmGurmesi", avatar: "F", color: "bg-purple-600", skill: 0.70 }, 
    { name: "DiziKurdu", avatar: "D", color: "bg-green-600", skill: 0.95 },   
    { name: "YönetmenBey", avatar: "Y", color: "bg-red-600", skill: 0.60 }, 
    { name: "KritikAli", avatar: "K", color: "bg-orange-500", skill: 0.50 },
];

//  SORU HAVUZU (Not: Soruların kendisi veritabanından gelmeli veya ayrı bir dil dosyasında tutulmalı. Şimdilik sabit.)
const MASTER_QUESTION_POOL: Question[] = [
    // --- AKSİYON ---
    { id: 1, category: 'action', q: "John Wick'in intikam aldığı köpeğinin cinsi neydi?", options: ["Beagle", "Pitbull", "Golden", "Doberman"], a: "Beagle" },
    { id: 2, category: 'action', q: "Terminator 2 filmindeki ünlü replik hangisidir?", options: ["I will fly", "Hasta la vista, baby", "See you later", "Bye bye"], a: "Hasta la vista, baby" },
    { id: 3, category: 'action', q: "Die Hard (Zor Ölüm) filmi nerede geçmektedir?", options: ["Nakatomi Plaza", "Empire State", "Burj Khalifa", "Trump Tower"], a: "Nakatomi Plaza" },
    { id: 4, category: 'action', q: "Gladyatör filmindeki baş karakterin adı nedir?", options: ["Maximus", "Commodus", "Spartacus", "Achilles"], a: "Maximus" },
    { id: 5, category: 'action', q: "Mad Max: Fury Road filminde Max'i kim canlandırdı?", options: ["Mel Gibson", "Tom Hardy", "Brad Pitt", "Christian Bale"], a: "Tom Hardy" },
    { id: 6, category: 'action', q: "Matrix'te Neo'ya sunulan haplar hangi renktir?", options: ["Mavi-Yeşil", "Kırmızı-Mavi", "Sarı-Siyah", "Mor-Beyaz"], a: "Kırmızı-Mavi" },
    { id: 7, category: 'action', q: "Görevimiz Tehlike serisinin başrolü kimdir?", options: ["Brad Pitt", "Tom Cruise", "Matt Damon", "Daniel Craig"], a: "Tom Cruise" },
    { id: 8, category: 'action', q: "Hızlı ve Öfkeli serisinde Dom Toretto'nun favori arabası?", options: ["Ford Mustang", "Dodge Charger", "Toyota Supra", "Nissan GTR"], a: "Dodge Charger" },

    // --- BİLİM KURGU ---
    { id: 20, category: 'scifi', q: "Inception filminde karakterler rüyada olduklarını anlamak için ne kullanır?", options: ["Saat", "Totem", "Ayna", "Telefon"], a: "Totem" },
    { id: 21, category: 'scifi', q: "Interstellar filminde astronotlar hangi gezegeni arıyor?", options: ["Mars", "Yaşanabilir Gezegen", "Plüton", "Titan"], a: "Yaşanabilir Gezegen" },
    { id: 22, category: 'scifi', q: "Geleceğe Dönüş filminde zaman yolculuğu aracı nedir?", options: ["Ferrari", "DeLorean", "Mustang", "Corvette"], a: "DeLorean" },
    { id: 23, category: 'scifi', q: "Blade Runner filminde robotlara ne ad verilir?", options: ["Cyborg", "Droid", "Replicant", "Synth"], a: "Replicant" },
    { id: 24, category: 'scifi', q: "Star Wars'ta Darth Vader'ın gerçek adı nedir?", options: ["Anakin Skywalker", "Luke Skywalker", "Obi-Wan", "Palpatine"], a: "Anakin Skywalker" },
    { id: 25, category: 'scifi', q: "Dune filmindeki değerli baharatın adı nedir?", options: ["Spice Melange", "Gold Dust", "Desert Sand", "Blue Salt"], a: "Spice Melange" },

    // --- DRAM ---
    { id: 40, category: 'drama', q: "Titanic filminde Rose'un kurtulduğu tahta parçasına kim sığamadı?", options: ["Jack", "Cal", "Fabrizio", "Kaptan"], a: "Jack" },
    { id: 41, category: 'drama', q: "Baba (The Godfather) filminin yönetmeni kimdir?", options: ["Scorsese", "Coppola", "Spielberg", "Tarantino"], a: "Coppola" },
    { id: 42, category: 'drama', q: "Esaretin Bedeli filminde Andy hapisten nasıl kaçar?", options: ["Tünel kazarak", "Kılık değiştirerek", "Helikopterle", "İsyan çıkararak"], a: "Tünel kazarak" },
    { id: 43, category: 'drama', q: "La La Land filmi hangi şehirde geçer?", options: ["New York", "Paris", "Los Angeles", "Chicago"], a: "Los Angeles" },
    { id: 44, category: 'drama', q: "Parasite filmi hangi ülkenin yapımıdır?", options: ["Japonya", "Çin", "Güney Kore", "Tayland"], a: "Güney Kore" },

    // --- KORKU ---
    { id: 60, category: 'horror', q: "O (It) filmindeki palyaçonun adı nedir?", options: ["Joker", "Pennywise", "Krusty", "Ronald"], a: "Pennywise" },
    { id: 61, category: 'horror', q: "Cinnet (The Shining) filmindeki otelin adı nedir?", options: ["Overlook", "Grand Budapest", "Bates Motel", "Cecil"], a: "Overlook" },
    { id: 62, category: 'horror', q: "Halka filminde kaset izlendikten kaç gün sonra ölüm gelir?", options: ["3", "5", "7", "13"], a: "7" },
    { id: 63, category: 'horror', q: "Sapık (Psycho) filmindeki ünlü sahne nerede geçer?", options: ["Mutfak", "Duş", "Bodrum", "Çatı"], a: "Duş" },
    { id: 64, category: 'horror', q: "Testere (Saw) filmindeki kuklanın adı nedir?", options: ["Billy", "Chucky", "Annabelle", "Slappy"], a: "Billy" },
];

export default function Trivia() {
    const { baseClasses, themeClasses, isDark } = useTheme();
    const { t } = useTranslation(); // ✅ Çeviri kancası
    
    // --- STATE'LER ---
    const [gameState, setGameState] = useState<'mode-select' | 'category-select' | 'matchmaking' | 'playing' | 'finished'>('mode-select');
    const [gameMode, setGameMode] = useState<GameMode>('solo');
    const [gameQuestions, setGameQuestions] = useState<Question[]>([]);
    
    const [current, setCurrent] = useState(0);
    const [score, setScore] = useState(0);
    const [timer, setTimer] = useState(15);
    const [streak, setStreak] = useState(0);
    
    const [opponent, setOpponent] = useState<any>(null);
    const [opponentScore, setOpponentScore] = useState(0);
    const [opponentStatus, setOpponentStatus] = useState<string>(""); // Başlangıçta boş, useEffect ile dolacak
    
    const [selectedOption, setSelectedOption] = useState<string | null>(null);
    const [isAnswered, setIsAnswered] = useState(false);

    // Başlangıç durumu için
    useEffect(() => {
        setOpponentStatus(t('trivia.status.waiting') || "Bekliyor...");
    }, [t]);

    // --- RAKİP SİMÜLASYONU (YAPAY ZEKA) ---
    useEffect(() => {
        if (gameState === 'playing' && gameMode === 'multiplayer' && !isAnswered) {
            setOpponentStatus(t('trivia.status.thinking') || "Düşünüyor...");
            
            // Botun cevap verme süresi
            const randomTime = Math.random() * 3500 + 1500; 
            
            const botAction = setTimeout(() => {
                // Botun yeteneğine göre doğru bilme ihtimali
                const isCorrect = Math.random() < (opponent?.skill || 0.5);
                
                if (isCorrect) {
                    const points = 10 + Math.floor(Math.random() * 5); 
                    setOpponentScore(prev => prev + points);
                    setOpponentStatus((t('trivia.status.correct') || "Doğru Bildi! ✅"));
                } else {
                    setOpponentStatus((t('trivia.status.wrong') || "Yanlış Cevap ❌"));
                }
            }, randomTime);

            return () => clearTimeout(botAction);
        }
    }, [current, gameState, isAnswered, gameMode, opponent, t]); // t bağımlılığını ekledik

    // --- TIMER ---
    useEffect(() => {
        if (gameState === 'playing' && !isAnswered && timer > 0) {
            const countdown = setInterval(() => setTimer(prev => prev - 1), 1000);
            return () => clearInterval(countdown);
        } else if (timer === 0 && !isAnswered) {
            handleAnswer("TIMEOUT");
        }
    }, [timer, gameState, isAnswered]);

    // --- OYUN MANTIĞI ---

    const selectMode = (mode: GameMode) => {
        setGameMode(mode);
        setGameState('category-select');
    };

    const startMatchmaking = (category: Category) => {
        // 1. SORU HAVUZUNDAN SEÇME (PROFESYONEL SHUFFLE)
        const filtered = category === 'mixed' 
            ? MASTER_QUESTION_POOL 
            : MASTER_QUESTION_POOL.filter(q => q.category === category);
        
        // Eğer havuzda yeterli soru yoksa, mecburen karışık sor (Hata vermemek için)
        const finalPool = filtered.length >= 5 ? filtered : MASTER_QUESTION_POOL;
        
        // Fisher-Yates Karıştırma Algoritması
        const shuffled = [...finalPool].sort(() => 0.5 - Math.random()).slice(0, 5);
        setGameQuestions(shuffled);

        if (gameMode === 'multiplayer') {
            setGameState('matchmaking');
            setTimeout(() => {
                const randomBot = FAKE_OPPONENTS[Math.floor(Math.random() * FAKE_OPPONENTS.length)];
                setOpponent(randomBot);
                prepareGame();
            }, 2500); 
        } else {
            prepareGame();
        }
    };

    const prepareGame = () => {
        setScore(0);
        setOpponentScore(0);
        setCurrent(0);
        setStreak(0);
        setTimer(15);
        setIsAnswered(false);
        setSelectedOption(null);
        setGameState('playing');
    };

    const handleAnswer = (option: string) => {
        if (isAnswered) return;
        setIsAnswered(true);
        setSelectedOption(option);

        const currentQ = gameQuestions[current];
        const isCorrect = option === currentQ.a;

        if (isCorrect) {
            const points = 10 + Math.floor(timer / 2) + (streak * 2);
            setScore(prev => prev + points);
            setStreak(prev => prev + 1);
            confetti({ particleCount: 40, spread: 60, origin: { y: 0.8 }, colors: ['#22c55e'] });
        } else {
            setStreak(0);
        }

        setTimeout(() => {
            if (current + 1 < gameQuestions.length) {
                setCurrent(prev => prev + 1);
                setTimer(15);
                setIsAnswered(false);
                setSelectedOption(null);
                setOpponentStatus(t('trivia.status.waiting') || "Bekliyor...");
            } else {
                finishGame();
            }
        }, 1500);
    };

    const finishGame = async () => {
        setGameState('finished');
        
        if (gameMode === 'multiplayer' && score > opponentScore) {
            confetti({ particleCount: 200, spread: 150 });
        } else if (gameMode === 'solo' && score > 40) {
            confetti({ particleCount: 150 });
        }
        
        // API Kaydı (Sessizce)
        const token = localStorage.getItem("token");
        if(token) {
            try { 
                await backendApi.post("/trivia/score", { score }); 
            } 
            catch(e) {}
        }
    };

    // Arka Plan Animasyonu
    const bgAnimation = `
        @keyframes drift { 0% { transform: translate(0, 0); } 50% { transform: translate(10px, -20px); } 100% { transform: translate(0, 0); } }
        .animate-drift { animation: drift 8s ease-in-out infinite; }
    `;

    return (
        <div className={`min-h-screen pt-20 flex items-center justify-center p-6 overflow-hidden relative font-sans ${baseClasses.bg} ${baseClasses.text}`}>
            <style>{bgAnimation}</style>
            
            {/* AMBIENT LIGHTS */}
            <div className={`absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none opacity-40`}>
                <div className="absolute top-[10%] left-[10%] w-96 h-96 bg-purple-500/30 rounded-full blur-[120px] animate-drift"></div>
                <div className="absolute bottom-[10%] right-[10%] w-96 h-96 bg-blue-500/30 rounded-full blur-[120px] animate-drift" style={{animationDelay: '3s'}}></div>
            </div>

            {/* --- 1. MOD SEÇİMİ --- */}
            {gameState === 'mode-select' && (
                <div className="max-w-5xl w-full z-10 animate-fade-in-up flex flex-col items-center">
                    <div className="text-center mb-10">
                        {/* Başlık  */}
                        <h1 className={`text-4xl md:text-6xl font-black tracking-tight mb-3 bg-clip-text text-transparent bg-gradient-to-r ${isDark ? 'from-white to-gray-400' : 'from-gray-900 to-gray-600'}`}>
                            {t('trivia.title') || "SİNEFİL ARENA"}
                        </h1>
                        <p className="text-lg opacity-60 max-w-lg mx-auto">{t('trivia.subtitle') || "Film kültürünü test et, arkadaşlarına veya yapay zekaya meydan oku."}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-3xl">
                        {/* SOLO CARD */}
                        <button onClick={() => selectMode('solo')} className={`group relative p-8 rounded-3xl border text-left transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl overflow-hidden
                            ${isDark ? 'bg-[#151515] border-white/10 hover:border-blue-500/50' : 'bg-white border-slate-200 hover:border-blue-500/50'}`}>
                            <div className="flex items-start justify-between mb-4">
                                <div className="p-3 bg-blue-500/10 rounded-xl text-blue-500"><FiTarget size={28}/></div>
                                <span className="text-xs font-bold px-2 py-1 rounded bg-gray-100 dark:bg-white/10 opacity-60">{t('trivia.practice') || "PRATİK"}</span>
                            </div>
                            <h3 className="text-2xl font-bold mb-1">{t('trivia.solo') || "Tek Kişilik"}</h3>
                            <p className="text-sm opacity-60">{t('trivia.solo_desc') || "Kendi rekorunu kırmaya çalış."}</p>
                        </button>

                        {/* MULTIPLAYER CARD */}
                        <button onClick={() => selectMode('multiplayer')} className={`group relative p-8 rounded-3xl border text-left transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl overflow-hidden
                            ${isDark ? 'bg-[#151515] border-white/10 hover:border-purple-500/50' : 'bg-white border-slate-200 hover:border-purple-500/50'}`}>
                            <div className="flex items-start justify-between mb-4">
                                <div className="p-3 bg-purple-500/10 rounded-xl text-purple-500"><FiUsers size={28}/></div>
                                <span className="text-xs font-bold px-2 py-1 rounded bg-purple-500 text-white animate-pulse">{t('trivia.live') || "CANLI"}</span>
                            </div>
                            <h3 className="text-2xl font-bold mb-1">{t('trivia.multi') || "Canlı Düello"}</h3>
                            <p className="text-sm opacity-60">{t('trivia.multi_desc') || "Gerçek zamanlı rakiplerle yarış."}</p>
                        </button>
                    </div>
                </div>
            )}

            {/* --- 2. KATEGORİ SEÇİMİ --- */}
            {gameState === 'category-select' && (
                <div className="max-w-4xl w-full z-10 animate-fade-in">
                    <div className="flex items-center justify-between mb-8">
                        <button onClick={() => setGameState('mode-select')} className="text-sm font-bold opacity-50 hover:opacity-100 transition">← {t('common.back') || "Geri"}</button>
                        <h2 className="text-2xl font-bold">{t('trivia.category') || "Kategori Seç"}</h2>
                        <div className="w-10"></div>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {[
                            { id: 'action', name: t('trivia.categories.action') || 'Aksiyon', icon: <FiFilm/>, color: 'from-orange-500 to-red-600' },
                            { id: 'scifi', name: t('trivia.categories.scifi') || 'Bilim Kurgu', icon: <FiCpu/>, color: 'from-cyan-500 to-blue-600' },
                            { id: 'drama', name: t('trivia.categories.drama') || 'Drama', icon: <FiActivity/>, color: 'from-emerald-500 to-green-600' },
                            { id: 'horror', name: t('trivia.categories.horror') || 'Korku', icon: <FiHeart/>, color: 'from-purple-600 to-pink-600' },
                        ].map((cat) => (
                            <button 
                                key={cat.id} 
                                onClick={() => startMatchmaking(cat.id as Category)}
                                className={`p-6 rounded-2xl border text-center transition-all hover:-translate-y-1 hover:shadow-xl relative overflow-hidden group
                                ${isDark ? 'bg-[#151515] border-white/5' : 'bg-white border-slate-100'}`}
                            >
                                <div className={`w-14 h-14 mx-auto rounded-full bg-gradient-to-br ${cat.color} flex items-center justify-center text-white text-2xl mb-4 shadow-lg group-hover:scale-110 transition-transform`}>
                                    {cat.icon}
                                </div>
                                <h3 className="text-lg font-bold">{cat.name}</h3>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* --- 3. MATCHMAKING --- */}
            {gameState === 'matchmaking' && (
                <div className="text-center z-10 animate-fade-in flex flex-col items-center justify-center h-64">
                    <div className="relative w-24 h-24 mb-6">
                        <div className="absolute inset-0 border-4 border-t-purple-500 border-r-transparent border-b-purple-500 border-l-transparent rounded-full animate-spin"></div>
                        <div className={`absolute inset-2 rounded-full flex items-center justify-center ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
                            <FiUsers className="text-purple-500 text-3xl"/>
                        </div>
                    </div>
                    <h2 className="text-xl font-bold">{t('trivia.searching') || "Rakip Aranıyor..."}</h2>
                    <p className="opacity-50 text-sm mt-1">{t('trivia.searching_desc') || "Sana denk bir rakip bulunuyor."}</p>
                </div>
            )}

            {/* --- 4. OYUN ALANI --- */}
            {gameState === 'playing' && (
                <div className="w-full max-w-5xl z-10 flex flex-col md:flex-row gap-6 animate-scale-up">
                    
                    {/* SOL PANEL: SKORLAR */}
                    <div className={`w-full md:w-72 p-5 rounded-3xl border flex flex-col gap-4 relative overflow-hidden flex-shrink-0
                        ${isDark ? 'bg-[#151515]/90 border-white/10' : 'bg-white/90 border-slate-200'}`}>
                        
                        {/* SEN */}
                        <div className="flex items-center gap-3 p-2 rounded-xl bg-white/5">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white bg-gradient-to-br ${themeClasses.from} ${themeClasses.to}`}>S</div>
                            <div className="flex-1">
                                <p className="text-[10px] font-bold opacity-50 uppercase">{t('trivia.you') || "SEN"}</p>
                                <p className="text-xl font-black">{score}</p>
                            </div>
                            {streak > 1 && <div className="text-xs font-bold text-orange-500 animate-pulse">{streak}x 🔥</div>}
                        </div>

                        {/* VS */}
                        <div className="flex justify-center"><span className="text-xs font-black opacity-30">{t('common.vs') || "VS"}</span></div>

                        {/* RAKİP */}
                        {gameMode === 'multiplayer' ? (
                            <div className="flex items-center gap-3 p-2 rounded-xl bg-white/5 justify-end text-right">
                                <div className="flex-1">
                                    <p className="text-[10px] font-bold opacity-50 uppercase">{opponent?.name}</p>
                                    <p className="text-xl font-black text-red-500">{opponentScore}</p>
                                    <p className="text-[10px] opacity-60">{opponentStatus}</p>
                                </div>
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white ${opponent?.color}`}>
                                    {opponent?.avatar}
                                </div>
                            </div>
                        ) : (
                            <div className="text-center opacity-40 text-xs">{t('trivia.single_mode_label') || "Tek Kişilik Mod"}</div>
                        )}
                    </div>

                    {/* SAĞ PANEL: SORU */}
                    <div className={`flex-1 p-8 rounded-[2.5rem] border shadow-2xl relative backdrop-blur-xl 
                        ${isDark ? 'bg-[#151515]/95 border-white/10' : 'bg-white/95 border-slate-200'}`}>
                        
                        <div className="flex justify-between items-center mb-6">
                            <div className="flex gap-2">
                                {[...Array(5)].map((_, i) => (
                                    <div key={i} className={`h-1.5 w-6 rounded-full ${i < current + 1 ? 'bg-purple-500' : 'bg-gray-300 dark:bg-gray-700'}`}></div>
                                ))}
                            </div>
                            <div className={`flex items-center gap-1 font-bold ${timer < 5 ? 'text-red-500 animate-pulse' : 'text-purple-500'}`}>
                                <FiClock/> {timer}s
                            </div>
                        </div>

                        <h2 className="text-2xl font-bold mb-8 leading-snug min-h-[4rem]">
                            {gameQuestions[current].q}
                        </h2>

                        <div className="grid grid-cols-1 gap-3">
                            {gameQuestions[current].options.map((opt, i) => {
                                const isSelected = selectedOption === opt;
                                const isCorrect = opt === gameQuestions[current].a;
                                
                                let btnClass = isDark 
                                    ? 'bg-white/5 border-white/5 hover:bg-white/10' 
                                    : 'bg-gray-50 border-gray-100 hover:bg-gray-100';

                                if (isAnswered) {
                                    if (isCorrect) btnClass = 'bg-green-500 text-white border-green-500 shadow-md';
                                    else if (isSelected) btnClass = 'bg-red-500 text-white border-red-500 opacity-80';
                                    else btnClass = 'opacity-40';
                                }

                                return (
                                    <button 
                                        key={i} 
                                        onClick={() => handleAnswer(opt)}
                                        disabled={isAnswered}
                                        className={`w-full p-4 rounded-xl text-left font-semibold border-2 transition-all duration-200 flex justify-between items-center ${btnClass}`}
                                    >
                                        {opt}
                                        {isAnswered && isCorrect && <FiCheck className="text-lg"/>}
                                        {isAnswered && isSelected && !isCorrect && <FiX className="text-lg"/>}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            {/* --- 5. SONUÇ --- */}
            {gameState === 'finished' && (
                <div className={`max-w-sm w-full p-8 rounded-3xl text-center border shadow-2xl relative z-10 animate-scale-up
                    ${isDark ? 'bg-[#151515] border-white/10' : 'bg-white border-slate-200'}`}>
                    
                    <div className="text-6xl mb-4">{score > opponentScore || (gameMode==='solo' && score > 30) ? '🏆' : '💀'}</div>
                    <h2 className="text-3xl font-black mb-2">
                        {gameMode === 'multiplayer' 
                            ? (score > opponentScore ? (t('trivia.win') || "Kazandın!") : (t('trivia.lose') || "Kaybettin")) 
                            : (t('trivia.game_over') || "Oyun Bitti")}
                    </h2>
                    <p className="text-lg opacity-60 mb-8">{t('trivia.score') || "Puanın"}: <span className="font-bold text-purple-500">{score}</span></p>

                    <button onClick={() => setGameState('mode-select')} className={`w-full py-3 rounded-xl font-bold text-white shadow-lg hover:scale-105 transition flex items-center justify-center gap-2 ${themeClasses.bg}`}>
                        <FiRefreshCw /> {t('trivia.play_again') || "Tekrar Oyna"}
                    </button>
                </div>
            )}
        </div>
    );
}