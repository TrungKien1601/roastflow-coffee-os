export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(req: Request) {
  const apiBase = (process.env.API_INTERNAL_URL || 'http://127.0.0.1:4000').replace(/\/+$/, '');
  const upstream = await fetch(`${apiBase}/api/v1/events`, {
    headers: { Accept: 'text/event-stream' },
    signal: req.signal,
    cache: 'no-store',
  });

  if (!upstream.ok || !upstream.body) {
    return new Response('Upstream SSE unavailable', { status: 502 });
  }

  return new Response(upstream.body, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
