import { describe, expect, it } from 'vitest';

import { FileChangedError } from './file-changed-error';
import { readFileBytes } from './read-file-bytes';

describe('readFileBytes', (): void => {
  it('reads a file the user gave', async (): Promise<void> => {
    const bytes: Uint8Array = await readFileBytes(new File(['Hello'], 'a.txt', { type: 'text/plain' }));

    expect(new TextDecoder().decode(bytes)).toBe('Hello');
  });

  it('refuses a file whose size changed while it was read', async (): Promise<void> => {
    const file: File = new File(['Hello'], 'growing.log');
    Object.defineProperty(file, 'arrayBuffer', {
      value: async (): Promise<ArrayBuffer> => Promise.resolve(new TextEncoder().encode('Hello, more').buffer),
    });

    await expect(readFileBytes(file)).rejects.toBeInstanceOf(FileChangedError);
  });

  it('refuses a file the browser could no longer read', async (): Promise<void> => {
    const file: File = new File(['Hello'], 'gone.txt');
    Object.defineProperty(file, 'arrayBuffer', {
      value: async (): Promise<ArrayBuffer> => Promise.reject(new DOMException('changed', 'NotReadableError')),
    });

    await expect(readFileBytes(file)).rejects.toBeInstanceOf(FileChangedError);
  });
});
