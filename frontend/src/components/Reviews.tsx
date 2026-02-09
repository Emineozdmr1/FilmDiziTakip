import React, { useState, useEffect } from "react";
import { backendApi } from "../services/api";
import { FiStar, FiSend, FiTrash2, FiMessageSquare, FiCheckCircle, FiAlertCircle, FiX, FiEdit2, FiCheck, FiHeart, FiAlertTriangle, FiEye, FiCornerDownRight } from "react-icons/fi";
import { useTheme } from "../context/ThemeContext";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

const SERVER_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

interface Review {
  id: number;
  user_id: number;
  username: string;
  avatar: string | null;
  rating: number;
  comment: string;
  created_at: string;
  is_spoiler: boolean;
  like_count: number;
  is_liked: boolean;
}

interface Reply {
    id: number;
    review_id: number;
    user_id: number;
    username: string;
    avatar: string | null;
    comment: string;
    created_at: string;
    like_count: number; 
    is_liked: boolean; 
}

export default function Reviews({ movieId, movieTitle, mediaType, moviePoster }: { movieId: number, movieTitle?: string, mediaType?: string, moviePoster?: string }) {
  const { themeClasses, isDark } = useTheme();
  const { t, i18n } = useTranslation();
  
  const [reviews, setReviews] = useState<Review[]>([]);
  const [newComment, setNewComment] = useState("");
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isSpoiler, setIsSpoiler] = useState(false);

  // Düzenleme ve Silme
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editComment, setEditComment] = useState("");
  const [editRating, setEditRating] = useState(0);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [revealedSpoilers, setRevealedSpoilers] = useState<number[]>([]);
  
  // Cevap Sistemi State'leri
  const [replies, setReplies] = useState<{ [key: number]: Reply[] }>({}); 
  const [activeReplyId, setActiveReplyId] = useState<number | null>(null); // Hangi yorumun inputu açık?
  const [replyText, setReplyText] = useState(""); 
  const [targetUserId, setTargetUserId] = useState<number | null>(null); // Kime cevap yazıyoruz?

  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<'success' | 'error'>('success');

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) setCurrentUser(JSON.parse(userStr));
    fetchReviews();
  }, [movieId]);

  const triggerToast = (message: string, type: 'success' | 'error') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 4000);
  };

  const fetchReviews = async () => {
    try {
      const res = await backendApi.get(`/reviews/${movieId}`);
      setReviews(res.data);
      // Yorumlar gelince cevapları da çek
      res.data.forEach((r: Review) => fetchReplies(r.id));
    } catch (err) { console.error("Yorumlar çekilemedi", err); }
  };

  const fetchReplies = async (reviewId: number) => {
      try {
          const res = await backendApi.get(`/reviews/${reviewId}/replies`);
          setReplies(prev => ({ ...prev, [reviewId]: res.data }));
      } catch (error) {
          console.error("Cevaplar çekilemedi", error);
      }
  };

  //  Bir kullanıcıya yanıt vermek için (Mention)
  const handleMention = (reviewId: number, username: string, userId: number) => {
      setActiveReplyId(reviewId); // Inputu aç
      setTargetUserId(userId);    // Hedef kişiyi kaydet (Bildirim için)
      setReplyText(`@${username} `); // İsmi yaz
      
      // Inputa odaklanmak için basit bir timeout
      const input = document.getElementById(`reply-input-${reviewId}`);
      if(input) input.focus();
  };

  // Cevap Gönder (TargetUser ile)
  const handleReplySubmit = async (reviewId: number) => {
      if(!replyText.trim()) return;
      const token = localStorage.getItem("token");
      if(!token) return triggerToast("Giriş yapmalısın.", "error");

      try {
          await backendApi.post(`/reviews/${reviewId}/replies`, {
              comment: replyText,
              targetUserId: targetUserId //  Backend'e kime yazdığımızı gönderiyoruz
          });
          
          setReplyText("");
          setActiveReplyId(null); 
          setTargetUserId(null); // Sıfırla
          fetchReplies(reviewId); 
          triggerToast("Cevap gönderildi!", "success");
      } catch (error) {
          triggerToast("Cevap gönderilemedi.", "error");
      }
  };

  //  Cevap Beğenme (Like Reply)
  const handleReplyLike = async (replyId: number, reviewId: number) => {
      const token = localStorage.getItem("token");
      if(!token) return triggerToast("Giriş yapmalısın.", "error");

      // Optimistic Update (Anında göster)
      setReplies(prev => ({
          ...prev,
          [reviewId]: prev[reviewId].map(r => {
              if (r.id === replyId) {
                  return {
                      ...r,
                      is_liked: !r.is_liked,
                      like_count: r.is_liked ? r.like_count - 1 : r.like_count + 1
                  };
              }
              return r;
          })
      }));

      try {
          await backendApi.post(`/replies/${replyId}/like`, {});
      } catch (error) {
          console.error("Reply Like Error");
          fetchReplies(reviewId); // Hata olursa geri al
      }
  };

  const handleDeleteReply = async (replyId: number, reviewId: number) => {
      try {
          await backendApi.delete(`/replies/${replyId}`);
          setReplies(prev => ({
              ...prev,
              [reviewId]: prev[reviewId].filter(r => r.id !== replyId)
          }));
          triggerToast("Cevap silindi.", "success");
      } catch (error) {
          triggerToast("Silinemedi.", "error");
      }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || rating === 0) {
        triggerToast("Lütfen puan verip yorum yazın.", "error");
        return;
    }
    const token = localStorage.getItem("token");
    if (!token) {
        triggerToast(t('reviews.login_to_review'), "error");
        return;
    }

    try {
      await backendApi.post("/reviews", {
        movie_id: movieId,
        rating,
        comment: newComment,
        movie_title: movieTitle || "Bilinmeyen İçerik",
        mediaType: mediaType || 'movie',
        isSpoiler: isSpoiler,
        poster_path: moviePoster
      });
      
      setNewComment("");
      setRating(0);
      setIsSpoiler(false);
      fetchReviews(); 
      triggerToast(t('reviews.success_msg') || "Yorumunuz gönderildi! 🎉", "success");
    } catch (err) {
      triggerToast(t('common.error'), "error");
    }
  };

  const handleDelete = async (reviewId: number) => {
    try {
        await backendApi.delete(`/reviews/${reviewId}`);
        setReviews(reviews.filter(r => r.id !== reviewId));
        setDeletingId(null);
        triggerToast("Yorum silindi.", "success");
    } catch (err) {
        triggerToast("Silinemedi.", "error");
    }
  };

  const handleLike = async (reviewId: number) => {
    const token = localStorage.getItem("token");
    if (!token) return triggerToast("Beğenmek için giriş yapmalısın.", "error");

    setReviews(prev => prev.map(r => {
        if (r.id === reviewId) {
            return {
                ...r,
                is_liked: !r.is_liked,
                like_count: r.is_liked ? r.like_count - 1 : r.like_count + 1
            };
        }
        return r;
    }));

    try {
        await backendApi.post(`/reviews/${reviewId}/like`, {});
    } catch (error) {
        console.error("Like hatası");
        fetchReviews(); 
    }
  };

  const handleUpdate = async (reviewId: number) => {
    try {
      await backendApi.put(`/reviews/${reviewId}`, {
        rating: editRating,
        comment: editComment
      });

      setReviews(reviews.map(r => r.id === reviewId ? { ...r, comment: editComment, rating: editRating } : r));
      setEditingId(null);
      triggerToast("Yorum güncellendi! ✨", "success");
    } catch (err) {
      triggerToast("Güncellenemedi.", "error");
    }
  };

  const toggleSpoilerReveal = (id: number) => {
      if (revealedSpoilers.includes(id)) {
          setRevealedSpoilers(prev => prev.filter(i => i !== id));
      } else {
          setRevealedSpoilers(prev => [...prev, id]);
      }
  };

  const startEdit = (review: Review) => {
    setEditingId(review.id);
    setEditComment(review.comment);
    setEditRating(review.rating);
    setDeletingId(null);
  };

  return (
    <>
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

      <div className={`mt-10 p-6 md:p-8 rounded-3xl border backdrop-blur-xl shadow-lg transition-all duration-300
        ${isDark ? 'bg-gray-900/60 border-white/10' : 'bg-white border-slate-200 shadow-slate-100'}`}>
        
        <div className="flex items-center justify-between mb-6">
          <h3 className={`text-xl font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <div className={`p-2 rounded-lg ${isDark ? 'bg-white/10' : 'bg-slate-100'}`}>
              <FiMessageSquare className={themeClasses.text} size={18} />
            </div>
            {t('reviews.title')} 
            <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${isDark ? 'bg-white/10 text-gray-400' : 'bg-slate-100 text-slate-500'}`}>
              {reviews.length}
            </span>
          </h3>
        </div>

        {/*  YENİ YORUM EKLEME */}
        <div className={`p-5 rounded-2xl mb-8 border transition-all focus-within:ring-1 focus-within:${themeClasses.ring}
          ${isDark ? 'bg-black/20 border-white/5' : 'bg-slate-50 border-slate-200'}`}>
          {currentUser ? (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1">
                    {[...Array(10)].map((_, i) => (
                        <FiStar key={i} size={18}
                        className={`cursor-pointer transition-all duration-200 ${i + 1 <= (hoverRating || rating) ? "text-yellow-400 fill-yellow-400 scale-110" : isDark ? "text-gray-600" : "text-gray-300"}`}
                        onMouseEnter={() => setHoverRating(i + 1)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => setRating(i + 1)}
                        />
                    ))}
                    <span className="ml-2 w-6 text-center font-bold text-yellow-400 text-sm">{(hoverRating || rating) > 0 ? (hoverRating || rating) : ""}</span>
                    </div>

                    <label className={`flex items-center gap-2 cursor-pointer select-none text-sm font-medium px-3 py-1.5 rounded-lg transition border
                        ${isSpoiler 
                            ? 'bg-red-500/10 border-red-500/30 text-red-500' 
                            : isDark ? 'border-white/10 text-gray-400 hover:text-white' : 'border-slate-200 text-gray-500 hover:text-black'}`}>
                        <input type="checkbox" checked={isSpoiler} onChange={(e) => setIsSpoiler(e.target.checked)} className="hidden" />
                        <FiAlertTriangle className={isSpoiler ? "fill-current" : ""} />
                        {isSpoiler ? "Spoiler İçeriyor!" : "Spoiler İşaretle"}
                    </label>
                </div>
              </div>

              <div className="relative">
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder={t('reviews.write_review')}
                  className={`w-full h-24 p-4 pr-12 rounded-xl outline-none resize-none text-sm transition-all border ${isDark ? `bg-gray-800/50 border-white/10 focus:border-${themeClasses.border} text-white placeholder-gray-500` : `bg-white border-slate-300 focus:border-${themeClasses.border} text-slate-800 placeholder-slate-400`}`}
                />
                <button type="submit" disabled={!newComment.trim() || rating === 0} className={`absolute bottom-3 right-3 p-2 rounded-lg text-white shadow-md transition-all transform hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${themeClasses.bg}`}>
                  <FiSend size={16} />
                </button>
              </div>
            </form>
          ) : (
            <div className="text-center py-2 text-sm text-gray-500">{t('reviews.login_to_review')}</div>
          )}
        </div>

        {/*  YORUMLAR LİSTESİ */}
        <div className="space-y-4">
          {reviews.length === 0 ? (
            <div className="text-center py-8 opacity-60">
              <FiMessageSquare className="mx-auto text-3xl mb-2 opacity-50" />
              <p className="text-sm">{t('reviews.no_reviews')}</p>
            </div>
          ) : (
            reviews.map((review) => {
              const isHidden = review.is_spoiler && !revealedSpoilers.includes(review.id);
              const repliesList = replies[review.id] || [];

              return (
                <div key={review.id} className={`group p-5 rounded-2xl border transition-all duration-300
                    ${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-slate-100'}`}>
                  
                  {/* Yorum Başlığı ve Kullanıcı */}
                  <div className="flex gap-4">
                      <div className="flex-shrink-0">
                        {review.avatar ? (
                          <img src={`${SERVER_URL}/uploads/${review.avatar}`} className="w-10 h-10 rounded-full object-cover" />
                        ) : (
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-sm bg-gradient-to-br ${themeClasses.from} ${themeClasses.to} shadow-sm`}>
                            {review.username.charAt(0).toUpperCase()}
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center mb-1">
                          <div className="flex items-center gap-2">
                            <Link to={`/user/${review.user_id}`}>
                              <h4 className={`font-bold text-sm hover:underline cursor-pointer transition ${isDark ? 'text-white hover:text-gray-300' : 'text-slate-900 hover:text-slate-600'}`}>
                                {review.username}
                              </h4>
                            </Link>
                            <span className={`text-[10px] ${isDark ? 'text-gray-500' : 'text-slate-400'}`}>
                              {new Date(review.created_at).toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'tr-TR')}
                            </span>
                            {review.is_spoiler && (
                                <span className="text-[10px] uppercase font-bold text-red-500 border border-red-500/30 px-1.5 py-0.5 rounded ml-1 flex items-center gap-1">
                                    <FiAlertTriangle size={10} /> Spoiler
                                </span>
                            )}
                          </div>
                          
                          {/* YILDIZLAR */}
                          {editingId === review.id ? (
                              <div className="flex items-center gap-1">
                                  {[...Array(10)].map((_, i) => (
                                      <FiStar key={i} size={12} className={`cursor-pointer ${i + 1 <= editRating ? "text-yellow-400 fill-yellow-400" : "text-gray-500"}`} onClick={() => setEditRating(i + 1)} />
                                  ))}
                              </div>
                          ) : (
                              <div className={`flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md ${isDark ? 'bg-yellow-500/10 text-yellow-500' : 'bg-yellow-100 text-yellow-600'}`}>
                                  <FiStar fill="currentColor" size={10} /> {review.rating}/10
                              </div>
                          )}
                        </div>

                        {/* Yorum İçeriği */}
                        {editingId === review.id ? (
                          <div className="mt-2 animate-fade-in">
                              <textarea 
                                  value={editComment} 
                                  onChange={(e) => setEditComment(e.target.value)}
                                  className={`w-full p-3 rounded-lg text-sm outline-none border resize-none h-20 ${isDark ? 'bg-black/30 border-white/20 text-white' : 'bg-white border-slate-300 text-black'}`}
                              />
                              <div className="flex gap-2 mt-2 justify-end">
                                  <button onClick={() => setEditingId(null)} className="px-3 py-1.5 text-xs font-bold rounded-lg border text-gray-500 hover:bg-gray-100 transition">{t('reviews.cancel')}</button>
                                  <button onClick={() => handleUpdate(review.id)} className={`px-3 py-1.5 text-xs font-bold rounded-lg text-white shadow-md ${themeClasses.bg}`}>{t('reviews.save')}</button>
                              </div>
                          </div>
                        ) : (
                          <div className="mt-1 relative">
                              <p className={`text-sm leading-relaxed whitespace-pre-wrap transition-all duration-500
                                  ${isHidden ? 'blur-md opacity-40 select-none' : isDark ? 'text-gray-300' : 'text-slate-600'}`}>
                                  {review.comment}
                              </p>
                              {isHidden && (
                                  <button onClick={() => setRevealedSpoilers(prev => [...prev, review.id])} className="absolute inset-0 z-10 flex flex-col items-center justify-center w-full h-full text-red-500 font-bold text-sm hover:scale-105 transition cursor-pointer">
                                      <div className="bg-black/80 px-4 py-2 rounded-full flex items-center gap-2 backdrop-blur-md border border-red-500/30">
                                          <FiEye size={16} /> Spoiler Göster
                                      </div>
                                  </button>
                              )}
                          </div>
                        )}

                        {/* ALT BUTONLAR */}
                        <div className="flex items-center justify-between mt-3 pt-3 border-t border-dashed border-gray-500/20">
                            <div className="flex items-center gap-3">
                                {/* Ana Yorum Beğen */}
                                <button 
                                    onClick={() => handleLike(review.id)}
                                    className={`flex items-center gap-1.5 text-xs font-bold transition px-2 py-1 rounded-md
                                    ${review.is_liked 
                                        ? 'text-red-500 bg-red-500/10' 
                                        : 'text-gray-500 hover:bg-gray-500/10 hover:text-red-500'}`}
                                >
                                    <FiHeart className={review.is_liked ? "fill-current" : ""} /> 
                                    {review.like_count || 0}
                                </button>

                                {/* YANITLA Butonu */}
                                <button 
                                    onClick={() => {
                                        if (activeReplyId === review.id) {
                                            setActiveReplyId(null);
                                        } else {
                                            setActiveReplyId(review.id);
                                            // Cevapları çek (eğer yoksa)
                                            if(!replies[review.id]) fetchReplies(review.id);
                                        }
                                    }}
                                    className={`flex items-center gap-1.5 text-xs font-bold transition px-2 py-1 rounded-md
                                    ${activeReplyId === review.id 
                                        ? `text-white ${themeClasses.bg}` 
                                        : 'text-gray-500 hover:bg-gray-500/10 hover:text-indigo-500'}`}
                                >
                                    <FiCornerDownRight /> Yanıtla
                                    {repliesList.length > 0 && <span className="opacity-70">({repliesList.length})</span>}
                                </button>
                            </div>

                            {/* SİL / DÜZENLE (Ana Yorum) */}
                            {currentUser && currentUser.id === review.user_id && !editingId && (
                                <div className="flex items-center gap-1">
                                    {deletingId === review.id ? (
                                        <div className="flex items-center gap-2 bg-red-500/10 px-2 py-1 rounded-lg">
                                            <span className="text-[10px] text-red-500 font-bold">Sil?</span>
                                            <button onClick={() => handleDelete(review.id)} className="text-red-500 hover:scale-110"><FiCheck size={14}/></button>
                                            <button onClick={() => setDeletingId(null)} className="text-gray-500 hover:scale-110"><FiX size={14}/></button>
                                        </div>
                                    ) : (
                                        <>
                                            <button onClick={() => { setEditingId(review.id); setEditComment(review.comment); setEditRating(review.rating); }} className="p-1.5 text-gray-400 hover:text-blue-500 transition"><FiEdit2 size={14} /></button>
                                            <button onClick={() => setDeletingId(review.id)} className="p-1.5 text-gray-400 hover:text-red-500 transition"><FiTrash2 size={14} /></button>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>

                      </div>
                  </div>

                  {/*  CEVAPLAR BÖLÜMÜ */}
                  {(activeReplyId === review.id || repliesList.length > 0) && (
                      <div className="ml-14 mt-4 space-y-4 border-l-2 border-dashed pl-4 border-gray-500/20">
                          
                          {/* Cevap Listesi */}
                          {repliesList.map(reply => (
                              <div key={reply.id} className="flex gap-3 animate-fade-in group/reply">
                                  <Link to={`/user/${reply.user_id}`}>
                                      {reply.avatar ? (
                                          <img src={`${SERVER_URL}/uploads/${reply.avatar}`} className="w-8 h-8 rounded-full object-cover" />
                                      ) : (
                                          <div className="w-8 h-8 rounded-full bg-gray-500 flex items-center justify-center text-white text-xs font-bold">
                                              {reply.username.charAt(0).toUpperCase()}
                                          </div>
                                      )}
                                  </Link>
                                  <div className={`flex-1 p-3 rounded-xl text-xs relative ${isDark ? 'bg-white/5' : 'bg-slate-50'}`}>
                                      <div className="flex justify-between items-start mb-1">
                                          <div className="flex items-center gap-2">
                                              <span className="font-bold hover:underline cursor-pointer">{reply.username}</span>
                                              <span className="opacity-50 text-[10px]">{new Date(reply.created_at).toLocaleDateString()}</span>
                                          </div>
                                          
                                          <div className="flex items-center gap-2">
                                              {/* CEVAP BEĞENME (KALP) */}
                                              <button 
                                                  onClick={() => handleReplyLike(reply.id, review.id)}
                                                  className={`flex items-center gap-1 text-[10px] font-bold transition
                                                  ${reply.is_liked ? 'text-red-500' : 'text-gray-400 hover:text-red-500'}`}
                                              >
                                                  <FiHeart className={reply.is_liked ? "fill-current" : ""} /> {reply.like_count || 0}
                                              </button>

                                              {/* YANITLA (MENTION) */}
                                              <button 
                                                  onClick={() => handleMention(review.id, reply.username, reply.user_id)}
                                                  className="text-gray-400 hover:text-indigo-500 text-[10px] font-bold"
                                              >
                                                  Yanıtla
                                              </button>

                                              {/* SİL (Cevap Sahibi) */}
                                              {currentUser && currentUser.id === reply.user_id && (
                                                  <button onClick={() => handleDeleteReply(reply.id, review.id)} className="text-gray-400 hover:text-red-500"><FiX size={12} /></button>
                                              )}
                                          </div>
                                      </div>
                                      
                                      {/* Cevap Metni (Mention Varsa Mavi Yap) */}
                                      <p className="opacity-80 leading-relaxed">
                                          {reply.comment.split(' ').map((word, i) => 
                                              word.startsWith('@') ? <span key={i} className="text-blue-500 font-bold">{word} </span> : word + ' '
                                          )}
                                      </p>
                                  </div>
                              </div>
                          ))}

                          {/* Cevap Yazma Alanı */}
                          {activeReplyId === review.id && currentUser && (
                              <div className="flex gap-3 items-start animate-fade-in-down">
                                  <div className="w-8 h-8 rounded-full bg-indigo-500 flex-shrink-0 flex items-center justify-center text-white text-xs font-bold">
                                      {currentUser.name.charAt(0).toUpperCase()}
                                  </div>
                                  <div className="flex-1 relative">
                                      <input 
                                          id={`reply-input-${review.id}`}
                                          type="text" 
                                          value={replyText}
                                          onChange={(e) => setReplyText(e.target.value)}
                                          placeholder="Yanıtını yaz..."
                                          className={`w-full py-2 pl-4 pr-10 rounded-full text-xs outline-none border transition-all
                                          ${isDark ? 'bg-black/30 border-white/10 focus:border-indigo-500 text-white' : 'bg-white border-slate-300 focus:border-indigo-500'}`}
                                          onKeyDown={(e) => e.key === 'Enter' && handleReplySubmit(review.id)}
                                          autoFocus
                                      />
                                      <button 
                                          onClick={() => handleReplySubmit(review.id)}
                                          disabled={!replyText.trim()}
                                          className="absolute right-1 top-1 p-1.5 bg-indigo-500 text-white rounded-full hover:bg-indigo-600 disabled:opacity-50 transition"
                                      >
                                          <FiSend size={10} />
                                      </button>
                                  </div>
                              </div>
                          )}
                      </div>
                  )}

                </div>
              );
            })
          )}
        </div>

      </div>
    </>
  );
}