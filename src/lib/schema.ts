import type { Availability, BalanceEntry, WishlistItem } from '../types';

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

function asNullableString(v: unknown): string | null {
  return typeof v === 'string' ? v : null;
}

function asPrice(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100) / 100;
}

function asStatus(v: unknown): 'wishlist' | 'owned' {
  return v === 'owned' ? 'owned' : 'wishlist';
}

function asAvailability(v: unknown): Availability {
  return v === 'in_stock' || v === 'out_of_stock' || v === 'error' ? v : 'unknown';
}

function asBoolean(v: unknown): boolean {
  return v === true || v === 'true' || v === 1 || v === '1';
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return 'id_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function normalizeItem(raw: unknown): WishlistItem | null {
  if (!isRecord(raw)) return null;
  const title = asString(raw.title).trim();
  const url = asString(raw.url).trim();
  if (!title && !url) return null;
  const status = asStatus(raw.status);
  const created = asString(raw.created_at) || new Date().toISOString();
  return {
    id: asString(raw.id) || makeId(),
    title: title || url || 'Untitled',
    url,
    image_url: asString(raw.image_url).trim(),
    price_inr: asPrice(raw.price_inr),
    source: asString(raw.source).trim(),
    notes: asString(raw.notes).trim(),
    status,
    created_at: created,
    owned_at: status === 'owned' ? (asNullableString(raw.owned_at) || created) : null,
    stock_url: asString(raw.stock_url).trim(),
    stock_enabled: asBoolean(raw.stock_enabled),
    availability: asAvailability(raw.availability),
    live_price_inr: asPrice(raw.live_price_inr),
    availability_checked_at: asNullableString(raw.availability_checked_at),
    availability_error: asString(raw.availability_error).trim(),
    last_notified_at: asNullableString(raw.last_notified_at),
  };
}

export function normalizeEntry(raw: unknown): BalanceEntry | null {
  if (!isRecord(raw)) return null;
  const amount = asPrice(raw.amount_inr);
  if (amount === null) return null;
  return {
    id: asString(raw.id) || makeId(),
    amount_inr: amount,
    note: asString(raw.note).trim(),
    created_at: asString(raw.created_at) || new Date().toISOString(),
  };
}

export function newId(): string {
  return makeId();
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function inferSource(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '').toLowerCase();
    if (host.includes('amazon.')) return 'Amazon';
    if (host.includes('flipkart.')) return 'Flipkart';
    if (host.includes('titan.')) return 'Titan';
    if (host.includes('seiko')) return 'Seiko';
    if (host.includes('casio')) return 'Casio';
    if (host.includes('fossil')) return 'Fossil';
    if (host) return host.split('.')[0].charAt(0).toUpperCase() + host.split('.')[0].slice(1);
  } catch { /* ignore */ }
  return '';
}
