import { useEffect, useState } from "react";
import { backendApi } from "../services/api";
import { FiX, FiList, FiCheck, FiPlus } from "react-icons/fi";
import { useTheme } from "../context/ThemeContext";
import { useNavigate } from "react-router-dom";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  movieId: number;
  mediaType: string; // 'movie' veya 'tv'
}

export default function AddToListModal({ isOpen, onClose, movieId, mediaType }: Props) {
  const { isDark, themeClasses } = useTheme();
  const navigate = useNavigate();
  const [lists, setLists] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [addedListIds, setAddedListIds] = useState<number[]>([]); // Hangi listelere eklendi?

  useEffect(() => {
    if (isOpen) {
        fetchUserLists();
    }
  }, [isOpen]);

  const fetchUserLists = async () => {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    if (!user.id) return;

    try {
        const res = await backendApi.get(`/users/${user.id}/lists`);
        setLists(res.data);
    } catch (err) {
        console.error(err);
    } finally {
        setLoading(false);
    }
  };

  const handleAdd = async (listId: number) => {
    try {
        await backendApi.post(`/lists/${listId}/items`, {
            movieId,
            mediaType
        });

        // Başarılı olunca yeşil tik göster
        setAddedListIds(prev => [...prev, listId]);
        
    } catch (err: any) {
        if(err.response && err.response.status === 400) {
            alert("Zaten bu listede ekli aşko! 😎");
        } else {
            alert("Hata oluştu.");
        }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
        <div className={`w-full max-w-sm rounded-3xl shadow-2xl border relative overflow-hidden
            ${isDark ? 'bg-gray-900 border-white/10' : 'bg-white border-slate-200'}`}>
            
            {/* Başlık */}
            <div className={`p-5 border-b flex justify-between items-center ${isDark ? 'border-white/10' : 'border-slate-100'}`}>
                <h3 className="font-bold flex items-center gap-2">
                    <FiList className={themeClasses.text} /> Koleksiyona Ekle
                </h3>
                <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-500/20"><FiX /></button>
            </div>

            {/* Liste İçeriği */}
            <div className="p-2 max-h-[60vh] overflow-y-auto custom-scrollbar">
                {loading ? (
                    <p className="text-center py-8 opacity-50 text-sm">Listeler yükleniyor...</p>
                ) : lists.length === 0 ? (
                    <div className="text-center py-8 px-4">
                        <p className="opacity-50 text-sm mb-4">Henüz hiç listen yok.</p>
                        <button 
                            onClick={() => { onClose(); navigate('/lists'); }}
                            className={`px-4 py-2 rounded-xl text-sm font-bold text-white shadow-md ${themeClasses.bg}`}
                        >
                            + Yeni Liste Oluştur
                        </button>
                    </div>
                ) : (
                    <div className="space-y-1">
                        {lists.map((list) => {
                            const isAdded = addedListIds.includes(list.id);
                            return (
                                <button
                                    key={list.id}
                                    onClick={() => handleAdd(list.id)}
                                    disabled={isAdded}
                                    className={`w-full flex items-center justify-between p-3 rounded-xl transition text-left
                                    ${isAdded 
                                        ? (isDark ? 'bg-green-900/20 text-green-500' : 'bg-green-50 text-green-600') 
                                        : (isDark ? 'hover:bg-white/5' : 'hover:bg-slate-50')}`}
                                >
                                    <div className="flex flex-col">
                                        <span className="font-bold text-sm">{list.title}</span>
                                        <span className="text-[10px] opacity-60">{list.is_public ? "Herkese Açık" : "Gizli"}</span>
                                    </div>
                                    {isAdded ? <FiCheck size={18} /> : <FiPlus size={18} className="opacity-50" />}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    </div>
  );
}