import { describe, expect, it } from 'vitest';

import { classifyLoadError } from './classify-load-error';
import { PageErrorKind } from './page-error-kind';

describe('classifyLoadError', (): void => {
  it('tells certificate errors apart', (): void => {
    expect(classifyLoadError(-202)).toBe(PageErrorKind.Certificate);
    expect(classifyLoadError(-201)).toBe(PageErrorKind.Certificate);
  });

  it('recognises an unknown site and being offline', (): void => {
    expect(classifyLoadError(-105)).toBe(PageErrorKind.NotFound);
    expect(classifyLoadError(-106)).toBe(PageErrorKind.Offline);
  });

  it('recognises a refused connection', (): void => {
    expect(classifyLoadError(-102)).toBe(PageErrorKind.Unreachable);
  });

  it('falls back for anything else', (): void => {
    expect(classifyLoadError(-999)).toBe(PageErrorKind.Other);
  });
});
