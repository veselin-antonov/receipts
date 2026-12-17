import { delay, http, HttpResponse } from 'msw';

// Handlers for the api calls many tests share.

// GET /auth/status: signed in for an hour, or (null) no session cookie.
export const authStatus = (expirationPeriod: number | null = 3600000) =>
  http.get('/api/auth/status', () =>
    expirationPeriod === null
      ? new HttpResponse(null, { status: 401 })
      : HttpResponse.text(String(expirationPeriod))
  );

// POST /auth/token answering with a response after a real delay, as a
// network would, so React renders whatever the page shows while it waits.
export const authToken = (
  respond: () => Response,
  onRequest?: (request: Request) => void
) =>
  http.post('/api/auth/token', async ({ request }) => {
    onRequest?.(request);
    await delay(50);
    return respond();
  });
