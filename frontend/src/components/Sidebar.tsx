import React from "react"; 
import { useLocation, Link } from "react-router-dom";
import { useTranslation } from "react-i18next"; 
import { useTheme } from "../context/ThemeContext"; 
import { FiHelpCircle, FiActivity, FiList, FiCalendar, FiMessageSquare, FiAward } from "react-icons/fi"; 
import {
  FaList,
  FaHeart,
  FaPlayCircle,
  FaHistory
} from "react-icons/fa";

export default function Sidebar() {
  const { themeClasses, isDark } = useTheme(); 
  const { t } = useTranslation(); 
  const loc = useLocation();

  const SidebarLink = ({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) => {
    const active = loc.pathname === to || loc.pathname.startsWith(to);
    return (
      <Link
        to={to}
        className={`flex items-center gap-3 px-4 py-3 rounded-xl transition font-medium text-sm
          ${active 
            ? `bg-gradient-to-r ${themeClasses.from} ${themeClasses.to} text-white shadow-lg ${themeClasses.shadow}` 
            : `${isDark ? 'text-gray-400 hover:bg-white/5 hover:text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`
          }`}
      >
        {icon}
        <span>{label}</span>
      </Link>
    );
  };

  return (
    <div className={`fixed left-0 top-16 h-[calc(100vh-64px)] w-64 border-r p-6 flex flex-col z-40 hidden md:flex overflow-y-auto custom-scrollbar transition-colors duration-300
      ${isDark ? 'bg-black border-white/5' : 'bg-white border-gray-200'}`}
    >
      
      <div className="flex flex-col gap-2">
        <SidebarLink to="/home" icon={<FaPlayCircle size={18} />} label={t('sidebar.discover')} />
        <SidebarLink to="/recommendations" icon={<FaList size={18} />} label={t('sidebar.recommendations')} />
        
        <div className={`my-4 border-b ${isDark ? 'border-white/10' : 'border-gray-100'}`} />
        
        <p className={`text-xs font-bold uppercase tracking-wider mb-2 px-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
          {t('sidebar.library')}
        </p>
        
        <SidebarLink to="/favorites" icon={<FaHeart size={18} />} label={t('sidebar.favorites')} />
        <SidebarLink to="/watchlist" icon={<FaList size={18} />} label={t('sidebar.watchlist')} />
        <SidebarLink to="/watched" icon={<FaHistory size={18} />} label={t('sidebar.watched')} />
        {/* JSON'da "lists" olarak geçiyor */}
        <SidebarLink to="/lists" icon={<FiList size={18} />} label={t('sidebar.lists')} />

        <div className={`my-4 border-b ${isDark ? 'border-white/10' : 'border-gray-100'}`} />

        <p className={`text-xs font-bold uppercase tracking-wider mb-2 px-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
          {t('sidebar.social')}
        </p>
        {/* JSON'da sidebar altında chat ve trivia var */}
        <SidebarLink to="/chat" icon={<FiMessageSquare size={18} />} label={t('sidebar.chat')} />
        <SidebarLink to="/trivia" icon={<FiAward size={18} />} label={t('sidebar.trivia')} />

        <div className={`my-4 border-b ${isDark ? 'border-white/10' : 'border-gray-100'}`} />

        <p className={`text-xs font-bold uppercase tracking-wider mb-2 px-2 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
          {/* JSON'da 'tools' olmadığı için manuel yazdık veya eklemelisin */}
          {t('sidebar.tools') || "Araçlar"} 
        </p>
        {/* Surprise başlığı JSON'da surprise.title altında */}
        <SidebarLink to="/surprise" icon={<FiHelpCircle size={18} />} label={t('surprise.title')} />
        {/* Calendar ve Stats navbar altında tanımlı */}
        <SidebarLink to="/calendar" icon={<FiCalendar size={18} />} label={t('navbar.calendar')} />
        <SidebarLink to="/stats" icon={<FiActivity size={18} />} label={t('navbar.stats')} />
      </div>

    </div>
  );
}