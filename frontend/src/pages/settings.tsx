import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { backendApi } from "../services/api";
import { useTranslation } from "react-i18next"; 
import { 
  FiSettings, FiLayout, FiUser, FiLogOut, FiGrid, FiList, FiMaximize, 
  FiFilter, FiDroplet, FiGlobe, FiMoon, FiSun, FiCheckCircle, FiSave, FiAlertCircle, FiX 
} from "react-icons/fi";
import { useTheme } from "../context/ThemeContext";

export default function Settings() {
  const navigate = useNavigate();
  //  Temayı ve Rengi sıfırlamak için fonksiyonları aldık
  const { color, setColor, isDark, themeClasses, baseClasses, setThemeMode } = useTheme();
  const { t, i18n } = useTranslation(); 

  const [saving, setSaving] = useState(false);

  //  TOAST BİLDİRİM STATE'LERİ
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<'success' | 'error'>('success');

  const triggerToast = (message: string, type: 'success' | 'error') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  //  AYARLAR STATE (Tarayıcı hafızasından çek)
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem("appSettings");
    return saved ? JSON.parse(saved) : {
      viewMode: "grid",       
      borderRadius: "xl",     
      defaultSort: "date",    
      adultContent: false,    
      language: i18n.language || "tr", 
    };
  });

  // State değişince tarayıcı hafızasını güncelle
  useEffect(() => {
    const fullSettings = { ...settings, accentColor: color, darkMode: isDark };
    localStorage.setItem("appSettings", JSON.stringify(fullSettings));
  }, [settings, color, isDark]);

  const handleLanguageChange = (lang: string) => {
    i18n.changeLanguage(lang); 
    updateSetting("language", lang); 
  };

  const updateSetting = (key: string, value: any) => {
    setSettings((prev: any) => ({ ...prev, [key]: value }));
  };

  //  AYARLARI VERİTABANINA KAYDETME 
  const saveSettingsToBackend = async () => {
    const token = localStorage.getItem("token");
    if (!token) return triggerToast(t('auth.login_required') || "Lütfen önce giriş yapın.", "error");

    setSaving(true);
    try {
        await backendApi.put("/user/settings", {
            theme: isDark ? 'dark' : 'light',
            language: i18n.language,
            color: color 
        });

        triggerToast("Ayarlar başarıyla kaydedildi! 🎉", "success");
    } catch (error) {
        console.error("Ayarlar kaydedilemedi:", error);
        triggerToast("Kaydedilirken bir hata oluştu.", "error");
    } finally {
        setSaving(false);
    }
  };

  const handleLogout = () => {
    // 1. Kimlik bilgilerini sil
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    // 2. 🚨 ESKİ AYARLARI SİL
    localStorage.removeItem("appSettings"); 

    setThemeMode(true); 
    setColor('red');

    // 4. Login sayfasına gönder
    navigate("/login");
  };

  const colors = [
    { id: "red", bg: "bg-red-600", label: t('settings.colors.red') },
    { id: "purple", bg: "bg-purple-600", label: t('settings.colors.purple') },
    { id: "blue", bg: "bg-blue-600", label: t('settings.colors.blue') },
    { id: "yellow", bg: "bg-yellow-500", label: t('settings.colors.yellow') },
  ];

  const viewOptions = [
    { id: "grid", icon: <FiGrid size={28} />, label: t('settings.view_modes.grid'), desc: t('settings.view_modes.grid_desc') },
    { id: "list", icon: <FiList size={28} />, label: t('settings.view_modes.list'), desc: t('settings.view_modes.list_desc') },
    { id: "compact", icon: <FiMaximize size={28} />, label: t('settings.view_modes.wall'), desc: t('settings.view_modes.wall_desc') },
  ];

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen relative overflow-hidden transition-colors duration-500`}>
      
      {/* TOAST BİLDİRİMİ */}
      <div className={`fixed top-24 right-5 z-50 transition-all duration-500 transform ${showToast ? 'translate-x-0 opacity-100' : 'translate-x-10 opacity-0 pointer-events-none'}`}>
        <div className={`flex items-center gap-3 p-4 rounded-xl shadow-2xl border backdrop-blur-md max-w-sm
          ${toastType === 'success' 
            ? (isDark ? 'bg-green-900/80 border-green-500/30 text-white' : 'bg-white border-green-200 text-slate-800')
            : (isDark ? 'bg-red-900/80 border-red-500/30 text-white' : 'bg-white border-red-200 text-slate-800')
          }`}>
          <div className={`p-2 rounded-full text-white ${toastType === 'success' ? 'bg-green-500' : 'bg-red-500'}`}>
            {toastType === 'success' ? <FiCheckCircle size={20} /> : <FiAlertCircle size={20} />}
          </div>
          <div className="flex-1">
            <h4 className="font-bold text-sm">{toastType === 'success' ? 'Başarılı' : 'Hata'}</h4>
            <p className="text-xs opacity-90">{toastMessage}</p>
          </div>
          <button onClick={() => setShowToast(false)} className="opacity-60 hover:opacity-100"><FiX size={18} /></button>
        </div>
      </div>

      <div className={`absolute top-0 left-0 w-full h-[600px] pointer-events-none z-0 transition-opacity duration-700
          ${isDark ? 'opacity-40' : 'opacity-20'} 
          bg-gradient-to-b ${themeClasses.from} via-transparent to-transparent`} 
      />

      <div className="relative z-10 pt-32 pb-12 px-6 max-w-4xl mx-auto">
        
        {/* HEADER */}
        <div className={`flex items-center gap-4 mb-10 border-b pb-6 
          ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
          <div className={`p-4 rounded-2xl border shadow-lg
            ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-slate-200'}`}>
            <FiSettings className={`text-3xl ${themeClasses.text}`} />
          </div>
          <div>
            <h1 className={`text-4xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{t('settings.title')}</h1>
            <p className={`${isDark ? 'text-gray-400' : 'text-slate-500'} mt-1`}>{t('settings.subtitle')}</p>
          </div>
        </div>

        <div className="space-y-8">

          {/* GÖRÜNÜM & TEMA */}
          <section className={`backdrop-blur-md border rounded-2xl p-6 md:p-8 shadow-sm transition-colors duration-300
            ${isDark ? 'bg-gray-900/60 border-white/10' : 'bg-white border-slate-200'}`}>
            
            <h2 className={`text-xl font-bold flex items-center gap-2 mb-6 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              <FiLayout className={themeClasses.text} /> {t('settings.appearance')}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                <div 
                    onClick={() => setThemeMode(true)}
                    className={`relative cursor-pointer p-4 rounded-xl border flex items-center gap-4 transition-all
                    ${isDark 
                        ? `${themeClasses.bg} border-transparent text-white shadow-lg` 
                        : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"}`}
                >
                    <FiMoon size={24} />
                    <span className="font-bold">Karanlık Mod</span>
                    {isDark && <FiCheckCircle className="absolute top-4 right-4 text-white" />}
                </div>

                <div 
                    onClick={() => setThemeMode(false)}
                    className={`relative cursor-pointer p-4 rounded-xl border flex items-center gap-4 transition-all
                    ${!isDark 
                        ? `${themeClasses.bg} border-transparent text-white shadow-lg` 
                        : "bg-white/5 border-white/10 text-gray-400 hover:bg-white/10"}`}
                >
                    <FiSun size={24} />
                    <span className="font-bold">Aydınlık Mod</span>
                    {!isDark && <FiCheckCircle className="absolute top-4 right-4 text-white" />}
                </div>
            </div>

            <div className={`border-b mb-8 ${isDark ? 'border-white/5' : 'border-slate-100'}`} />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {viewOptions.map((option) => (
                <button 
                  key={option.id}
                  onClick={() => updateSetting("viewMode", option.id)}
                  className={`p-4 rounded-xl border flex flex-col items-center gap-3 transition-all duration-300
                    ${settings.viewMode === option.id 
                      ? `${themeClasses.bg} text-white border-transparent shadow-lg transform scale-[1.02]` 
                      : isDark 
                        ? "bg-black/40 border-white/10 text-gray-400 hover:bg-white/5 hover:text-white"
                        : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900"}`}
                >
                  {option.icon}
                  <div className="text-center">
                    <span className="block font-bold">{option.label}</span>
                    <span className="text-xs opacity-80">{option.desc}</span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* DİL AYARLARI */}
          <section className={`backdrop-blur-md border rounded-2xl p-6 md:p-8 shadow-sm transition-colors duration-300
            ${isDark ? 'bg-gray-900/60 border-white/10' : 'bg-white border-slate-200'}`}>
            <h2 className={`text-xl font-bold flex items-center gap-2 mb-6 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              <FiGlobe className={themeClasses.text} /> {t('settings.language')}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div 
                    onClick={() => handleLanguageChange('tr')}
                    className={`relative cursor-pointer p-4 rounded-xl border flex items-center gap-3 transition-all
                    ${i18n.language === 'tr' 
                        ? `${themeClasses.border} bg-${color}-500/10` 
                        : isDark ? "bg-black/20 border-white/10" : "bg-slate-50 border-slate-200"}`}
                >
                    <span className="text-2xl">🇹🇷</span>
                    <div>
                        <span className={`block font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Türkçe</span>
                        <span className="text-xs opacity-60">Uygulamayı Türkçe kullan.</span>
                    </div>
                    {i18n.language === 'tr' && <FiCheckCircle className={`absolute top-4 right-4 ${themeClasses.text}`} />}
                </div>

                <div 
                    onClick={() => handleLanguageChange('en')}
                    className={`relative cursor-pointer p-4 rounded-xl border flex items-center gap-3 transition-all
                    ${i18n.language === 'en' 
                        ? `${themeClasses.border} bg-${color}-500/10` 
                        : isDark ? "bg-black/20 border-white/10" : "bg-slate-50 border-slate-200"}`}
                >
                    <span className="text-2xl">🇺🇸</span>
                    <div>
                        <span className={`block font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>English</span>
                        <span className="text-xs opacity-60">Use the app in English.</span>
                    </div>
                    {i18n.language === 'en' && <FiCheckCircle className={`absolute top-4 right-4 ${themeClasses.text}`} />}
                </div>
            </div>
          </section>

          {/* İÇERİK FİLTRELERİ */}
          <section className={`backdrop-blur-md border rounded-2xl p-6 md:p-8 shadow-sm transition-colors duration-300
            ${isDark ? 'bg-gray-900/60 border-white/10' : 'bg-white border-slate-200'}`}>
            <h2 className={`text-xl font-bold flex items-center gap-2 mb-6 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              <FiFilter className={themeClasses.text} /> {t('settings.content')}
            </h2>

            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{t('settings.sort.label')}</p>
                  <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-slate-500'}`}>{t('settings.sort.desc')}</p>
                </div>
                <select 
                  value={settings.defaultSort}
                  onChange={(e) => updateSetting("defaultSort", e.target.value)}
                  className={`border rounded-lg px-3 py-2 text-sm outline-none transition
                    ${isDark 
                      ? 'bg-black border-white/20 text-white focus:border-white' 
                      : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-slate-400'}`}
                >
                  <option value="date">{t('settings.sort.newest')}</option>
                  <option value="rating">{t('settings.sort.rating')}</option>
                  <option value="az">{t('settings.sort.alphabetical')}</option>
                </select>
              </div>

              <div className={`border-b ${isDark ? 'border-white/5' : 'border-slate-100'}`} />

              <div className="flex items-center justify-between">
                <div>
                  <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{t('settings.adult.label')}</p>
                  <p className={`text-sm ${isDark ? 'text-gray-500' : 'text-slate-500'}`}>{t('settings.adult.desc')}</p>
                </div>
                <ToggleSwitch 
                  isOn={settings.adultContent} 
                  onToggle={() => updateSetting("adultContent", !settings.adultContent)} 
                  themeClasses={themeClasses}
                />
              </div>
            </div>
          </section>

          {/* TEMA RENGİ */}
          <section className={`backdrop-blur-md border rounded-2xl p-6 md:p-8 shadow-sm transition-colors duration-300
            ${isDark ? 'bg-gray-900/60 border-white/10' : 'bg-white border-slate-200'}`}>
            <h2 className={`text-xl font-bold flex items-center gap-2 mb-6 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              <FiDroplet className={themeClasses.text} /> {t('settings.theme')}
            </h2>
            
            <div className="flex flex-wrap gap-4">
              {colors.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setColor(c.id)}
                  className={`flex items-center gap-3 px-5 py-3 rounded-xl border transition-all duration-300
                    ${color === c.id 
                      ? `${c.bg} border-transparent text-white shadow-lg scale-105` 
                      : isDark 
                        ? "bg-black border-white/10 text-gray-400 hover:bg-white/5 hover:text-white"
                        : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}
                >
                  <div className={`w-4 h-4 rounded-full ${c.bg} border border-white/20`} />
                  <span className="font-medium">{c.label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* HESAP YÖNETİMİ & BUTONLAR */}
          <section className={`backdrop-blur-md border rounded-2xl p-6 md:p-8 shadow-sm transition-colors duration-300
            ${isDark ? 'bg-gray-900/60 border-white/10' : 'bg-white border-slate-200'}`}>
            <h2 className={`text-xl font-bold flex items-center gap-2 mb-6 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              <FiUser className={themeClasses.text} /> {t('settings.account')}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <button onClick={() => navigate("/profile-edit")} className={`flex items-center justify-between p-4 rounded-xl transition
                ${isDark ? 'bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white' : 'bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-slate-900'}`}>
                <span>{t('profile.edit_profile')}</span> <span className="text-lg">→</span>
              </button>
              
              <button onClick={() => navigate("/change-password")} className={`flex items-center justify-between p-4 rounded-xl transition
                ${isDark ? 'bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white' : 'bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-slate-900'}`}>
                <span>{t('profile.change_password')}</span> <span className="text-lg">→</span>
              </button>
            </div>

            <div className="flex flex-col gap-3">
                <button 
                    onClick={saveSettingsToBackend}
                    disabled={saving}
                    className={`w-full flex items-center justify-center gap-2 p-4 rounded-xl font-bold text-white transition shadow-lg transform active:scale-[0.98]
                    ${themeClasses.bg} ${themeClasses.bgHover} ${saving ? 'opacity-70 cursor-not-allowed' : ''}`}
                >
                    <FiSave size={20} />
                    {saving ? "Kaydediliyor..." : "Ayarları Hesabıma Kaydet"}
                </button>

                <button 
                    onClick={handleLogout}
                    className="w-full flex items-center justify-center gap-2 p-4 bg-red-500/10 border border-red-500/20 rounded-xl hover:bg-red-500/20 text-red-500 transition font-bold"
                >
                    <FiLogOut /> {t('navbar.logout')}
                </button>
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}

function ToggleSwitch({ isOn, onToggle, themeClasses }: { isOn: boolean; onToggle: () => void, themeClasses: any }) {
  return (
    <div 
      onClick={onToggle}
      className={`w-12 h-7 flex items-center rounded-full p-1 cursor-pointer transition-colors duration-300 ${
        isOn ? themeClasses.bg : "bg-gray-400"
      }`}
    >
      <div 
        className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform duration-300 ease-in-out ${
          isOn ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </div>
  );
}