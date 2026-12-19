import { createClient } from '@supabase/supabase-js';
import twilio from 'twilio';
import { checkStockPage } from './stock-adapters.mjs';

const dryRun = process.env.DRY_RUN === 'true';
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const summary = {
  checked: 0,
  available: 0,
  soldOut: 0,
  unknown: 0,
  errors: 0,
  alerts: 0,
};

function formatINR(amount) {
  if (amount === null || amount === undefined || !Number.isFinite(Number(amount))) return 'Price unavailable';
  return `₹${Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 0 })}`;
}

function whatsappNumber(value, fallbackPrefix) {
  if (!value) return '';
  return value.startsWith('whatsapp:') ? value : `whatsapp:${fallbackPrefix}${value}`;
}

function normalizeRecipient(value) {
  if (!value) return '';
  const digits = value.replace(/^whatsapp:/, '').replace(/[^\d+]/g, '');
  return digits.startsWith('+') ? `whatsapp:${digits}` : `whatsapp:+${digits}`;
}

async function loadItems() {
  const { data, error } = await supabase
    .from('items')
    .select('id,title,url,stock_url,stock_enabled,availability,last_notified_at,price_inr')
    .eq('status', 'wishlist')
    .eq('stock_enabled', true);

  if (error) throw error;
  return data || [];
}

async function updateItem(id, patch) {
  const { error } = await supabase.from('items').update(patch).eq('id', id);
  if (error) throw error;
}

async function sendAlert(item, url, price) {
  const title = item.title || 'A watched piece';
  const priceText = formatINR(price ?? item.price_inr);
  if (dryRun) {
    console.log(`[dry-run] ${title} is available at ${priceText} — ${url}`);
    return;
  }

  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const apiKey = process.env.TWILIO_API_KEY;
  const apiSecret = process.env.TWILIO_API_SECRET;
  const contentSid = process.env.TWILIO_CONTENT_SID;
  const from = whatsappNumber(process.env.TWILIO_WHATSAPP_FROM, '+');
  const to = normalizeRecipient(process.env.WHATSAPP_TO);

  if (!accountSid || !apiKey || !apiSecret || !contentSid || !from || !to) {
    throw new Error('Missing Twilio WhatsApp secrets');
  }

  const client = twilio(apiKey, apiSecret, { accountSid });
  const detailText = `${priceText} — ${url}`;
  await client.messages.create({
    contentSid,
    contentVariables: JSON.stringify({
      1: title,
      2: detailText,
      3: url,
      4: url,
    }),
    from,
    to,
  });
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  const items = await loadItems();
  console.log(`Checking ${items.length} tracked watch${items.length === 1 ? '' : 'es'}`);

  for (const item of items) {
    const url = item.stock_url || item.url;
    summary.checked += 1;

    if (!url) {
      await updateItem(item.id, {
        availability: 'error',
        availability_error: 'No official stock link set',
        availability_checked_at: new Date().toISOString(),
        last_notified_at: null,
      });
      summary.errors += 1;
      continue;
    }

    const result = await checkStockPage(url);
    const previous = item.availability || 'unknown';
    const checkedAt = new Date().toISOString();
    let notificationError = '';

    if (result.availability === 'in_stock') {
      summary.available += 1;
      const shouldAlert = previous !== 'in_stock' || !item.last_notified_at;
      if (shouldAlert) {
        try {
          await sendAlert(item, url, result.price);
          summary.alerts += 1;
        } catch (err) {
          notificationError = `Alert failed: ${err instanceof Error ? err.message : 'unknown error'}`;
          console.error(`${item.title}: ${notificationError}`);
        }
      }
    } else if (result.availability === 'out_of_stock') {
      summary.soldOut += 1;
    } else if (result.availability === 'error') {
      summary.errors += 1;
    } else {
      summary.unknown += 1;
    }

    const patch = {
      availability: result.availability,
      live_price_inr: result.price,
      availability_checked_at: checkedAt,
      availability_error: [result.detail, notificationError].filter(Boolean).join(' · ').slice(0, 500),
      last_notified_at: result.availability === 'in_stock' && !notificationError && (previous !== 'in_stock' || !item.last_notified_at)
        ? checkedAt
        : (result.availability === 'in_stock' ? item.last_notified_at : null),
    };

    await updateItem(item.id, patch);
    await delay(400);
  }

  console.log(JSON.stringify(summary));
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
