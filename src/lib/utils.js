import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Join CSS class names; later Tailwind classes win over earlier ones.
// cn('px-2', isActive && 'bg-primary') -> 'px-2 bg-primary'
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
