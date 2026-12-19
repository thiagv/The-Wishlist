import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useLedger } from '../lib/ledger';
import { supabaseConfigHint } from '../lib/supabase';
import { formatINR } from '../lib/money';
import { partitionWishlist, ownedItems } from '../lib/affordability';
import { LiveWatch } from './LiveWatch';

export function Layout() {
  const { items, balance, configured, loadError } = useLedger();
  const hint = supabaseConfigHint();
  const { affordable, awaiting } = partitionWishlist(items, balance);
  const owned = ownedItems(items);
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <div className="site">
      <header className={`site-header ${isHome ? 'is-home' : ''}`}>
        <div className="page-wrap header-grid">
          <div className="brand-block">
            <NavLink to="/" className="brand-lockup" aria-label="The Wishlist home">
              <LiveWatch size={58} className="brand-watch" />
              <div className="brand-copy">
                <span className="brand-wordmark">The Wishlist</span>
                <span className="brand-tagline">A private horological ledger</span>
              </div>
            </NavLink>
            <p className="brand-note">Pieces studied, desired, and kept in time.</p>
          </div>

          <div className="header-side">
            <p className="utility-right">Treasury <span className="utility-value">{formatINR(balance)}</span></p>
            <nav className="main-nav" aria-label="Primary">
              <NavLink to="/" end className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
                Catalogue <span className="nav-count">{affordable.length + awaiting.length}</span>
              </NavLink>
              <NavLink to="/treasury" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
                Treasury
              </NavLink>
              <NavLink to="/acquired" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
                Acquired <span className="nav-count">{owned.length}</span>
              </NavLink>
            </nav>
          </div>
        </div>
      </header>

      <main className="site-main">
        <div className="page-wrap">
          {!configured && (
            <div className="config-banner">
              <h3>Your ledger is not yet connected</h3>
              <p>This catalogue saves to Supabase so nothing is lost. Connect it once, then it keeps itself.</p>
              <ol>
                <li>Run <code>supabase/schema.sql</code> in the Supabase SQL Editor (then the GRANT lines too).</li>
                <li>Copy <code>.env.local.example</code> to <code>.env.local</code> and set your Project URL &amp; anon key.</li>
                <li>Restart <code>npm run dev</code>.</li>
              </ol>
              <p className="small" style={{ marginTop: 10 }}>Current: URL = <code>{hint.url}</code> &middot; key set = <code>{String(hint.hasKey)}</code></p>
            </div>
          )}
          {loadError && <div className="notice error">{loadError}</div>}
        </div>
        <Outlet />
      </main>

      <footer className="footer">
        <div className="page-wrap footer-inner">
          <p className="footer-brand">The Wishlist</p>
          <p className="footer-small">Catalogue &middot; Treasury &middot; Acquired</p>
          <p className="footer-credit">Created by Vairavan Thiagarajan</p>
        </div>
      </footer>
    </div>
  );
}
