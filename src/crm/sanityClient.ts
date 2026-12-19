/**
 * Zero-dependency Sanity CMS HTTP client (GROQ query + Mutations API).
 * Works cleanly on the browser (public read) and in serverless functions
 * (authenticated read/write via SANITY_WRITE_TOKEN).
 */

export interface SanityConnection {
  projectId: string;
  dataset: string;
  apiVersion?: string;
  token?: string;
}

function getEndpoint(conn: SanityConnection, path: string): string {
  const version = conn.apiVersion ?? '2025-01-01';
  return `https://${conn.projectId}.api.sanity.io/v${version}/${path}`;
}

export async function sanityQuery<T = unknown>(
  conn: SanityConnection,
  groq: string,
  params: Record<string, string | number> = {}
): Promise<T> {
  const url = new URL(getEndpoint(conn, `data/query/${conn.dataset}`));
  url.searchParams.set('query', groq);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(`$${k}`, JSON.stringify(v));
  }
  const headers: Record<string, string> = {};
  if (conn.token) headers.Authorization = `Bearer ${conn.token}`;

  const res = await fetch(url.toString(), { headers });
  if (!res.ok) {
    throw new Error(`Sanity query failed (${res.status}): ${await res.text()}`);
  }
  const json = (await res.json()) as { result: T };
  return json.result;
}

export async function sanityMutate(
  conn: SanityConnection,
  mutations: Array<Record<string, unknown>>
): Promise<unknown> {
  if (!conn.token) {
    throw new Error('SANITY_WRITE_TOKEN is required for write mutations.');
  }
  const url = getEndpoint(conn, `data/mutate/${conn.dataset}`);
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${conn.token}`,
    },
    body: JSON.stringify({ mutations }),
  });
  if (!res.ok) {
    throw new Error(`Sanity mutation failed (${res.status}): ${await res.text()}`);
  }
  return res.json();
}

export function isSanityConfigured(projectId?: string): boolean {
  return Boolean(projectId && /^[a-z0-9-]+$/.test(projectId.trim()));
}
