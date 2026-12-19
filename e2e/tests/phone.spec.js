import { expect, test } from '@playwright/test';
import { horizontalOverflow } from './support/layout.js';

// The signed-out pages on a small phone, and what makes the app installable
// to a home screen. The signed-in pages are checked at the same width at the
// end of smoke.spec.js, which already has an account: registration is rate
// limited per address.

test.use({ viewport: { width: 360, height: 740 } });

const SIGNED_OUT_PAGES = [
  ['/login', 'Влизане'],
  ['/register', 'Регистрация'],
  ['/resend-verification', 'Изпращане на нов линк'],
  ['/not-verified', 'Профилът не е потвърден'],
  ['/verify?token=expired', 'Потвърждението е неуспешно!'],
];

for (const [path, title] of SIGNED_OUT_PAGES) {
  test(`${path} fits a 360px screen with no horizontal scroll`, async ({ page }) => {
    // /verify sends its link to the api when it opens. The api allows a few
    // verification attempts an hour per address, and the other specs' accounts
    // need them, so here the browser answers that request itself: the link
    // is expired.
    await page.route('**/api/users/verify**', (route) => route.fulfill({ status: 400 }));
    await page.goto(path);
    await expect(page.getByText(title, { exact: true }).first()).toBeVisible();

    expect(await horizontalOverflow(page)).toBe(0);
  });
}

test('the web app manifest is linked and its icons are served', async ({ page, request }) => {
  await page.goto('/login');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');

  const response = await request.get(href);
  expect(response.ok()).toBe(true);
  expect(response.headers()['content-type']).toContain('application/manifest+json');
  const manifest = await response.json();
  expect(manifest).toMatchObject({ name: 'Receipts', display: 'standalone', start_url: '/' });

  const sizes = manifest.icons.map((icon) => icon.sizes);
  expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']));
  for (const icon of manifest.icons) {
    const image = await request.get(icon.src);
    expect(image.ok(), icon.src).toBe(true);
    expect(image.headers()['content-type']).toBe(icon.type);
  }
});
