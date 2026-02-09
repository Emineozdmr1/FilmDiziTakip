import React from "react"; 
import { FiAward, FiStar, FiVideo, FiPenTool, FiZap } from "react-icons/fi";
import { useTranslation } from "react-i18next";

// Tip Tanımlaması 
interface BadgeConfigType {
  label: string;
  icon: React.ReactNode; 
  color: string;
}

export default function BadgeList({ badges }: { badges: string[] }) {
  const { t } = useTranslation();

  const BADGE_CONFIG: Record<string, BadgeConfigType> = {
    newbie: {
      label: t('badges.newbie') || "Yeni Üye",
      icon: <FiZap />,
      color: "bg-blue-100 text-blue-600 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-500/30",
    },
    watcher: {
      label: t('badges.watcher') || "İzleyici",
      icon: <FiVideo />,
      color: "bg-green-100 text-green-600 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-500/30",
    },
    cinephile: {
      label: t('badges.cinephile') || "Sinefil",
      icon: <FiAward />,
      color: "bg-purple-100 text-purple-600 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400 dark:border-purple-500/30",
    },
    critic: {
      label: t('badges.critic') || "Eleştirmen",
      icon: <FiPenTool />,
      color: "bg-yellow-100 text-yellow-600 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-500/30",
    },
    famous: {
      label: t('badges.famous') || "Fenomen",
      icon: <FiStar />,
      color: "bg-rose-100 text-rose-600 border-rose-200 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-500/30",
    },
  };

  if (!badges || badges.length === 0) return null;

  return (
    <div className="flex flex-wrap justify-center gap-2 mt-3 animate-fade-in">
      {badges.map((badgeKey) => {
        const config = BADGE_CONFIG[badgeKey];
        if (!config) return null;

        return (
          <div 
            key={badgeKey} 
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold border uppercase tracking-wider shadow-sm transition-transform hover:scale-105 cursor-help ${config.color}`}
            title={config.label}
          >
            {config.icon}
            <span>{config.label}</span>
          </div>
        );
      })}
    </div>
  );
}