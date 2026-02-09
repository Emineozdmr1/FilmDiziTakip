import { useState, useEffect, useRef } from "react";
import { backendApi, socket } from "../services/api";
import { 
    FiSend, FiSearch, FiArrowLeft, FiMoreVertical, FiSmile, 
    FiAlertOctagon, FiSlash, FiTrash2, FiEdit3, FiX, FiCheck, FiCheckCircle 
} from "react-icons/fi";
import { useTheme } from "../context/ThemeContext";
import EmojiPicker, { Theme, type EmojiClickData } from 'emoji-picker-react';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

export default function Chat() {
  const { themeClasses, baseClasses, isDark } = useTheme();
  
  // --- STATE'LER ---
  const [conversations, setConversations] = useState<any[]>([]);
  const [currentChatUser, setCurrentChatUser] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [currentUser, setCurrentUser] = useState<any>(null);
  
  // UI State'leri
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showMenu, setShowMenu] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<number | null>(null);
  const [userStatus, setUserStatus] = useState<{is_online: number, last_seen: string} | null>(null);
  
  // Bildirimler
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);
  const [deleteModal, setDeleteModal] = useState<number | null>(null); 

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // 1. BAŞLANGIÇ: Kullanıcıyı Ayarla
  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
        const user = JSON.parse(userStr);
        setCurrentUser(user);
        
        socket.emit("add_user", user.id);
        
        socket.on("connect", () => {
            socket.emit("add_user", user.id);
        });
    }
    fetchConversations();
  }, []);

  // 2. SOCKET DİNLEYİCİLERİ 
  useEffect(() => {
    //  ÖNCEKİ DİNLEYİCİLERİ TEMİZLE
    socket.off("receive_message");
    socket.off("message_deleted");
    socket.off("message_updated");
    socket.off("user_status_change");
    socket.off("messages_read");

    //  1. Mesaj Geldiğinde
    const handleReceiveMessage = (data: any) => {
        setMessages((prev) => {
            if (prev.some(m => m.id === data.id)) return prev;

            if (currentChatUser && (data.sender_id === currentChatUser.id)) {
                
                if (currentUser) {
                    socket.emit("mark_read", { sender_id: data.sender_id, receiver_id: currentUser.id });
                }

                setTimeout(scrollToBottom, 100);
                return [...prev, data];
            }
            return prev;
        });
        fetchConversations();
    };

    //  2. Mesaj Silindiğinde
    const handleMessageDeleted = ({ msgId }: { msgId: number }) => {
        setMessages((prev) => prev.filter((m) => m.id !== parseInt(msgId.toString())));
    };

    //  3. Mesaj Düzenlendiğinde
    const handleMessageUpdated = ({ msgId, newMessage }: { msgId: number, newMessage: string }) => {
        setMessages((prev) => prev.map((m) => 
            m.id === parseInt(msgId.toString()) ? { ...m, message: newMessage } : m
        ));
    };

    //  4. Online Durumu Değiştiğinde
    const handleUserStatus = ({ userId, is_online, last_seen }: any) => {
        if (currentChatUser && currentChatUser.id === userId) {
            setUserStatus({ is_online, last_seen });
        }
    };

    //  5. Mavi Tik (Okundu) Bilgisi Geldiğinde
    const handleRead = ({ reader_id }: { reader_id: number }) => {
        if (currentChatUser && currentChatUser.id === reader_id) {
            setMessages(prev => prev.map(m => ({ ...m, is_read: 1 })));
        }
    };

    // DİNLEYİCİLERİ AKTİF ET
    socket.on("receive_message", handleReceiveMessage);
    socket.on("message_deleted", handleMessageDeleted);
    socket.on("message_updated", handleMessageUpdated);
    socket.on("user_status_change", handleUserStatus);
    socket.on("messages_read", handleRead);

    // COMPONENT ÖLÜRKEN TEMİZLE
    return () => {
        socket.off("receive_message", handleReceiveMessage);
        socket.off("message_deleted", handleMessageDeleted);
        socket.off("message_updated", handleMessageUpdated);
        socket.off("user_status_change", handleUserStatus);
        socket.off("messages_read", handleRead);
    };
  }, [currentChatUser, currentUser]); 

  // --- API FONKSİYONLARI ---
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
      setToast({ message, type });
      setTimeout(() => setToast(null), 3000);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchConversations = async () => {
    try {
        const res = await backendApi.get("/chat/conversations");
        setConversations(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchUserStatus = async (userId: number) => {
    try {
        const res = await backendApi.get(`/users/${userId}/status`);
        setUserStatus(res.data);
    } catch (e) { console.error(e); }
  };

  const selectChat = async (user: any) => {
    setCurrentChatUser(user);
    fetchUserStatus(user.id); 
    setSearchQuery("");
    setSearchResults([]);
    setShowMenu(false);
    
    try {
        const res = await backendApi.get(`/chat/${user.id}`);
        setMessages(res.data);
        
        if(currentUser) {
            socket.emit("mark_read", { sender_id: user.id, receiver_id: currentUser.id });
        }
        
        fetchConversations();
        setTimeout(scrollToBottom, 100);
    } catch (err) { console.error(err); }
  };

  const handleSearch = async (q: string) => {
    setSearchQuery(q);
    if(q.length < 2) { setSearchResults([]); return; }
    
    try {
        const res = await backendApi.get(`/chat/search?q=${q}`);
        setSearchResults(res.data);
    } catch (err) { console.error(err); }
  };

  // --- MESAJ GÖNDERME ---
  const sendMessage = async () => {
    if (!newMessage.trim() || !currentChatUser || !currentUser) return;

    if (editingMessageId) {
        // --- DÜZENLEME ---
        try {
            await backendApi.put(`/messages/${editingMessageId}`, { newMessage });
            showToast("Mesaj düzenlendi! ✏️");
            setEditingMessageId(null);
        } catch (error) { showToast("Hata oluştu", "error"); }
    } else {
        // --- YENİ MESAJ ---
        const messageData = {
            sender_id: currentUser.id,
            receiver_id: currentChatUser.id,
            message: newMessage
        };
        
        socket.emit("send_message", messageData);

        // Optimistic UI
        const tempMsg = { 
            ...messageData, 
            created_at: new Date(), 
            id: Date.now(), 
            is_read: 0 
        };
        setMessages((prev) => [...prev, tempMsg]);
        
        fetchConversations();
        setTimeout(scrollToBottom, 100);
    }
    
    setNewMessage("");
    setShowEmojiPicker(false);
  };

  // --- SİLME ---
  const confirmDelete = async () => {
      if(!deleteModal) return;
      
      try {
          await backendApi.delete(`/messages/${deleteModal}`);
          showToast("Mesaj silindi 🗑️");
          setDeleteModal(null);
      } catch (error) { showToast("Silinemedi", "error"); }
  };

  const startEditing = (msg: any) => {
      setNewMessage(msg.message);
      setEditingMessageId(msg.id);
      inputRef.current?.focus();
  };

  const cancelEditing = () => {
      setEditingMessageId(null);
      setNewMessage("");
  };

  const handleBlock = async () => {
      if (!currentChatUser) return;
      if (!window.confirm("Engellemek istediğine emin misin?")) return;
      
      try {
          await backendApi.post("/users/block", { targetId: currentChatUser.id });
          alert("Kullanıcı engellendi.");
          setCurrentChatUser(null);
          fetchConversations();
      } catch (error) { alert("Hata oluştu."); }
  };

  const handleReport = async () => {
      if (!currentChatUser) return;
      const reason = window.prompt("Şikayet sebebiniz?");
      if (!reason) return;
      
      try {
          await backendApi.post("/users/report", { targetId: currentChatUser.id, reason });
          alert("Şikayetiniz alındı.");
          setShowMenu(false);
      } catch (error) { alert("Hata oluştu."); }
  };

  return (
    <div className={`min-h-screen pt-24 px-4 md:px-8 pb-6 flex gap-6 ${baseClasses.bg} ${baseClasses.text}`}>
        
        {/* TOAST BİLDİRİMİ */}
        {toast && (
            <div className={`fixed top-24 right-5 z-[200] px-4 py-3 rounded-xl shadow-xl backdrop-blur-md animate-fade-in-down border flex items-center gap-3
                ${toast.type === 'success' ? 'bg-green-500/90 text-white border-green-400' : 'bg-red-500/90 text-white border-red-400'}`}>
                {toast.type === 'success' ? <FiCheck/> : <FiAlertOctagon/>}
                <span className="font-bold text-sm">{toast.message}</span>
            </div>
        )}

        {/* SİLME ONAY MODALI */}
        {deleteModal && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in px-4">
                <div className={`p-6 rounded-3xl shadow-2xl w-full max-w-sm border transform transition-all scale-100
                    ${isDark ? 'bg-gray-900 border-white/10' : 'bg-white border-gray-200'}`}>
                    <div className="flex flex-col items-center text-center">
                        <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center text-red-500 mb-4 shadow-inner">
                            <FiTrash2 size={28}/>
                        </div>
                        <h3 className="text-xl font-bold mb-2">Mesajı Sil?</h3>
                        <p className="opacity-60 text-sm mb-6">Bu mesaj kalıcı olarak silinecek. Geri alınamaz.</p>
                        <div className="flex gap-3 w-full">
                            <button onClick={() => setDeleteModal(null)} className="flex-1 py-3 rounded-xl font-bold bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 transition">Vazgeç</button>
                            <button onClick={confirmDelete} className="flex-1 py-3 rounded-xl font-bold bg-gradient-to-r from-red-500 to-pink-600 text-white shadow-lg hover:shadow-red-500/50 transition transform active:scale-95">Sil</button>
                        </div>
                    </div>
                </div>
            </div>
        )}

        {/* SOL LİSTE */}
        <div className={`w-full md:w-1/3 lg:w-1/4 h-[calc(100vh-120px)] rounded-[2rem] border flex flex-col overflow-hidden shadow-2xl transition-all
            ${currentChatUser ? 'hidden md:flex' : 'flex'} ${isDark ? 'bg-gray-900/80 border-white/10' : 'bg-white border-slate-200'}`}>
            <div className="p-6 pb-4 border-b border-gray-100 dark:border-white/5">
                <h2 className="text-2xl font-black mb-4 tracking-tight">Mesajlar</h2>
                <div className={`flex items-center px-4 py-3 rounded-2xl border transition-all focus-within:ring-2 focus-within:${themeClasses.ring} ${isDark ? 'bg-black/30 border-white/10' : 'bg-gray-50 border-slate-200'}`}>
                    <FiSearch className="opacity-50 mr-2"/><input type="text" placeholder="Kullanıcı ara..." value={searchQuery} onChange={(e) => handleSearch(e.target.value)} className="bg-transparent outline-none text-sm w-full font-medium"/>
                </div>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-1">
                {searchResults.map(user => (
                    <div key={user.id} onClick={() => selectChat(user)} className="flex items-center gap-3 p-3 rounded-2xl cursor-pointer hover:bg-indigo-500/10 transition border border-transparent">
                        <img src={user.avatar ? `${SOCKET_URL}/uploads/${user.avatar}` : "https://via.placeholder.com/50"} className="w-12 h-12 rounded-full object-cover" />
                        <div><span className="font-bold text-sm block">{user.first_name} {user.last_name}</span><span className="text-xs opacity-50">@{user.username}</span></div>
                    </div>
                ))}
                {conversations.map((c) => (
                    <div key={c.id} onClick={() => selectChat(c)} className={`flex items-center gap-4 p-4 rounded-2xl cursor-pointer transition-all border border-transparent ${currentChatUser?.id === c.id ? (isDark ? 'bg-white/10 border-white/5' : 'bg-indigo-50 border-indigo-100') : 'hover:bg-gray-100 dark:hover:bg-white/5'}`}>
                        <div className="relative">
                            {c.avatar ? <img src={`${SOCKET_URL}/uploads/${c.avatar}`} className="w-12 h-12 rounded-full object-cover shadow-sm" /> : <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center text-white font-bold text-lg shadow-sm">{c.username.charAt(0).toUpperCase()}</div>}
                            {/* Online Işığı */}
                            {c.is_online === 1 && <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-white dark:border-black rounded-full ring-2 ring-white dark:ring-black"></span>}
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-center mb-0.5">
                                <h4 className="font-bold text-sm truncate">{c.first_name} {c.last_name}</h4>
                                <span className="text-[10px] opacity-40 font-medium">{new Date(c.last_message_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                            </div>
                            <p className={`text-xs truncate ${c.unread_count > 0 ? 'font-bold text-indigo-500' : 'opacity-50'}`}>{c.last_message}</p>
                        </div>
                        {/* Okunmamış Mesaj Sayısı */}
                        {c.unread_count > 0 && <div className={`w-5 h-5 rounded-full text-white text-[10px] flex items-center justify-center font-bold shadow-md ${themeClasses.bg}`}>{c.unread_count}</div>}
                    </div>
                ))}
            </div>
        </div>

        {/* SAĞ TARAF (SOHBET PENCERESİ) */}
        <div className={`flex-1 h-[calc(100vh-120px)] rounded-[2rem] border flex flex-col overflow-hidden relative backdrop-blur-xl shadow-2xl transition-all ${!currentChatUser ? 'hidden md:flex' : 'flex'} ${isDark ? 'bg-gray-900/60 border-white/10' : 'bg-white border-slate-200'}`}>
            {currentChatUser ? (
                <>
                    {/* Sohbet Başlığı */}
                    <div className={`p-4 px-6 flex items-center justify-between border-b z-20 ${isDark ? 'border-white/5 bg-gray-900/90' : 'border-gray-100 bg-white/90'}`}>
                        <div className="flex items-center gap-4">
                            <button onClick={() => setCurrentChatUser(null)} className="md:hidden p-2 rounded-full hover:bg-gray-200 dark:hover:bg-white/10 transition"><FiArrowLeft/></button>
                            <div className="relative">
                                <img src={currentChatUser.avatar ? `${SOCKET_URL}/uploads/${currentChatUser.avatar}` : "https://via.placeholder.com/50"} className="w-10 h-10 rounded-full object-cover shadow-sm" />
                                {userStatus?.is_online === 1 && <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white dark:border-black rounded-full"></div>}
                            </div>
                            <div>
                                <h3 className="font-bold text-sm">{currentChatUser.first_name} {currentChatUser.last_name}</h3>
                                {userStatus?.is_online === 1 ? <p className="text-[10px] text-green-500 font-bold tracking-wide flex items-center gap-1"><span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span> ÇEVRİMİÇİ</p> : <p className="text-[10px] opacity-50 font-medium">Son görülme: {userStatus?.last_seen ? new Date(userStatus.last_seen).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}) : 'Az önce'}</p>}
                            </div>
                        </div>
                        <button onClick={() => setShowMenu(!showMenu)} className="p-2 opacity-50 hover:opacity-100 transition rounded-full hover:bg-gray-100 dark:hover:bg-white/10"><FiMoreVertical/></button>
                        {showMenu && (
                            <div className={`absolute right-0 top-10 w-48 rounded-xl shadow-xl border overflow-hidden z-50 animate-fade-in origin-top-right ${isDark ? 'bg-gray-800 border-white/10' : 'bg-white border-slate-200'}`}>
                                <button onClick={handleReport} className="w-full text-left px-4 py-3 text-sm hover:bg-white/10 flex items-center gap-2"><FiAlertOctagon/> Şikayet Et</button>
                                <button onClick={handleBlock} className="w-full text-left px-4 py-3 text-sm text-red-500 hover:bg-red-500/10 flex items-center gap-2 border-t border-white/5"><FiSlash/> Engelle</button>
                            </div>
                        )}
                    </div>

                    {/* Mesaj İçeriği */}
                    <div className={`flex-1 overflow-y-auto p-6 space-y-3 custom-scrollbar ${isDark ? 'bg-black/20' : 'bg-gray-50/50'}`}>
                        {messages.map((msg, index) => {
                            const isMe = msg.sender_id === currentUser.id;
                            return (
                                <div key={index} className={`flex ${isMe ? 'justify-end' : 'justify-start'} group relative items-end gap-2 animate-fade-in-up`}>
                                    
                                    {/* Sil/Düzenle Butonları */}
                                    {isMe && (
                                        <div className="hidden group-hover:flex flex-col gap-1 mb-2 opacity-0 group-hover:opacity-100 transition-all duration-200 ease-in-out">
                                            <button onClick={() => startEditing(msg)} className="p-1.5 rounded-full bg-gray-100 dark:bg-white/10 text-blue-500 hover:scale-110 transition"><FiEdit3 size={12}/></button>
                                            <button onClick={() => setDeleteModal(msg.id)} className="p-1.5 rounded-full bg-gray-100 dark:bg-white/10 text-red-500 hover:scale-110 transition"><FiTrash2 size={12}/></button>
                                        </div>
                                    )}

                                    {/* Mesaj Balonu */}
                                    <div className={`max-w-[75%] px-5 py-3 rounded-2xl text-base relative shadow-md leading-relaxed ${isMe ? `bg-indigo-600 text-white rounded-br-none` : `${isDark ? 'bg-gray-800 text-white border border-white/5' : 'bg-white border border-gray-100 text-gray-800'} rounded-bl-none`}`}>
                                        <p className="break-words">{msg.message}</p>
                                        <div className="flex items-center justify-end gap-1 mt-1 opacity-70 text-[10px] tracking-wide">
                                            <span>{new Date(msg.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                            {/* Mavi Tik */}
                                            {isMe && (msg.is_read ? <FiCheckCircle size={12} className="text-blue-300"/> : <FiCheck size={12} className="text-white/60"/>)}
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Mesaj Yazma Alanı */}
                    <div className={`p-4 border-t relative ${isDark ? 'border-white/5 bg-black/20' : 'border-gray-100 bg-white'}`}>
                        {showEmojiPicker && (
                            <div className="absolute bottom-20 left-4 z-50 animate-scale-up">
                                <div className="fixed inset-0 z-40" onClick={() => setShowEmojiPicker(false)}></div>
                                <div className="relative z-50 shadow-2xl rounded-2xl overflow-hidden border border-white/10">
                                    <EmojiPicker onEmojiClick={(e: EmojiClickData) => setNewMessage(p => p + e.emoji)} theme={isDark ? Theme.DARK : Theme.LIGHT} width={300} height={400} />
                                </div>
                            </div>
                        )}
                        {editingMessageId && (
                            <div className="flex justify-between items-center px-4 py-2 text-xs bg-indigo-500/10 text-indigo-500 rounded-t-xl mb-1 border-b border-indigo-500/20">
                                <span className="font-bold flex items-center gap-2"><FiEdit3/> Mesaj düzenleniyor...</span>
                                <button onClick={cancelEditing} className="hover:bg-indigo-500/20 p-1 rounded-full transition"><FiX/></button>
                            </div>
                        )}
                        <div className={`flex items-center gap-2 px-3 py-2 rounded-[1.5rem] border transition-all focus-within:ring-2 focus-within:${themeClasses.ring} shadow-lg ${isDark ? 'bg-gray-800/50 border-white/10' : 'bg-white border-slate-200'}`}>
                            <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="p-2.5 opacity-60 hover:opacity-100 hover:bg-gray-500/10 rounded-full transition text-yellow-500 transform hover:scale-110 active:scale-95"><FiSmile size={24}/></button>
                            <input ref={inputRef} type="text" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendMessage()} placeholder="Bir mesaj yaz..." className="flex-1 bg-transparent outline-none text-base px-2 h-10" />
                            <button onClick={sendMessage} disabled={!newMessage.trim()} className={`p-3 text-white rounded-full transition shadow-lg transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${themeClasses.bg}`}>{editingMessageId ? <FiCheck size={20}/> : <FiSend size={20} />}</button>
                        </div>
                    </div>
                </>
            ) : (
                <div className="flex-1 flex flex-col items-center justify-center opacity-40">
                    <div className={`p-8 rounded-full mb-6 ${isDark ? 'bg-white/5' : 'bg-gray-100'} animate-bounce-slow`}><FiSend size={48} className="text-indigo-500" /></div>
                    <h3 className="text-2xl font-black mb-2 tracking-tight">Sohbet Başlat</h3>
                    <p className="text-sm max-w-xs text-center leading-relaxed">Sol taraftan bir arkadaşını seç ve film dedikodularına başla! 🍿</p>
                </div>
            )}
        </div>
    </div>
  );
}