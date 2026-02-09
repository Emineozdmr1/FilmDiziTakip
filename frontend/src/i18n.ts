import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

// Sözlüklerimizi içeri aktaralım
import tr from "./locales/tr.json";
import en from "./locales/en.json";

i18n
  .use(LanguageDetector) 
  .use(initReactI18next) 
  .init({
    resources: {
      tr: { translation: tr },
      en: { translation: en },
    },
    
    fallbackLng: "tr", // Eğer tarayıcı dili desteklenmiyorsa (örn: Almanca) Türkçe aç
    supportedLngs: ["tr", "en"], // Desteklediğimiz diller
    
    //  Dedektör Ayarları 
    detection: {
      // Sırayla şuralara bak: 
      // 1. LocalStorage (Daha önce seçmiş mi?)
      // 2. Navigator (Tarayıcı dili ne?)
      order: ['localStorage', 'navigator'],
      
      // Dil değişince nereye kaydetsin?
      caches: ['localStorage'], 
    },

    interpolation: {
      escapeValue: false, 
    },
  });

export default i18n;