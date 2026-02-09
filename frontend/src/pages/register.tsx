import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiUser, FiMail, FiLock, FiEye, FiEyeOff, FiArrowRight, FiPlay, FiAlertCircle, FiCheckCircle, FiHash } from "react-icons/fi";
import { backendApi } from "../services/api";
import AuthLayout from "../components/AuthLayout"; 

export default function Register() {
  const navigate = useNavigate();

  // --- STATE'LER ---
  const [form, setForm] = useState({
    name: "",
    surname: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Input Değişikliği
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Kayıt İşlemi
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setIsLoading(true);

    if (!form.name || !form.surname || !form.username || !form.email || !form.password) {
        setErrorMsg("Lütfen tüm alanları doldurun.");
        setIsLoading(false);
        return;
    }
    if (form.password !== form.confirmPassword) {
        setErrorMsg("Şifreler uyuşmuyor.");
        setIsLoading(false);
        return;
    }

    try {
      const response = await backendApi.post("/register", form);
      
      // Başarılı
      setSuccessMsg(response.data.message || "Kayıt başarılı! Yönlendiriliyorsunuz...");
      
      // 2 Saniye sonra Login'e at
      setTimeout(() => navigate("/login"), 2000);

    } catch (error: any) {
      console.error("Register hatası:", error);
      setErrorMsg(error.response?.data?.message || "Kayıt sırasında bir hata oluştu.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout> {/* 👈 TÜM FORMU SARMALADIK */}
        
        <div className="relative bg-black/50 backdrop-blur-xl rounded-[2.5rem] p-8 shadow-2xl border border-white/10 overflow-hidden group">
          
          {/* Neon Glow Efektleri */}
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-red-600/20 rounded-full blur-[100px]"></div>
          <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-blue-600/20 rounded-full blur-[100px]"></div>

          {/* Header */}
          <div className="text-center mb-6 relative">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-red-600 to-rose-900 mb-3 shadow-lg shadow-red-900/40">
                <FiPlay className="text-2xl text-white ml-1 fill-white" />
            </div>
            <h1 className="text-3xl font-black text-white tracking-tighter mb-1 drop-shadow-xl">Hesap Oluştur</h1>
            <p className="text-white/60 text-sm font-medium tracking-wide">Film dünyasına katılmaya hazır mısın?</p>
          </div>

          {/* Bildirimler */}
          {errorMsg && (
            <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center gap-3 animate-shake">
              <FiAlertCircle className="text-red-500 text-xl flex-shrink-0" />
              <p className="text-red-400 text-sm font-medium">{errorMsg}</p>
            </div>
          )}
          {successMsg && (
            <div className="mb-6 p-4 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center gap-3 animate-fade-in">
              <FiCheckCircle className="text-green-500 text-xl flex-shrink-0" />
              <p className="text-green-400 text-sm font-medium">{successMsg}</p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleRegister} className="space-y-4">
            
            {/* Ad & Soyad (Grid) */}
            <div className="grid grid-cols-2 gap-4">
                <div className="group/input relative">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within/input:text-white transition-colors">
                        <FiUser size={18} />
                    </div>
                    <input type="text" name="name" placeholder="Ad" onChange={handleChange} className="w-full bg-black/30 border border-white/10 rounded-xl py-3.5 pl-10 pr-4 text-white placeholder-gray-600 outline-none focus:border-red-500/50 focus:bg-black/50 transition-all font-medium text-sm" />
                </div>
                <div className="group/input relative">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within/input:text-white transition-colors">
                        <FiUser size={18} />
                    </div>
                    <input type="text" name="surname" placeholder="Soyad" onChange={handleChange} className="w-full bg-black/30 border border-white/10 rounded-xl py-3.5 pl-10 pr-4 text-white placeholder-gray-600 outline-none focus:border-red-500/50 focus:bg-black/50 transition-all font-medium text-sm" />
                </div>
            </div>

            {/* Kullanıcı Adı */}
            <div className="group/input relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within/input:text-white transition-colors">
                    <FiHash size={18} />
                </div>
                <input type="text" name="username" placeholder="Kullanıcı Adı" onChange={handleChange} className="w-full bg-black/30 border border-white/10 rounded-xl py-3.5 pl-10 pr-4 text-white placeholder-gray-600 outline-none focus:border-red-500/50 focus:bg-black/50 transition-all font-medium text-sm" />
            </div>

            {/* E-posta */}
            <div className="group/input relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within/input:text-white transition-colors">
                    <FiMail size={18} />
                </div>
                <input type="email" name="email" placeholder="E-posta Adresi" onChange={handleChange} className="w-full bg-black/30 border border-white/10 rounded-xl py-3.5 pl-10 pr-4 text-white placeholder-gray-600 outline-none focus:border-red-500/50 focus:bg-black/50 transition-all font-medium text-sm" />
            </div>

            {/* Şifre */}
            <div className="group/input relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within/input:text-white transition-colors">
                    <FiLock size={18} />
                </div>
                <input type={showPass ? "text" : "password"} name="password" placeholder="Şifre" onChange={handleChange} className="w-full bg-black/30 border border-white/10 rounded-xl py-3.5 pl-10 pr-10 text-white placeholder-gray-600 outline-none focus:border-red-500/50 focus:bg-black/50 transition-all font-medium text-sm" />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition p-1">
                    {showPass ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                </button>
            </div>

            {/* Şifre Tekrar */}
            <div className="group/input relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within/input:text-white transition-colors">
                    <FiCheckCircle size={18} />
                </div>
                <input type={showConfirmPass ? "text" : "password"} name="confirmPassword" placeholder="Şifre Tekrar" onChange={handleChange} className="w-full bg-black/30 border border-white/10 rounded-xl py-3.5 pl-10 pr-10 text-white placeholder-gray-600 outline-none focus:border-red-500/50 focus:bg-black/50 transition-all font-medium text-sm" />
                <button type="button" onClick={() => setShowConfirmPass(!showConfirmPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition p-1">
                    {showConfirmPass ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                </button>
            </div>

            {/* Kayıt Butonu */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-4 bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white font-bold py-4 rounded-xl shadow-lg shadow-red-900/40 transform hover:-translate-y-1 active:scale-[0.98] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 group/btn border border-red-500/20"
            >
              {isLoading ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Kaydediliyor...</span>
                  </>
              ) : (
                  <>
                    Aramıza Katıl <FiArrowRight className="text-xl group-hover/btn:translate-x-1 transition-transform" />
                  </>
              )}
            </button>
          </form>

          {/* Giriş Linki */}
          <div className="mt-6 pt-4 border-t border-white/5 text-center">
            <p className="text-gray-400 text-sm font-medium">
              Zaten hesabın var mı?{" "}
              <Link to="/login" className="text-white font-bold hover:text-red-500 transition-colors ml-1 border-b border-transparent hover:border-red-500">
                Giriş Yap
              </Link>
            </p>
          </div>

        </div>
    </AuthLayout>
  );
}