import { useState } from "react";
import { backendApi } from "../services/api";
import { useNavigate } from "react-router-dom";
import { FiArrowLeft, FiSend, FiType, FiAlignLeft } from "react-icons/fi";
import { useTranslation } from "react-i18next"; 
import { useTheme } from "../context/ThemeContext";

export default function NewTicket() {
  const { themeClasses, baseClasses, color, isDark } = useTheme();
  const { t } = useTranslation(); 
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await backendApi.post("/tickets", { subject, message });
      
      navigate("/support/tickets");
    } catch (err) {
      alert(t('ticket.send_error')); // "Hata oluştu"
    }
  };

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen relative overflow-hidden flex items-center justify-center pt-20 pb-10 px-6 transition-colors duration-500`}>
      
      {/* AMBIENT BACKGROUND */}
      <div className={`absolute top-0 left-0 w-full h-[600px] pointer-events-none z-0 transition-opacity duration-700
          ${isDark ? 'opacity-40' : 'opacity-20'} 
          bg-gradient-to-b ${themeClasses.from} via-transparent to-transparent`} 
      />

      <div className={`relative z-10 w-full max-w-2xl backdrop-blur-xl border rounded-3xl p-8 md:p-12 shadow-2xl transition-all duration-300
        ${isDark 
          ? 'bg-gray-900/60 border-white/10' 
          : 'bg-white border-slate-200 shadow-slate-200'}`}>
        
        <button 
          onClick={() => navigate(-1)} 
          className={`flex items-center gap-2 mb-8 text-sm font-medium transition
          ${isDark ? 'text-gray-400 hover:text-white' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <FiArrowLeft /> {t('common.back')} {/* "Geri Dön" */}
        </button>

        <h1 className={`text-3xl font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>{t('ticket.new_ticket_title')}</h1>
        <p className={`mb-8 ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>{t('ticket.new_ticket_desc')}</p>

        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* KONU */}
          <div>
            <label className={`block text-sm font-medium mb-2 ml-1 ${isDark ? 'text-gray-300' : 'text-slate-700'}`}>{t('ticket.subject_label')}</label>
            <div className={`flex items-center border rounded-xl px-4 py-3 transition focus-within:ring-1 focus-within:${themeClasses.ring}
              ${isDark 
                ? `bg-black/40 border-white/10 focus-within:border-${themeClasses.border}` 
                : `bg-slate-50 border-slate-200 focus-within:border-${themeClasses.border}`}`}>
              <FiType className={`${isDark ? 'text-gray-500' : 'text-slate-400'} mr-3`} />
              <input 
                type="text" 
                required
                placeholder={t('ticket.subject_placeholder')}
                className={`bg-transparent w-full outline-none placeholder-opacity-50 ${isDark ? 'text-white placeholder-gray-500' : 'text-slate-800 placeholder-slate-400'}`}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>
          </div>

          {/* MESAJ */}
          <div>
            <label className={`block text-sm font-medium mb-2 ml-1 ${isDark ? 'text-gray-300' : 'text-slate-700'}`}>{t('ticket.message_label')}</label>
            <div className={`flex items-start border rounded-xl px-4 py-3 transition h-40 focus-within:ring-1 focus-within:${themeClasses.ring}
              ${isDark 
                ? `bg-black/40 border-white/10 focus-within:border-${themeClasses.border}` 
                : `bg-slate-50 border-slate-200 focus-within:border-${themeClasses.border}`}`}>
              <FiAlignLeft className={`${isDark ? 'text-gray-500' : 'text-slate-400'} mr-3 mt-1`} />
              <textarea 
                required
                placeholder={t('ticket.message_placeholder')}
                className={`bg-transparent w-full h-full outline-none resize-none placeholder-opacity-50 ${isDark ? 'text-white placeholder-gray-500' : 'text-slate-800 placeholder-slate-400'}`}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>
          </div>

          <button 
            type="submit" 
            className={`w-full py-4 rounded-xl font-bold text-white shadow-lg transition transform hover:scale-[1.02] flex items-center justify-center gap-3 ${themeClasses.bg} ${themeClasses.bgHover} ${themeClasses.shadow}`}
          >
            <FiSend /> {t('ticket.send_button')}
          </button>

        </form>
      </div>
    </div>
  );
}