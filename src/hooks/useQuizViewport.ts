/** Track the visible height while a mobile keyboard is covering part of the quiz. */
import { useEffect } from 'react';

export function useQuizViewport() {
  useEffect(() => {
    const viewport = window.visualViewport;

    if (!viewport) return;

    const root = document.documentElement;
    const property = '--quiz-viewport-height';
    const syncHeight = () => {
      // Leave the browser in charge of pinch zoom.
      if (viewport.scale !== 1) root.style.removeProperty(property);
      else root.style.setProperty(property, `${Math.floor(viewport.height)}px`);
    };

    syncHeight();
    viewport.addEventListener('resize', syncHeight);

    return () => {
      viewport.removeEventListener('resize', syncHeight);
      root.style.removeProperty(property);
    };
  }, []);
}
