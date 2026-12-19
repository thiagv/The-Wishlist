import { useEffect, useState } from 'react';
import type { WishlistItem } from '../types';
import { fetchLinkMetadata, metaFetchConfigured } from '../lib/metadata';
import { inferSource, newId, nowIso } from '../lib/schema';
import { parseINR } from '../lib/money';

interface FormState {
  url: string;
  title: string;
  price: string;
  image: string;
  source: string;
  notes: string;
  status: 'wishlist' | 'owned';
  stock_url: string;
  stock_enabled: boolean;
}

function useEscapeToClose(onClose: () => void) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);
}

function fromItem(item?: WishlistItem | null): FormState {
  return {
    url: item?.url || '',
    title: item?.title || '',
    price: item?.price_inr != null ? String(item.price_inr) : '',
    image: item?.image_url || '',
    source: item?.source || '',
    notes: item?.notes || '',
    status: item?.status || 'wishlist',
    stock_url: item?.stock_url || '',
    stock_enabled: item?.stock_enabled || false,
  };
}

function toItem(state: FormState, existing?: WishlistItem | null): WishlistItem | { error: string } {
  const title = state.title.trim();
  const url = state.url.trim();
  if (!title && !url) return { error: 'A name or a link is needed.' };
  const price = parseINR(state.price);
  if (state.price.trim() && price === null) return { error: 'Price must be a number (for example 12500).' };
  const status = state.status;
  const stockUrl = state.stock_url.trim();
  const stockChanged = existing ? stockUrl !== existing.stock_url : Boolean(stockUrl);
  return {
    id: existing?.id || newId(),
    title: title || url,
    url,
    image_url: state.image.trim(),
    price_inr: price,
    source: state.source.trim() || inferSource(url),
    notes: state.notes.trim(),
    status,
    created_at: existing?.created_at || nowIso(),
    owned_at: status === 'owned' ? (existing?.owned_at || nowIso()) : null,
    stock_url: stockUrl,
    stock_enabled: state.stock_enabled,
    availability: stockChanged ? 'unknown' : (existing?.availability || 'unknown'),
    live_price_inr: stockChanged ? null : (existing?.live_price_inr ?? null),
    availability_checked_at: stockChanged ? null : (existing?.availability_checked_at ?? null),
    availability_error: stockChanged ? '' : (existing?.availability_error || ''),
    last_notified_at: stockChanged ? null : (existing?.last_notified_at ?? null),
  };
}

