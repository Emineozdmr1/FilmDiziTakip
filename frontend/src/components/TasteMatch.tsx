import { useEffect, useState } from "react";
import { backendApi } from "../services/api";
import { useTheme } from "../context/ThemeContext";

export default function TasteMatch({ targetUserId }: { targetUserId: number }) {
  const { isDark } = useTheme();
  const [score, setScore] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [commonCount, setCommonCount] = useState(0);

  useEffect(() => {
    const fetchMatch = async () => {
      try {
        const res = await backendApi.get(`/users/${targetUserId}/match`);
        
        // Animasyon hissi vermek için azıcık bekletelim
        setTimeout(() => {
            setScore(res.data.score);
            setCommonCount(res.data.commonCount);
            setLoading(false);
        }, 500);

      } catch (err) {
        console.error(err);
        setLoading(false);
      }
    };
    
    if (targetUserId) fetchMatch();
  }, [targetUserId]);

  if (loading) return null; 
  if (score === null) return null;

  // Skor'a göre renk ve mesaj belirle
  let color = "text-gray-400";
  let strokeColor = "#9CA3AF";
  let message = "Henüz ortak nokta yok";
  
  if (score >= 80) { 
      color = "text-red-500 drop-shadow-[0_0_10px_rgba(239,68,68,0.8)]"; 
      strokeColor = "#EF4444"; 
      message = "Ruh Eşisin! ❤️"; 
  }
  else if (score >= 50) { 
      color = "text-pink-500 drop-shadow-[0_0_8px_rgba(236,72,153,0.6)]"; 
      strokeColor = "#EC4899"; 
      message = "Zevkleriniz Uyumlu 🔥"; 
  }
  else if (score >= 20) { 
      color = "text-purple-500"; 
      strokeColor = "#A855F7"; 
      message = "Ortak Yönler Var 👍"; 
  }

  // SVG Çember Ayarları
  const radius = 36;
  const circumference = 2 * Math.PI * radius; // Çevre uzunluğu
  const offset = circumference - (score / 100) * circumference; // Doluluk oranı

  return (
    <div className={`flex flex-col items-center justify-center p-5 rounded-2xl border transition-all duration-500 animate-fade-in
      ${isDark 
        ? 'bg-white/5 border-white/10 shadow-lg' 
        : 'bg-white border-slate-200 shadow-xl'}`}>
      
      <div className="relative w-24 h-24 flex items-center justify-center">
        {/* SVG Çember */}
        <svg className="absolute w-full h-full transform -rotate-90 drop-shadow-xl">
          {/* Arka plan halkası */}
          <circle 
            cx="48" cy="48" r={radius} 
            stroke="currentColor" 
            strokeWidth="6" 
            fill="transparent" 
            className={`${isDark ? 'text-gray-800' : 'text-slate-100'}`} 
          />
          {/* Dolgu halkası (Animasyonlu) */}
          <circle 
            cx="48" cy="48" r={radius} 
            stroke={strokeColor} 
            strokeWidth="6" 
            fill="transparent" 
            strokeDasharray={circumference} 
            strokeDashoffset={offset} 
            strokeLinecap="round"
            className="transition-all duration-[1500ms] ease-out" 
          />
        </svg>
        
        {/* Ortadaki Yüzde */}
        <div className="flex flex-col items-center">
            <span className={`text-2xl font-black ${color}`}>%{score}</span>
        </div>
      </div>

      <div className="mt-3 text-center">
        <p className={`text-xs font-bold uppercase tracking-wider ${color}`}>
            {message}
        </p>
        {commonCount > 0 && (
            <p className={`text-[10px] mt-1 ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                {commonCount} ortak yapım
            </p>
        )}
      </div>
    </div>
  );
}