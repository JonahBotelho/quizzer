/** Desktop navigation and compact menu, with shortcuts to recently practised banks. */
import { useState, type ReactNode } from 'react';
import { History, Library, Menu, Moon, Sun, WandSparkles, X } from 'lucide-react';

import type { Bank } from '../core/types';
import { useTheme } from '../hooks/useTheme';
import { number, t } from '../i18n';
import { BankIcon } from './BankIcon';

interface Props {
  quizActive: boolean;
  historySelected: boolean;
  historyCount: number;
  recent: Bank[];
  onPractice(): void;
  onHistory(): void;
  onGenerate(): void;
  onBank(bank: Bank): void;
  children: ReactNode;
}

export function Brand() {
  return (
    <>
      <svg width="32" height="34" viewBox="0 0 34 34" aria-hidden="true">
        <path d="M3 16v4m7-12v18m7-23v28m7-23v18m7-12v4"
          stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <span>{t('brand')}</span>
    </>
  );
}

function Navigation(props: Props) {
  const { theme, toggle } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const dark = theme === 'dark';
  const history = props.historySelected;

  function visit(action: () => void) {
    setExpanded(false);
    action();
  }

  return (
    <header className="site-header" onKeyDown={event => {
      if (event.key === 'Escape') setExpanded(false);
    }} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
    }}>
      <button className="brand" onClick={() => visit(props.onPractice)}><Brand /></button>
      <button className="theme-toggle" aria-label={t(dark ? 'themeLight' : 'themeDark')} onClick={toggle}>
        {dark ? <Sun size={20} /> : <Moon size={20} />}
        <span>{t(dark ? 'lightTheme' : 'darkTheme')}</span>
      </button>
      <button className="icon-button menu-toggle" aria-label={t('menu')} aria-expanded={expanded}
        aria-controls="site-menu" onClick={() => setExpanded(!expanded)}>
        {expanded ? <X /> : <Menu />}
      </button>
      <nav id="site-menu" data-expanded={expanded} className="main-nav" aria-label={t('mainNavigation')}>
        <button aria-current={!history ? 'page' : undefined} onClick={() => visit(props.onPractice)}>
          <Library size={20} />{t('navPractice')}
        </button>
        <button onClick={() => visit(props.onGenerate)}>
          <WandSparkles size={20} />{t('navGenerate')}
        </button>
        <button aria-current={history ? 'page' : undefined} onClick={() => visit(props.onHistory)}>
          <History size={20} />{t('navHistory')}
          {props.historyCount > 0 && <span className="nav-count">{number(props.historyCount)}</span>}
        </button>
        {props.recent.length > 0 && (
          <section className="recent">
            <h2>{t('recentBanks')}</h2>
            {props.recent.map(bank => (
              <button key={bank.id} onClick={() => visit(() => props.onBank(bank))}>
                <BankIcon bank={bank} size={22} /><span>{bank.name}</span>
              </button>
            ))}
          </section>
        )}
      </nav>
    </header>
  );
}

export function AppShell(props: Props) {
  return (
    <div className={props.quizActive ? 'app-shell quiz-active' : 'app-shell'}>
      <Navigation {...props} />
      <main className="main-content">{props.children}</main>
    </div>
  );
}
