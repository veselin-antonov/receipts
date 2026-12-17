import 'i18next';

import type { defaultNS, resources } from './resources';

// Types every `t()` key against the Bulgarian catalog: a key that does not
// exist fails the typecheck.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: typeof defaultNS;
    resources: (typeof resources)['bg'];
  }
}
