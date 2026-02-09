import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { ThemeProvider } from './context/ThemeContext' // 👈 1. Bunu ekledik
import "./i18n";

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* 👇 2. Uygulamayı bununla sarmaladık */}
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StrictMode>,
)