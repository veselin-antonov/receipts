import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import NewPurchaseDialog from '@/components/forms/new-purchase-dialog';
import { renderWithClient } from '@/test/render';
import { server } from '@/test/server';

describe('NewPurchaseDialog', () => {
  it('links each field label to its input', async () => {
    server.use(
      http.get('/api/products', () => HttpResponse.json([])),
      http.get('/api/stores', () => HttpResponse.json([]))
    );
    const user = userEvent.setup();

    renderWithClient(
      <NewPurchaseDialog
        buttonLabel="Нова покупка"
        title="Нова покупка"
        description="Добави покупка"
      />
    );
    await user.click(screen.getByRole('button', { name: 'Нова покупка' }));

    expect(await screen.findByLabelText('Продукт')).toBeInTheDocument();
    expect(screen.getByLabelText('Намаление')).toBeInTheDocument();
  });
});
