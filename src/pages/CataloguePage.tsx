import { useMemo, useState } from 'react';
import { useLedger } from '../lib/ledger';
import { amountNeeded, partitionWishlist } from '../lib/affordability';
import { ProductCard } from '../components/ProductCard';
import { AddWishPanel, EditItemModal } from '../components/ItemEditor';
import type { WishlistItem } from '../types';

type Filter = 'all' | 'affordable' | 'awaiting' | 'noprice' | 'available';
type Sort = 'recent' | 'price-asc' | 'price-desc' | 'closest';

export function CataloguePage() {
  const { items, balance, loading, configured, addItem, saveItem, removeItem, toggleOwned, notify } = useLedger();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('recent');
  const [editing, setEditing] = useState<WishlistItem | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const { wishlist } = useMemo(() => partitionWishlist(items, balance), [items, balance]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = wishlist.filter((i) => {
      if (q) {
        const hay = `${i.title} ${i.source} ${i.notes} ${i.url}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filter === 'affordable') return i.price_inr !== null && i.price_inr <= balance;
      if (filter === 'awaiting') return i.price_inr !== null && i.price_inr > balance;
      if (filter === 'noprice') return i.price_inr === null;
      if (filter === 'available') return i.stock_enabled && i.availability === 'in_stock';
      return true;
    });
    list = [...list].sort((a, b) => {
      if (sort === 'price-asc') return (a.price_inr ?? Number.POSITIVE_INFINITY) - (b.price_inr ?? Number.POSITIVE_INFINITY);
      if (sort === 'price-desc') return (b.price_inr ?? -1) - (a.price_inr ?? -1);
      if (sort === 'closest') return amountNeeded(a, balance) - amountNeeded(b, balance) || (a.price_inr ?? 1e15) - (b.price_inr ?? 1e15);
      return +new Date(b.created_at) - +new Date(a.created_at);
    });
    return list;
  }, [wishlist, query, filter, sort, balance]);

  const showSplit = filter === 'all' && !query.trim() && (sort === 'recent' || sort === 'closest');
  const visibleAffordable = useMemo(() => visible.filter((i) => i.price_inr !== null && i.price_inr <= balance), [visible, balance]);
  const visibleAwaiting = useMemo(() => visible.filter((i) => !(i.price_inr !== null && i.price_inr <= balance)), [visible, balance]);

  async function handleDelete(id: string) {
    const item = items.find((i) => i.id === id);
    if (!confirm(`Remove "${item?.title ?? 'this item'}" from your wishlist?`)) return;
    await removeItem(id);
    notify('ok', 'Removed from wishlist.');
  }

  async function handleToggle(item: WishlistItem) {
    await toggleOwned(item);
    notify('ok', item.status === 'owned' ? 'Moved back to wishlist.' : 'Marked as acquired.');
  }

  return (
    <div className="page-catalogue">
      <section aria-labelledby="catalogue-heading" className="section-block catalogue-section" id="catalogue">
        <div className="page-wrap">
          <div className="section-head section-head-row">
            <div>
              <p className="eyebrow"><span className="eyebrow-line" aria-hidden="true"></span>The Selection</p>
              <h2 className="section-title" id="catalogue-heading">The Catalogue</h2>
              <p className="section-sub">A private register of pieces studied, desired, and patiently awaited.</p>
            </div>
            <div className="section-head-action">
              <span className="section-aside">{wishlist.length} {wishlist.length === 1 ? 'piece' : 'pieces'}</span>
              <button className="btn btn-primary" onClick={() => { const next = !showAdd; setShowAdd(next); if (next) setTimeout(() => document.getElementById('add-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); }}>
                {showAdd ? 'Close' : 'Add a wish'}
              </button>
            </div>
          </div>

          {showAdd && (
            <div id="add-panel" className="add-panel-wrap">
              <div className="add-panel-head">
                <p className="eyebrow"><span className="eyebrow-line" aria-hidden="true"></span>A New Desire</p>
                <h3 className="add-panel-title">Add to the catalogue</h3>
              </div>
              <AddWishPanel onAdd={async (item) => { await addItem(item); notify('ok', 'Added to your wishlist.'); setShowAdd(false); }} configured={configured} />
            </div>
          )}


          <div className="toolbar">
            <div className="toolbar-search">
              <label htmlFor="q" className="sr-only">Search the catalogue</label>
              <input id="q" type="search" placeholder="Search by name, source, notes\u2026" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="toolbar-group">
              <label className="toolbar-label" htmlFor="filter">Show</label>
              <select id="filter" value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
                <option value="all">All wishes</option>
                <option value="affordable">Within reach</option>
                <option value="awaiting">Still awaiting</option>
                <option value="noprice">No price set</option>
                <option value="available">Available now</option>
              </select>
            </div>
            <div className="toolbar-group">
              <label className="toolbar-label" htmlFor="sort">Order</label>
              <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                <option value="recent">Recently added</option>
                <option value="closest">Closest to reach</option>
                <option value="price-asc">Price, low to high</option>
                <option value="price-desc">Price, high to low</option>
              </select>
            </div>
            <p className="toolbar-count">{visible.length} of {wishlist.length}</p>
          </div>

          {loading ? (
            <div className="empty-state"><p className="empty-hint">Opening the ledger&hellip;</p></div>
          ) : wishlist.length === 0 ? (
            <div className="empty-state">
              <span className="empty-roman">No. I</span>
              <p>Your catalogue is empty.</p>
              <p className="empty-hint">Add the first piece you desire.</p>
              <button className="btn btn-primary" style={{ marginTop: 18 }} onClick={() => setShowAdd(true)}>Add a wish</button>
            </div>
          ) : visible.length === 0 ? (
            <div className="empty-state">
              <p>No pieces match this view.</p>
              <p className="empty-hint">Try another search or filter.</p>
            </div>
          ) : showSplit ? (
            <div className="catalog-split">
              <div className="catalog-group">
                <div className="group-head">
                  <div className="group-head-left">
                    <span className="group-roman" aria-hidden="true">I</span>
                    <div>
                      <h3 className="group-title">Within reach</h3>
                      <p className="group-sub">Ready for acquisition, by measure of your treasury.</p>
                    </div>
                  </div>
                  <span className="group-count">{visibleAffordable.length}</span>
                </div>
                {visibleAffordable.length === 0 ? (
                  <p className="group-empty">Nothing here yet. Each deposit brings a piece closer.</p>
                ) : (
                  <div className="catalog-grid">
                    {visibleAffordable.map((item, idx) => (
                      <ProductCard key={item.id} item={item} balance={balance} index={idx + 1}
                        onEdit={setEditing} onDelete={handleDelete} onToggleOwned={handleToggle} />
                    ))}
                  </div>
                )}
              </div>
              <div className="catalog-group">
                <div className="group-head">
                  <div className="group-head-left">
                    <span className="group-roman" aria-hidden="true">II</span>
                    <div>
                      <h3 className="group-title">Still awaiting</h3>
                      <p className="group-sub">Worth the patience. Held in quiet anticipation.</p>
                    </div>
                  </div>
                  <span className="group-count">{visibleAwaiting.length}</span>
                </div>
                {visibleAwaiting.length === 0 ? (
                  <p className="group-empty">Nothing awaits &mdash; every priced piece is within reach.</p>
                ) : (
                  <div className="catalog-grid">
                    {visibleAwaiting.map((item, idx) => (
                      <ProductCard key={item.id} item={item} balance={balance} index={idx + 1}
                        onEdit={setEditing} onDelete={handleDelete} onToggleOwned={handleToggle} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="catalog-grid">
              {visible.map((item, idx) => (
                <ProductCard key={item.id} item={item} balance={balance} index={idx + 1}
                  onEdit={setEditing} onDelete={handleDelete} onToggleOwned={handleToggle} />
              ))}
            </div>
          )}
        </div>
      </section>

      {editing && (
        <EditItemModal item={editing}
          onSave={async (item) => { await saveItem(item); notify('ok', 'Entry updated.'); }}
          onClose={() => setEditing(null)} />
      )}
    </div>
  );
}

