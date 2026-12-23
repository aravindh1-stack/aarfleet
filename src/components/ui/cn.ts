/**
 * Lightweight className combiner for AarFleet design system components.
 */
export function cn(...classes: Array<string | undefined | null | false>): string {
  return classes.filter(Boolean).join(' ');
}
