import { createContext, useContext, useState, useEffect, type ReactNode } from "react";

const accentThemes: any = {
  red: {
    name: "red",
    bg: "bg-red-600",
    bgHover: "hover:bg-red-700",
    text: "text-red-600",
    textHover: "hover:text-red-500",
    border: "border-red-600",
    from: "from-red-600",
    to: "to-red-900",
    shadow: "shadow-red-900/50",
    ring: "focus:ring-red-500"
  },
  purple: {
    name: "purple",
    bg: "bg-purple-600",
    bgHover: "hover:bg-purple-700",
    text: "text-purple-600",
    textHover: "hover:text-purple-500",
    border: "border-purple-600",
    from: "from-purple-600",
    to: "to-purple-900",
    shadow: "shadow-purple-900/50",
    ring: "focus:ring-purple-500"
  },
  blue: {
    name: "blue",
    bg: "bg-blue-600",
    bgHover: "hover:bg-blue-700",
    text: "text-blue-600",
    textHover: "hover:text-blue-500",
    border: "border-blue-600",
    from: "from-blue-600",
    to: "to-blue-900",
    shadow: "shadow-blue-900/50",
    ring: "focus:ring-blue-500"
  },
  yellow: {
    name: "yellow",
    bg: "bg-yellow-500",
    bgHover: "hover:bg-yellow-600",
    text: "text-yellow-500",
    textHover: "hover:text-yellow-600",
    border: "border-yellow-500",
    from: "from-yellow-500",
    to: "to-yellow-700",
    shadow: "shadow-yellow-900/50",
    ring: "focus:ring-yellow-500"
  }
};

interface ThemeContextType {
  color: string;
  setColor: (color: string) => void;
  isDark: boolean;
  toggleDarkMode: () => void;
  setThemeMode: (mode: boolean) => void;
  themeClasses: any;
  baseClasses: any;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [color, setColor] = useState("red");
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    const savedSettings = localStorage.getItem("appSettings");
    if (savedSettings) {
      const parsed = JSON.parse(savedSettings);
      if (parsed.accentColor) setColor(parsed.accentColor);
      if (parsed.darkMode !== undefined) setIsDark(parsed.darkMode);
    }
  }, []);

  const saveSettings = (newColor: string, newMode: boolean) => {
    const savedSettings = JSON.parse(localStorage.getItem("appSettings") || "{}");
    const newSettings = { 
      ...savedSettings, 
      accentColor: newColor, 
      darkMode: newMode 
    };
    localStorage.setItem("appSettings", JSON.stringify(newSettings));
  };

  const updateColor = (newColor: string) => {
    setColor(newColor);
    saveSettings(newColor, isDark);
  };

  const toggleDarkMode = () => {
    const newMode = !isDark;
    setIsDark(newMode);
    saveSettings(color, newMode);
  };

  const setThemeMode = (mode: boolean) => {
    setIsDark(mode);
    saveSettings(color, mode);
  };

  // PROFESYONEL RENK PALETİ
  const baseClasses = isDark 
    ? {
        bg: "bg-black",
        bgPaper: "bg-gray-900",
        text: "text-white",
        textMuted: "text-gray-400",
        border: "border-white/10",
        sidebarBg: "bg-black"
      }
    : {
        bg: "bg-slate-50", 
        bgPaper: "bg-white", 
        text: "text-slate-900",
        textMuted: "text-slate-500",
        border: "border-slate-200",
        sidebarBg: "bg-white"
      };

  return (
    <ThemeContext.Provider value={{ 
      color, 
      setColor: updateColor, 
      isDark, 
      toggleDarkMode, 
      setThemeMode, 
      themeClasses: accentThemes[color], 
      baseClasses 
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within a ThemeProvider");
  return context;
}