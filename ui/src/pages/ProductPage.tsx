import { ArrowLeft } from 'lucide-react';
import type { MouseEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';

import { routes } from '@/lib/routes';

// A product's page, reached from a search result. For now it shows only the
// product's name, which the search result passes in the link's state.
export const ProductPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state: unknown = location.state;
  const name =
    typeof state === 'object' &&
    state !== null &&
    'name' in state &&
    typeof state.name === 'string'
      ? state.name
      : null;

  // Opened from the search, go back to it, so the search text and results
  // come back as they were. Opened directly, the link opens a new search.
  const backToSearch = (event: MouseEvent) => {
    if (location.key !== 'default') {
      event.preventDefault();
      void navigate(-1);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-6">
      <Link
        to={routes.search}
        onClick={backToSearch}
        className="text-primary flex items-center gap-1 text-sm underline-offset-4 hover:underline"
      >
        <ArrowLeft className="size-4" /> Към търсенето
      </Link>
      <h1 className="text-2xl font-semibold">{name ?? 'Продукт'}</h1>
      <p className="text-muted-foreground">
        Историята на цените на продукта все още не е налична.
      </p>
    </main>
  );
};
