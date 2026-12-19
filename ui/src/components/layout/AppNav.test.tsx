import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import { AppLayout } from '@/components/layout/AppLayout';

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/search" element={<h1>Search page</h1>} />
          <Route path="/products/:id" element={<h1>Product page</h1>} />
          <Route path="/add" element={<h1>Add page</h1>} />
          <Route path="/purchases" element={<h1>Purchases page</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );

const nav = () => screen.getByRole('navigation', { name: 'Основна навигация' });
const currentLink = () =>
  within(nav())
    .getAllByRole('link')
    .filter((link) => link.getAttribute('aria-current') === 'page');

describe('AppNav', () => {
  it('switches between Search, Add and Purchases', async () => {
    const user = userEvent.setup();
    renderAt('/search');

    await user.click(within(nav()).getByRole('link', { name: 'Добави' }));
    expect(screen.getByRole('heading', { name: 'Add page' })).toBeVisible();

    await user.click(within(nav()).getByRole('link', { name: 'Покупки' }));
    expect(
      screen.getByRole('heading', { name: 'Purchases page' })
    ).toBeVisible();

    await user.click(within(nav()).getByRole('link', { name: 'Търсене' }));
    expect(screen.getByRole('heading', { name: 'Search page' })).toBeVisible();
  });

  it('marks the page you are on as current', () => {
    renderAt('/add');

    expect(currentLink()).toEqual([
      within(nav()).getByRole('link', { name: 'Добави' }),
    ]);
  });

  it('keeps Search current on a product opened from it', () => {
    renderAt('/products/p1');

    expect(currentLink()).toEqual([
      within(nav()).getByRole('link', { name: 'Търсене' }),
    ]);
  });
});
