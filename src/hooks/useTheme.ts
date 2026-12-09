/** Start in dark mode and remember the user's theme choice. */
import { useLayoutEffect, useState } from 'react';

type Theme = 'light' | 'dark';

function readPreference(): Theme | null {
  try {
    const value = localStorage.getItem('quizzer-theme');

    return value === 'dark' || value === 'light' ? value : null;
  } catch {
    return null;
  }
}

export function useTheme() {
  const [theme, setPreference] = useState<Theme>(() => readPreference() ?? 'dark');

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function setTheme(next: Theme) {
    setPreference(next);

    try {
      localStorage.setItem('quizzer-theme', next);
    } catch {
      // Theme still works for this tab when browser storage is blocked.
    }
  }

  function toggle() {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }

  return { theme, setTheme, toggle };
}
