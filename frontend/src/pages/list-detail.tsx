import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api, { imageBaseUrl, backendApi } from "../services/api";
import { FiTrash2, FiShare2, FiArrowLeft, FiLock, FiGlobe, FiFilm, FiTv, FiX, FiStar, FiAlertTriangle, FiCheckCircle, FiEdit2, FiCheck } from "react-icons/fi";
import { useTheme } from "../context/ThemeContext";
import { useTranslation } from "react-i18next"; 

export default function ListDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { themeClasses, baseClasses, isDark } = useTheme();
  
  const { t, i18n } = useTranslation();

  const [list, setList] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOwner, setIsOwner] = useState(false);

  // 🔔 TOAST & MODAL STATES
  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [confirmModal, setConfirmModal] = useState<{ isOpen: boolean, type: 'list' | 'item', itemId?: number }>({ isOpen: false, type: 'list' });
  
  // ✏️ DÜZENLEME MODALI STATE'LERİ
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editPublic, setEditPublic] = useState(true);

  const apiLang = i18n.language === 'en' ? 'en-US' : 'tr-TR';
  const currentUser = JSON.parse(localStorage.getItem("user") || "{}");

  useEffect(() => {
    fetchListDetails();
  }, [id]);

  const triggerToast = (msg: string) => {
      setToastMsg(msg);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
  };

  const fetchListDetails = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
        const res = await backendApi.get(`/lists/${id}`);
        
        if (!res.data || !res.data.list) throw new Error("Liste bulunamadı");

        const listData = res.data.list;
        setList(listData);
        setIsOwner(listData.user_id === currentUser.id);

        // Düzenleme formunu doldur
        setEditTitle(listData.title);
        setEditDesc(listData.description);
        setEditPublic(listData.is_public === 1);

        const promises = res.data.items.map(async (item: any) => {
            try {
                const tmdbRes = await api.get(`/${item.media_type}/${item.movie_id}`, {
                    params: { language: apiLang }
                });
                return {
                    ...tmdbRes.data,
                    unique_id: item.id,
                    media_type: item.media_type
                };
            } catch (e) { return null; }
        });

        const results = await Promise.all(promises);
        setItems(results.filter(i => i !== null));

    } catch (err) {
        console.error(err);
    } finally {
        setLoading(false);
    }
  };

  const handleUpdateList = async (e: React.FormEvent) => {
      e.preventDefault();
      try {
          await backendApi.put(`/lists/${id}`, {
              title: editTitle,
              description: editDesc,
              isPublic: editPublic
          });

          setList({ ...list, title: editTitle, description: editDesc, is_public: editPublic ? 1 : 0 });
          setShowEditModal(false);
          triggerToast("Liste başarıyla güncellendi! ✨");
      } catch (err) {
          alert("Güncellenemedi.");
      }
  };

  const initiateDelete = (type: 'list' | 'item', itemId?: number) => {
      setConfirmModal({ isOpen: true, type, itemId });
  };

  const confirmDelete = async () => {
      try {
          if (confirmModal.type === 'list') {
              await backendApi.delete(`/lists/${id}`);
              triggerToast("Koleksiyon silindi!");
              setTimeout(() => navigate("/lists"), 1500);
          } else if (confirmModal.type === 'item' && confirmModal.itemId) {
              await backendApi.delete(`/lists/items/${confirmModal.itemId}`);
              setItems(prev => prev.filter(i => i.unique_id !== confirmModal.itemId));
              triggerToast("İçerik çıkarıldı.");
          }
      } catch (err) { triggerToast("Bir hata oluştu."); } 
      finally { setConfirmModal({ isOpen: false, type: 'list' }); }
  };

  if (loading) return <div className={`h-screen flex items-center justify-center ${baseClasses.text}`}>{t('common.loading')}</div>;
  if (!list) return <div className={`h-screen flex flex-col gap-4 items-center justify-center ${baseClasses.text}`}><p>Liste bulunamadı.</p><button onClick={() => navigate('/lists')} className="px-4 py-2 bg-gray-500 text-white rounded">Geri Dön</button></div>;

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen relative overflow-hidden transition-colors duration-500`}>
      
      {/* 🔔 TOAST */}
      <div className={`fixed top-24 right-6 z-[100] transition-all duration-500 transform ${showToast ? 'translate-x-0 opacity-100' : 'translate-x-10 opacity-0 pointer-events-none'}`}>
          <div className={`flex items-center gap-3 p-4 rounded-2xl shadow-2xl backdrop-blur-md border border-green-500/30 ${isDark ? 'bg-green-900/80 text-white' : 'bg-white text-slate-800'}`}>
              <FiCheckCircle className="text-green-500 text-xl" />
              <span className="font-bold text-sm">{toastMsg}</span>
          </div>
      </div>

      {/* 🚨 ONAY MODALI */}
      {confirmModal.isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
              <div className={`w-full max-w-sm p-6 rounded-3xl shadow-2xl border text-center relative ${isDark ? 'bg-gray-900 border-white/10' : 'bg-white border-slate-200'}`}>
                  <h3 className="text-xl font-bold mb-2">Emin misin?</h3>
                  <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>İşlem geri alınamaz.</p>
                  <div className="flex gap-3">
                      <button onClick={() => setConfirmModal({ ...confirmModal, isOpen: false })} className="flex-1 py-3 rounded-xl font-bold border text-gray-500 hover:bg-gray-100/10">Vazgeç</button>
                      <button onClick={confirmDelete} className="flex-1 py-3 rounded-xl font-bold text-white bg-red-500 hover:bg-red-600 shadow-lg">Evet, Sil</button>
                  </div>
              </div>
          </div>
      )}

      {/* ✏️ DÜZENLEME MODALI */}
      {showEditModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
              <div className={`w-full max-w-md p-8 rounded-[2rem] shadow-2xl border relative ${isDark ? 'bg-gray-900 border-white/10' : 'bg-white border-slate-200'}`}>
                  <button onClick={() => setShowEditModal(false)} className={`absolute top-6 right-6 p-2 rounded-full transition ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}><FiX size={20} /></button>
                  <h2 className="text-2xl font-black mb-6">Listeyi Düzenle</h2>
                  <form onSubmit={handleUpdateList} className="space-y-4">
                      <div>
                          <label className="block text-xs font-bold uppercase mb-2 opacity-70">Liste Adı</label>
                          <input type="text" required value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className={`w-full p-4 rounded-2xl outline-none border-2 transition-all font-bold ${isDark ? 'bg-black/30 border-white/10 focus:border-white text-white' : 'bg-slate-50 border-slate-200 focus:border-black text-black'}`} />
                      </div>
                      <div>
                          <label className="block text-xs font-bold uppercase mb-2 opacity-70">Açıklama</label>
                          <textarea value={editDesc} onChange={(e) => setEditDesc(e.target.value)} className={`w-full p-4 rounded-2xl outline-none border-2 resize-none h-24 transition-all ${isDark ? 'bg-black/30 border-white/10 focus:border-white text-white' : 'bg-slate-50 border-slate-200 focus:border-black text-black'}`} />
                      </div>
                      <div className={`flex items-center gap-4 cursor-pointer p-4 rounded-2xl border-2 transition-all ${editPublic ? (isDark ? 'bg-green-900/10 border-green-500/50' : 'bg-green-50 border-green-400') : (isDark ? 'bg-black/30 border-white/10' : 'bg-slate-50 border-slate-200')}`} onClick={() => setEditPublic(!editPublic)}>
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all ${editPublic ? 'bg-green-500 border-green-500 text-white' : 'border-gray-400'}`}>{editPublic && <FiCheck size={14} />}</div>
                          <div className="flex-1"><span className={`block font-bold text-sm ${editPublic ? 'text-green-500' : ''}`}>Herkese Açık Paylaş</span></div>
                          <FiGlobe size={20} className={editPublic ? 'text-green-500' : 'opacity-30'} />
                      </div>
                      <div className="flex gap-4 mt-6">
                          <button type="button" onClick={() => setShowEditModal(false)} className="flex-1 py-3 rounded-xl font-bold border transition opacity-70">İptal</button>
                          <button type="submit" className={`flex-1 py-3 rounded-xl font-bold text-white shadow-xl ${themeClasses.bg}`}>Kaydet</button>
                      </div>
                  </form>
              </div>
          </div>
      )}

      {/* Arka Plan */}
      {items.length > 0 && items[0]?.backdrop_path && (
          <div className="absolute top-0 left-0 w-full h-[60vh] z-0">
              <img src={`${imageBaseUrl}${items[0].backdrop_path}`} className="w-full h-full object-cover opacity-20 blur-xl" />
              <div className={`absolute inset-0 bg-gradient-to-b ${themeClasses.from} via-transparent to-transparent opacity-50`} />
              <div className={`absolute bottom-0 left-0 w-full h-full bg-gradient-to-t ${isDark ? 'from-black' : 'from-white'} via-transparent`} />
          </div>
      )}

      <div className="relative z-10 pt-32 pb-16 px-6 max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
            <div>
                <button onClick={() => navigate("/lists")} className="flex items-center gap-2 text-sm opacity-60 hover:opacity-100 mb-4 transition group">
                    <FiArrowLeft className="group-hover:-translate-x-1 transition" /> Koleksiyonlara Dön
                </button>
                <div className="flex items-center gap-3 mb-2">
                    {list.is_public ? (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-green-500 bg-green-500/10 px-2 py-1 rounded"><FiGlobe /> Herkese Açık</span>
                    ) : (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-red-500 bg-red-500/10 px-2 py-1 rounded"><FiLock /> Gizli Liste</span>
                    )}
                    <span className="text-[10px] opacity-50">{new Date(list.created_at).toLocaleDateString()}</span>
                </div>
                <h1 className="text-3xl md:text-5xl font-black leading-tight mb-4">{list.title}</h1>
                <p className={`text-base md:text-lg max-w-2xl leading-relaxed ${isDark ? 'text-gray-300' : 'text-slate-600'}`}>
                    {list.description}
                </p>
            </div>

            {/* Yönetim Butonları (Düzenle ve Sil) */}
            <div className="flex gap-3">
                <button className={`p-3 rounded-full border transition hover:scale-110 ${isDark ? 'border-white/10 hover:bg-white/10' : 'border-slate-200 hover:bg-slate-100'}`} title="Paylaş">
                    <FiShare2 size={20} />
                </button>
                {isOwner && (
                    <>
                        <button 
                            onClick={() => setShowEditModal(true)} 
                            className={`p-3 rounded-full border transition hover:scale-110 shadow-md ${isDark ? 'border-blue-500/30 text-blue-400 hover:bg-blue-500 hover:text-white' : 'border-blue-200 text-blue-600 hover:bg-blue-50'}`} 
                            title="Listeyi Düzenle"
                        >
                            <FiEdit2 size={20} />
                        </button>
                        
                        <button onClick={() => initiateDelete('list')} className="p-3 rounded-full border border-red-500/30 text-red-500 hover:bg-red-500 hover:text-white transition hover:scale-110 shadow-md" title="Listeyi Sil">
                            <FiTrash2 size={20} />
                        </button>
                    </>
                )}
            </div>
        </div>

        {/* İÇERİK LİSTESİ */}
        {items.length === 0 ? (
            <div className={`text-center py-24 border-2 border-dashed rounded-[2rem] opacity-40 transition ${isDark ? 'border-white/10' : 'border-slate-300'}`}>
                <FiFilm className="text-5xl mx-auto mb-4 opacity-50" />
                <p className="text-lg font-bold">Bu koleksiyon henüz boş.</p>
                <p className="text-sm">Keşfetmeye başla ve ilk içeriği ekle! 🍿</p>
            </div>
        ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
                {items.map((item, index) => (
                    <div key={item.unique_id} className="group relative animate-fade-in-up">
                        <div onClick={() => navigate(`/${item.media_type}/${item.id}`)} className={`cursor-pointer rounded-2xl overflow-hidden shadow-lg border transition-all duration-500 hover:scale-105 hover:shadow-2xl aspect-[2/3] ${isDark ? 'bg-gray-800 border-white/5' : 'bg-white border-slate-100'}`}>
                            <img src={`${imageBaseUrl}${item.poster_path}`} className="w-full h-full object-cover" />
                            <div className="absolute top-2 left-2 w-8 h-8 flex items-center justify-center bg-black/60 backdrop-blur-md rounded-full text-white font-bold text-sm border border-white/10 shadow-lg">{index + 1}</div>
                            <div className="absolute top-2 right-2 p-1.5 bg-black/60 backdrop-blur-md rounded-lg text-white shadow-lg">{item.media_type === 'tv' ? <FiTv size={12} /> : <FiFilm size={12} />}</div>
                        </div>
                        {isOwner && (
                            <button onClick={(e) => { e.stopPropagation(); initiateDelete('item', item.unique_id); }} className="absolute -top-2 -right-2 p-2 bg-red-500 text-white rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-all transform hover:scale-110 z-20" title="Listeden Çıkar">
                                <FiX size={16} />
                            </button>
                        )}
                        <h3 className="mt-3 font-bold text-sm truncate px-1">{item.title || item.name}</h3>
                        <p className="text-xs opacity-50 flex items-center gap-1 px-1"><FiStar className="text-yellow-500 fill-current" /> {item.vote_average?.toFixed(1)}</p>
                    </div>
                ))}
            </div>
        )}
      </div>
    </div>
  );
}