// The app's paths, in one place: links, redirects and the route table all
// read them from here.
export const routes = {
  search: '/search',
  add: '/add',
  purchases: '/purchases',
  product: (id: string) => `/products/${id}`,
  login: '/login',
  register: '/register',
  notVerified: '/not-verified',
} as const;

// Where a signed-in user starts: after logging in, and from `/`.
export const landingPath = routes.search;
