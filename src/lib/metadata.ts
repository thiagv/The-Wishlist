export interface LinkMetadata {
  title: string;
  image: string;
  price: number | null;
  source: string;
  url: string;
}

const META_URL = (import.meta.env.VITE_META_FETCH_URL as string | undefined)?.trim() || '';

export function metaFetchConfigured(): boolean {
  return Boolean(META_URL);
}

export async function fetchLinkMetadata(pageUrl: string): Promise<LinkMetadata> {
  if (!META_URL) {
    throw new Error('Link lookup is not configured. Enter the details manually below.');
  }
  const endpoint = META_URL.includes('?')
    ? `${META_URL}&url=${encodeURIComponent(pageUrl)}`
    : `${META_URL}?url=${encodeURIComponent(pageUrl)}`;
  const res = await fetch(endpoint, { method: 'GET' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data && (data.error || data.message)) || 'Could not fetch details for this link.';
    throw new Error(String(msg));
  }
  return {
    title: typeof data.title === 'string' ? data.title : '',
    image: typeof data.image === 'string' ? data.image : '',
    price: typeof data.price === 'number' && Number.isFinite(data.price) ? data.price : null,
    source: typeof data.source === 'string' ? data.source : '',
    url: typeof data.url === 'string' ? data.url : pageUrl,
  };
}
