import { useState } from 'react';
import { useLedger } from '../lib/ledger';
import { formatINR, parseINR } from '../lib/money';

export function TreasuryPage() {
  const { balance, entries, configured, addFunds, removeEntry, notify } = useLedger();
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const val = parseINR(amount);
    if (val === null || val <= 0) { notify('error', 'Enter an amount to add (for example 5000).'); return; }
    setSaving(true);
    try {
      await addFunds(val, note);
      setAmount(''); setNote('');
      notify('ok', `Added ${formatINR(val)} to your treasury.`);
    } catch (err: unknown) {
      notify('error', err instanceof Error ? err.message : 'Could not save funds.');
    } finally { setSaving(false); }
  }

  async function onRemove(id: string) {
    if (!window.confirm('Remove this ledger entry? Your balance will be adjusted.')) return;
    try { await removeEntry(id); notify('ok', 'Entry removed.'); }
    catch (err: unknown) { notify('error', err instanceof Error ? err.message : 'Could not remove entry.'); }
  }

  return (
    <div className="page-treasury">
      <section className="section-block">
        <div className="section-head">
          <div>
            <p className="eyebrow"><span className="eyebrow-line" aria-hidden="true"></span>Chapter I</p>
            <h2 className="section-title">The Treasury</h2>
            <p className="section-sub">The quiet sum set aside for the right piece.</p>
          </div>
        </div>

        <div className="treasury-hero panel">
          <div className="treasury-balance">
            <p className="treasury-label">Current balance</p>
            <p className="treasury-amount">{formatINR(balance)}</p>
            <p className="treasury-note">A quiet sum, kept for the right piece.</p>
          </div>
          <form className="treasury-form" onSubmit={onSubmit}>
            <div className="field">
              <label htmlFor="fund-amount">Add funds (₹)</label>
              <input id="fund-amount" type="text" inputMode="decimal" placeholder="e.g. 5000" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div className="field note-field">
              <label htmlFor="fund-note">Note (optional)</label>
              <input id="fund-note" type="text" placeholder="e.g. saved this month" value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving || !configured}>{saving ? 'Saving…' : 'Add to treasury'}</button>
          </form>
        </div>
      </section>

      <section className="section-block">
        <div className="section-head section-head-small section-head-row">
          <div>
            <p className="eyebrow"><span className="eyebrow-line" aria-hidden="true"></span>Chapter II</p>
            <h3 className="section-title small">Ledger of deposits</h3>
            <p className="section-sub">Every addition, entered by hand and kept in time.</p>
          </div>
          <span className="section-aside">{entries.length} {entries.length === 1 ? 'entry' : 'entries'}</span>
        </div>

        {entries.length === 0 ? (
          <div className="empty-state">
            <span className="empty-roman">N&ordm;</span>
            <p>No entries yet.</p>
            <p className="empty-hint">Add funds above to begin your record.</p>
          </div>
        ) : (
          <div className="ledger-table-wrap panel">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Note</th>
                  <th className="num">Amount</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {entries.map((en) => (
                  <tr key={en.id}>
                    <td className="ledger-date">{formatDate(en.created_at)}</td>
                    <td className="ledger-note">{en.note || '—'}</td>
                    <td className={`ledger-amt num ${en.amount_inr < 0 ? 'neg' : ''}`}>{en.amount_inr >= 0 ? '+' : ''}{formatINR(en.amount_inr)}</td>
                    <td className="ledger-action"><button className="ledger-del" onClick={() => onRemove(en.id)}>remove</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function formatDate(iso: string): string {
  try { return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); }
  catch { return iso; }
}
