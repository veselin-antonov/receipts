import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { defaultNS, resources } from './resources';

// Bulgarian is the only language for now. Resources are bundled, so init
// finishes synchronously and nothing suspends.
void i18n.use(initReactI18next).init({
  lng: 'bg',
  fallbackLng: 'bg',
  resources,
  defaultNS,
  ns: Object.keys(resources.bg),
  initAsync: false,
  // React already escapes what it renders.
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});

export default i18n;