export function AddWishPanel({ onAdd, configured }: { onAdd: (item: WishlistItem) => Promise<void>; configured: boolean }) {
  const [form, setForm] = useState<FormState>(fromItem());
  const [manualOpen, setManualOpen] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error' | ''; text: string }>({ kind: '', text: '' });

  function set<K extends keyof FormState>(key: K, value: FormState[K]) { setForm((f) => ({ ...f, [key]: value })); }

  async function handleFetch() {
    const trimmed = form.url.trim();
    if (!trimmed) { setMsg({ kind: 'error', text: 'Paste a product link first.' }); return; }
    let normalized = trimmed;
    try { normalized = new URL(trimmed.startsWith('http') ? trimmed : 'https://' + trimmed).toString(); }
    catch { setMsg({ kind: 'error', text: 'That does not look like a valid link.' }); return; }
    setForm((f) => ({ ...f, url: normalized, source: f.source || inferSource(normalized) }));
    if (!metaFetchConfigured()) {
      setManualOpen(true);
      setMsg({ kind: 'error', text: 'Link lookup is not configured (VITE_META_FETCH_URL). Enter the details manually below.' });
      return;
    }
    setFetching(true);
    setMsg({ kind: '', text: 'Fetching details from the page…' });
    try {
      const meta = await fetchLinkMetadata(normalized);
      setForm((f) => ({
        ...f,
        url: meta.url || normalized,
        title: meta.title || f.title,
        image: meta.image || f.image,
        price: meta.price !== null ? String(meta.price) : f.price,
        source: meta.source || f.source || inferSource(normalized),
        stock_url: f.stock_url || meta.url || normalized,
      }));
      setManualOpen(true);
      const got = [meta.title && 'name', meta.price !== null && 'price', meta.image && 'photo'].filter(Boolean);
      setMsg({ kind: 'ok', text: got.length ? `Fetched ${got.join(', ')}. Review and adjust, then keep it.` : 'Link opened, but details could not be read. Please fill them in below.' });
    } catch (err: unknown) {
      setManualOpen(true);
      setMsg({ kind: 'error', text: (err instanceof Error ? err.message : 'Could not fetch details.') + ' You can enter details manually.' });
    } finally { setFetching(false); }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const result = toItem(form);
    if ('error' in result) { setMsg({ kind: 'error', text: result.error }); return; }
    setSaving(true);
    try {
      await onAdd(result);
      setForm(fromItem());
      setManualOpen(false);
      setMsg({ kind: 'ok', text: 'Added to your wishlist.' });
    } catch (err: unknown) {
      setMsg({ kind: 'error', text: err instanceof Error ? err.message : 'Could not save.' });
    } finally { setSaving(false); }
  }

  return (
    <div className="panel-ruled add-panel">
      <form onSubmit={handleSubmit}>
        <div className="fetch-row">
          <div className="field">
            <label htmlFor="add-url">Product link</label>
            <input id="add-url" type="url" placeholder="https://www.amazon.in/..." value={form.url} onChange={(e) => set('url', e.target.value)} />
          </div>
          <button type="button" className="btn" onClick={handleFetch} disabled={fetching}>{fetching ? 'Fetching…' : 'Fetch details'}</button>
        </div>
        <p className="field-hint">Paste a link from Amazon, Flipkart, or any shop, then fetch. If a shop cannot be read, enter the details yourself.</p>
        {msg.text ? <p className={`fetch-status ${msg.kind}`}>{msg.text}</p> : null}

        <div style={{ marginTop: 14, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-ghost btn-small" onClick={() => setManualOpen((v) => !v)}>
            {manualOpen ? 'Hide details' : 'Enter details manually'}
          </button>
          <span className="small muted">Name, price, photo, notes</span>
        </div>

        {manualOpen && <Fields form={form} set={set} idPrefix="add" />}

        <div className="add-actions">
          <button type="submit" className="btn btn-primary" disabled={saving || !configured}>{saving ? 'Saving…' : 'Keep this wish'}</button>
          <button type="button" className="btn btn-ghost" onClick={() => { setForm(fromItem()); setManualOpen(false); setMsg({ kind: '', text: '' }); }}>Clear</button>
        </div>
      </form>
    </div>
  );
}

export function AddWishModal({ onAdd, onClose, configured }: { onAdd: (item: WishlistItem) => Promise<void>; onClose: () => void; configured: boolean }) {
  useEscapeToClose(onClose);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="add-wish-title" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <div className="modal-head">
          <div>
            <p className="modal-kicker">A New Desire</p>
            <h3 id="add-wish-title">Add to the catalogue</h3>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close">&times;</button>
        </div>
        <AddWishPanel configured={configured} onAdd={async (item) => { await onAdd(item); onClose(); }} />
      </div>
    </div>
  );
}

export function EditItemModal({ item, onSave, onClose }: { item: WishlistItem; onSave: (item: WishlistItem) => Promise<void>; onClose: () => void }) {
  useEscapeToClose(onClose);
  const [form, setForm] = useState<FormState>(fromItem(item));
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error' | ''; text: string }>({ kind: '', text: '' });
  function set<K extends keyof FormState>(key: K, value: FormState[K]) { setForm((f) => ({ ...f, [key]: value })); }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const result = toItem(form, item);
    if ('error' in result) { setMsg({ kind: 'error', text: result.error }); return; }
    setSaving(true);
    try { await onSave(result); onClose(); }
    catch (err: unknown) { setMsg({ kind: 'error', text: err instanceof Error ? err.message : 'Could not save.' }); }
    finally { setSaving(false); }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="edit-entry-title" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <div className="modal-head">
          <div>
            <p className="modal-kicker">Amend the record</p>
            <h3 id="edit-entry-title">Edit entry</h3>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close">&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <Fields form={form} set={set} idPrefix="edit" />
          {msg.text ? <p className={`fetch-status ${msg.kind}`} style={{ marginTop: 10 }}>{msg.text}</p> : null}
          <div className="modal-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Fields({ form, set, idPrefix }: { form: FormState; set: <K extends keyof FormState>(k: K, v: FormState[K]) => void; idPrefix: string }) {
  return (
    <div className="add-grid" style={{ marginTop: 16 }}>
      <div className="field full">
        <label htmlFor={`${idPrefix}-title`}>Name</label>
        <input id={`${idPrefix}-title`} type="text" placeholder="e.g. Seiko Presage Cocktail Time" value={form.title} onChange={(e) => set('title', e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor={`${idPrefix}-price`}>Price (₹)</label>
        <input id={`${idPrefix}-price`} type="text" inputMode="decimal" placeholder="e.g. 22500" value={form.price} onChange={(e) => set('price', e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor={`${idPrefix}-source`}>Source / shop</label>
        <input id={`${idPrefix}-source`} type="text" placeholder="Amazon, Flipkart, Titan…" value={form.source} onChange={(e) => set('source', e.target.value)} />
      </div>
      <div className="field full">
        <label htmlFor={`${idPrefix}-url`}>Product link</label>
        <input id={`${idPrefix}-url`} type="url" placeholder="https://..." value={form.url} onChange={(e) => set('url', e.target.value)} />
      </div>
      <div className="field full">
        <label htmlFor={`${idPrefix}-stock-url`}>Official stock link</label>
        <input id={`${idPrefix}-stock-url`} type="url" placeholder="https://... brand product page" value={form.stock_url} onChange={(e) => set('stock_url', e.target.value)} />
        <label className="checkline" htmlFor={`${idPrefix}-stock-enabled`}>
          <input id={`${idPrefix}-stock-enabled`} type="checkbox" checked={form.stock_enabled} onChange={(e) => set('stock_enabled', e.target.checked)} />
          Track stock every 10 minutes
        </label>
        <p className="field-hint">Use the official product page. An alert is sent only when the watch changes from sold out to available.</p>
      </div>
      <div className="field full">
        <label htmlFor={`${idPrefix}-image`}>Photo (image link)</label>
        <input id={`${idPrefix}-image`} type="url" placeholder="https://... image address" value={form.image} onChange={(e) => set('image', e.target.value)} />
      </div>
      {form.image ? (
        <div className="field">
          <label>Photo preview</label>
          <img className="preview-thumb" src={form.image} alt="Preview" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
        </div>
      ) : (
        <div className="field preview-slot"><span>No photo yet</span></div>
      )}
      <div className="field">
        <label htmlFor={`${idPrefix}-status`}>Place in</label>
        <select id={`${idPrefix}-status`} value={form.status} onChange={(e) => set('status', e.target.value as 'wishlist' | 'owned')}>
          <option value="wishlist">The Wishlist</option>
          <option value="owned">Acquired (already owned)</option>
        </select>
      </div>
      <div className="field full">
        <label htmlFor={`${idPrefix}-notes`}>Notes (optional)</label>
        <textarea id={`${idPrefix}-notes`} rows={3} placeholder="A small note to your future self…" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
      </div>
    </div>
  );
}
