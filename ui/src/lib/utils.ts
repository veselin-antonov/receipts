import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const API_URL: string = import.meta.env.VITE_API_URL || '/api';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
