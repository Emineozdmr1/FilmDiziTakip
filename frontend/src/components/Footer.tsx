import { FiGithub, FiTwitter, FiInstagram, FiHeart } from "react-icons/fi"; 
import { useTranslation } from "react-i18next"; 
import { useTheme } from "../context/ThemeContext"; 

export default function Footer() {
  const { themeClasses, isDark } = useTheme(); 
  const { t } = useTranslation(); 

  const myGithubUrl = "https://github.com/Emineozdmr1";

  return (
    <footer className={`mt-auto border-t py-10 text-sm transition-colors duration-300
      ${isDark ? 'bg-black border-gray-900 text-gray-400' : 'bg-gray-50 border-gray-200 text-gray-600'}`}
    >
      <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-8">

        {/* 1. SOL: Marka ve Copyright */}
        <div className="text-center md:text-left space-y-2">
          {/* Logo / Marka İsmi */}
          <h2 className={`text-xl font-bold ${themeClasses.text} tracking-wide`}>FilmDiziTakip</h2>
          
          {/* Telif Hakkı */}
          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
            © {new Date().getFullYear()} FilmDiziTakip. {t('footer.rights')}
          </p>

          {/* Geliştirici İmzası  */}
          <div className="flex items-center justify-center md:justify-start gap-1 text-[10px] opacity-50 hover:opacity-100 transition-opacity">
             <span>Developed with</span>
             <FiHeart className="text-red-500 animate-pulse" size={10} />
             <span>by <a href={myGithubUrl} target="_blank" rel="noreferrer" className="hover:text-blue-500 transition-colors font-bold">Emine</a></span>
          </div>
        </div>

        {/* 2. ORTA: Sosyal Medya */}
        <div className={`flex gap-6 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
          <a href={myGithubUrl} target="_blank" rel="noreferrer" className={`transition transform hover:scale-110 ${isDark ? 'hover:text-white' : 'hover:text-black'}`}>
            <FiGithub size={20} />
          </a>
          <a href="#" className="hover:text-blue-400 transition transform hover:scale-110">
            <FiTwitter size={20} />
          </a>
          <a href="#" className="hover:text-pink-500 transition transform hover:scale-110">
            <FiInstagram size={20} />
          </a>
        </div>

        {/* 3. SAĞ: TMDB Yasal Bilgilendirme */}
        <div className="flex flex-col items-center md:items-end gap-2 opacity-60 hover:opacity-100 transition duration-300">
            <img 
                src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" 
                alt="TMDB Logo" 
                className="h-3"
            />
            <p className="text-[9px] max-w-[200px] text-center md:text-right leading-tight font-medium">
                {t('footer.tmdb')}
            </p>
        </div>

      </div>
    </footer>
  );
}