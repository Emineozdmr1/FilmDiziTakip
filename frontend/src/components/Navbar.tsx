import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom"; 
import api, { imageBaseUrl, backendApi, socket } from "../services/api";
import { FiMoon, FiSun, FiSearch, FiLogOut, FiMenu, FiX, FiUser, FiFilm, FiTv, FiMessageSquare, FiAward, FiXCircle, FiShield } from "react-icons/fi";
import { useTranslation } from "react-i18next"; 
import { useTheme } from "../context/ThemeContext";
import NotificationBell from "./NotificationBell";

//  Resimler için SERVER_URL gerekli
const SERVER_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

export default function Navbar() {
  const { themeClasses, isDark, toggleDarkMode } = useTheme(); 
  const { t, i18n } = useTranslation(); 
  
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<{ id: number; name: string; avatar?: string; role?: string } | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [userResults, setUserResults] = useState<any[]>([]);
  const [movieResults, setMovieResults] = useState<any[]>([]);
  const [showResults, setShowResults] = useState(false);

  const [hasUnreadMessages, setHasUnreadMessages] = useState(false); 
  const [messagePreview, setMessagePreview] = useState<{ sender: string, text: string, avatar: string } | null>(null); 

  const navigate = useNavigate();
  const location = useLocation(); 
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  // 1. KULLANICI, SOCKET VE OKUNMAMIŞ MESAJ KONTROLÜ
  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
      
      //  Socket Bağlantısı
      if (!socket.connected) {
          socket.connect();
          socket.emit("add_user", parsedUser.id);
      }

      //  Sayfa yüklendiğinde okunmamış mesaj var mı diye kontrol et!
      checkUnreadMessages(); 
    }

    const handleConnect = () => {
        const currentUser = localStorage.getItem("user");
        if(currentUser) {
            const parsed = JSON.parse(currentUser);
            socket.emit("add_user", parsed.id);
        }
    };

    socket.on("connect", handleConnect);

    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    
    return () => {
        document.removeEventListener("mousedown", handleClickOutside);
        socket.off("connect", handleConnect);
    };
  }, []);

  //  Okunmamış mesajları veritabanından sorgulayan fonksiyon
  const checkUnreadMessages = async () => {
      try {
          const res = await backendApi.get("/chat/conversations");
          // Eğer herhangi bir konuşmada unread_count > 0 ise true yap
          const hasUnread = res.data.some((chat: any) => chat.unread_count > 0);
          setHasUnreadMessages(hasUnread);
      } catch (error) {
          console.error("Mesaj kontrolü yapılamadı", error);
      }
  };

  // 2. CANLI BİLDİRİM DİNLEME
  useEffect(() => {
    if (!user) return;

    const handleNewMessage = (data: any) => {
        // Eğer Chat sayfasındaysak bildirim yakma (zaten görüyoruz)
        if (location.pathname === '/chat') return;
        
        // Kırmızı noktayı yak 
        setHasUnreadMessages(true);
        
        // Üstten çıkan bildirimi göster
        setMessagePreview({
            sender: "Yeni Mesaj", 
            text: data.message,
            avatar: "" 
        });
        setTimeout(() => { setMessagePreview(null); }, 5000);
    };

    socket.on("receive_message", handleNewMessage);
    return () => { socket.off("receive_message", handleNewMessage); };
  }, [user, location.pathname]);

  // 3. CHAT SAYFASINA GİDİNCE NOKTAYI SÖNDÜR
  useEffect(() => {
      if (location.pathname === '/chat') {
          setHasUnreadMessages(false);
          setMessagePreview(null);
      } else {
          // Başka sayfaya geçtiğimizde tekrar kontrol edelim, belki yeni mesaj vardır
          if(user) checkUnreadMessages();
      }
  }, [location.pathname, user]);

  useEffect(() => {
    const performSearch = async () => {
      if (searchQuery.trim().length < 2) {
        setUserResults([]); setMovieResults([]); setShowResults(false); return;
      }
      try {
        const token = localStorage.getItem("token");
        if (token) {
            const userRes = await backendApi.get(`/search/users?q=${searchQuery}`);
            setUserResults(userRes.data);
        }
        const movieRes = await api.get(`/search/multi?query=${searchQuery}&language=${i18n.language === 'tr' ? 'tr-TR' : 'en-US'}`);
        const filteredMovies = movieRes.data.results
            .filter((i: any) => i.media_type === 'movie' || i.media_type === 'tv')
            .slice(0, 3);
        setMovieResults(filteredMovies);
        setShowResults(true);
      } catch (err) { console.error("Arama hatası:", err); }
    };
    const delayDebounceFn = setTimeout(() => { if (searchQuery) performSearch(); }, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, i18n.language]);

  const handleResultClick = (type: 'user' | 'movie' | 'tv', id: number) => {
    setShowResults(false); setSearchQuery(""); setOpen(false); 
    if (type === 'user') navigate(`/user/${id}`); else navigate(`/${type}/${id}`);
  };

  const handleEnterSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${searchQuery}`); setShowResults(false); setSearchQuery(""); setOpen(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    socket.disconnect(); 
    window.location.href = "/login";
  };

  return (
    <>
    {messagePreview && (
        <div className={`fixed top-20 right-5 z-[100] p-4 rounded-2xl shadow-2xl border backdrop-blur-xl animate-slide-in-right flex items-start gap-3 max-w-sm cursor-pointer hover:scale-105 transition-transform ${isDark ? 'bg-gray-900/90 border-indigo-500/30' : 'bg-white/90 border-indigo-100'}`} onClick={() => navigate('/chat')}>
            <div className="relative">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold"><FiMessageSquare /></div>
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></span>
            </div>
            <div className="flex-1 min-w-0">
                <h4 className={`text-sm font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Yeni Mesajın Var!</h4>
                <p className={`text-xs truncate mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{messagePreview.text}</p>
            </div>
            <button onClick={(e) => { e.stopPropagation(); setMessagePreview(null); }} className="opacity-50 hover:opacity-100"><FiXCircle /></button>
        </div>
    )}

    <nav className={`fixed top-0 left-0 w-full z-50 backdrop-blur-md border-b transition-all duration-300 ${isDark ? 'bg-black/90 border-white/5' : 'bg-white/90 border-gray-200 shadow-sm'}`}>
      <div className="w-full px-6 md:px-10 py-4 flex items-center justify-between relative">

        {/* LOGO */}
        <Link to="/home" className="flex items-center gap-2 flex-shrink-0 mr-auto">
          <div className={`text-3xl font-extrabold tracking-tighter ${themeClasses.text}`}>FD</div>
          <span className={`hidden sm:inline text-xl font-bold tracking-wide ${isDark ? 'text-white' : 'text-gray-800'}`}>FilmDiziTakip</span>
        </Link>

        {/* MASAÜSTÜ MENÜ */}
        <div className="hidden md:flex items-center gap-5 relative">
          <div className="relative group" ref={searchRef}>
            <form onSubmit={handleEnterSearch}>
                <FiSearch className={`absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:${themeClasses.text} transition duration-300`} />
                {/*  DÜZELTME: Placeholder artık JSON'dan geliyor */}
                <input type="text" placeholder={t('common.search')} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onFocus={() => searchQuery.length >= 2 && setShowResults(true)} className={`border border-transparent rounded-full py-2 pl-10 pr-4 text-sm outline-none w-48 focus:w-72 transition-all duration-500 ease-in-out focus:ring-1 ${themeClasses.ring} placeholder-gray-500 ${isDark ? 'bg-white/10 text-white focus:bg-white/20' : 'bg-gray-100 text-gray-800 focus:bg-white border-gray-200'}`} />
            </form>
            {showResults && (userResults.length > 0 || movieResults.length > 0) && (
              <div className={`absolute top-full right-0 w-80 mt-2 rounded-xl shadow-2xl border overflow-hidden animate-fade-in z-50 ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-white border-slate-200'}`}>
                {userResults.length > 0 && (
                    <div>
                        <div className="px-4 py-2 text-[10px] font-bold uppercase opacity-50 tracking-wider flex items-center gap-1"><FiUser/> Kullanıcılar</div>
                        {userResults.map(result => (
                            <div key={`u-${result.id}`} onClick={() => handleResultClick('user', result.id)} className={`flex items-center gap-3 p-3 cursor-pointer transition border-b border-transparent ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-50'}`}>
                                {result.avatar ? <img src={`${SERVER_URL}/uploads/${result.avatar}`} className="w-8 h-8 rounded-full object-cover" /> : <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-white font-bold text-xs">{result.first_name?.[0]}</div>}
                                <div className="overflow-hidden"><p className="font-bold text-sm truncate">{result.first_name} {result.last_name}</p><p className="text-xs opacity-50 truncate">@{result.username}</p></div>
                            </div>
                        ))}
                    </div>
                )}
                {movieResults.length > 0 && (
                    <div className={userResults.length > 0 ? "border-t border-gray-500/20" : ""}>
                        <div className="px-4 py-2 text-[10px] font-bold uppercase opacity-50 tracking-wider mt-1 flex items-center gap-1"><FiFilm/> İçerikler</div>
                        {movieResults.map(movie => (
                            <div key={`m-${movie.id}`} onClick={() => handleResultClick(movie.media_type, movie.id)} className={`flex items-center gap-3 p-3 cursor-pointer transition ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-50'}`}>
                                {movie.poster_path ? <img src={`${imageBaseUrl}${movie.poster_path}`} className="w-8 h-12 rounded object-cover" /> : <div className="w-8 h-12 bg-gray-700 rounded flex items-center justify-center text-xs text-white">?</div>}
                                <div className="overflow-hidden"><p className="font-bold text-sm truncate">{movie.title || movie.name}</p><p className="text-xs opacity-50 flex items-center gap-1">{movie.media_type === 'tv' ? 'Dizi' : 'Film'} • ⭐ {movie.vote_average?.toFixed(1)}</p></div>
                            </div>
                        ))}
                    </div>
                )}
                {/*  DÜZELTME */}
                <div onClick={(e) => handleEnterSearch(e as any)} className={`p-3 text-center text-xs font-bold cursor-pointer border-t transition ${isDark ? 'bg-white/5 hover:bg-white/10 border-white/5 text-blue-400' : 'bg-slate-50 hover:bg-slate-100 border-slate-100 text-blue-600'}`}>
                    {t('search.see_all', 'Tüm sonuçları gör')} ({searchQuery})
                </div>
              </div>
            )}
          </div>

          <button onClick={toggleDarkMode} className={`p-2.5 rounded-full transition flex items-center justify-center ${isDark ? "bg-white/10 hover:bg-white/20 text-yellow-400" : "bg-gray-100 hover:bg-gray-200 text-blue-600"}`}>
            {isDark ? <FiSun className="text-xl" /> : <FiMoon className="text-xl" />}
          </button>

          {user ? (
            <div className="flex items-center gap-4">
              <NotificationBell />
              <Link to="/chat" className={`p-2.5 rounded-full transition relative group ${isDark ? "hover:bg-white/10 text-gray-300 hover:text-white" : "hover:bg-gray-100 text-gray-600 hover:text-black"}`} title="Mesajlar">
                <FiMessageSquare size={22} className="transition-transform group-hover:scale-110" />
                {hasUnreadMessages && <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white dark:border-black animate-pulse shadow-red-500/50 shadow-lg"></span>}
              </Link>

              <div className="relative" ref={dropdownRef}>
                <span className={`w-9 h-9 flex items-center justify-center rounded-lg text-white text-sm font-bold cursor-pointer transition shadow-lg bg-gradient-to-br ${themeClasses.from} ${themeClasses.to}`} onClick={() => setDropdownOpen(!dropdownOpen)}>
                  {user.name.charAt(0).toUpperCase()}
                </span>
                
                {/* MASAÜSTÜ PROFİL DROPDOWN */}
                {dropdownOpen && (
                  <div className={`absolute top-12 right-0 border rounded-xl p-2 flex flex-col gap-1 shadow-2xl min-w-[220px] z-50 animate-fade-in ${isDark ? 'bg-black/95 border-white/10' : 'bg-white border-gray-200'}`}>
                    <div className={`px-3 py-2 border-b mb-1 ${isDark ? 'border-white/10' : 'border-gray-100'}`}>
                        <p className="text-xs text-gray-400">{t('navbar.account')}</p> 
                        <p className={`font-bold truncate ${isDark ? 'text-white' : 'text-gray-900'}`}>{user.name}</p>
                    </div>
                    
                    {user.role === 'admin' && (
                        <Link 
                            to="/admin" 
                            className={`px-3 py-2 rounded text-sm transition font-bold flex items-center gap-2 mb-1 border border-transparent 
                            ${isDark ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:border-red-500/30' : 'bg-red-50 text-red-600 hover:bg-red-100'}`} 
                            onClick={() => setDropdownOpen(false)}
                        >
                            <FiShield size={16} /> Yönetim Paneli
                        </Link>
                    )}

                    <Link to="/profile" className={`px-3 py-2 rounded text-sm transition ${isDark ? 'text-gray-200 hover:bg-white/10' : 'text-gray-700 hover:bg-gray-100'}`} onClick={() => setDropdownOpen(false)}>{t('navbar.profile')}</Link>
                    <Link to="/settings" className={`px-3 py-2 rounded text-sm transition ${isDark ? 'text-gray-200 hover:bg-white/10' : 'text-gray-700 hover:bg-gray-100'}`} onClick={() => setDropdownOpen(false)}>{t('navbar.settings')}</Link>
                    <Link to="/help" className={`px-3 py-2 rounded text-sm transition ${isDark ? 'text-gray-200 hover:bg-white/10' : 'text-gray-700 hover:bg-gray-100'}`} onClick={() => setDropdownOpen(false)}>{t('navbar.help')}</Link>
                    <Link to="/support/tickets" className={`px-3 py-2 rounded text-sm transition flex justify-between items-center ${isDark ? 'text-gray-200 hover:bg-white/10' : 'text-gray-700 hover:bg-gray-100'}`} onClick={() => setDropdownOpen(false)}>{t('navbar.tickets')}<span className={`w-2 h-2 rounded-full ${themeClasses.bg}`}></span></Link>
                    <div className={`border-t my-1 ${isDark ? 'border-white/10' : 'border-gray-100'}`}></div>
                    <button onClick={handleLogout} className={`px-3 py-2 text-red-500 text-left rounded text-sm transition font-medium w-full ${isDark ? 'hover:bg-red-900/20' : 'hover:bg-red-50'}`}>{t('navbar.logout')}</button>
                  </div>
                )}
              </div>
            </div>
          ) : (
             <Link to="/login" className={`px-5 py-2 rounded-xl font-bold text-white transition shadow-lg ${themeClasses.bg} ${themeClasses.bgHover}`}>{t('landing.btn_login') || t('login.signin')}</Link>
          )}
        </div>

        {/* MOBİL BUTON */}
        <div className="md:hidden flex items-center gap-4">
            {user && <NotificationBell />}
            <button className={`p-2 rounded-md transition ${isDark ? 'hover:bg-white/10 text-white' : 'hover:bg-gray-100 text-gray-800'}`} onClick={() => setOpen(!open)}>
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
            </button>
        </div>
      </div>

      {/* MOBİL AÇILIR MENÜ */}
      {open && user && (
        <div className={`md:hidden border-t backdrop-blur-md px-6 py-6 flex flex-col gap-4 animate-slide-down shadow-2xl ${isDark ? 'bg-black/95 border-white/10' : 'bg-white/95 border-gray-200'}`}>
          <form onSubmit={handleEnterSearch} className="relative">
            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            {/* Mobil Input için Placeholder */}
            <input type="text" placeholder={t('common.search')} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className={`w-full rounded-xl py-3 pl-12 pr-4 outline-none focus:ring-1 ${themeClasses.ring} placeholder-gray-500 ${isDark ? 'bg-white/10 text-white' : 'bg-gray-100 text-gray-800'}`} />
          </form>
          <button onClick={() => { toggleDarkMode(); setOpen(false); }} className={`flex items-center gap-3 px-4 py-3 rounded-xl transition ${isDark ? 'bg-white/5 hover:bg-white/10 text-gray-200' : 'bg-gray-100 hover:bg-gray-200 text-gray-800'}`}>
            {isDark ? <FiSun className="text-yellow-400 text-xl" /> : <FiMoon className="text-blue-300 text-xl" />}
            <span className="font-medium">{isDark ? t('navbar.light_mode') : t('navbar.dark_mode')}</span>
          </button>
          <div className="flex flex-col gap-2 mt-2">
            
            {/*  ADMIN PANELİ BUTONU (Mobil) */}
            {user.role === 'admin' && (
                <Link to="/admin" className={`px-4 py-3 rounded-xl transition flex items-center gap-2 font-bold ${isDark ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20' : 'bg-red-50 text-red-600'}`} onClick={() => setOpen(false)}>
                    <FiShield size={20} /> Yönetim Paneli
                </Link>
            )}

            <Link to="/profile" className={`inline-flex items-center gap-3 bg-gradient-to-r ${themeClasses.from} ${themeClasses.to} px-4 py-3 rounded-xl shadow-lg`} onClick={() => setOpen(false)}>
              <span className="w-8 h-8 flex items-center justify-center bg-white/20 text-white rounded-full font-bold">{user.name.charAt(0).toUpperCase()}</span>
              <span className="font-semibold text-white">{t('navbar.profile')}</span>
            </Link>
            <Link to="/settings" className={`px-4 py-3 rounded-xl transition ${isDark ? 'hover:bg-white/10 text-gray-300' : 'hover:bg-gray-100 text-gray-700'}`} onClick={() => setOpen(false)}>{t('navbar.settings')}</Link>
            <Link to="/help" className={`px-4 py-3 rounded-xl transition ${isDark ? 'hover:bg-white/10 text-gray-300' : 'hover:bg-gray-100 text-gray-700'}`} onClick={() => setOpen(false)}>{t('navbar.help')}</Link>
            <Link to="/chat" className={`px-4 py-3 rounded-xl transition flex items-center gap-2 ${isDark ? 'hover:bg-white/10 text-gray-300' : 'hover:bg-gray-100 text-gray-700'}`} onClick={() => setOpen(false)}><FiMessageSquare /> Mesajlar {hasUnreadMessages && <span className="w-2 h-2 bg-red-500 rounded-full ml-auto"></span>}</Link>
            <Link to="/trivia" className={`px-4 py-3 rounded-xl transition flex items-center gap-2 ${isDark ? 'hover:bg-white/10 text-gray-300' : 'hover:bg-gray-100 text-gray-700'}`} onClick={() => setOpen(false)}><FiAward /> Sinefil Testi</Link>
            <Link to="/support/tickets" className={`px-4 py-3 rounded-xl transition ${isDark ? 'hover:bg-white/10 text-gray-300' : 'hover:bg-gray-100 text-gray-700'}`} onClick={() => setOpen(false)}>{t('navbar.tickets')}</Link>
            <button onClick={handleLogout} className={`px-4 py-3 text-red-500 rounded-xl font-medium text-left transition mt-2 ${isDark ? 'bg-white/5 hover:bg-red-900/20' : 'bg-gray-50 hover:bg-red-50'}`}>{t('navbar.logout')}</button>
          </div>
        </div>
      )}
    </nav>
    </>
  );
}