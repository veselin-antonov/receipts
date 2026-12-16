import { setupServer } from 'msw/node';

// The api, mocked at the network for every test (setupTests.ts). A test adds
// the handlers it needs with server.use(); they are reset after each test, and
// a request no handler answers fails the test.
export const server = setupServer();
