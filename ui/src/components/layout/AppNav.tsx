import { CirclePlus, type LucideIcon, ReceiptText, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';

import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';

interface NavItem {
  to: string;
  // Paths under which the item is the current one: a product is opened from
  // the search, so Search stays current on a product's page.
  sections: string[];
  // The item's text, under `nav` in the common catalog.
  labelKey: 'search' | 'add' | 'purchases';
  Icon: LucideIcon;
}

const ITEMS: NavItem[] = [
  {
    to: routes.search,
    sections: [routes.search, routes.products],
    labelKey: 'search',
    Icon: Search,
  },
  { to: routes.add, sections: [routes.add], labelKey: 'add', Icon: CirclePlus },
  {
    to: routes.purchases,
    sections: [routes.purchases],
    labelKey: 'purchases',
    Icon: ReceiptText,
  },
];

const isIn = (pathname: string, section: string) =>
  pathname === section || pathname.startsWith(`${section}/`);

// The signed-in app's navigation: a tab bar along the bottom of a phone, in
// thumb reach, and a bar along the top on a wider screen.
export const AppNav = () => {
  const { t } = useTranslation('common');
  const { pathname } = useLocation();

  return (
    <nav
      aria-label={t('nav.label')}
      className="bg-background fixed inset-x-0 bottom-0 z-40 border-t pb-(--nav-bottom-inset) md:sticky md:top-0 md:order-first md:border-t-0 md:border-b md:pb-0"
    >
      <ul className="mx-auto flex max-w-xl">
        {ITEMS.map(({ to, sections, labelKey, Icon }) => {
          const current = sections.some((section) => isIn(pathname, section));
          return (
            <li key={to} className="flex-1">
              <Link
                to={to}
                aria-current={current ? 'page' : undefined}
                className={cn(
                  'text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 flex h-14 flex-col items-center justify-center gap-0.5 text-xs outline-hidden focus-visible:ring-[3px] md:h-12 md:flex-row md:gap-2 md:text-sm',
                  current && 'text-primary hover:text-primary font-medium'
                )}
              >
                <Icon className="size-6 md:size-5" aria-hidden="true" />
                {t(`nav.${labelKey}`)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
