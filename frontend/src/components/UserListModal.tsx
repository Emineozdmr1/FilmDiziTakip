import { useEffect, useState } from "react";
import { backendApi } from "../services/api";
import { FiX, FiTrash2, FiUserMinus } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { useTranslation } from "react-i18next";

// Resimler için sunucu adresi
const SERVER_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

interface UserListModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: "followers" | "following"; // Hangi listeyi göstereceğiz?
  userId: number; // Hangi kullanıcının profili?
  isMe: boolean; // Bu benim profilim mi?
}

export default function UserListModal({ isOpen, onClose, type, userId, isMe }: UserListModalProps) {
  const { themeClasses, isDark } = useTheme();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      fetchUsers();
    }
  }, [isOpen, type, userId]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const endpoint = type === "followers" ? "followers" : "following";
      const res = await backendApi.get(`/users/${userId}/${endpoint}`);
      setUsers(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // İşlem Fonksiyonu (Takipçi Çıkar veya Takipten Çık)
  const handleAction = async (targetUserId: number) => {
    try {
      if (type === "followers") {
        // Takipçiyi Çıkar (Remove)
        await backendApi.delete(`/users/followers/${targetUserId}`);
      } else {
        // Takipten Çık (Unfollow)
        await backendApi.delete(`/users/${targetUserId}/follow`);
      }
      // Listeden sil
      setUsers(users.filter(u => u.id !== targetUserId));
    } catch (err) {
      alert("İşlem başarısız");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className={`w-full max-w-md rounded-2xl shadow-2xl overflow-hidden transform transition-all scale-100
        ${isDark ? 'bg-gray-900 border border-white/10' : 'bg-white'}`}>
        
        {/* HEADER */}
        <div className={`flex justify-between items-center p-4 border-b ${isDark ? 'border-white/10' : 'border-gray-100'}`}>
          <h3 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
            {type === "followers" ? t('follow_list.followers') : t('follow_list.following')}
          </h3>
          <button onClick={onClose} className={`p-2 rounded-full transition ${isDark ? 'hover:bg-white/10 text-gray-400' : 'hover:bg-gray-100 text-gray-600'}`}>
            <FiX size={20} />
          </button>
        </div>

        {/* LİSTE */}
        <div className="max-h-[400px] overflow-y-auto p-2">
          {loading ? (
            <div className="p-8 text-center opacity-50">{t('common.loading')}</div>
          ) : users.length === 0 ? (
            <div className="p-8 text-center opacity-50">
              {type === "followers" ? t('follow_list.empty_followers') : t('follow_list.empty_following')}
            </div>
          ) : (
            users.map((u) => (
              <div key={u.id} className={`flex items-center justify-between p-3 rounded-xl transition ${isDark ? 'hover:bg-white/5' : 'hover:bg-gray-50'}`}>
                
                {/* KULLANICI BİLGİSİ (Tıklanabilir) */}
                <div 
                  className="flex items-center gap-3 cursor-pointer flex-1"
                  onClick={() => { navigate(`/user/${u.id}`); onClose(); }}
                >
                  <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
                    {u.avatar ? (
                      <img src={`${SERVER_URL}/uploads/${u.avatar}`} className="w-full h-full object-cover" />
                    ) : (
                      <div className={`w-full h-full flex items-center justify-center font-bold text-white bg-gradient-to-br ${themeClasses.from} ${themeClasses.to}`}>
                        {u.first_name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div>
                    <p className={`text-sm font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{u.first_name} {u.last_name}</p>
                    <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>@{u.username}</p>
                  </div>
                </div>

                {/* AKSİYON BUTONU (Sadece kendi profilimdeysem) */}
                {isMe && (
                  <button
                    onClick={() => handleAction(u.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition flex items-center gap-1
                      ${isDark 
                        ? 'border-red-500/50 text-red-400 hover:bg-red-500/10' 
                        : 'border-red-200 text-red-600 hover:bg-red-50'}`}
                  >
                    {type === "followers" ? (
                      <><FiTrash2 /> {t('follow_list.remove')}</>
                    ) : (
                      <><FiUserMinus /> {t('follow_list.unfollow')}</>
                    )}
                  </button>
                )}

              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
}