import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

const chunkSize: number = 64 * 1024;

/**
 * A local web server with one file to download, sent slowly enough to stop halfway and with range
 * support, so a download can be carried on. Records the offset of every request it is sent.
 */
export class DownloadServer {
  private constructor(
    private readonly server: Server,
    private readonly origin: string,
    /** Where each request asked to start: 0 for a fresh download, more for a resumed one. */
    public readonly offsets: ReadonlyArray<number>,
  ) {}

  /**
   * Starts the server on a free port.
   * @param size How large the file is.
   * @param bytesPerSecond How fast it is sent.
   * @returns Returns the running server.
   */
  public static async start(size: number, bytesPerSecond: number): Promise<DownloadServer> {
    const body: Buffer = Buffer.alloc(size, 7);
    const offsets: Array<number> = [];
    const server: Server = createServer((request: IncomingMessage, response: ServerResponse): void => {
      const range: RegExpExecArray | null = /^bytes=(\d+)-/.exec(request.headers.range ?? '');
      const start: number = range === null ? 0 : Number(range[1]);
      offsets.push(start);
      const name: string = (request.url ?? '/').slice(1) || 'file.bin';
      const headers: Record<string, string> = {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${name}"`,
        'Content-Length': String(size - start),
        'Accept-Ranges': 'bytes',
        ETag: '"orbit-e2e"',
        'Last-Modified': 'Wed, 18 Nov 2026 10:00:00 GMT',
      };
      if (range !== null) {
        headers['Content-Range'] = `bytes ${String(start)}-${String(size - 1)}/${String(size)}`;
      }
      response.writeHead(range === null ? 200 : 206, headers);
      let sent: number = start;
      const timer: ReturnType<typeof setInterval> = setInterval(
        (): void => {
          if (sent >= size) {
            clearInterval(timer);
            response.end();
            return;
          }
          const end: number = Math.min(size, sent + chunkSize);
          response.write(body.subarray(sent, end));
          sent = end;
        },
        (chunkSize / bytesPerSecond) * 1000,
      );
      response.on('close', (): void => {
        clearInterval(timer);
      });
    });
    await new Promise<void>((resolve: () => void): void => {
      server.listen(0, '127.0.0.1', resolve);
    });
    const address: AddressInfo | string | null = server.address();
    const port: number = typeof address === 'object' && address !== null ? address.port : 0;
    return new DownloadServer(server, `http://127.0.0.1:${String(port)}`, offsets);
  }

  public url(name: string): string {
    return `${this.origin}/${name}`;
  }

  public async close(): Promise<void> {
    this.server.closeAllConnections();
    await new Promise<void>((resolve: () => void): void => {
      this.server.close((): void => {
        resolve();
      });
    });
  }
}
