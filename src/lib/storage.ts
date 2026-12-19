import { getSupabase } from './supabase';
import { normalizeEntry, normalizeItem } from './schema';
import type { BalanceEntry, WishlistItem } from '../types';

export interface LoadResult {
  items: WishlistItem[];
  balanceEntries: BalanceEntry[];
}

export async function loadAll(): Promise<LoadResult> {
  const sb = getSupabase();
  if (!sb) return { items: [], balanceEntries: [] };
  const [itemsRes, balRes] = await Promise.all([
    sb.from('items').select('*').order('created_at', { ascending: false }),
    sb.from('balance_entries').select('*').order('created_at', { ascending: false }),
  ]);
  if (itemsRes.error) throw new Error('Could not load items: ' + itemsRes.error.message);
  if (balRes.error) throw new Error('Could not load balance: ' + balRes.error.message);
  const items = (itemsRes.data || []).map(normalizeItem).filter((x): x is WishlistItem => x !== null);
  const balanceEntries = (balRes.data || []).map(normalizeEntry).filter((x): x is BalanceEntry => x !== null);
  return { items, balanceEntries };
}

export async function insertItem(item: WishlistItem): Promise<WishlistItem> {
  const sb = getSupabase();
  if (!sb) throw new Error('Supabase is not configured.');
  const { data, error } = await sb.from('items').insert(item).select().single();
  if (error) throw new Error(error.message);
  return normalizeItem(data) || item;
}

export async function updateItem(id: string, patch: Partial<WishlistItem>): Promise<void> {
  const sb = getSupabase();
  if (!sb) throw new Error('Supabase is not configured.');
  const { error } = await sb.from('items').update(patch).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteItem(id: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) throw new Error('Supabase is not configured.');
  const { error } = await sb.from('items').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function insertBalanceEntry(entry: BalanceEntry): Promise<BalanceEntry> {
  const sb = getSupabase();
  if (!sb) throw new Error('Supabase is not configured.');
  const { data, error } = await sb.from('balance_entries').insert(entry).select().single();
  if (error) throw new Error(error.message);
  return normalizeEntry(data) || entry;
}

export async function deleteBalanceEntry(id: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) throw new Error('Supabase is not configured.');
  const { error } = await sb.from('balance_entries').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
