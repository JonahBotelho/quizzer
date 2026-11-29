/** Compact workbench icon rail, mobile top bar, theme toggle, and privacy footer. */
import type { ReactNode } from 'react';
import { History, LockKeyhole, Moon, Play, Sun } from 'lucide-react';

import { useTheme } from '../hooks/useTheme';
import { number, t } from '../i18n';

interface Props {
  historySelected: boolean;
  historyCount: number;
  onPractice(): void;
  onHistory(): void;
  children: ReactNode;
}

function Navigation(props: Omit<Props, 'children'>) {
  const { theme, toggle } = useTheme();

  return (
    <header className="site-header">
      <div className="header-inner">
        <button className="brand" aria-label={t('brand')} onClick={props.onPractice}>
          <span className="brand-mark" aria-hidden="true">
            {t('brandMark')}
          </span>
          <span className="brand-wordmark" aria-hidden="true">
            {t('brand')}
          </span>
        </button>
        <nav className="main-nav" aria-label={t('mainNavigation')}>
          <button
            className={!props.historySelected ? 'active' : ''}
            aria-current={!props.historySelected ? 'page' : undefined}
            title={t('navPractice')}
            onClick={props.onPractice}
          >
            <Play size={20} aria-hidden="true" />
            <span className="nav-label">{t('navPractice')}</span>
          </button>
          <button
            className={props.historySelected ? 'active' : ''}
            aria-current={props.historySelected ? 'page' : undefined}
            title={t('navHistory')}
            onClick={props.onHistory}
          >
            <History size={20} aria-hidden="true" />
            <span className="nav-label">{t('navHistory')}</span>
            {props.historyCount > 0 && (
              <span className="nav-count">{number(props.historyCount)}</span>
            )}
          </button>
        </nav>
        <button
          className="theme-toggle"
          data-theme={theme}
          aria-label={t(theme === 'dark' ? 'themeLight' : 'themeDark')}
          onClick={toggle}
        >
          <span className="theme-toggle-track" aria-hidden="true">
            <Sun size={18} />
            <Moon size={18} />
          </span>
          <span className="theme-toggle-thumb" aria-hidden="true">
            {theme === 'light' ? <Sun size={19} /> : <Moon size={19} />}
          </span>
        </button>
      </div>
    </header>
  );
}

export function AppShell({ children, ...props }: Props) {
  return (
    <div className="app-shell">
      <Navigation {...props} />
      <main className="main-content">{children}</main>
      <footer className="site-footer">
        <LockKeyhole size={15} aria-hidden="true" />
        <p>{t('privacy')}</p>
      </footer>
    </div>
  );
}
