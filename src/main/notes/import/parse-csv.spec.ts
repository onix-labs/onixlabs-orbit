import { describe, expect, it } from 'vitest';

import { parseCsv } from './parse-csv';

describe('parseCsv', (): void => {
  it('reads quoted fields with commas, quotes and line breaks', (): void => {
    expect(parseCsv('﻿Name,Tags\r\n"Plan, v2","a, ""b"""\nTwo,"line\nbreak"\n')).toEqual([
      ['Name', 'Tags'],
      ['Plan, v2', 'a, "b"'],
      ['Two', 'line\nbreak'],
    ]);
  });
});
