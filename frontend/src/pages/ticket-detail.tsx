import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { backendApi } from "../services/api";
import { FiSend, FiArrowLeft, FiUser, FiHeadphones, FiCheckCircle, FiXCircle } from "react-icons/fi";
import { useTranslation } from "react-i18next"; 
import { useTheme } from "../context/ThemeContext";

export default function TicketDetail() {
  const { themeClasses, baseClasses, color, isDark } = useTheme(); 
  const { t, i18n } = useTranslation(); 
  const { id } = useParams();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Veri Çekme
  const fetchTicket = async () => {
    try {
      const res = await backendApi.get(`/tickets/${id}`);
      setTicket(res.data.ticket);
      setMessages(res.data.messages);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchTicket();
    // 5 saniyede bir yeni mesaj var mı diye kontrol et 
    const interval = setInterval(fetchTicket, 5000);
    return () => clearInterval(interval);
  }, [id]);

  // Mesaj gelince en alta kaydır
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Cevap Gönderme
  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    try {
      await backendApi.post(`/tickets/${id}/reply`, { message: newMessage });
      setNewMessage("");
      fetchTicket();
    } catch (err) {
      alert(t('ticket.send_error')); // "Mesaj gönderilemedi"
    }
  };

  if (!ticket) return <div className={`p-10 text-center animate-pulse ${baseClasses.text}`}>{t('common.loading')}</div>;

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} h-screen flex flex-col pt-16 transition-colors duration-500`}>
      
      {/* HEADER (Sabit Üst) */}
      <div className={`backdrop-blur-md border-b p-4 sticky top-0 z-30 flex items-center justify-between shadow-sm
        ${isDark ? 'bg-gray-900/80 border-white/10' : 'bg-white/80 border-slate-200'}`}>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate("/support/tickets")} 
            className={`p-2 rounded-full transition
            ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100 text-slate-600'}`}
          >
            <FiArrowLeft size={20} />
          </button>
          <div>
            <h2 className={`font-bold text-lg leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {ticket.subject}
            </h2>
            <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>{t('ticket.id')}: #{ticket.id}</p> {/* "Talep No" */}
          </div>
        </div>
        
        {/* Durum Etiketi */}
        <div className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-2 border shadow-sm
          ${ticket.status === 'open' 
            ? 'bg-green-500/10 text-green-500 border-green-500/20' 
            : isDark ? 'bg-gray-700/50 text-gray-400 border-gray-600' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
          {ticket.status === 'open' 
            ? <><FiCheckCircle /> {t('ticket.status_open')}</>  // "Açık"
            : <><FiXCircle /> {t('ticket.status_closed')}</>    // "Kapalı"
          }
        </div>
      </div>

      {/* MESAJ ALANI (Scroll Edilebilir Orta) */}
      <div className={`flex-1 overflow-y-auto p-4 md:p-8 space-y-6 ${isDark ? 'bg-black' : 'bg-slate-50'}`}>
        {messages.map((msg) => {
          // sender === 'user' ise benim mesajım
          const isMe = msg.sender === 'user'; 

          return (
            <div key={msg.id} className={`flex gap-3 ${isMe ? "justify-end" : "justify-start"}`}>
              
              {/* Avatar  */}
              {!isMe && (
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 border shadow-sm
                  ${isDark ? 'bg-gray-800 border-gray-700 text-gray-400' : 'bg-white border-slate-200 text-slate-500'}`}>
                  <FiHeadphones size={14} />
                </div>
              )}

              {/* Mesaj Balonu */}
              <div className={`max-w-[80%] md:max-w-[60%] p-4 rounded-2xl text-sm leading-relaxed shadow-sm
                ${isMe 
                  ? `${themeClasses.bg} text-white rounded-br-none shadow-md` 
                  : isDark 
                    ? "bg-gray-800 text-gray-200 rounded-bl-none border border-white/5" 
                    : "bg-white text-slate-700 rounded-bl-none border border-slate-200" 
                }`}
              >
                <p>{msg.message}</p>
                <p className={`text-[10px] mt-2 text-right opacity-70 ${isMe ? "text-white" : isDark ? "text-gray-400" : "text-slate-400"}`}>
                  {/* Saat formatı dile göre değişir (TR/EN) */}
                  {new Date(msg.created_at).toLocaleTimeString(i18n.language === 'en' ? 'en-US' : 'tr-TR', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>

              {/* Avatar  */}
              {isMe && (
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-gradient-to-br ${themeClasses.from} ${themeClasses.to} text-white shadow-md border-2 border-white/20`}>
                  <FiUser size={14} />
                </div>
              )}
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* INPUT ALANI (Sabit Alt) */}
      <div className={`p-4 border-t sticky bottom-0 z-20 
        ${isDark ? 'bg-black border-white/10' : 'bg-white border-slate-200'}`}>
        
        <form onSubmit={handleReply} className="max-w-4xl mx-auto flex gap-3">
          <input
            type="text"
            placeholder={ticket.status === 'closed' ? t('ticket.placeholder_closed') : t('ticket.placeholder_reply')} // "Bu talep kapatılmıştır" / "Bir yanıt yaz..."
            className={`flex-1 rounded-xl px-4 py-3 outline-none transition disabled:opacity-50 border
            ${isDark 
              ? `bg-gray-900 border-white/10 focus:border-${themeClasses.border}/50 text-white placeholder-gray-500` 
              : `bg-slate-50 border-slate-200 focus:border-${themeClasses.border} focus:ring-1 focus:${themeClasses.ring} text-slate-800 placeholder-slate-400 shadow-inner`}`}
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            disabled={ticket.status === 'closed'}
          />
          
          <button 
            type="submit" 
            disabled={ticket.status === 'closed'}
            className={`p-3 rounded-xl text-white transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:scale-105 ${themeClasses.bg} ${themeClasses.bgHover}`}
          >
            <FiSend size={20} />
          </button>
        </form>
      </div>

    </div>
  );
}