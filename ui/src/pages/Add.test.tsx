import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import { routes } from '@/lib/routes';
import { Add } from '@/pages/Add';

// Each way of adding stands in as a button that reports a save, so the test
// can see what the page does once purchases are saved.
vi.mock('@/components/receipts/ReceiptScanPanel', () => ({
  default: ({ onPurchasesCreated }: { onPurchasesCreated: () => void }) => (
    <button onClick={onPurchasesCreated}>Scan saved</button>
  ),
}));

vi.mock('@/components/forms/new-purchase-dialog', () => ({
  default: ({ onPurchaseCreated }: { onPurchaseCreated: () => void }) => (
    <button onClick={onPurchaseCreated}>Manual saved</button>
  ),
}));

const renderAdd = () =>
  render(
    <MemoryRouter initialEntries={[routes.add]}>
      <Routes>
        <Route path={routes.add} element={<Add />} />
        <Route path={routes.purchases} element={<h1>Purchases page</h1>} />
      </Routes>
    </MemoryRouter>
  );

describe('Add', () => {
  it('offers scanning a receipt first, then adding by hand', () => {
    renderAdd();

    expect(
      screen.getByRole('heading', { name: 'Добавяне' })
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Scan saved',
      'Manual saved',
    ]);
  });

  it('opens the purchases list once a scanned receipt is saved', async () => {
    const user = userEvent.setup();
    renderAdd();

    await user.click(screen.getByRole('button', { name: 'Scan saved' }));

    expect(
      screen.getByRole('heading', { name: 'Purchases page' })
    ).toBeInTheDocument();
  });

  it('opens the purchases list once a purchase added by hand is saved', async () => {
    const user = userEvent.setup();
    renderAdd();

    await user.click(screen.getByRole('button', { name: 'Manual saved' }));

    expect(
      screen.getByRole('heading', { name: 'Purchases page' })
    ).toBeInTheDocument();
  });
});
