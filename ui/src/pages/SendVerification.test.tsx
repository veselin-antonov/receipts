import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { StrictMode } from 'react';
import { describe, expect, it } from 'vitest';

import SendVerification from '@/pages/SendVerification';
import { renderWithClient } from '@/test/render';
import { server } from '@/test/server';

describe('SendVerification', () => {
  it('requests a new verification email through the inactive-user endpoint', async () => {
    const requests: Request[] = [];
    server.use(
      http.post('/api/users/resend-verification', ({ request }) => {
        requests.push(request);
        return HttpResponse.json('Verification email resent');
      })
    );

    renderWithClient(<SendVerification />);

    await screen.findByText(/линкът е изпратен/i);
    expect(requests).toHaveLength(1);
    expect(requests[0]?.credentials).toBe('same-origin');
  });

  it('sends one email per visit, also under StrictMode', async () => {
    let requests = 0;
    server.use(
      http.post('/api/users/resend-verification', () => {
        requests += 1;
        return HttpResponse.json('Verification email resent');
      })
    );

    renderWithClient(
      <StrictMode>
        <SendVerification />
      </StrictMode>
    );

    await screen.findByText(/линкът е изпратен/i);
    expect(requests).toBe(1);
  });

  it('says so when the link could not be sent', async () => {
    server.use(
      http.post(
        '/api/users/resend-verification',
        () => new HttpResponse(null, { status: 500 })
      )
    );

    renderWithClient(<SendVerification />);

    expect(
      await screen.findByText(/грешка при изпращането/i)
    ).toBeInTheDocument();
  });
});
