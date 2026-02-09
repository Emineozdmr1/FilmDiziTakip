import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiSearch, FiMessageCircle, FiMail, FiUser, FiShield, FiChevronDown, FiLifeBuoy, FiArrowRight, FiSettings, FiList, FiFilm, FiPlayCircle } from "react-icons/fi";
import { useTranslation } from "react-i18next"; 
import { useTheme } from "../context/ThemeContext";

export default function Help() {
  const { themeClasses, baseClasses, color, isDark } = useTheme(); 
  const { t } = useTranslation(); 
  const navigate = useNavigate();

  // 🔍 Arama State'i
  const [searchQuery, setSearchQuery] = useState("");

  // 📝 Soru Bankası (Veri Seti)
  const faqData = [
    { id: 1, q: 'help.faq.q1', a: 'help.faq.a1', tags: ['hesap', 'account', 'giriş'] },
    { id: 2, q: 'help.faq.q2', a: 'help.faq.a2', tags: ['şifre', 'password', 'güvenlik'] },
    { id: 3, q: 'help.faq.q3', a: 'help.faq.a3', tags: ['film', 'dizi', 'öneri'] },
    { id: 4, q: 'help.faq.q4', a: 'help.faq.a4', tags: ['liste', 'koleksiyon', 'kayıt'] },
  ];

  // 🔍 Filtreleme Fonksiyonu
  const filteredFaqs = faqData.filter(item => {
    const question = t(item.q).toLowerCase();
    const answer = t(item.a).toLowerCase();
    const query = searchQuery.toLowerCase();
    return question.includes(query) || answer.includes(query) || item.tags.some(tag => tag.includes(query));
  });

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen relative overflow-hidden transition-colors duration-500`}>
      
      {/* 🌟 AMBIENT BACKGROUND */}
      <div className={`absolute top-0 left-0 w-full h-[500px] pointer-events-none z-0 transition-opacity duration-700
          ${isDark ? 'opacity-40' : 'opacity-20'} 
          bg-gradient-to-b ${themeClasses.from} via-transparent to-transparent`} 
      />

      <div className="relative z-10 pt-32 pb-16 px-6 max-w-5xl mx-auto space-y-16">
        
        {/* ============================================== */}
        {/* 1. HERO BÖLÜMÜ (BAŞLIK + ARAMA) */}
        {/* ============================================== */}
        <div className="text-center space-y-6">
          <div className={`inline-flex p-4 rounded-full border mb-2 shadow-2xl transition-all duration-300 animate-bounce-slow
            ${isDark 
              ? `bg-white/5 border-white/10 shadow-${color}-900/20` 
              : `bg-white border-slate-200 shadow-${color}-200`}`}>
             <FiLifeBuoy className={`text-4xl ${themeClasses.text}`} />
          </div>
          
          <h1 className={`text-4xl md:text-6xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {t('help.title')}
          </h1>
          <p className={`text-lg max-w-2xl mx-auto ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
            {t('help.subtitle')}
          </p>

          {/* Arama Kutusu */}
          <div className="max-w-2xl mx-auto relative group">
            <FiSearch className={`absolute left-5 top-1/2 -translate-y-1/2 text-xl transition-colors z-10
              ${isDark ? 'text-gray-500 group-focus-within:text-white' : 'text-slate-400 group-focus-within:text-slate-800'}`} />
            
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('help.search_placeholder') || "Sorunuzu arayın (örn: şifre, liste, üyelik)..."}
              className={`w-full backdrop-blur-md border rounded-2xl py-4 pl-14 pr-6 text-lg outline-none transition-all duration-300 shadow-lg
              ${isDark 
                ? `bg-white/10 border-white/10 focus:bg-white/15 focus:border-${themeClasses.border}/50 text-white placeholder-gray-500` 
                : `bg-white border-slate-200 focus:border-${themeClasses.border} focus:ring-4 focus:ring-${color}-100 text-slate-800 placeholder-slate-400`}`}
            />
          </div>
        </div>

        {/* ============================================== */}
        {/* 2. HIZLI ERİŞİM KARTLARI */}
        {/* ============================================== */}
        <div className="grid md:grid-cols-3 gap-6">
          
          {/* HESAP -> Profilim Sayfasına Gider */}
          <HelpCard
            icon={<FiUser size={32} />}
            title={t('help.cards.account_title')} 
            desc={t('help.cards.account_desc')}
            onClick={() => navigate('/profile')} 
            themeClasses={themeClasses}
            isDark={isDark}
          />

          {/* İÇERİK -> Favorilere Gider */}
          <HelpCard
            icon={<FiFilm size={32} />}
            title="Favorilerim" 
            desc="Beğendiğin ve favorilerine eklediğin tüm içerikleri burada bulabilirsin."
            onClick={() => navigate('/favorites')} 
            themeClasses={themeClasses}
            isDark={isDark}
          />

          {/* GÜVENLİK -> Şifre Değiştirmeye Gider */}
          <HelpCard
            icon={<FiShield size={32} />}
            title={t('help.cards.security_title')}
            desc={t('help.cards.security_desc')}
            onClick={() => navigate('/change-password')} 
            themeClasses={themeClasses}
            isDark={isDark}
          />
        </div>

        {/* ============================================== */}
        {/* 3. SIK SORULAN SORULAR */}
        {/* ============================================== */}
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b pb-4 border-gray-200 dark:border-gray-800">
            <h2 className={`text-2xl font-bold flex items-center gap-3 ${isDark ? 'text-white' : 'text-slate-800'}`}>
               <span className={`w-2 h-8 rounded-full ${themeClasses.bg}`}></span>
               {searchQuery ? `${t('common.search_results')} (${filteredFaqs.length})` : t('help.faq_title')}
            </h2>
          </div>

          <div className="space-y-4">
            {filteredFaqs.length > 0 ? (
              filteredFaqs.map((faq) => (
                <FAQ
                  key={faq.id}
                  q={t(faq.q)}
                  a={t(faq.a)}
                  themeClasses={themeClasses}
                  isDark={isDark}
                />
              ))
            ) : (
              <div className={`text-center py-10 rounded-2xl border border-dashed ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-300 bg-slate-50'}`}>
                 <p className="opacity-60 mb-2">Aradığınız kriterlere uygun sonuç bulunamadı.</p>
                 <button onClick={() => navigate("/support/tickets/create")} className={`text-sm font-bold underline ${themeClasses.text}`}>
                   Destek Bileti Oluşturun
                 </button>
              </div>
            )}
          </div>
        </div>

        {/* ============================================== */}
        {/* 4. HIZLI İŞLEMLER (SHORTCUTS) */}
        {/* ============================================== */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <QuickLink icon={<FiPlayCircle />} label="İzleme Listem" to="/watchlist" navigate={navigate} isDark={isDark} />
            <QuickLink icon={<FiList />} label="Koleksiyonlar" to="/lists" navigate={navigate} isDark={isDark} />
            <QuickLink icon={<FiSettings />} label="Ayarlar" to="/settings" navigate={navigate} isDark={isDark} />
            <QuickLink icon={<FiMessageCircle />} label="Biletlerim" to="/support/tickets" navigate={navigate} isDark={isDark} />
        </div>

        {/* ============================================== */}
        {/* 5. İLETİŞİM KUTUSU */}
        {/* ============================================== */}
        <div className={`backdrop-blur-xl border rounded-3xl p-8 md:p-12 text-center space-y-6 relative overflow-hidden transition-all group
          ${isDark 
            ? 'bg-gray-900/60 border-white/10 hover:border-white/20' 
            : 'bg-white border-slate-200 shadow-xl hover:shadow-2xl'}`}>
          
          <div className={`absolute top-0 right-0 w-64 h-64 ${themeClasses.bg} opacity-5 blur-[100px] rounded-full pointer-events-none transition-transform group-hover:scale-150 duration-700`}></div>

          <h2 className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{t('help.contact.title')}</h2>
          <p className={`max-w-xl mx-auto ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
            {t('help.contact.desc')}
          </p>

          <div className="flex flex-col md:flex-row gap-4 justify-center pt-4">
            <button
              onClick={() => navigate("/support/tickets/create")}
              className={`px-8 py-4 rounded-xl font-bold text-white flex items-center justify-center gap-3 transition-all transform hover:scale-105 active:scale-95 shadow-lg shadow-indigo-500/30 ${themeClasses.bg}`}
            >
              <FiMessageCircle size={20} />
              {t('help.contact.create_ticket')}
            </button>

            <button
              onClick={() => window.location.href = "mailto:support@filmdizitakip.com"}
              className={`px-8 py-4 rounded-xl font-bold flex items-center justify-center gap-3 border transition-all hover:scale-105 active:scale-95
              ${isDark 
                ? 'bg-white/5 border-white/10 hover:bg-white/10 text-white' 
                : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'}`}
            >
              <FiMail size={20} />
              {t('help.contact.send_email')}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

// ===============================
// COMPONENTS (ALT BİLEŞENLER)
// ===============================

function HelpCard({ icon, title, desc, onClick, themeClasses, isDark }: { icon: any, title: string, desc: string, onClick: () => void, themeClasses: any, isDark: boolean }) {
  return (
    <div 
      onClick={onClick}
      className={`group border rounded-2xl p-8 cursor-pointer transition-all duration-300 hover:-translate-y-2 relative overflow-hidden
      ${isDark 
        ? `bg-gray-900/40 border-white/10 hover:bg-white/5 hover:border-${themeClasses.border}/50` 
        : `bg-white border-slate-200 hover:border-${themeClasses.border} hover:shadow-xl shadow-sm`}`}
    >
      <div className={`p-4 rounded-xl w-fit mb-4 transition-colors duration-300
        ${isDark 
          ? `bg-white/5 ${themeClasses.text} group-hover:${themeClasses.bg} group-hover:text-white` 
          : `bg-slate-50 ${themeClasses.text} group-hover:${themeClasses.bg} group-hover:text-white`}`}>
        {icon}
      </div>
      
      <h3 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>{title}</h3>
      <p className={`text-sm leading-relaxed ${isDark ? 'text-gray-400 group-hover:text-gray-300' : 'text-slate-500 group-hover:text-slate-600'}`}>{desc}</p>
      
      <FiArrowRight className={`absolute bottom-8 right-8 text-2xl opacity-0 -translate-x-4 group-hover:translate-x-0 group-hover:opacity-100 transition-all duration-300 ${isDark ? 'text-white' : themeClasses.text}`} />
    </div>
  );
}

function FAQ({ q, a, themeClasses, isDark }: { q: string, a: string, themeClasses: any, isDark: boolean }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div 
      className={`border rounded-xl overflow-hidden transition-all duration-300 
      ${isDark 
        ? `border-white/10 ${isOpen ? 'bg-white/5 border-white/20' : 'bg-transparent'}` 
        : `border-slate-200 ${isOpen ? 'bg-slate-50 border-slate-300' : 'bg-white hover:border-slate-300'}`}`}
    >
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex justify-between items-center p-5 text-left font-medium text-lg transition group"
      >
        <span className={`transition-colors ${isOpen ? themeClasses.text : (isDark ? "text-gray-200 group-hover:text-white" : "text-slate-700 group-hover:text-slate-900")}`}>
            {q}
        </span>
        <div className={`p-2 rounded-full transition-all duration-300 ${isOpen ? `${themeClasses.bg} text-white rotate-180` : (isDark ? "bg-white/10 text-gray-400" : "bg-slate-200 text-slate-500")}`}>
            <FiChevronDown />
        </div>
      </button>
      
      <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"}`}>
        <p className={`p-5 pt-0 text-sm leading-relaxed border-t border-dashed
          ${isDark ? 'text-gray-400 border-white/10' : 'text-slate-600 border-slate-200'}`}>
          {a}
        </p>
      </div>
    </div>
  );
}

function QuickLink({ icon, label, to, navigate, isDark }: any) {
    return (
        <button 
            onClick={() => navigate(to)}
            className={`flex flex-col items-center justify-center gap-2 p-4 rounded-xl border transition-all duration-200 group
            ${isDark 
                ? 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/20 text-gray-300 hover:text-white' 
                : 'bg-white border-slate-100 hover:border-slate-300 hover:shadow-md text-slate-600 hover:text-slate-900'}`}
        >
            <div className="text-xl opacity-70 group-hover:scale-110 transition-transform">{icon}</div>
            <span className="text-xs font-bold">{label}</span>
        </button>
    )
}