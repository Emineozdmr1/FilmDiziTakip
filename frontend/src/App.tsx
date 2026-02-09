import { useEffect, useRef } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { backendApi } from "./services/api";
import { useTranslation } from "react-i18next";

import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import Footer from "./components/Footer";
import Home from "./pages/home";
import Login from "./pages/login";
import Register from "./pages/register";
import Profile from "./pages/profile";
import ProfileEdit from "./pages/profile-edit";
import ChangePassword from "./pages/change-password";
import Settings from "./pages/settings";
import Help from "./pages/help";
import Tickets from "./pages/tickets";
import TicketDetail from "./pages/ticket-detail";
import NewTicket from "./pages/ticket-new";
import MovieDetail from "./pages/movie-detail";
import Favorites from "./pages/favorites";
import Watchlist from "./pages/watchlist";
import Watched from "./pages/watched";
import Search from "./pages/search";
import Recommendations from "./pages/recommendations";
import { useTheme } from "./context/ThemeContext"; 
import SurpriseMe from "./pages/surpriseMe";
import UserProfile from "./pages/userProfile";
import SeriesDetail from "./pages/seriesDetail";
import Stats from "./pages/stats";
import Calendar from "./pages/calendar";
import PersonDetail from "./pages/person-detail";
import MyLists from "./pages/lists";
import ListDetail from "./pages/list-detail";
import MyReviews from "./pages/my-reviews";
import FollowRequests from "./pages/follow-requests";
import Trivia from "./pages/trivia";
import Chat from "./pages/chat";
import AdminDashboard from "./pages/adminDashboard";
import Landing from "./pages/landing";


function Layout() {
  const loc = useLocation();
  const { baseClasses, setThemeMode, setColor } = useTheme(); 
  const { i18n } = useTranslation();

  const lastSyncedUser = useRef<number | null>(null);

  // Sidebar/Navbar'ın GİZLENECEĞİ sayfalar
  const hideLayout = ["/", "/landing", "/login", "/register"].includes(loc.pathname);

  useEffect(() => {
    const checkAndSyncSettings = async () => {
      const token = localStorage.getItem("token");
      
      // 1. MİSAFİR MODU (Token Yok) -> Varsayılan: Dark + Red
      if (!token) {
        if (lastSyncedUser.current !== null) {
            setThemeMode(true); 
            setColor('red');
            lastSyncedUser.current = null;
        }
        return; 
      }

      // Token'dan Kullanıcı ID'sini Çöz
      let currentUserId: number | null = null;
      try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        currentUserId = JSON.parse(jsonPayload).id;
      } catch (e) {
        console.error("Token okunamadı", e);
        return;
      }

      // 2. KULLANICI AYARLARINI SENKRONİZE ET
      if (currentUserId !== lastSyncedUser.current) {
          try {
            const res = await backendApi.get("/profile");
            
            const { theme, language, color } = res.data.user;

            console.log(`👤 Ayarlar Yüklendi (${res.data.user.username}):`, { theme, color });

            // --- TEMA ---
            if (theme === 'light') setThemeMode(false);
            else setThemeMode(true);

            // --- RENK ---
            if (color) setColor(color);
            else setColor('red');
            
            // --- DİL ---
            if (language && language !== i18n.language) {
                i18n.changeLanguage(language);
            }

            const currentSettings = {
                viewMode: "grid",
                borderRadius: "xl",
                defaultSort: "date",
                adultContent: false,
                language: language || 'tr',
                accentColor: color || 'red',
                darkMode: theme !== 'light'
            };
            localStorage.setItem("appSettings", JSON.stringify(currentSettings));

            lastSyncedUser.current = currentUserId;

          } catch (err) {
            console.error("Ayarlar çekilemedi.", err);
            // Hata durumunda varsayılana dön
            setThemeMode(true);
            setColor('red');
          }
      }
    };

    checkAndSyncSettings();
    
  }, [loc.pathname]); 

  return (
    <div className={`min-h-screen transition-colors duration-500 ${baseClasses.bg} ${baseClasses.text}`}>
      {!hideLayout && <Sidebar />}
      <div className={`flex flex-col min-h-screen transition-all duration-300 ${!hideLayout ? "md:ml-64" : ""}`}>
        {!hideLayout && <Navbar />}
        <main className="flex-1 w-full">
          <Routes>
            {/* Ana Sayfa Rotaları */}
            <Route path="/" element={<Landing />} />          {/* Direkt siteye girince Landing açılır */}
            <Route path="/landing" element={<Landing />} />   {/* /landing yazınca da açılır */}
            
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/home" element={<Home />} />
            <Route path="/search" element={<Search />} />
            <Route path="/movie/:id" element={<MovieDetail />} />
            <Route path="/tv/:id" element={<SeriesDetail />} />
            <Route path="/recommendations" element={<Recommendations />} />
            <Route path="/surprise" element={<SurpriseMe />} />
            <Route path="/favorites" element={<Favorites />} />
            <Route path="/watchlist" element={<Watchlist />} />
            <Route path="/watched" element={<Watched />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/profile-edit" element={<ProfileEdit />} />
            <Route path="/change-password" element={<ChangePassword />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/user/:id" element={<UserProfile />} />
            <Route path="/help" element={<Help />} />
            <Route path="/support/tickets" element={<Tickets />} />
            <Route path="/support/tickets/create" element={<NewTicket />} />
            <Route path="/support/tickets/:id" element={<TicketDetail />} />
            <Route path="/stats" element={<Stats />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/person/:id" element={<PersonDetail />} />
            <Route path="/lists" element={<MyLists />} />
            <Route path="/lists/:id" element={<ListDetail />} />
            <Route path="/my-reviews" element={<MyReviews />} />
            <Route path="/follow-requests" element={<FollowRequests />} />
            <Route path="/trivia" element={<Trivia />} />
            <Route path="/chat" element={<Chat />} />
            <Route path="/admin" element={<AdminDashboard />} />
            
          </Routes>
        </main>
        {!hideLayout && <Footer />}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Layout />
    </BrowserRouter>
  );
}