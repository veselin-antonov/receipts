import { auth } from './auth';
import { common } from './common';
import { errors } from './errors';
import { product } from './product';
import { purchases } from './purchases';
import { receipts } from './receipts';
import { search } from './search';

// One namespace per area of the app, plus `common` for texts shared by
// several screens. A new area adds its own file here.
export const bg = {
  common,
  errors,
  auth,
  product,
  purchases,
  receipts,
  search,
};
