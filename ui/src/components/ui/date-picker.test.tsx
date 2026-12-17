import { cleanup, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';

import { DatePicker } from '@/components/ui/date-picker';
import { renderWithClient } from '@/test/render';

afterEach(cleanup);

// D20: the calendar stayed open after a day was picked and covered the
// form's Submit button until the user clicked somewhere else.
it('closes the calendar once a day is picked', async () => {
  const user = userEvent.setup();
  const onSelect = vi.fn();
  renderWithClient(
    <DatePicker
      placeholder="Изберете дата"
      onSelect={onSelect}
      format="yyyy-MM-dd"
    />
  );

  await user.click(screen.getByRole('button', { name: 'Изберете дата' }));
  const grid = screen.getByRole('grid');
  const day = grid.querySelector<HTMLElement>('[data-today] button');
  expect(day).not.toBeNull();
  await user.click(day!);

  expect(onSelect).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('grid')).not.toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: /^\d{4}-\d{2}-\d{2}$/ })
  ).toBeInTheDocument();
});
