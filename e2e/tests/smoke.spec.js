import { expect, test } from '@playwright/test';
import { horizontalOverflow } from './support/layout.js';

// One user's first session, through the real ui, nginx, api, MongoDB and
// MailHog. OpenAI is a stub (e2e/openai-stub) that answers every scan with the
// same two-item receipt.
//
// Each step is a contract between the ui and the api that has broken before
// without any unit test noticing: registration and verification posted to
// routes the api no longer served; Jackson 3 would have rejected the manual
// form's payload; Mongo credentials were silently dropped by Boot 4.

const MAILHOG = `http://localhost:${process.env.E2E_MAILHOG_PORT ?? 7835}`;
const email = `e2e-${Date.now()}@example.test`;
const password = 'E2e-Smoke-2026!';

test.describe.configure({ mode: 'serial' });

let page;

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage();
});

test.afterAll(async () => {
  await page.close();
});

/** The link from the verification mail, as a path on the ui. */
async function verificationPath() {
  for (let attempt = 0; attempt < 40; attempt++) {
    const search = await fetch(
      `${MAILHOG}/api/v2/search?kind=to&query=${encodeURIComponent(email)}`
    ).then((r) => r.json());
    const body = search.items?.[0]?.Content?.Body
      // quoted-printable soft line breaks and escaped '='
      ?.replace(/=\r?\n/g, '')
      .replace(/=3D/g, '=');
    const link = body?.match(/https?:\/\/\S+\/verify\?\S+/)?.[0];
    if (link) {
      const url = new URL(link);
      return url.pathname + url.search;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`no verification mail for ${email}`);
}

test('registers a new account', async () => {
  await page.goto('/register');
  await page.getByLabel('Имейл').fill(email);
  await page.getByLabel('Парола', { exact: true }).fill(password);
  await page.getByLabel('Потвърдете паролата').fill(password);
  await page.getByRole('button', { name: 'Регистриране' }).click();

  await expect(page.getByText('Регистрацията е успешна!')).toBeVisible();
});

test('verifies it from the mail', async () => {
  await page.goto(await verificationPath());

  await expect(page.getByText('Потвърждението е успешно!')).toBeVisible();
});

test('logs in and lands on search', async () => {
  await page.goto('/login');
  await page.getByLabel('Имейл').fill(email);
  await page.getByLabel('Парола', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Влизане' }).click();

  await expect(page).toHaveURL(/\/search$/);
  await expect(page.getByRole('searchbox', { name: 'Търсене на продукт' })).toBeFocused();
});

test('opens an empty purchase list', async () => {
  await page.getByRole('link', { name: 'Покупки' }).click();

  await expect(page).toHaveURL(/\/purchases$/);
  await expect(page.getByText('Няма намерени покупки.')).toBeVisible();
});

test('scans a receipt, reviews it and saves both rows', async () => {
  await page.getByRole('navigation').getByRole('link', { name: 'Добави' }).click();
  await expect(page).toHaveURL(/\/add$/);

  await page.locator('#receipt-file').setInputFiles('fixtures/receipt.pdf');
  await page.getByRole('button', { name: 'Сканирай' }).click();

  const review = page.locator('section', {
    has: page.getByText('Преглед на разпознатите покупки'),
  });
  await expect(review.locator('input[value="E2E Прясно мляко"]')).toBeVisible();
  await expect(review.locator('input[value="E2E Банани"]')).toBeVisible();

  await page.getByRole('button', { name: 'Запази покупките' }).click();

  // Saved purchases are shown in the list, newest first.
  await expect(page).toHaveURL(/\/purchases$/);
  await expect(page.getByRole('cell', { name: 'E2E Прясно мляко' })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'E2E Банани' })).toBeVisible();
});

test('adds a purchase by hand', async () => {
  await page.getByRole('navigation').getByRole('link', { name: 'Добави' }).click();
  await page.getByRole('button', { name: 'Нова Покупка' }).click();
  const dialog = page.getByRole('dialog', { name: 'Нова покупка' });

  await dialog.locator('input[name="product"]').fill('E2E Хляб');
  await dialog.locator('input[name="price"]').fill('1.89');

  await dialog.getByRole('combobox').filter({ hasText: 'Изберете магазин' }).click();
  await page.getByRole('button', { name: 'Добави' }).click();
  // The new-store input takes focus on a 100 ms timer. Opening the date picker
  // before that fires lets the late focus close it, so wait for the focus.
  const newStore = dialog.locator('input[name="store"]');
  await expect(newStore).toBeFocused();
  await newStore.fill('E2E Магазин');

  await dialog.getByRole('button', { name: 'Изберете дата' }).click();
  await page.locator('[data-today] button').click();

  await dialog.getByRole('button', { name: 'Запази' }).click();

  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/purchases$/);
  await expect(page.getByRole('cell', { name: 'E2E Хляб' })).toBeVisible();
});

