import { useSyncExternalStore } from 'react';

// Whether the CSS media query matches, kept up to date as the window
// resizes. Where the browser has no matchMedia (jsdom in tests), it never
// matches.
export const useMediaQuery = (query: string) =>
  useSyncExternalStore(
    (onChange) => {
      if (typeof window.matchMedia !== 'function') {
        return () => {};
      }
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () =>
      typeof window.matchMedia === 'function' &&
      window.matchMedia(query).matches
  );

// Narrower than Tailwind's `md` breakpoint (48rem): a phone, held upright.
export const PHONE_QUERY = '(width < 48rem)';
