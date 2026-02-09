import { useEffect, useState } from "react";
import { backendApi } from "../services/api";
import { useNavigate } from "react-router-dom";
import { FiPlus, FiList, FiLock, FiGlobe, FiCheck, FiX, FiFolder } from "react-icons/fi";
import { useTheme } from "../context/ThemeContext";
import { useTranslation } from "react-i18next";

export default function MyLists() {
  const { themeClasses, baseClasses, isDark } = useTheme();
  const { t } = useTranslation();
  const navigate = useNavigate();
  
  const [lists, setLists] = useState<any[]>([]); 
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Yeni Liste Formu
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [isPublic, setIsPublic] = useState(true);

  const userStr = localStorage.getItem("user");
  const currentUser = userStr ? JSON.parse(userStr) : null;

  useEffect(() => {
    if (currentUser) {
        fetchLists();
    } else {
        setLoading(false);
    }
  }, []);

  const fetchLists = async () => {
    const token = localStorage.getItem("token");
    if(!token || !currentUser) return;
    
    try {
        const res = await backendApi.get(`/users/${currentUser.id}/lists`);
        
        if (Array.isArray(res.data)) {
            setLists(res.data);
        } else {
            setLists([]);
        }
    } catch (err) { 
        console.error("Liste çekme hatası:", err); 
    } finally {
        setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    if (!token) return alert(t('common.error') || "Giriş yapmalısın!");

    try {
        await backendApi.post("/lists", {
            title, description: desc, isPublic
        });
        
        setShowModal(false);
        setTitle(""); 
        setDesc("");
        fetchLists(); 
    } catch (err) { 
        console.error(err);
        alert(t('common.error') || "Liste oluşturulamadı."); 
    }
  };

  return (
    <div className={`${baseClasses.bg} ${baseClasses.text} min-h-screen relative overflow-hidden transition-colors duration-500`}>
        
        {/* Arka Plan Efekti */}
        <div className={`absolute top-0 left-0 w-full h-[500px] pointer-events-none z-0 transition-opacity duration-700
            ${isDark ? 'opacity-30' : 'opacity-10'} 
            bg-gradient-to-b ${themeClasses.from} via-transparent to-transparent`} 
        />

        <div className="relative z-10 pt-32 px-6 pb-12 max-w-6xl mx-auto">
            
            {/* BAŞLIK VE BUTON */}
            <div className="flex flex-col md:flex-row justify-between items-center mb-12 gap-6">
                <div>
                    <h1 className="text-4xl md:text-4xl font-black flex items-center gap-3 tracking-tight">
                        <FiFolder className={themeClasses.text} /> {t('lists.title') || "Koleksiyonlarım"}
                    </h1>
                    <p className={`mt-2 text-lg ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                        {t('lists.create_desc') || "Kendi özel film ve dizi listelerini oluştur, düzenle ve paylaş."}
                    </p>
                </div>
                <button 
                    onClick={() => setShowModal(true)}
                    className={`flex items-center gap-2 px-8 py-4 rounded-2xl font-bold text-white shadow-xl transition transform hover:scale-105 active:scale-95 ${themeClasses.bg} ${themeClasses.bgHover}`}
                >
                    <FiPlus size={22} /> {t('lists.create_new') || "Yeni Liste"}
                </button>
            </div>

            {/* İÇERİK ALANI */}
            {loading ? (
                <div className="flex flex-col items-center justify-center py-20 opacity-50 gap-4">
                    <div className="w-10 h-10 border-4 border-t-transparent border-current rounded-full animate-spin"></div>
                    <p>{t('common.loading') || "Listelerin yükleniyor..."}</p>
                </div>
            ) : lists.length === 0 ? (
                <div className={`flex flex-col items-center justify-center py-24 border-2 border-dashed rounded-3xl text-center transition-all
                    ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
                    <div className={`p-6 rounded-full mb-6 ${isDark ? 'bg-white/5' : 'bg-white shadow-sm'}`}>
                        <FiList size={40} className="opacity-30" />
                    </div>
                    <h3 className="text-xl font-bold mb-2">{t('lists.empty_title') || "Henüz hiç listen yok"}</h3>
                    <p className="opacity-50 max-w-md mb-8">{t('lists.empty_desc') || "Favori filmlerini kategorilere ayırmak için hemen yeni bir liste oluştur!"}</p>
                    <button 
                        onClick={() => setShowModal(true)}
                        className={`text-sm font-bold border-b-2 border-transparent hover:border-current transition pb-0.5 ${themeClasses.text}`}
                    >
                        {t('lists.create_new') || "Şimdi Oluştur"}
                    </button>
                </div>
            ) : (
                /* LİSTELER GRID */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {lists.map((list) => (
                        <div 
                            key={list.id} 
                            onClick={() => navigate(`/lists/${list.id}`)}
                            className={`group relative p-8 rounded-3xl border cursor-pointer transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl flex flex-col justify-between h-64
                            ${isDark ? 'bg-gray-900 border-white/5 hover:border-white/20' : 'bg-white border-slate-100 hover:border-slate-200 shadow-lg shadow-slate-100'}`}
                        >
                            {/* Dekoratif Gradyan */}
                            <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${themeClasses.from} ${themeClasses.to} opacity-0 group-hover:opacity-100 transition-opacity`} />

                            <div>
                                <div className="flex justify-between items-start mb-6">
                                    <div className={`p-3 rounded-2xl ${isDark ? 'bg-white/5 text-white' : 'bg-slate-50 text-slate-700'}`}>
                                        <FiList size={24} />
                                    </div>
                                    <div className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5
                                        ${list.is_public 
                                            ? (isDark ? 'border-green-500/30 text-green-400 bg-green-500/10' : 'border-green-200 text-green-600 bg-green-50')
                                            : (isDark ? 'border-red-500/30 text-red-400 bg-red-500/10' : 'border-red-200 text-red-600 bg-red-50')
                                        }`}>
                                        {list.is_public 
                                            ? <><FiGlobe /> {t('lists.public_label') || "Herkese Açık"}</> 
                                            : <><FiLock /> {t('lists.private_label') || "Gizli"}</>
                                        }
                                    </div>
                                </div>
                                
                                <h3 className="text-2xl font-bold mb-3 line-clamp-1 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-blue-400 group-hover:to-purple-500 transition-all">
                                    {list.title}
                                </h3>
                                <p className={`text-sm line-clamp-2 leading-relaxed ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                                    {list.description || t('lists.empty_collection') || "Açıklama eklenmemiş."}
                                </p>
                            </div>

                            <div className={`mt-auto pt-6 border-t flex justify-between items-center text-xs font-mono opacity-50
                                ${isDark ? 'border-white/5' : 'border-slate-100'}`}>
                                <span>{t('lists.created_at') || "OLUŞTURULDU"}</span>
                                <span>{new Date(list.created_at).toLocaleDateString()}</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>

        {/* MODAL  */}
        {showModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-fade-in">
                <div className={`w-full max-w-lg p-8 rounded-[2rem] shadow-2xl border relative overflow-hidden transition-all transform scale-100
                    ${isDark ? 'bg-gray-900 border-white/10' : 'bg-white border-slate-200'}`}>
                    
                    <button 
                        onClick={() => setShowModal(false)}
                        className={`absolute top-6 right-6 p-2 rounded-full transition ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}
                    >
                        <FiX size={20} />
                    </button>

                    <h2 className="text-3xl font-black mb-2">{t('lists.create_title') || "Yeni Koleksiyon"}</h2>
                    <p className={`mb-8 text-sm ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                        {t('lists.create_desc') || "Kendi sinema dünyanı yaratmaya başla."}
                    </p>
                    
                    <form onSubmit={handleCreate} className="space-y-6">
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider mb-2 opacity-70">
                                {t('lists.name_label') || "Liste Adı"}
                            </label>
                            <input 
                                type="text" 
                                required
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                className={`w-full p-4 rounded-2xl outline-none border-2 transition-all font-bold
                                ${isDark 
                                    ? 'bg-black/30 border-white/10 focus:border-white text-white placeholder-gray-600' 
                                    : 'bg-slate-50 border-slate-200 focus:border-black text-black placeholder-slate-400'}`}
                                placeholder={t('lists.name_placeholder') || "Örn: Marvel Evreni..."}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider mb-2 opacity-70">
                                {t('lists.desc_label') || "Açıklama (İsteğe Bağlı)"}
                            </label>
                            <textarea 
                                value={desc}
                                onChange={(e) => setDesc(e.target.value)}
                                className={`w-full p-4 rounded-2xl outline-none border-2 resize-none h-32 transition-all
                                ${isDark 
                                    ? 'bg-black/30 border-white/10 focus:border-white text-white placeholder-gray-600' 
                                    : 'bg-slate-50 border-slate-200 focus:border-black text-black placeholder-slate-400'}`}
                                placeholder={t('lists.desc_placeholder') || "Bu liste ne hakkında? İzleyenlere ipucu ver."}
                            />
                        </div>
                        
                        <div 
                            className={`flex items-center gap-4 cursor-pointer p-4 rounded-2xl border-2 transition-all
                            ${isPublic 
                                ? (isDark ? 'bg-green-900/10 border-green-500/50' : 'bg-green-50 border-green-400') 
                                : (isDark ? 'bg-black/30 border-white/10 hover:border-white/30' : 'bg-slate-50 border-slate-200 hover:border-slate-300')}`}
                            onClick={() => setIsPublic(!isPublic)}
                        >
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all
                                ${isPublic ? 'bg-green-500 border-green-500 text-white' : 'border-gray-400'}`}>
                                {isPublic && <FiCheck size={14} />}
                            </div>
                            <div className="flex-1">
                                <span className={`block font-bold text-sm ${isPublic ? 'text-green-500' : ''}`}>
                                    {t('lists.public_label') || "Herkese Açık Paylaş"}
                                </span>
                                <span className="text-xs opacity-60">
                                    {t('lists.public_desc') || "Diğer kullanıcılar bu listeyi görebilir."}
                                </span>
                            </div>
                            <FiGlobe size={24} className={isPublic ? 'text-green-500' : 'opacity-30'} />
                        </div>

                        <div className="flex gap-4 mt-8 pt-4 border-t border-white/10">
                            <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-4 rounded-xl font-bold border transition opacity-70 hover:opacity-100">
                                {t('common.cancel') || "Vazgeç"}
                            </button>
                            <button type="submit" className={`flex-1 py-4 rounded-xl font-bold text-white shadow-xl hover:shadow-2xl transition transform active:scale-95 ${themeClasses.bg}`}>
                                {t('lists.create_btn') || "Oluştur"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        )}

    </div>
  );
}