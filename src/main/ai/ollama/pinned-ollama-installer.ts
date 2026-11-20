import { type ChildProcess, execFile, spawn } from 'node:child_process';
import { createHash, type Hash } from 'node:crypto';
import { createReadStream, createWriteStream, type Dirent, existsSync } from 'node:fs';
import { chmod, mkdir, readdir, rename, rm } from 'node:fs/promises';
import { delimiter, join } from 'node:path';
import { Readable } from 'node:stream';
import type { ReadableStreamReadResult } from 'node:stream/web';
import { pipeline } from 'node:stream/promises';
import { promisify } from 'node:util';

import { OllamaInstallation } from '@shared/ai/ollama-installation';

import type { FetchFunction } from '../providers/fetch-function';
import { OllamaArchive } from './ollama-archive';
import type { OllamaInstallProgress } from './ollama-install-progress';
import { OllamaInstaller } from './ollama-installer';
import { ollamaRelease } from './ollama-release';
import type { OllamaReleaseAsset } from './ollama-release-asset';

const run: (file: string, args: ReadonlyArray<string>) => Promise<unknown> = promisify(
  (file: string, args: ReadonlyArray<string>, done: (error: Error | null) => void): void => {
    execFile(file, args, (error: Error | null): void => {
      done(error);
    });
  },
);

const searchDepth: number = 4;

/**
 * {@link OllamaInstaller} for macOS and Linux, after Studio's provisioner: a user's own install is
 * preferred; otherwise Orbit downloads the pinned release, checks its SHA-256 before unpacking it,
 * and unpacks it in a staging folder that only takes the install folder's place once complete, so a
 * half-finished install is never mistaken for a whole one. Everything is asynchronous, so the main
 * process never waits on the disk or the download.
 */
export class PinnedOllamaInstaller extends OllamaInstaller {
  private server: ChildProcess | undefined = undefined;

  public constructor(
    private readonly root: string,
    private readonly fetch: FetchFunction,
    private readonly platform: string = process.platform,
    private readonly arch: string = process.arch,
    private readonly environmentPath: string = process.env['PATH'] ?? '',
  ) {
    super();
  }

  public async detect(): Promise<OllamaInstallation> {
    if (this.systemExecutable() !== undefined) {
      return OllamaInstallation.System;
    }
    return (await this.managedExecutable()) === undefined ? OllamaInstallation.Absent : OllamaInstallation.Managed;
  }

  public canInstall(): boolean {
    return this.asset() !== undefined;
  }

  public async install(onProgress: OllamaInstallProgress): Promise<void> {
    const asset: OllamaReleaseAsset | undefined = this.asset();
    if (asset === undefined) {
      throw new Error(`Orbit cannot install Ollama on ${this.platform}-${this.arch}; install it from ollama.com.`);
    }
    const installDir: string = this.installDir();
    const staging: string = `${installDir}.installing`;
    const archive: string = join(staging, asset.name);
    try {
      await rm(staging, { recursive: true, force: true });
      await mkdir(staging, { recursive: true });
      await this.download(`${ollamaRelease.baseUrl}/${asset.name}`, archive, onProgress);
      onProgress('Checking the download', 0, 0);
      const digest: string = await this.sha256(archive);
      if (digest !== asset.sha256) {
        throw new Error('The Ollama download did not match its published checksum, so it was not installed.');
      }
      onProgress('Unpacking', 0, 0);
      await run(
        'tar',
        asset.archive === OllamaArchive.Tgz
          ? ['-xzf', archive, '-C', staging]
          : ['--zstd', '-xf', archive, '-C', staging],
      );
      await rm(archive, { force: true });
      const executable: string | undefined = await this.find(staging, searchDepth);
      if (executable === undefined) {
        throw new Error('The Ollama download did not contain the ollama program.');
      }
      await chmod(executable, 0o755);
      await rm(installDir, { recursive: true, force: true });
      await rename(staging, installDir);
      onProgress('Installed', 0, 0);
    } catch (error: unknown) {
      await rm(staging, { recursive: true, force: true });
      throw error;
    }
  }

  public async start(): Promise<boolean> {
    const executable: string | undefined = this.systemExecutable() ?? (await this.managedExecutable());
    if (executable === undefined || this.server !== undefined) {
      return false;
    }
    const server: ChildProcess = spawn(executable, ['serve'], {
      stdio: 'ignore',
      env: { ...process.env, OLLAMA_HOST: '127.0.0.1:11434' },
    });
    server.on('exit', (): void => {
      this.server = undefined;
    });
    this.server = server;
    return true;
  }

  public async stop(): Promise<void> {
    this.server?.kill();
    this.server = undefined;
    await Promise.resolve();
  }

  private asset(): OllamaReleaseAsset | undefined {
    return ollamaRelease.assets.get(`${this.platform}-${this.arch}`);
  }

  private installDir(): string {
    return join(this.root, ollamaRelease.version, `${this.platform}-${this.arch}`);
  }

  private systemExecutable(): string | undefined {
    const onPath: ReadonlyArray<string> = this.environmentPath
      .split(delimiter)
      .filter((folder: string): boolean => folder !== '')
      .map((folder: string): string => join(folder, 'ollama'));
    const standard: ReadonlyArray<string> =
      this.platform === 'darwin'
        ? ['/usr/local/bin/ollama', '/opt/homebrew/bin/ollama', '/Applications/Ollama.app/Contents/Resources/ollama']
        : ['/usr/local/bin/ollama', '/usr/bin/ollama'];
    return [...onPath, ...standard].find((candidate: string): boolean => existsSync(candidate));
  }

  private async managedExecutable(): Promise<string | undefined> {
    const installDir: string = this.installDir();
    return existsSync(installDir) ? this.find(installDir, searchDepth) : undefined;
  }

  private async find(folder: string, depth: number): Promise<string | undefined> {
    const entries: ReadonlyArray<Dirent> = await readdir(folder, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isFile() && entry.name === 'ollama') {
        return join(folder, entry.name);
      }
    }
    if (depth <= 0) {
      return undefined;
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        const found: string | undefined = await this.find(join(folder, entry.name), depth - 1);
        if (found !== undefined) {
          return found;
        }
      }
    }
    return undefined;
  }

  private async download(url: string, destination: string, onProgress: OllamaInstallProgress): Promise<void> {
    const response: Response = await this.fetch(url, { method: 'GET', signal: AbortSignal.timeout(30 * 60 * 1000) });
    if (!response.ok || response.body === null) {
      throw new Error(`The Ollama download failed (${String(response.status)}).`);
    }
    const total: number = Number(response.headers.get('content-length') ?? 0);
    const reader: ReadableStreamDefaultReader<Uint8Array> = response.body.getReader();
    let received: number = 0;
    async function* chunks(): AsyncGenerator<Uint8Array> {
      try {
        for (;;) {
          const chunk: ReadableStreamReadResult<Uint8Array> = await reader.read();
          if (chunk.done) {
            return;
          }
          received += chunk.value.byteLength;
          onProgress('Downloading', received, total);
          yield chunk.value;
        }
      } finally {
        reader.releaseLock();
      }
    }
    await pipeline(Readable.from(chunks()), createWriteStream(destination));
  }

  private async sha256(file: string): Promise<string> {
    const hash: Hash = createHash('sha256');
    await pipeline(createReadStream(file), hash);
    return hash.digest('hex');
  }
}
