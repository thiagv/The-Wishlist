export function formatINR(amount: number): string {
  const value = Number.isFinite(amount) ? amount : 0;
  return '₹' + value.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 0 });
}

export function parseINR(input: string): number | null {
  const cleaned = input.replace(/[₹,\s]/g, '').trim();
  if (!cleaned) return null;
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100) / 100;
}

export function shortfall(balance: number, price: number): number {
  return Math.max(0, Math.ceil((price - balance) * 100) / 100);
}

export function progress(balance: number, price: number): number {
  if (price <= 0) return 100;
  return Math.max(0, Math.min(100, (balance / price) * 100));
}
