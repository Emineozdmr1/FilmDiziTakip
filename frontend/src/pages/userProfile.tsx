import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { backendApi, imageBaseUrl } from "../services/api";
import { FiUser, FiCalendar, FiStar, FiHeart, FiMessageSquare, FiArrowLeft, FiUserPlus, FiUserCheck, FiEdit3, FiFilm, FiTv, FiList, FiGlobe, FiLock } from "react-icons/fi";
import { useTheme } from "../context/ThemeContext";
import { useTranslation } from "react-i18next";
import UserListModal from "../components/UserListModal"; 
import BadgeList from "../components/BadgeList"; 
import TasteMatch from "../components/TasteMatch"; 

const SERVER_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

export default function UserProfile() {
  const { baseClasses, isDark, themeClasses } = useTheme();
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();

  const [profileData, setProfileData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [isMe, setIsMe] = useState(false);

  // MODAL STATE'LERİ
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<"followers" | "following">("followers");

  // Sabit Renkler 
  const staticColor = {
    text: "text-indigo-500",
    bg: "bg-indigo-600",
    bgHover: "hover:bg-indigo-700",
    from: "from-indigo-600",
    to: "to-purple-600",
    border: "border-indigo-500"
  };

  useEffect(() => {
    // Giriş yapan kullanıcıyı kontrol et
    const userStr = localStorage.getItem("user");
    if (userStr) {
      const currentUser = JSON.parse(userStr);
      if (currentUser.id === Number(id)) {
        setIsMe(true);
      }
    }
    fetchProfile();
  }, [id]);

  const fetchProfile = async () => {
    try {
      const res = await backendApi.get(`/users/${id}`);
      setProfileData(res.data);
      setIsFollowing(res.data.user.is_following);
      setFollowerCount(res.data.user.follower_count);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFollowToggle = async () => {
    const token = localStorage.getItem("token");
    if (!token) return alert("Giriş yapmalısın.");

    try {
      if (isFollowing) {
        await backendApi.delete(`/users/${id}/follow`);
        setFollowerCount(prev => prev - 1);
      } else {
        await backendApi.post(`/users/${id}/follow`, {});
        setFollowerCount(prev => prev + 1);
      }
      setIsFollowing(!isFollowing);
    } catch (err) {
      console.error("Hata");
    }
  };

  const handleContentClick = (contentId: number, mediaType: string) => {
    const type = mediaType || 'movie';
    navigate(`/${type}/${contentId}`); 
  };

  if (loading) return <div className={`h-screen flex items-center justify-center ${baseClasses.text} animate-pulse`}>{t('common.loading')}...</div>;
  if (!profileData) return <div className={`h-screen flex items-center justify-center ${baseClasses.text}`}>Kullanıcı bulunamadı.</div>;

  //  GİZLİ HESAP EKRANI 
  if (profileData.isPrivateProfile) {
      const { user } = profileData;
      return (
          <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen relative overflow-hidden transition-colors duration-500`}>
                
               {/* Arka Plan Efekti */}
               <div className={`absolute top-0 left-0 w-full h-[400px] pointer-events-none z-0 transition-opacity duration-700
                  ${isDark ? 'opacity-20' : 'opacity-10'} 
                  bg-gradient-to-b ${staticColor.from} via-transparent to-transparent`} 
               />

               <div className="relative z-10 pt-32 pb-12 px-6 max-w-4xl mx-auto">
                    
                    <button 
                      onClick={() => navigate(-1)} 
                      className={`mb-6 flex items-center gap-2 px-4 py-2 rounded-xl transition opacity-60 hover:opacity-100
                      ${isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-slate-100 hover:bg-slate-200'}`}
                    >
                      <FiArrowLeft /> {t('common.back')}
                    </button>
                    
                    <div className="flex flex-col items-center text-center">
                      
                      {/* Avatar */}
                      <div className="relative mb-4 group">
                          {user.avatar ? (
                             <img 
                               src={`${SERVER_URL}/uploads/${user.avatar}`} 
                               className={`w-36 h-36 rounded-full object-cover border-4 ${staticColor.border} shadow-2xl transition-transform group-hover:scale-105`} 
                             />
                          ) : (
                             <div className={`w-36 h-36 rounded-full flex items-center justify-center text-5xl font-bold bg-gradient-to-br ${staticColor.from} ${staticColor.to} text-white shadow-2xl`}>
                                 {user.first_name?.[0]}
                             </div>
                          )}
                          <div className={`absolute bottom-2 right-2 p-2.5 rounded-full border-4 shadow-lg ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-slate-100'}`}>
                             <FiLock className={`${isDark ? 'text-white' : 'text-gray-800'} text-lg`} />
                          </div>
                      </div>
                      
                      <h2 className="text-3xl font-bold mb-1 tracking-tight">{user.first_name} {user.last_name}</h2>
                      <p className="opacity-60 font-medium mb-8">@{user.username}</p>

                      {/* İstatistikler (Blur Efektli) */}
                      <div className="flex items-center gap-8 mb-8 p-4 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10">
                          <div className="flex flex-col items-center px-4">
                             <span className="font-bold text-xl">{user.review_count || 0}</span>
                             <span className="text-xs opacity-60 uppercase tracking-wide font-bold">Gönderi</span>
                          </div>
                          <div className="w-px h-8 bg-current opacity-20"></div>
                          <div className="flex flex-col items-center px-4 opacity-50">
                             <span className="font-bold text-xl blur-[2px]">???</span>
                             <span className="text-xs opacity-60 uppercase tracking-wide font-bold">Takipçi</span>
                          </div>
                          <div className="w-px h-8 bg-current opacity-20"></div>
                          <div className="flex flex-col items-center px-4 opacity-50">
                             <span className="font-bold text-xl blur-[2px]">???</span>
                             <span className="text-xs opacity-60 uppercase tracking-wide font-bold">Takip</span>
                          </div>
                      </div>

                      {/* Takip Et Butonu */}
                      <button 
                          onClick={handleFollowToggle}
                          className={`w-full max-w-sm py-3.5 rounded-xl font-bold text-white shadow-xl shadow-indigo-500/20 transition transform active:scale-95 flex items-center justify-center gap-2
                          ${isFollowing 
                             ? "bg-gray-600 cursor-default" 
                             : `${staticColor.bg} ${staticColor.bgHover}`}`}
                      >
                          {isFollowing ? <><FiUserCheck /> İstek Gönderildi</> : <><FiUserPlus /> Takip Et</>}
                      </button>
                    </div>

                    {/* Kilitli Mesaj */}
                    <div className={`mt-12 pt-12 flex flex-col items-center text-center
                        ${isDark ? 'border-t border-white/10' : 'border-t border-slate-200'}`}>
                        
                        <h3 className="text-xl font-bold mb-2">Bu Hesap Gizli</h3>
                        <p className="max-w-md mx-auto opacity-60 leading-relaxed text-sm">
                            @{user.username} adlı kullanıcının fotoğraflarını, film listelerini ve yorumlarını görmek için takip isteği gönder.
                        </p>

                        {/* Sahte İçerik (Blur Efekti) */}
                        <div className="mt-12 w-full grid grid-cols-3 gap-4 opacity-20 blur-md select-none pointer-events-none grayscale mask-image-gradient-to-b">
                           {[1,2,3,4,5,6].map(i => (
                               <div key={i} className={`aspect-[2/3] rounded-xl ${isDark ? 'bg-white/10' : 'bg-black/10'}`}></div>
                           ))}
                        </div>
                    </div>

               </div>
          </div>
      );
  }

  // --- NORMAL PROFİL GÖRÜNÜMÜ ---
  const { user, favorites, reviews, lists } = profileData;

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen relative overflow-hidden transition-colors duration-500`}>
      
      <UserListModal 
        isOpen={showModal} 
        onClose={() => setShowModal(false)} 
        type={modalType} 
        userId={Number(id)} 
        isMe={isMe} 
      />

      {/* Arka Plan Dekoru */}
      <div className={`absolute top-0 left-0 w-full h-[500px] pointer-events-none z-0 transition-opacity duration-700
          ${isDark ? 'opacity-30' : 'opacity-10'} 
          bg-gradient-to-b ${staticColor.from} via-transparent to-transparent`} 
      />

      <div className="relative z-10 pt-32 pb-16 px-6 max-w-7xl mx-auto">
        
        <button 
          onClick={() => navigate(-1)}
          className={`mb-8 flex items-center gap-2 px-4 py-2 rounded-xl transition opacity-70 hover:opacity-100 font-medium
          ${isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-white border shadow-sm hover:bg-slate-50'}`}
        >
          <FiArrowLeft /> {t('common.back')}
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* ======================= */}
          {/* SOL SÜTUN: KULLANICI KARTI (3/12) */}
          {/* ======================= */}
          <div className="lg:col-span-4 xl:col-span-3">
            <div className={`sticky top-32 backdrop-blur-xl border rounded-[2rem] p-8 shadow-2xl flex flex-col items-center text-center transition-all duration-300
              ${isDark ? 'bg-gray-900/60 border-white/10' : 'bg-white border-slate-200 shadow-slate-200'}`}>
              
              <div className="relative group mb-6">
                {user.avatar ? (
                  <img src={`${SERVER_URL}/uploads/${user.avatar}`} className={`w-36 h-36 rounded-full object-cover border-4 ${staticColor.border} shadow-2xl transition-transform group-hover:scale-105`} />
                ) : (
                  <div className={`w-36 h-36 rounded-full bg-gradient-to-br ${staticColor.from} ${staticColor.to} flex items-center justify-center text-6xl font-bold text-white shadow-2xl`}>
                    {user.first_name.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              <h2 className="text-3xl font-black tracking-tight mb-1">{user.first_name} {user.last_name}</h2>
              <p className={`text-sm opacity-60 font-medium mb-4`}>@{user.username}</p>

              {/*  ROZETLER */}
              <div className="mb-6 w-full flex justify-center">
                  <BadgeList badges={user.badges} />
              </div>

              {/*  1. RUH EŞİ BİLEŞENİ  */}
              {!isMe && (
                  <div className="mb-8 w-full">
                      <TasteMatch targetUserId={Number(id)} />
                  </div>
              )}

              {/* İSTATİSTİKLER */}
              <div className={`grid grid-cols-2 gap-4 w-full border-t border-b py-6 mb-6 ${isDark ? 'border-white/10' : 'border-slate-100'}`}>
                <div 
                  onClick={() => { setModalType("followers"); setShowModal(true); }}
                  className="cursor-pointer hover:bg-white/5 rounded-xl p-2 transition"
                >
                  <span className="block font-black text-2xl">{followerCount}</span>
                  <span className="text-xs opacity-60 font-bold uppercase tracking-wider">Takipçi</span>
                </div>
                <div 
                  onClick={() => { setModalType("following"); setShowModal(true); }}
                  className="cursor-pointer hover:bg-white/5 rounded-xl p-2 transition"
                >
                  <span className="block font-black text-2xl">{user.following_count}</span>
                  <span className="text-xs opacity-60 font-bold uppercase tracking-wider">Takip</span>
                </div>
              </div>

              {/* BUTONLAR (TAKİP ET / DÜZENLE / MESAJ) */}
              {isMe ? (
                <button 
                  onClick={() => navigate("/profile-edit")}
                  className={`w-full py-3.5 rounded-xl font-bold text-white shadow-lg transition flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 hover:scale-[1.02]`}
                >
                  <FiEdit3 /> Profili Düzenle
                </button>
              ) : (
                <div className="w-full flex flex-col gap-3">
                    {/* 1. Takip Et Butonu */}
                    <button 
                        onClick={handleFollowToggle}
                        className={`w-full py-3.5 rounded-xl font-bold text-white shadow-lg shadow-indigo-500/30 transition transform hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-2
                        ${isFollowing 
                            ? "bg-gray-600 hover:bg-gray-500" 
                            : `${staticColor.bg} ${staticColor.bgHover}`}`}
                    >
                        {isFollowing ? <><FiUserCheck /> Takip Ediliyor</> : <><FiUserPlus /> Takip Et</>}
                    </button>

                    {/* 2. Mesaj Gönder Butonu */}
                    <button 
                        onClick={() => navigate('/chat')}
                        className={`w-full py-3.5 rounded-xl font-bold border transition flex items-center justify-center gap-2
                        ${isDark ? 'border-white/20 hover:bg-white/10 text-white' : 'border-slate-300 hover:bg-slate-50 text-slate-700'}`}
                    >
                        <FiMessageSquare /> Mesaj Gönder
                    </button>
                </div>
              )}

              <div className={`flex items-center justify-center gap-2 text-xs py-2 px-4 rounded-full mt-6 opacity-60 font-medium`}>
                <FiCalendar /> {t('public_profile.member_since')} {new Date(user.created_at).toLocaleDateString()}
              </div>
            </div>
          </div>

          {/* ======================= */}
          {/* SAĞ SÜTUN: İÇERİKLER (9/12) */}
          {/* ======================= */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-12">
            
            {/*  1. KOLEKSİYONLAR */}
            <section>
                <div className="flex items-center gap-3 mb-6">
                    <div className={`p-2.5 rounded-xl ${isDark ? 'bg-white/10' : 'bg-slate-100'}`}>
                        <FiList className={staticColor.text} size={24} />
                    </div>
                    <h3 className="text-2xl font-bold">Koleksiyonlar</h3>
                </div>

                {lists && lists.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {lists.map((list: any) => (
                            <div 
                                key={list.id} 
                                onClick={() => navigate(`/lists/${list.id}`)}
                                className={`p-6 rounded-[1.5rem] border cursor-pointer transition-all duration-300 hover:shadow-xl hover:-translate-y-1 group flex flex-col justify-between h-40
                                ${isDark ? 'bg-gray-900/40 border-white/10 hover:border-white/20' : 'bg-white border-slate-200 hover:border-indigo-200 shadow-sm'}`}
                            >
                                <div>
                                    <div className="flex justify-between items-start mb-2">
                                        <h4 className="font-bold truncate text-lg group-hover:text-indigo-500 transition-colors">{list.title}</h4>
                                        {list.is_public ? (
                                            <FiGlobe className="text-green-500 opacity-70" size={16} title="Herkese Açık"/>
                                        ) : (
                                            <FiLock className="text-red-500 opacity-70" size={16} title="Gizli"/>
                                        )}
                                    </div>
                                    <p className={`text-sm line-clamp-2 leading-relaxed ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                                        {list.description || "Açıklama yok."}
                                    </p>
                                </div>
                                <div className="text-[10px] font-bold opacity-60 uppercase tracking-widest flex items-center gap-2 pt-4 border-t border-dashed border-gray-500/20">
                                    <FiFilm className="text-indigo-500" /> {list.item_count} İçerik
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className={`p-8 text-center rounded-2xl border border-dashed opacity-60 ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-300 bg-slate-50'}`}>
                        <FiList className="mx-auto mb-2 text-3xl opacity-50" />
                        <p className="text-sm">Henüz koleksiyon oluşturulmamış.</p>
                    </div>
                )}
            </section>

            {/*  2. FAVORİLER */}
            <section>
              <div className="flex items-center gap-3 mb-6">
                  <div className={`p-2.5 rounded-xl ${isDark ? 'bg-red-500/10' : 'bg-red-50'}`}>
                      <FiHeart className="text-red-500" size={24} />
                  </div>
                  <h3 className="text-2xl font-bold">{t('public_profile.favorites_title')}</h3>
              </div>

              {favorites.length > 0 ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                  {favorites.map((fav: any) => (
                    <div 
                        key={fav.id} 
                        onClick={() => handleContentClick(fav.movie_id, fav.media_type)} 
                        className="cursor-pointer group relative rounded-xl overflow-hidden aspect-[2/3] shadow-lg transition-all duration-300 hover:scale-105 hover:shadow-2xl"
                    >
                      <img src={fav.poster_path?.startsWith('http') ? fav.poster_path : `${imageBaseUrl}${fav.poster_path}`} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-3">
                          <p className="text-white text-xs font-bold line-clamp-2">{fav.title}</p>
                      </div>
                      <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-md px-2 py-1 rounded-md text-white text-[10px] font-bold flex items-center gap-1">
                          {fav.media_type === 'tv' ? <><FiTv/> Dizi</> : <><FiFilm/> Film</>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                  <div className={`p-8 text-center rounded-2xl border border-dashed opacity-60 ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-300 bg-slate-50'}`}>
                      <FiHeart className="mx-auto mb-2 text-3xl opacity-50" />
                      <p className="text-sm">{t('public_profile.empty_fav')}</p>
                  </div>
              )}
            </section>

            {/*  3. YORUMLAR */}
            <section>
              <div className="flex items-center gap-3 mb-6">
                  <div className={`p-2.5 rounded-xl ${isDark ? 'bg-blue-500/10' : 'bg-blue-50'}`}>
                      <FiMessageSquare className="text-blue-500" size={24} />
                  </div>
                  <h3 className="text-2xl font-bold">{t('public_profile.reviews_title')}</h3>
              </div>

              {reviews.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {reviews.map((review: any) => (
                    <div key={review.id} className={`p-6 rounded-[1.5rem] border transition-all hover:-translate-y-1 hover:shadow-lg
                        ${isDark ? 'bg-gray-900/40 border-white/10 hover:border-white/20' : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'}`}>
                      
                      <div 
                        onClick={() => handleContentClick(review.movie_id, review.media_type)} 
                        className="flex items-center gap-3 font-bold cursor-pointer hover:text-indigo-500 transition mb-4 group"
                      >
                          <div className={`w-10 h-14 rounded-md overflow-hidden shadow-md flex-shrink-0 bg-gray-800`}>
                              <img src={review.movie_poster ? `${imageBaseUrl}${review.movie_poster}` : "https://via.placeholder.com/150"} className="w-full h-full object-cover" />
                          </div>
                          <div className="flex-1 min-w-0">
                              <h4 className="truncate text-lg">{review.movie_title || review.title || "İçerik #" + review.movie_id}</h4>
                              <div className="flex items-center gap-2 mt-1">
                                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${review.media_type === 'tv' ? 'bg-purple-500/20 text-purple-500' : 'bg-blue-500/20 text-blue-500'}`}>
                                      {review.media_type === 'tv' ? 'DİZİ' : 'FİLM'}
                                  </span>
                                  <div className="flex items-center gap-1 text-yellow-500 text-xs font-bold">
                                      <FiStar fill="currentColor" /> {review.rating}/10
                                  </div>
                              </div>
                          </div>
                      </div>

                      <div className={`p-4 rounded-xl text-sm italic leading-relaxed border ${isDark ? 'bg-black/20 border-white/5 text-gray-300' : 'bg-slate-50 border-slate-100 text-slate-600'}`}>
                          "{review.comment}"
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                  <div className={`p-8 text-center rounded-2xl border border-dashed opacity-60 ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-300 bg-slate-50'}`}>
                      <FiMessageSquare className="mx-auto mb-2 text-3xl opacity-50" />
                      <p className="text-sm">{t('public_profile.empty_reviews')}</p>
                  </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}