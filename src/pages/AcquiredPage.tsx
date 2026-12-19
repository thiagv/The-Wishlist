import { useMemo, useState } from 'react';
import { useLedger } from '../lib/ledger';
import { formatINR } from '../lib/money';
import { ownedItems } from '../lib/affordability';
import { ProductCard } from '../components/ProductCard';
import { EditItemModal } from '../components/ItemEditor';
import type { WishlistItem } from '../types';

export function AcquiredPage() {
  const { items, balance, loading, saveItem, removeItem, toggleOwned, notify } = useLedger();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<WishlistItem | null>(null);
  const owned = useMemo(() => ownedItems(items), [items]);
  const totalValue = useMemo(() => owned.reduce((s, i) => s + (i.price_inr || 0), 0), [owned]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return owned;
    return owned.filter((i) => `${i.title} ${i.source} ${i.notes}`.toLowerCase().includes(q));
  }, [owned, query]);

  async function handleDelete(id: string) {
    if (!window.confirm('Remove this piece from your ledger?')) return;
    try { await removeItem(id); notify('ok', 'Removed from the ledger.'); }
    catch (err: unknown) { notify('error', err instanceof Error ? err.message : 'Could not remove.'); }
  }

  async function handleToggle(item: WishlistItem) {
    try { await toggleOwned(item); notify('ok', 'Returned to the wishlist.'); }
    catch (err: unknown) { notify('error', err instanceof Error ? err.message : 'Could not update.'); }
  }

  return (
    <div className="page-acquired">
      <section className="section-block">
        <div className="section-head">
          <div>
            <p className="eyebrow"><span className="eyebrow-line" aria-hidden="true"></span>Chapter III</p>
            <h2 className="section-title">Acquired</h2>
            <p className="section-sub">Pieces that have found their place in the collection.</p>
          </div>
        </div>

        <div className="summary-strip compact">
          <div className="summary-card">
            <p className="summary-label">Pieces acquired</p>
            <p className="summary-value">{owned.length}</p>
            <p className="summary-note">in your collection</p>
          </div>
          <div className="summary-card">
            <p className="summary-label">Collection value</p>
            <p className="summary-value">{formatINR(totalValue)}</p>
            <p className="summary-note">of recorded pieces</p>
          </div>
        </div>

        <div className="toolbar">
          <div className="toolbar-search">
            <label htmlFor="aq" className="sr-only">Search acquired</label>
            <input id="aq" type="search" placeholder="Search your collection…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <p className="toolbar-count">{visible.length} of {owned.length}</p>
        </div>

        {loading ? (
          <div className="empty-state compact"><p className="empty-hint">Opening the ledger&hellip;</p></div>
        ) : owned.length === 0 ? (
          <div className="empty-state">
            <span className="empty-roman">N&ordm; III</span>
            <p>Nothing acquired yet.</p>
            <p className="empty-hint">When a wish becomes yours, mark it as acquired and it will be kept here.</p>
          </div>
        ) : visible.length === 0 ? (
          <div className="empty-state compact"><p>No pieces match this search.</p></div>
        ) : (
          <div className="catalog-grid">
            {visible.map((item) => (
              <ProductCard key={item.id} item={item} balance={balance}
                onEdit={setEditing} onDelete={handleDelete} onToggleOwned={handleToggle} />
            ))}
          </div>
        )}
      </section>

      {editing && (
        <EditItemModal item={editing}
          onSave={async (item) => { await saveItem(item); notify('ok', 'Entry updated.'); }}
          onClose={() => setEditing(null)} />
      )}
    </div>
  );
}
