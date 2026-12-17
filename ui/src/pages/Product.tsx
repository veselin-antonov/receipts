import { ArrowLeft } from 'lucide-react';
import { Link, useLocation } from 'react-router';

// Placeholder for a product's page (price history and verdict) until it is
// built. Search passes the product's name in the link state, so the page can
// say which product it is without a request.
export const Product = () => {
  const state: unknown = useLocation().state;
  const name =
    typeof state === 'object' &&
    state !== null &&
    'name' in state &&
    typeof state.name === 'string'
      ? state.name
      : null;

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-xl flex-col gap-4 px-4 py-6">
      <Link
        to="/search"
        className="text-primary flex items-center gap-1 text-sm underline-offset-4 hover:underline"
      >
        <ArrowLeft className="size-4" /> Към търсенето
      </Link>
      <h1 className="text-2xl font-semibold">{name ?? 'Продукт'}</h1>
      <p className="text-muted-foreground">
        Историята на цените на продукта предстои.
      </p>
    </main>
  );
};
