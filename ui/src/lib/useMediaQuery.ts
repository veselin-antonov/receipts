import { useSyncExternalStore } from 'react';

// The browser's MediaQueryList for the query, or undefined where it has no
// matchMedia (jsdom in tests).
const mediaQueryList = (query: string) =>
  typeof window.matchMedia === 'function'
    ? window.matchMedia(query)
    : undefined;

// Whether the CSS media query matches, kept up to date as the window
// resizes. Where the browser has no matchMedia, it never matches.
export const useMediaQuery = (query: string) =>
  useSyncExternalStore(
    (onChange) => {
      const list = mediaQueryList(query);
      list?.addEventListener('change', onChange);
      return () => list?.removeEventListener('change', onChange);
    },
    () => mediaQueryList(query)?.matches ?? false
  );

// Narrower than Tailwind's `md` breakpoint (48rem): a phone, held upright.
export const PHONE_QUERY = '(width < 48rem)';
