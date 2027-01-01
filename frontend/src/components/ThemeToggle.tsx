import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export const ThemeToggle: React.FC = () => {
  const [dark, setDark] = useState<boolean>(() => {
    return typeof window !== 'undefined' && localStorage.getItem('gig_connect_theme') === 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add('dark-theme');
      localStorage.setItem('gig_connect_theme', 'dark');
    } else {
      root.classList.remove('dark-theme');
      localStorage.setItem('gig_connect_theme', 'light');
    }
  }, [dark]);

  return (
    <button
      type="button"
      onClick={() => setDark((d) => !d)}
      title={dark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label={dark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-300 bg-white/80 text-[#1C1917] transition-colors hover:border-[#14532D] hover:text-[#14532D]"
    >
      {dark ? <Sun className="h-4 w-4 text-amber-500" /> : <Moon className="h-4 w-4" />}
    </button>
  );
};
