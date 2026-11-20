import { describe, expect, it } from 'vitest';

import { uniqueFileName } from './unique-file-name';

describe('uniqueFileName', (): void => {
  it('keeps a free name', (): void => {
    expect(uniqueFileName('report.pdf', new Set<string>(['other.pdf']))).toBe('report.pdf');
  });

  it('numbers a taken name before its extension, ignoring case', (): void => {
    const taken: ReadonlySet<string> = new Set<string>(['report.pdf', 'report (1).pdf']);
    expect(uniqueFileName('Report.pdf', taken)).toBe('Report (2).pdf');
  });

  it('numbers hidden files and files without an extension at the end', (): void => {
    expect(uniqueFileName('.env', new Set<string>(['.env']))).toBe('.env (1)');
    expect(uniqueFileName('README', new Set<string>(['readme']))).toBe('README (1)');
  });

  it('names a nameless download', (): void => {
    expect(uniqueFileName('  ', new Set<string>())).toBe('download');
  });
});
