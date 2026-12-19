export type ItemStatus = 'wishlist' | 'owned';
export type Availability = 'unknown' | 'in_stock' | 'out_of_stock' | 'error';

export interface WishlistItem {
  id: string;
  title: string;
  url: string;
  image_url: string;
  price_inr: number | null;
  source: string;
  notes: string;
  status: ItemStatus;
  created_at: string;
  owned_at: string | null;
  stock_url: string;
  stock_enabled: boolean;
  availability: Availability;
  live_price_inr: number | null;
  availability_checked_at: string | null;
  availability_error: string;
  last_notified_at: string | null;
}

export interface BalanceEntry {
  id: string;
  amount_inr: number;
  note: string;
  created_at: string;
}

export interface LedgerContext {
  items: WishlistItem[];
  entries: BalanceEntry[];
  balance: number;
  loading: boolean;
  loadError: string | null;
  configured: boolean;
  refresh: () => Promise<void>;
  notify: (kind: 'ok' | 'error', text: string) => void;
  addItem: (item: WishlistItem) => Promise<void>;
  saveItem: (item: WishlistItem) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  toggleOwned: (item: WishlistItem) => Promise<void>;
  addFunds: (amount: number, note: string) => Promise<void>;
  removeEntry: (id: string) => Promise<void>;
}
