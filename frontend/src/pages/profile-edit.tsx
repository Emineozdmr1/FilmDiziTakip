import { useEffect, useState } from "react";
import { backendApi } from "../services/api";
import { useNavigate } from "react-router-dom";
import { FiUser, FiAtSign, FiMail, FiArrowLeft, FiUpload, FiSave, FiLock, FiCheckCircle, FiAlertCircle } from "react-icons/fi";
import { useTranslation } from "react-i18next"; 
import { useTheme } from "../context/ThemeContext";

const SERVER_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

export default function ProfileEdit() {
  const { themeClasses, baseClasses, isDark } = useTheme(); 
  const { t } = useTranslation(); 
  const navigate = useNavigate();

  const [user, setUser] = useState<any>(null);
  const [avatar, setAvatar] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isPrivate, setIsPrivate] = useState(false);

  // 🔔 BİLDİRİM STATE'LERİ 
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    backendApi.get("/profile")
      .then((res) => {
        setUser(res.data.user);
        setIsPrivate(res.data.user.is_private === 1);
        setPreview(
          res.data.user.avatar
            ? `${SERVER_URL}/uploads/${res.data.user.avatar}`
            : null
        );
      });
  }, []);

  const handleAvatarChange = (file: File | null) => {
    if (!file) return;
    setAvatar(file);
    const url = URL.createObjectURL(file);
    setPreview(url);
  };

  // ✨ BİLDİRİM GÖSTERME FONKSİYONU
  const showNotification = (msg: string, error = false) => {
      setToastMessage(msg);
      setIsError(error);
      setShowToast(true);
      
      // 3 saniye sonra bildirimi gizle
      setTimeout(() => setShowToast(false), 3000);
  };

  const handleSave = async () => {
    const formData = new FormData();
    formData.append("first_name", user.first_name);
    formData.append("last_name", user.last_name);
    formData.append("username", user.username);
    formData.append("email", user.email);
    formData.append("isPrivate", String(isPrivate)); 

    if (avatar) formData.append("avatar", avatar);

    try {
      await backendApi.put("/profile/edit", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      
      showNotification(t('profile.update_success')); 
      
      // 1.5 saniye sonra profile yönlendir 
      setTimeout(() => navigate("/profile"), 1500);

    } catch (error) {
      console.error(error);
      showNotification(t('common.error'), true); 
    }
  };

  if (!user) {
    return (
      <div className={`w-full h-screen flex items-center justify-center ${baseClasses.text} ${baseClasses.bg}`}>
        <div className="animate-pulse">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen relative overflow-hidden transition-colors duration-500`}>
      
      {/*  TOAST BİLDİRİMİ  */}
      <div className={`fixed top-24 right-6 z-[100] transition-all duration-500 transform ${showToast ? 'translate-x-0 opacity-100' : 'translate-x-10 opacity-0 pointer-events-none'}`}>
          <div className={`flex items-center gap-3 p-4 rounded-2xl shadow-2xl backdrop-blur-md border 
              ${isError 
                  ? (isDark ? 'bg-red-900/80 border-red-500/30 text-white' : 'bg-red-50 border-red-200 text-red-800')
                  : (isDark ? 'bg-green-900/80 border-green-500/30 text-white' : 'bg-white border-green-200 text-slate-800')
              }`}>
              {isError ? <FiAlertCircle className="text-xl" /> : <FiCheckCircle className="text-green-500 text-xl" />}
              <span className="font-bold text-sm">{toastMessage}</span>
          </div>
      </div>

      {/* 🌟 AMBIENT BACKGROUND */}
      <div className={`absolute top-0 left-0 w-full h-[600px] pointer-events-none z-0 transition-opacity duration-700
          ${isDark ? 'opacity-40' : 'opacity-20'} 
          bg-gradient-to-b ${themeClasses.from} via-transparent to-transparent`} 
      />

      <div className="relative z-10 pt-32 pb-12 px-6 max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-10">

        {/* SOL: AVATAR DÜZENLEME */}
        <div className={`backdrop-blur-md border rounded-2xl p-8 shadow-2xl flex flex-col items-center transition-all duration-300
          ${isDark 
            ? 'bg-gray-900/60 border-white/10' 
            : 'bg-white border-slate-200 shadow-slate-200'}`}>
          
          <div className="relative group">
            {preview ? (
                <img
                src={preview}
                alt="avatar"
                className={`w-40 h-40 rounded-full object-cover border-4 ${themeClasses.border} shadow-2xl`}
                />
            ) : (
                <div className={`w-40 h-40 rounded-full bg-gradient-to-br ${themeClasses.from} ${themeClasses.to} flex items-center justify-center text-6xl font-bold shadow-xl text-white`}>
                    {user.first_name.charAt(0).toUpperCase()}
                </div>
            )}

            <label className={`absolute bottom-2 right-2 ${themeClasses.bg} ${themeClasses.bgHover} p-3 rounded-full cursor-pointer transition shadow-lg text-white group-hover:scale-110`}>
              <FiUpload />
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleAvatarChange(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <h2 className={`text-2xl font-bold mt-6 text-center ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {user.first_name} {user.last_name}
          </h2>
          <p className={`${themeClasses.text} text-sm font-medium`}>@{user.username}</p>
          
          <div className={`mt-6 w-full border-t pt-4 text-center text-xs ${isDark ? 'border-white/10 text-gray-500' : 'border-slate-200 text-slate-400'}`}>
            {t('profile.avatar_hint')}
          </div>
        </div>

        {/* SAĞ: FORM ALANI */}
        <div className={`md:col-span-2 backdrop-blur-md border rounded-2xl shadow-2xl p-8 md:p-10 space-y-6 transition-all duration-300
          ${isDark 
            ? 'bg-gray-900/60 border-white/10' 
            : 'bg-white border-slate-200 shadow-slate-200'}`}>

          <div className={`border-b pb-4 mb-2 ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
              <h1 className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{t('profile.edit_profile')}</h1>
              <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>{t('profile.edit_subtitle')}</p>
          </div>

          {/* Ad */}
          <div>
            <label className={`text-sm ml-1 ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>{t('profile.first_name')}</label>
            <div className={`flex items-center p-4 rounded-xl border transition-all mt-1 focus-within:ring-1 focus-within:${themeClasses.ring}
              ${isDark 
                ? `bg-black/40 border-white/10 focus-within:${themeClasses.border}` 
                : `bg-slate-50 border-slate-200 focus-within:${themeClasses.border}`}`}>
              <FiUser className={`${themeClasses.text} mr-3 text-xl`} />
              <input
                className={`bg-transparent w-full outline-none font-medium ${isDark ? 'text-white' : 'text-slate-800'}`}
                value={user.first_name}
                onChange={(e) => setUser({ ...user, first_name: e.target.value })}
              />
            </div>
          </div>

          {/* Soyad */}
          <div>
            <label className={`text-sm ml-1 ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>{t('profile.last_name')}</label>
            <div className={`flex items-center p-4 rounded-xl border transition-all mt-1 focus-within:ring-1 focus-within:${themeClasses.ring}
              ${isDark 
                ? `bg-black/40 border-white/10 focus-within:${themeClasses.border}` 
                : `bg-slate-50 border-slate-200 focus-within:${themeClasses.border}`}`}>
              <FiUser className={`${themeClasses.text} mr-3 text-xl`} />
              <input
                className={`bg-transparent w-full outline-none font-medium ${isDark ? 'text-white' : 'text-slate-800'}`}
                value={user.last_name}
                onChange={(e) => setUser({ ...user, last_name: e.target.value })}
              />
            </div>
          </div>

          {/* Kullanıcı adı */}
          <div>
            <label className={`text-sm ml-1 ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>{t('profile.username')}</label>
            <div className={`flex items-center p-4 rounded-xl border transition-all mt-1 focus-within:ring-1 focus-within:${themeClasses.ring}
              ${isDark 
                ? `bg-black/40 border-white/10 focus-within:${themeClasses.border}` 
                : `bg-slate-50 border-slate-200 focus-within:${themeClasses.border}`}`}>
              <FiAtSign className={`${themeClasses.text} mr-3 text-xl`} />
              <input
                className={`bg-transparent w-full outline-none font-medium ${isDark ? 'text-white' : 'text-slate-800'}`}
                value={user.username}
                onChange={(e) => setUser({ ...user, username: e.target.value })}
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className={`text-sm ml-1 ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>{t('profile.email')}</label>
            <div className={`flex items-center p-4 rounded-xl border transition-all mt-1 focus-within:ring-1 focus-within:${themeClasses.ring}
              ${isDark 
                ? `bg-black/40 border-white/10 focus-within:${themeClasses.border}` 
                : `bg-slate-50 border-slate-200 focus-within:${themeClasses.border}`}`}>
              <FiMail className={`${themeClasses.text} mr-3 text-xl`} />
              <input
                className={`bg-transparent w-full outline-none font-medium ${isDark ? 'text-white' : 'text-slate-800'}`}
                value={user.email}
                onChange={(e) => setUser({ ...user, email: e.target.value })}
              />
            </div>
          </div>

          {/* GİZLİ HESAP AYARI */}
          <div 
            className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-all mt-4
            ${isPrivate 
                ? (isDark ? 'border-green-500/50 bg-green-500/10' : 'border-green-300 bg-green-50') 
                : (isDark ? 'border-white/10 bg-black/40' : 'border-slate-200 bg-slate-50')}`}
            onClick={() => setIsPrivate(!isPrivate)}
          >
            <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${isPrivate ? 'bg-green-500 text-white' : 'bg-gray-500/20 text-gray-500'}`}>
                    <FiLock size={20} />
                </div>
                <div>
                    <h4 className={`font-bold ${isDark ? 'text-white' : 'text-black'}`}>Gizli Hesap</h4>
                    <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>Profilini sadece seni takip edenler görebilir.</p>
                </div>
            </div>
            
            <div className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 flex items-center ${isPrivate ? 'bg-green-500 justify-end' : 'bg-gray-600 justify-start'}`}>
                <div className="w-4 h-4 bg-white rounded-full shadow-md" />
            </div>
          </div>

          {/* Aksiyon Butonları */}
          <div className="flex gap-4 pt-6">
            <button
              onClick={() => navigate("/profile")}
              className={`flex items-center gap-2 border px-6 py-3 rounded-xl transition font-semibold
              ${isDark 
                ? 'bg-white/5 border-white/10 hover:bg-white/10 text-gray-300' 
                : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-600'}`}
            >
              <FiArrowLeft /> {t('common.cancel')}
            </button>

            <button
              onClick={handleSave}
              className={`flex-1 flex items-center justify-center gap-2 ${themeClasses.bg} ${themeClasses.bgHover} text-white font-bold py-3 rounded-xl transition shadow-lg ${themeClasses.shadow}`}
            >
              <FiSave /> {t('common.save')}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}