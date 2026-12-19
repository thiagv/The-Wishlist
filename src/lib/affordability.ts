import type { WishlistItem } from '../types';
import { shortfall } from './money';

export function totalBalance(entries: { amount_inr: number }[]): number {
  return entries.reduce((sum, e) => sum + (Number(e.amount_inr) || 0), 0);
}

export function isAffordable(item: WishlistItem, balance: number): boolean {
  return item.price_inr !== null && item.price_inr > 0 && item.price_inr <= balance;
}

export function amountNeeded(item: WishlistItem, balance: number): number {
  if (item.price_inr === null) return 0;
  return shortfall(balance, item.price_inr);
}

export function partitionWishlist(items: WishlistItem[], balance: number) {
  const wishlist = items.filter((i) => i.status === 'wishlist');
  const affordable: WishlistItem[] = [];
  const awaiting: WishlistItem[] = [];
  for (const item of wishlist) {
    if (isAffordable(item, balance)) affordable.push(item);
    else awaiting.push(item);
  }
  const byRecent = (a: WishlistItem, b: WishlistItem) =>
    (b.created_at || '').localeCompare(a.created_at || '');
  affordable.sort((a, b) => (a.price_inr ?? 0) - (b.price_inr ?? 0) || byRecent(a, b));
  awaiting.sort((a, b) => {
    const na = a.price_inr === null ? Number.POSITIVE_INFINITY : amountNeeded(a, balance);
    const nb = b.price_inr === null ? Number.POSITIVE_INFINITY : amountNeeded(b, balance);
    return na - nb || byRecent(a, b);
  });
  return { affordable, awaiting, wishlist };
}

export function ownedItems(items: WishlistItem[]): WishlistItem[] {
  return items
    .filter((i) => i.status === 'owned')
    .sort((a, b) => (b.owned_at || b.created_at || '').localeCompare(a.owned_at || a.created_at || ''));
}
