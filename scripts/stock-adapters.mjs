const requestHeaders = {
  'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
  accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
  'accept-language': 'en-IN,en;q=0.9',
};

export function normalizeUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const raw = value.trim();
  try {
    const url = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

export async function checkStockPage(rawUrl) {
  const url = normalizeUrl(rawUrl);
  if (!url) return { availability: 'error', price: null, detail: 'No valid product URL' };
  const productJsonUrl = shopifyJsonUrl(url);
  try {
    if (productJsonUrl) {
      try {
        const shopify = parseShopify(await getText(productJsonUrl));
        if (shopify.availability !== 'unknown') return shopify;
      } catch {}
    }
    return continueWithHtml();
  } catch (err) {
    return { availability: 'error', price: null, detail: err instanceof Error ? err.message : 'Fetch failed' };
  }

  async function continueWithHtml() {
    const html = await getText(url);
    const result = parseStockHtml(html, url);
    if (result.availability === 'unknown' && productJsonUrl) {
      try {
        const shopify = parseShopify(await getText(productJsonUrl));
        if (shopify.availability !== 'unknown') return shopify;
      } catch (err) {
        if (!result.detail) result.detail = err instanceof Error ? err.message : 'Product data unavailable';
      }
    }
    return result;
  }
}

async function getText(url) {
  const response = await fetch(url, {
    headers: requestHeaders,
    redirect: 'follow',
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return await response.text();
}

export function parseStockHtml(html) {
  let availability = 'unknown';
  let price = null;
  let detail = '';

  for (const block of jsonLdBlocks(html)) {
    for (const node of flatten(block)) {
      const foundAvailability = readAvailability(node);
      if (foundAvailability !== 'unknown') {
        availability = foundAvailability;
        detail = foundAvailability === 'in_stock' ? 'Structured product data' : 'Structured product data says sold out';
      }
      const foundPrice = readPrice(node);
      if (foundPrice !== null) price = foundPrice;
    }
  }

  for (const tag of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = tag[0];
    const key = (attrs.match(/(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1] || '').toLowerCase();
    const content = attrs.match(/content\s*=\s*["']([^"']+)["']/i)?.[1] || '';
    if (!content) continue;
    if (key.includes('availability')) {
      const found = availabilityFrom(content);
      if (found !== 'unknown') {
        availability = found;
        detail = found === 'in_stock' ? 'Availability metadata' : 'Availability metadata says sold out';
      }
    }
    if (key.includes('price') || key === 'twitter:data1') {
      const found = parsePrice(content);
      if (found !== null) price = found;
    }
  }

  if (availability === 'unknown') {
    const text = visibleText(html);
    if (/\b(sold out|out of stock|currently unavailable|temporarily unavailable|not available|notify me|join waitlist|waitlist)\b/.test(text)) {
      availability = 'out_of_stock';
      detail = 'Page says sold out';
    } else if (/\b(add to cart|add to bag|buy now|in stock|available now|available for purchase)\b/.test(text)) {
      availability = 'in_stock';
      detail = 'Page says available';
    }
  }

  if (price === null) price = firstPriceInHtml(html);
  return { availability, price, detail };
}

export function parseShopify(text) {
  const data = JSON.parse(text);
  if (typeof data.available !== 'boolean') return { availability: 'unknown', price: null, detail: '' };
  const price = typeof data.price === 'number' ? Math.round(data.price) / 100 : parsePrice(data.price);
  return {
    availability: data.available ? 'in_stock' : 'out_of_stock',
    price,
    detail: 'Shopify product data',
  };
}

export function parsePrice(value) {
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) / 100 : null;
  if (typeof value !== 'string') return null;
  const cleaned = value
    .replace(/[₹,\s]/g, '')
    .replace(/^rs\.?/i, '')
    .replace(/^inr/i, '');
  const match = cleaned.match(/([0-9]+(?:\.[0-9]{1,2})?)/);
  if (!match) return null;
  const amount = Number(match[1]);
  return Number.isFinite(amount) && amount >= 0 ? amount : null;
}

function shopifyJsonUrl(url) {
  try {
    const parsed = new URL(url);
    if (!parsed.pathname.includes('/products/')) return null;
    return `${parsed.origin}${parsed.pathname.replace(/\/$/, '')}.js`;
  } catch {
    return null;
  }
}

function jsonLdBlocks(html) {
  const blocks = [];
  for (const match of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      blocks.push(JSON.parse(match[1]));
    } catch {
      continue;
    }
  }
  return blocks;
}

function flatten(node, output = []) {
  if (!node || typeof node !== 'object') return output;
  if (Array.isArray(node)) {
    for (const child of node) flatten(child, output);
    return output;
  }
  output.push(node);
  for (const value of Object.values(node)) flatten(value, output);
  return output;
}

function readAvailability(node) {
  const candidates = [node.availability];
  const offers = Array.isArray(node.offers) ? node.offers : [node.offers];
  for (const offer of offers) {
    if (!offer || typeof offer !== 'object') continue;
    candidates.push(offer.availability, offer.offerAvailability);
  }
  for (const candidate of candidates) {
    const result = availabilityFrom(candidate);
    if (result !== 'unknown') return result;
  }
  return 'unknown';
}

function readPrice(node) {
  const candidates = [node.price, node.lowPrice, node.priceSpecification?.price];
  const offers = Array.isArray(node.offers) ? node.offers : [node.offers];
  for (const offer of offers) {
    if (!offer || typeof offer !== 'object') continue;
    candidates.push(offer.price, offer.lowPrice, offer.priceSpecification?.price);
  }
  for (const candidate of candidates) {
    const parsed = parsePrice(candidate);
    if (parsed !== null) return parsed;
  }
  return null;
}

function availabilityFrom(value) {
  if (value === null || value === undefined) return 'unknown';
  const text = String(value).toLowerCase();
  if (text.includes('outofstock') || text.includes('out_of_stock') || text.includes('soldout') || text.includes('sold out') || text.includes('discontinued') || text.includes('unavailable')) return 'out_of_stock';
  if (text.includes('instock') || text.includes('in_stock') || text.includes('available') || text.includes('add to cart')) return 'in_stock';
  return 'unknown';
}

function visibleText(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function firstPriceInHtml(html) {
  const match = html.match(/(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.[0-9]{2})?)/i);
  return match ? parsePrice(match[1]) : null;
}
