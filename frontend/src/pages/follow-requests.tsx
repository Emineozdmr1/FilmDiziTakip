import { useEffect, useState } from "react";
import { backendApi } from "../services/api";
import { useNavigate } from "react-router-dom";
import { FiArrowLeft, FiUserCheck, FiX, FiCheck, FiUser } from "react-icons/fi";
import { useTheme } from "../context/ThemeContext";
import { useTranslation } from "react-i18next";

const SERVER_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

export default function FollowRequests() {
  const { themeClasses, baseClasses, isDark } = useTheme();
  const { t } = useTranslation();
  const navigate = useNavigate();
  
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
        const res = await backendApi.get("/users/requests/pending");
        setRequests(res.data);
    } catch (err) {
        console.error(err);
    } finally {
        setLoading(false);
    }
  };

  const handleAction = async (followerId: number, action: 'accept' | 'decline') => {
      try {
          if (action === 'accept') {
              await backendApi.post(`/users/requests/${followerId}/accept`, {});
          } else {
              await backendApi.delete(`/users/requests/${followerId}/decline`);
          }
          // Listeden çıkar 
          setRequests(prev => prev.filter(req => req.id !== followerId));
      } catch (err) {
          alert("İşlem başarısız.");
      }
  };

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen relative overflow-hidden transition-colors duration-500`}>
        
        {/* Arka Plan Efekti */}
        <div className={`absolute top-0 left-0 w-full h-[500px] pointer-events-none z-0 transition-opacity duration-700
            ${isDark ? 'opacity-30' : 'opacity-10'} 
            bg-gradient-to-b ${themeClasses.from} via-transparent to-transparent`} 
        />

        <div className="relative z-10 pt-32 px-6 pb-12 max-w-2xl mx-auto">
            
            <div className="flex items-center gap-4 mb-8">
                <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-gray-500/20 transition">
                    <FiArrowLeft size={24} />
                </button>
                <h1 className="text-3xl font-black flex items-center gap-3">
                    <FiUserCheck /> Takip İstekleri
                </h1>
            </div>

            {loading ? (
                <div className="text-center py-20 opacity-50">Yükleniyor...</div>
            ) : requests.length === 0 ? (
                <div className={`flex flex-col items-center justify-center py-20 border-2 border-dashed rounded-3xl opacity-60
                    ${isDark ? 'border-white/10' : 'border-slate-300'}`}>
                    <div className={`p-4 rounded-full mb-4 ${isDark ? 'bg-white/5' : 'bg-slate-100'}`}>
                        <FiUserCheck size={32} className="opacity-50" />
                    </div>
                    <p className="text-lg font-bold">Hiç istek yok</p>
                    <p className="text-sm">Şu an bekleyen takip isteğin bulunmuyor.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {requests.map((req) => (
                        <div key={req.id} className={`flex items-center justify-between p-4 rounded-2xl border transition-all hover:shadow-lg animate-fade-in-up
                            ${isDark ? 'bg-gray-900/60 border-white/10 hover:bg-white/5' : 'bg-white border-slate-200 hover:border-slate-300'}`}>
                            
                            {/* Kullanıcı Bilgisi */}
                            <div className="flex items-center gap-4 cursor-pointer" onClick={() => navigate(`/user/${req.id}`)}>
                                {req.avatar ? (
                                    <img src={`${SERVER_URL}/uploads/${req.avatar}`} className="w-14 h-14 rounded-full object-cover border-2 border-white/10" />
                                ) : (
                                    <div className={`w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold text-white ${themeClasses.bg}`}>
                                        {req.first_name[0]}
                                    </div>
                                )}
                                <div>
                                    <h4 className="font-bold text-lg">{req.first_name} {req.last_name}</h4>
                                    <p className="text-xs opacity-60">@{req.username}</p>
                                </div>
                            </div>

                            {/* Onay/Red Butonları */}
                            <div className="flex items-center gap-3">
                                <button 
                                    onClick={() => handleAction(req.id, 'accept')}
                                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition shadow-lg shadow-blue-500/30 active:scale-95"
                                >
                                    <FiCheck /> Onayla
                                </button>
                                <button 
                                    onClick={() => handleAction(req.id, 'decline')}
                                    className={`p-3 rounded-xl border transition hover:scale-110 active:scale-95
                                    ${isDark ? 'bg-white/5 border-white/10 hover:text-red-500 hover:border-red-500' : 'bg-slate-50 border-slate-200 hover:text-red-500 hover:border-red-500'}`}
                                >
                                    <FiX size={20} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    </div>
  );
}