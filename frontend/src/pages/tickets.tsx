import { useEffect, useState } from "react";
import { backendApi } from "../services/api";
import { Link, useNavigate } from "react-router-dom";
import { FiPlus, FiMessageSquare, FiClock, FiCheckCircle, FiXCircle, FiChevronRight } from "react-icons/fi";
import { useTranslation } from "react-i18next"; 
import { useTheme } from "../context/ThemeContext"; 

export default function Tickets() {
  const { themeClasses, baseClasses, color, isDark } = useTheme();
  const { t, i18n } = useTranslation(); 
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    backendApi.get("/tickets")
      .then((res) => setTickets(res.data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen relative overflow-hidden transition-colors duration-500`}>
      
      {/* AMBIENT BACKGROUND */}
      <div className={`absolute top-0 left-0 w-full h-[500px] pointer-events-none z-0 transition-opacity duration-700
          ${isDark ? 'opacity-40' : 'opacity-20'} 
          bg-gradient-to-b ${themeClasses.from} via-transparent to-transparent`} 
      />

      <div className="relative z-10 pt-32 pb-16 px-6 max-w-5xl mx-auto">
        
        {/* HEADER */}
        <div className={`flex flex-col md:flex-row justify-between items-end gap-6 mb-12 border-b pb-6 
          ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
          <div className="flex items-center gap-5">
            <div className={`p-5 bg-gradient-to-br ${themeClasses.from} ${themeClasses.to} rounded-2xl shadow-2xl ${themeClasses.shadow} text-white`}>
              <FiMessageSquare className="text-3xl" />
            </div>
            <div>
              <h1 className={`text-3xl md:text-4xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {t('navbar.tickets')} 
              </h1>
              <p className={`mt-1 ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                {t('ticket.desc')} 
              </p>
            </div>
          </div>

          <Link 
            to="/support/tickets/create" 
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-white transition shadow-lg hover:scale-105 ${themeClasses.bg} ${themeClasses.bgHover} ${themeClasses.shadow}`}
          >
            <FiPlus size={20} /> {t('ticket.new_ticket_title')} 
          </Link>
        </div>

        {/* LIST */}
        {loading ? (
          <div className="text-center mt-20 animate-pulse opacity-60">{t('common.loading')}</div>
        ) : tickets.length === 0 ? (
          
          /* EMPTY STATE */
          <div className={`backdrop-blur-md border rounded-3xl p-12 text-center flex flex-col items-center
            ${isDark ? 'bg-gray-900/40 border-white/10' : 'bg-white border-slate-200 shadow-sm'}`}>
            <div className={`p-6 rounded-full mb-4 ${isDark ? 'bg-white/5' : 'bg-slate-50'}`}>
               <FiMessageSquare size={40} className={isDark ? "text-gray-500" : "text-slate-400"} />
            </div>
            <h3 className={`text-2xl font-bold ${isDark ? 'text-gray-300' : 'text-slate-700'}`}>{t('common.empty_list')}</h3>
            <p className={`mt-2 max-w-md ${isDark ? 'text-gray-500' : 'text-slate-500'}`}>
              {t('ticket.empty_desc')} 
            </p>
          </div>

        ) : (
          
          /* FILLED LIST */
          <div className="space-y-4">
            {tickets.map((ticket) => (
              <div 
                key={ticket.id}
                onClick={() => navigate(`/support/tickets/${ticket.id}`)}
                className={`group flex items-center justify-between border p-6 rounded-2xl cursor-pointer transition-all duration-300 hover:shadow-lg
                  ${isDark 
                    ? `bg-gray-900/60 border-white/10 hover:bg-white/5 hover:border-${themeClasses.border}/50` 
                    : `bg-white border-slate-200 hover:bg-slate-50 hover:border-${themeClasses.border}`}`}
              >
                <div className="flex items-center gap-6">
                  {/* Status Icon */}
                  <div className={`p-3 rounded-full 
                    ${ticket.status === 'open' 
                      ? 'bg-green-500/10 text-green-500' 
                      : isDark ? 'bg-gray-700/50 text-gray-400' : 'bg-slate-200 text-slate-500'}`}>
                    {ticket.status === 'open' ? <FiCheckCircle size={24} /> : <FiXCircle size={24} />}
                  </div>
                  
                  <div>
                    <h3 className={`text-lg font-bold transition group-hover:${themeClasses.text} ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {ticket.subject}
                    </h3>
                    <div className={`flex items-center gap-4 text-sm mt-1 ${isDark ? 'text-gray-500' : 'text-slate-500'}`}>
                      <span className="flex items-center gap-1">
                        <FiClock size={14} /> 
                        {new Date(ticket.created_at).toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'tr-TR')}
                      </span>
                      <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                      <span className={`uppercase text-xs font-bold tracking-wider ${ticket.status === 'open' ? 'text-green-500' : 'text-gray-400'}`}>
                        {ticket.status === 'open' ? t('ticket.status_open') : t('ticket.status_closed')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className={`transition group-hover:${themeClasses.text} ${isDark ? 'text-gray-600' : 'text-slate-400'}`}>
                  <FiChevronRight size={24} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}