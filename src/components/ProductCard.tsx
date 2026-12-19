import type { WishlistItem } from '../types';
import { formatINR, progress } from '../lib/money';
import { amountNeeded, isAffordable } from '../lib/affordability';

interface Props {
  item: WishlistItem;
  balance: number;
  index?: number;
  onEdit: (item: WishlistItem) => void;
  onDelete: (id: string) => void;
  onToggleOwned: (item: WishlistItem) => void;
}

export function ProductCard({ item, balance, index, onEdit, onDelete, onToggleOwned }: Props) {
  const affordable = isAffordable(item, balance);
  const need = amountNeeded(item, balance);
  const prog = item.price_inr ? progress(balance, item.price_inr) : 0;
  const isOwned = item.status === 'owned';
  const roman = toRoman(index ?? 1);

  return (
    <article className={`card ${isOwned ? 'is-owned' : ''}`}>
      <div className="card-frame">
        <div className="card-image-wrap">
          {item.image_url ? (
            <img
              className="card-image"
              src={item.image_url}
              alt={item.title}
              loading="lazy"
              onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; (e.currentTarget.nextElementSibling as HTMLElement | null)?.style && ((e.currentTarget.nextElementSibling as HTMLElement).style.display = 'flex'); }}
            />
          ) : null}
          <div className="card-no-image" aria-hidden="true" style={{ display: item.image_url ? 'none' : 'flex' }}>
            <span className="no-image-crest">W</span>
            <span className="no-image-rule" />
            <span className="no-image-roman">{roman}</span>
            <span className="no-image-sub">Private collection</span>
          </div>
        </div>
      </div>
      <div className="card-body">
        <div className="card-topline">
          <span className="card-source">{item.source || (item.url ? hostOf(item.url) : 'Personal Keepsake')}</span>
          {typeof index === 'number' ? <span className="card-index">No. {roman}</span> : (item.created_at ? <span className="card-date">{formatShortDate(item.created_at)}</span> : null)}
        </div>
        <h3 className="card-title">
          {item.url ? (
            <a href={item.url} target="_blank" rel="noreferrer">{item.title}</a>
          ) : (
            item.title
          )}
        </h3>
        {item.price_inr !== null ? (
          <p className="card-price">{formatINR(item.price_inr)}</p>
        ) : (
          <p className="card-price muted">Price not set</p>
        )}
        {item.stock_enabled ? (
          <div className="stock-line">
            <span className={`stock-badge ${stockClass(item.availability)}`}>{stockLabel(item.availability)}</span>
            {item.live_price_inr !== null ? <span className="stock-price">Official {formatINR(item.live_price_inr)}</span> : null}
            {item.availability_checked_at ? <span className="stock-time">Checked {relativeTime(item.availability_checked_at)}</span> : null}
            {item.availability === 'error' && item.availability_error ? <span className="stock-time" title={item.availability_error}>Check issue</span> : null}
          </div>
        ) : null}
        {item.notes ? <p className="card-note">{item.notes}</p> : null}

        {isOwned ? (
          <div className="card-status">
            <span className="owned-stamp">Acquired</span>
            {item.owned_at ? <span className="owned-date"> &middot; {formatShortDate(item.owned_at)}</span> : null}
          </div>
        ) : (
          <div className="card-status">
            {item.price_inr === null ? (
              <p className="status-noprice">Set a price to see what remains.</p>
            ) : affordable ? (
              <p className="status-affordable">Within your means &mdash; this one may be yours.</p>
            ) : (
              <>
                <p className="status-awaiting">
                  You need <span className="need">{formatINR(need)}</span> more to buy this.
                </p>
                <div className="progress-track" aria-label={`Savings progress ${Math.round(prog)} percent`}>
                  <div className="progress-fill" style={{ width: `${prog}%` }} />
                </div>
                <p className="progress-caption">{Math.round(prog)}% gathered</p>
              </>
            )}
          </div>
        )}
      </div>
      <div className="card-actions">
        <button className="text-btn acquired" onClick={() => onToggleOwned(item)}>
          {isOwned ? 'Return to wishlist' : 'Mark as acquired'}
        </button>
        <button className="text-btn" onClick={() => onEdit(item)}>Edit</button>
        <button className="text-btn danger" onClick={() => onDelete(item.id)}>Remove</button>
        {item.url ? (
          <a className="card-link-out" href={item.url} target="_blank" rel="noreferrer">View &rarr;</a>
        ) : null}
      </div>
    </article>
  );
}

function hostOf(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'Link'; }
}

function stockLabel(availability: string): string {
  if (availability === 'in_stock') return 'Available now';
  if (availability === 'out_of_stock') return 'Sold out';
  if (availability === 'error') return 'Check failed';
  return 'Status unknown';
}

function stockClass(availability: string): string {
  if (availability === 'in_stock') return 'stock-in';
  if (availability === 'out_of_stock') return 'stock-out';
  if (availability === 'error') return 'stock-error';
  return 'stock-unknown';
}

function relativeTime(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${Math.round(hours / 24)} d ago`;
}

function formatShortDate(iso: string): string {
  try { return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); }
  catch { return ''; }
}

function toRoman(n: number): string {
  const vals = [100,90,50,40,10,9,5,4,1];
  const syms = ['C','XC','L','XL','X','IX','V','IV','I'];
  let out = '', num = Math.max(1, Math.floor(n));
  for (let i = 0; i < vals.length; i++) { while (num >= vals[i]) { out += syms[i]; num -= vals[i]; } }
  return out;
}
