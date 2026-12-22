// A static SPA host can return index.html with HTTP 200 for an unknown API path.
export async function checkAdminSession() {
  const response = await fetch('/api/admin/session', { cache: 'no-store', signal: AbortSignal.timeout(8000) });
  if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return false;
  return (await response.json())?.success === true;
}
