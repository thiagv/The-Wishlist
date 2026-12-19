// Supabase Edge Function: fetch-metadata
// Deploy: supabase functions deploy fetch-metadata --no-verify-jwt
// Then set VITE_META_FETCH_URL to:
//   https://<PROJECT_REF>.supabase.co/functions/v1/fetch-metadata
//
// It fetches a product page server-side and extracts OpenGraph/JSON-LD/meta
// (title, image, price, source). Amazon/Flipkart may block some requests;
// the frontend always falls back to manual entry.

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, apikey, x-client-info',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const url = new URL(req.url);
  const target = url.searchParams.get('url')?.trim();
  if (!target) return json({ error: 'Missing url parameter.' }, 400);

  let pageUrl: URL;
  try {
    pageUrl = new URL(target.startsWith('http') ? target : 'https://' + target);
  } catch {
    return json({ error: 'Invalid URL.' }, 400);
  }

  try {
    const res = await fetch(pageUrl.toString(), {
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-IN,en;q=0.9',
      },
    });
    if (!res.ok) return json({ error: `Could not read the page (status ${res.status}).` }, 502);
    const html = await res.text();

    const title =
      metaContent(html, 'property', 'og:title') ||
      metaContent(html, 'name', 'twitter:title') ||
      matchFirst(html, /<title[^>]*>([^<]+)<\/title>/i) ||
      '';

    let image =
      metaContent(html, 'property', 'og:image') ||
      metaContent(html, 'name', 'twitter:image') ||
      '';
    image = absolutize(image, pageUrl);

    const source = siteName(html, pageUrl);
    const price = extractPrice(html);

    return json({
      title: clean(title),
      image,
      price,
      source,
      url: pageUrl.toString(),
    });
  } catch (err) {
    return json({ error: 'Failed to fetch the page. The shop may be blocking automated reads.' }, 502);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
}

function clean(s: string): string {
  return s.replace(/\s+/g, ' ').trim();
}

function matchFirst(html: string, re: RegExp): string {
  const m = html.match(re);
  return m ? m[1] : '';
}

function metaContent(html: string, attr: string, name: string): string {
  // handles both attr-before-content and content-before-attr
  const a = new RegExp(`<meta[^>]+${attr}=["']${escapeRe(name)}["'][^>]+content=["']([^"']+)["'][^>]*>`, 'i');
  const b = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+${attr}=["']${escapeRe(name)}["'][^>]*>`, 'i');
  return matchFirst(html, a) || matchFirst(html, b);
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function absolutize(url: string, base: URL): string {
  if (!url) return '';
  try { return new URL(url, base).toString(); } catch { return url; }
}

function siteName(html: string, pageUrl: URL): string {
  const og = metaContent(html, 'property', 'og:site_name');
  if (og) return clean(og);
  const host = pageUrl.hostname.replace(/^www\./, '').toLowerCase();
  if (host.includes('amazon.')) return 'Amazon';
  if (host.includes('flipkart.')) return 'Flipkart';
  const name = host.split('.')[0];
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : host;
}

function extractPrice(html: string): number | null {
  // 1) JSON-LD offers.price
  const ldBlocks = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const m of ldBlocks) {
    const p = priceFromJsonLd(m[1]);
    if (p !== null) return p;
  }

  // 2) OpenGraph / product meta
  const metaPrice =
    metaContent(html, 'property', 'product:price:amount') ||
    metaContent(html, 'property', 'og:price:amount') ||
    metaContent(html, 'name', 'price') ||
    metaContent(html, 'itemprop', 'price');
  const mp = toNumber(metaPrice);
  if (mp !== null) return mp;

  // 3) Common on-page patterns (Amazon/Flipkart India)
  const patterns = [
    /"priceAmount"\s*:\s*([0-9.]+)/i,
    /"price"\s*:\s*"?([0-9][0-9,]*\.?[0-9]*)"?/i,
    /₹\s*([0-9][0-9,]*(?:\.[0-9]+)?)/,
    /INR\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i,
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m) {
      const n = toNumber(m[1]);
      if (n !== null && n > 0 && n < 100000000) return n;
    }
  }
  return null;
}

function priceFromJsonLd(text: string): number | null {
  try {
    const data = JSON.parse(text.trim());
    return findPrice(data);
  } catch {
    return null;
  }
}

function findPrice(node: unknown): number | null {
  if (node === null || node === undefined) return null;
  if (Array.isArray(node)) {
    for (const item of node) { const p = findPrice(item); if (p !== null) return p; }
    return null;
  }
  if (typeof node === 'object') {
    const obj = node as Record<string, unknown>;
    // direct price fields
    for (const key of ['price', 'lowPrice', 'highPrice']) {
      if (key in obj) {
        const n = toNumber(obj[key]);
        if (n !== null && n > 0) return n;
      }
    }
    if (obj.offers) { const p = findPrice(obj.offers); if (p !== null) return p; }
    if (obj['@graph']) { const p = findPrice(obj['@graph']); if (p !== null) return p; }
  }
  return null;
}

function toNumber(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return Math.round(v * 100) / 100;
  if (typeof v === 'string') {
    const cleaned = v.replace(/[₹,\s]/g, '').trim();
    if (!cleaned) return null;
    const n = Number(cleaned);
    if (Number.isFinite(n)) return Math.round(n * 100) / 100;
  }
  return null;
}
