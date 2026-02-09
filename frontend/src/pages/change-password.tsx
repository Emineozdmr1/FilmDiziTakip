import { useState } from "react";
import { backendApi } from "../services/api";
import { FiLock, FiArrowLeft, FiShield, FiCheckCircle, FiAlertCircle, FiX } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next"; 
import { useTheme } from "../context/ThemeContext";

export default function ChangePassword() {
  const { themeClasses, baseClasses, isDark } = useTheme(); 
  const { t } = useTranslation(); 
  const navigate = useNavigate();

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPassword2, setNewPassword2] = useState("");
  const [loading, setLoading] = useState(false);

  // 🔔 TOAST BİLDİRİM STATE'LERİ
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<'success' | 'error'>('success');

  const triggerToast = (message: string, type: 'success' | 'error') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 4000);
  };

  const handleSubmit = async () => {
    if (!oldPassword || !newPassword || !newPassword2) {
        triggerToast("Lütfen tüm alanları doldurun.", "error");
        return;
    }

    if (newPassword !== newPassword2) {
        triggerToast(t('auth.password_mismatch'), "error"); 
        return;
    }

    setLoading(true);
    

    try {
      await backendApi.put("/change-password", { oldPassword, newPassword });

      triggerToast(t('auth.password_success'), "success"); 
      
      setTimeout(() => {
          navigate("/profile");
      }, 2000);

    } catch (err: any) {
      triggerToast(err.response?.data?.message || t('common.error'), "error");
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen relative overflow-hidden transition-colors duration-500`}>
      
      {/* 🔔 CUSTOM TOAST NOTIFICATION */}
      <div className={`fixed top-24 right-5 z-[60] transition-all duration-500 transform ${showToast ? 'translate-x-0 opacity-100' : 'translate-x-10 opacity-0 pointer-events-none'}`}>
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
          <button onClick={() => setShowToast(false)}><FiX size={18} /></button>
        </div>
      </div>

      {/* 🌟 AMBIENT BACKGROUND */}
      <div className={`absolute top-0 left-0 w-full h-[600px] pointer-events-none z-0 transition-opacity duration-700
          ${isDark ? 'opacity-40' : 'opacity-20'} 
          bg-gradient-to-b ${themeClasses.from} via-transparent to-transparent`} 
      />

      <div className="relative z-10 pt-32 pb-12 px-6 max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-10">

        {/* SOL BÖLÜM – BİLGİ KARTI */}
        <div className={`backdrop-blur-md border rounded-2xl p-8 shadow-2xl flex flex-col items-center text-center transition-all duration-300
          ${isDark 
            ? 'bg-gray-900/60 border-white/10' 
            : 'bg-white border-slate-200 shadow-slate-200'}`}>
          
          <div className={`p-4 rounded-full mb-4 border
            ${isDark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
             <FiShield className={`${themeClasses.text} text-4xl`} />
          </div>

          <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{t('auth.security')}</h2>
          <p className={`text-sm mt-3 leading-relaxed ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
            {t('auth.security_desc')}
          </p>

          <button
            onClick={() => navigate("/profile")}
            className={`mt-8 w-full border py-3 rounded-xl font-semibold transition flex items-center justify-center gap-2
            ${isDark 
              ? 'bg-white/5 border-white/10 text-white hover:bg-white/10' 
              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'}`}
          >
            <FiArrowLeft /> {t('auth.profile_back')}
          </button>
        </div>

        {/* SAĞ BÖLÜM – ŞİFRE FORMU */}
        <div className={`md:col-span-2 backdrop-blur-md border rounded-2xl shadow-2xl p-8 md:p-10 space-y-6 transition-all duration-300
          ${isDark 
            ? 'bg-gray-900/60 border-white/10' 
            : 'bg-white border-slate-200 shadow-slate-200'}`}>

          <div className={`border-b pb-4 mb-2 ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
             <h1 className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{t('profile.change_password')}</h1>
             <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>{t('auth.change_password_desc')}</p>
          </div>

          {/* Eski Şifre */}
          <div>
            <label className={`text-sm ml-1 ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>{t('auth.old_password')}</label>
            <div className={`flex items-center p-4 rounded-xl border transition-all mt-1 focus-within:ring-1 focus-within:${themeClasses.ring}
              ${isDark 
                ? `bg-black/40 border-white/10 focus-within:${themeClasses.border}` 
                : `bg-slate-50 border-slate-200 focus-within:${themeClasses.border}`}`}>
              <FiLock className={`${themeClasses.text} mr-3 text-xl`} />
              <input
                type="password"
                className={`bg-transparent w-full outline-none placeholder-opacity-50 ${isDark ? 'text-white placeholder-gray-500' : 'text-slate-800 placeholder-slate-400'}`}
                placeholder="••••••••"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
              />
            </div>
          </div>

          {/* Yeni Şifre */}
          <div>
            <label className={`text-sm ml-1 ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>{t('auth.new_password')}</label>
            <div className={`flex items-center p-4 rounded-xl border transition-all mt-1 focus-within:ring-1 focus-within:${themeClasses.ring}
              ${isDark 
                ? `bg-black/40 border-white/10 focus-within:${themeClasses.border}` 
                : `bg-slate-50 border-slate-200 focus-within:${themeClasses.border}`}`}>
              <FiLock className={`${themeClasses.text} mr-3 text-xl`} />
              <input
                type="password"
                className={`bg-transparent w-full outline-none placeholder-opacity-50 ${isDark ? 'text-white placeholder-gray-500' : 'text-slate-800 placeholder-slate-400'}`}
                placeholder={t('auth.new_password')}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
          </div>

          {/* Yeni Şifre Tekrar */}
          <div>
            <label className={`text-sm ml-1 ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>{t('auth.new_password_confirm')}</label>
            <div className={`flex items-center p-4 rounded-xl border transition-all mt-1 focus-within:ring-1 focus-within:${themeClasses.ring}
              ${isDark 
                ? `bg-black/40 border-white/10 focus-within:${themeClasses.border}` 
                : `bg-slate-50 border-slate-200 focus-within:${themeClasses.border}`}`}>
              <FiLock className={`${themeClasses.text} mr-3 text-xl`} />
              <input
                type="password"
                className={`bg-transparent w-full outline-none placeholder-opacity-50 ${isDark ? 'text-white placeholder-gray-500' : 'text-slate-800 placeholder-slate-400'}`}
                placeholder={t('auth.new_password_confirm')}
                value={newPassword2}
                onChange={(e) => setNewPassword2(e.target.value)}
              />
            </div>
          </div>

          {/* Buton */}
          <button
            onClick={handleSubmit}
            disabled={loading}
            className={`w-full ${themeClasses.bg} ${themeClasses.bgHover} py-4 rounded-xl text-white font-bold transition shadow-lg ${themeClasses.shadow} mt-4 disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {loading ? "Güncelleniyor..." : t('auth.update_password')}
          </button>
        </div>

      </div>
    </div>
  );
}