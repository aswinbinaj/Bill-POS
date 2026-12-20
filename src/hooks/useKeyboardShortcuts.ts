import { useEffect } from 'react';

interface ShortcutHandlers {
  onF2?: () => void;
  onF3?: () => void;
  onF4?: () => void;
  onF8?: () => void;
  onEscape?: () => void;
}

export function useKeyboardShortcuts(handlers: ShortcutHandlers) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2' && handlers.onF2) {
        e.preventDefault();
        handlers.onF2();
      } else if (e.key === 'F3' && handlers.onF3) {
        e.preventDefault();
        handlers.onF3();
      } else if (e.key === 'F4' && handlers.onF4) {
        e.preventDefault();
        handlers.onF4();
      } else if (e.key === 'F8' && handlers.onF8) {
        e.preventDefault();
        handlers.onF8();
      } else if (e.key === 'Escape' && handlers.onEscape) {
        handlers.onEscape();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlers]);
}
