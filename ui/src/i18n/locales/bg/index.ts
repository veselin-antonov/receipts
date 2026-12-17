import { errors } from './errors';
import { login } from './login';
import { purchases } from './purchases';
import { receipts } from './receipts';

// One namespace per area of the app. A new screen adds its own file here.
export const bg = { errors, login, purchases, receipts };
