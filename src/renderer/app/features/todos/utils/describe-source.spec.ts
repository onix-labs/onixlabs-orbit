import { TodoSourceKind } from '@shared/todos/todo-source-kind';
import { describe, expect, it } from 'vitest';

import { describeSource } from './describe-source';

describe('describeSource', (): void => {
  it('names a page by its title and site, or its site alone', (): void => {
    expect(describeSource({ kind: TodoSourceKind.Web, url: 'https://example.com/a', title: 'Docs' })).toBe(
      'Docs (example.com)',
    );
    expect(
      describeSource({ kind: TodoSourceKind.Web, url: 'https://example.com/a', title: 'https://example.com/a' }),
    ).toBe('example.com');
  });
});
