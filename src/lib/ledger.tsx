import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { BalanceEntry, LedgerContext, WishlistItem } from '../types';
import { supabaseConfigured } from './supabase';
import { loadAll, insertItem, updateItem, deleteItem, insertBalanceEntry, deleteBalanceEntry } from './storage';
import { newId, nowIso } from './schema';
import { totalBalance } from './affordability';

const Ctx = createContext<LedgerContext | null>(null);

export function LedgerProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [entries, setEntries] = useState<BalanceEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const configured = supabaseConfigured;

  async function refresh() {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await loadAll();
      setItems(data.items);
      setEntries(data.balanceEntries);
    } catch (err: unknown) {
      setLoadError(err instanceof Error ? err.message : 'Could not load your ledger.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); }, []);

  function notify(kind: 'ok' | 'error', text: string) {
    setNotice({ kind, text });
    window.setTimeout(() => setNotice((n) => (n?.text === text ? null : n)), 3400);
  }

  const balance = useMemo(() => totalBalance(entries), [entries]);

  async function addItem(item: WishlistItem) {
    const saved = await insertItem(item);
    setItems((prev) => [saved, ...prev]);
  }

  async function saveItem(item: WishlistItem) {
    await updateItem(item.id, { ...item });
    setItems((prev) => prev.map((i) => (i.id === item.id ? item : i)));
  }

  async function removeItem(id: string) {
    await deleteItem(id);
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  async function toggleOwned(item: WishlistItem) {
    const nextStatus = item.status === 'owned' ? 'wishlist' : 'owned';
    const patch = { status: nextStatus, owned_at: nextStatus === 'owned' ? nowIso() : null } as Partial<WishlistItem>;
    await updateItem(item.id, patch);
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, ...patch } : i)));
  }

  async function addFunds(amount: number, note: string) {
    const entry: BalanceEntry = { id: newId(), amount_inr: amount, note: note.trim() || 'Funds added', created_at: nowIso() };
    const saved = await insertBalanceEntry(entry);
    setEntries((prev) => [saved, ...prev]);
  }

  async function removeEntry(id: string) {
    await deleteBalanceEntry(id);
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }

  const value: LedgerContext = {
    items, entries, balance, loading, loadError, configured, refresh, notify,
    addItem, saveItem, removeItem, toggleOwned, addFunds, removeEntry,
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      {notice && <div className={`toast ${notice.kind}`} role="status" aria-live="polite">{notice.text}</div>}
    </Ctx.Provider>
  );
}

export function useLedger(): LedgerContext {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLedger must be used within LedgerProvider');
  return v;
}
