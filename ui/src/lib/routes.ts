// The app's paths, in one place: links, redirects and the route table all
// read them from here.
const products = '/products';

export const routes = {
  search: '/search',
  add: '/add',
  purchases: '/purchases',
  // Every product page is under this path.
  products,
  product: (id: string) => `${products}/${id}`,
  login: '/login',
  register: '/register',
  // Where the link in the verification mail opens. The api builds that link,
  // so this path changes only together with the api.
  verify: '/verify',
  resendVerification: '/resend-verification',
  notVerified: '/not-verified',
} as const;

// Where a signed-in user starts: after logging in, and from `/`.
export const landingPath = routes.search;
