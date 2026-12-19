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
        <div className="utility-bar">
          <div className="page-wrap utility-bar-inner">
            <p className="utility-left">Personal Horological Ledger</p>
            <p className="utility-right">Treasury <span className="utility-value">{formatINR(balance)}</span></p>
          </div>
        </div>

        <div className="page-wrap header-main">
          <span className="header-ornament" aria-hidden="true" />
          <NavLink to="/" className="brand-lockup" aria-label="The Wishlist home">
            <LiveWatch size={76} className="brand-watch" />
            <span className="brand-wordmark">The Wishlist</span>
          </NavLink>
          <span className="header-ornament" aria-hidden="true" />
          <p className="brand-tagline">A private horological ledger</p>
        </div>

        <div className="nav-wrap">
          <nav className="main-nav page-wrap" aria-label="Primary">
            <NavLink to="/" end className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
              Catalogue <span className="nav-count">{affordable.length + awaiting.length}</span>
            </NavLink>
            <NavLink to="/treasury" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
              Treasury <span className="nav-count">{formatINR(balance)}</span>
            </NavLink>
            <NavLink to="/acquired" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
              Acquired <span className="nav-count">{owned.length}</span>
            </NavLink>
          </nav>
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
          <LiveWatch size={42} className="footer-watch" />
          <p className="footer-brand">The Wishlist</p>
          <p className="footer-tag">For the pieces worth waiting for.</p>
          <div className="footer-rule" aria-hidden="true"><span /></div>
          <p className="footer-small">Catalogue &middot; Treasury &middot; Acquired</p>
        </div>
      </footer>
    </div>
  );
}