test('everything saved is still there after a reload', async () => {
  await page.reload();

  for (const product of ['E2E Прясно мляко', 'E2E Банани', 'E2E Хляб']) {
    await expect(page.getByRole('cell', { name: product })).toBeVisible();
  }
});

test('finds a saved product by search, with its last price, store and date', async () => {
  await page.goto('/search');
  // Lower case, as typed on a phone.
  await page.getByRole('searchbox', { name: 'Търсене на продукт' }).fill('e2e прясно мляко');

  const result = page
    .getByRole('list', { name: 'Резултати' })
    .getByRole('link', { name: /E2E Прясно мляко/ });
  await expect(result).toContainText('2,49');
  await expect(result).toContainText('E2E Маркет');
  await expect(result).toContainText('23.09.2026');

  await result.click();
  await expect(page).toHaveURL(/\/products\/[0-9a-f]+$/);
  await expect(page.getByRole('heading', { name: 'E2E Прясно мляко' })).toBeVisible();
  // The verdict first, then the graph and the purchase, all from the api.
  const verdict = page.getByRole('region', { name: 'Оценка на цената' });
  await expect(verdict).toContainText('Обичайна цена');
  await expect(verdict).toContainText('E2E Маркет');
  await expect(
    page.getByRole('group', { name: 'Графика на цената за единица във времето' })
  ).toBeVisible();
  await expect(page.getByRole('list', { name: 'Покупки' })).toContainText('23.09.2026');

  // Back to the same search, from the URL's ?q=.
  await page.getByRole('link', { name: 'Към търсенето' }).click();
  await expect(page.getByRole('searchbox', { name: 'Търсене на продукт' })).toHaveValue(
    'e2e прясно мляко'
  );
  await expect(result).toBeVisible();
});

test.describe('on a 360px phone', () => {
  test.beforeAll(async () => {
    await page.setViewportSize({ width: 360, height: 740 });
  });

  test('the navigation is a tab bar along the bottom that switches pages', async () => {
    await page.goto('/search');
    const nav = page.getByRole('navigation', { name: 'Основна навигация' });
    const box = await nav.boundingBox();
    expect(box.y + box.height).toBe(740);

    await nav.getByRole('link', { name: 'Покупки' }).click();
    await expect(page).toHaveURL(/\/purchases$/);
    await nav.getByRole('link', { name: 'Добави' }).click();
    await expect(page).toHaveURL(/\/add$/);
    await nav.getByRole('link', { name: 'Търсене' }).click();
    await expect(page).toHaveURL(/\/search$/);
  });

  test('purchases are a list, not a table', async () => {
    await page.goto('/purchases');

    const list = page.getByRole('list', { name: 'Покупки' });
    await expect(list.getByRole('listitem').filter({ hasText: 'E2E Хляб' })).toBeVisible();
    await expect(page.getByRole('table')).toHaveCount(0);
  });

  for (const path of ['/search', '/add', '/purchases']) {
    test(`${path} fits the width with no horizontal scroll`, async () => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

      expect(await horizontalOverflow(page)).toBe(0);
    });
  }

  test('a product page fits the width', async () => {
    await page.goto('/search?q=e2e');
    await page
      .getByRole('list', { name: 'Резултати' })
      .getByRole('link', { name: /E2E Прясно мляко/ })
      .click();
    await expect(page).toHaveURL(/\/products\//);
    await expect(page.getByRole('region', { name: 'Оценка на цената' })).toBeVisible();

    expect(await horizontalOverflow(page)).toBe(0);
  });

  test('the manual entry dialog fits the width', async () => {
    await page.goto('/add');
    await page.getByRole('button', { name: 'Нова Покупка' }).click();
    const dialog = page.getByRole('dialog', { name: 'Нова покупка' });
    await expect(dialog).toBeVisible();

    const box = await dialog.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(360);
    expect(await horizontalOverflow(page)).toBe(0);
  });
});
