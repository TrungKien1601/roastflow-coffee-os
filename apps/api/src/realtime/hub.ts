import type { ServerResponse } from 'node:http';
import type { RealtimeEventPayload } from '@roastflow/shared';

interface SseClient {
  id: string;
  res: ServerResponse;
}

/**
 * Lightweight in-process SSE broadcaster mimicking Supabase Realtime channels
 * when running without external cloud credentials.
 */
export class RealtimeHub {
  private clients = new Map<string, SseClient>();

  addClient(id: string, res: ServerResponse): void {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write(`event: connected\ndata: ${JSON.stringify({ id, ok: true })}\n\n`);
    this.clients.set(id, { id, res });
  }

  removeClient(id: string): void {
    this.clients.delete(id);
  }

  publish(event: RealtimeEventPayload): void {
    const line = `data: ${JSON.stringify(event)}\n\n`;
    for (const [id, client] of this.clients.entries()) {
      try {
        client.res.write(line);
      } catch {
        this.clients.delete(id);
      }
    }
  }

  heartbeat(): void {
    for (const [id, client] of this.clients.entries()) {
      try {
        client.res.write(': ping\n\n');
      } catch {
        this.clients.delete(id);
      }
    }
  }

  get clientCount(): number {
    return this.clients.size;
  }
}
