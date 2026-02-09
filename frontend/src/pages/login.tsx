import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiMail, FiLock, FiEye, FiEyeOff, FiArrowRight, FiPlay, FiAlertCircle } from "react-icons/fi";
import { FcGoogle } from "react-icons/fc";
import { FaApple } from "react-icons/fa";
import { backendApi } from "../services/api";
import AuthLayout from "../components/AuthLayout"; 

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsLoading(true);

    if (!email || !password) {
        setErrorMsg("Lütfen e-posta ve şifrenizi girin.");
        setIsLoading(false);
        return;
    }

    try {
      const response = await backendApi.post("/login", { email, password });
      
      // Token'ı kaydetmeye devam ediyoruz 
      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));
      
      setTimeout(() => navigate("/home"), 500);
    } catch (error: any) {
      setErrorMsg(error.response?.data?.message || "Giriş başarısız.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout> {/* 👈 TÜM FORMU SARMALA */}
        <div className="relative bg-black/50 backdrop-blur-xl rounded-[2.5rem] p-8 md:p-10 shadow-2xl border border-white/10 overflow-hidden group">
          
          {/* Neon Glow */}
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-red-600/20 rounded-full blur-[100px]"></div>
          <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-purple-600/20 rounded-full blur-[100px]"></div>

          {/* Logo & Başlık */}
          <div className="text-center mb-8 relative">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-gradient-to-br from-red-600 to-rose-900 mb-5 shadow-lg shadow-red-900/40 transform transition-transform group-hover:scale-105 duration-500">
                <FiPlay className="text-3xl text-white ml-1 fill-white" />
            </div>
            <h1 className="text-4xl font-black text-white tracking-tighter mb-2 drop-shadow-xl">FilmTakip</h1>
            <p className="text-white/70 text-sm font-medium tracking-wide">Sinema dünyasına giriş yapın</p>
          </div>

          {/* Hata Mesajı */}
          {errorMsg && (
            <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center gap-3 animate-shake">
              <FiAlertCircle className="text-red-500 text-xl flex-shrink-0" />
              <p className="text-red-400 text-sm font-medium">{errorMsg}</p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="group/input">
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 ml-1 transition-colors group-focus-within/input:text-red-500">E-posta</label>
              <div className="relative">
                <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within/input:text-white transition-colors text-xl" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-black/30 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-gray-600 outline-none focus:border-red-500/50 focus:bg-black/50 focus:ring-1 focus:ring-red-500/20 transition-all font-medium"
                  placeholder="ornek@mail.com"
                />
              </div>
            </div>

            <div className="group/input">
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 ml-1 transition-colors group-focus-within/input:text-red-500">Şifre</label>
              <div className="relative">
                <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within/input:text-white transition-colors text-xl" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-black/30 border border-white/10 rounded-2xl py-4 pl-12 pr-12 text-white placeholder-gray-600 outline-none focus:border-red-500/50 focus:bg-black/50 focus:ring-1 focus:ring-red-500/20 transition-all font-medium"
                  placeholder="••••••••"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition p-1.5">
                  {showPassword ? <FiEyeOff size={20} /> : <FiEye size={20} />}
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <a href="#" className="text-xs font-bold text-gray-500 hover:text-red-400 transition-colors">Şifremi unuttum?</a>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-red-900/40 transform hover:-translate-y-1 active:scale-[0.98] transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-3 group/btn"
            >
              {isLoading ? "Bağlanılıyor..." : <>Giriş Yap <FiArrowRight className="text-xl group-hover/btn:translate-x-1 transition-transform" /></>}
            </button>
          </form>

          {/* Sosyal Login */}
          <div className="my-6">
            <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-white/10"></div>
                <span className="flex-shrink-0 mx-4 text-gray-500 text-xs uppercase tracking-widest font-bold">veya</span>
                <div className="flex-grow border-t border-white/10"></div>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-2">
                <button className="flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white py-3 rounded-xl transition duration-300 font-medium">
                    <FcGoogle size={22} /> <span className="text-sm">Google</span>
                </button>
                <button className="flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white py-3 rounded-xl transition duration-300 font-medium">
                    <FaApple size={22} /> <span className="text-sm">Apple</span>
                </button>
            </div>
          </div>

          {/* Kayıt Ol Linki */}
          <div className="pt-2 text-center">
            <p className="text-gray-400 text-sm font-medium">
              Hesabın yok mu? <Link to="/register" className="text-white font-bold hover:text-red-500 transition-colors ml-1 border-b border-transparent hover:border-red-500">Kayıt Ol</Link>
            </p>
          </div>

        </div>
    </AuthLayout>
  );
}