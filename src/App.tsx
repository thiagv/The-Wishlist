import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LedgerProvider } from './lib/ledger';
import { Layout } from './components/Layout';
import { CataloguePage } from './pages/CataloguePage';
import { TreasuryPage } from './pages/TreasuryPage';
import { AcquiredPage } from './pages/AcquiredPage';

export default function App() {
  return (
    <LedgerProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<CataloguePage />} />
            <Route path="/treasury" element={<TreasuryPage />} />
            <Route path="/acquired" element={<AcquiredPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </LedgerProvider>
  );
}
