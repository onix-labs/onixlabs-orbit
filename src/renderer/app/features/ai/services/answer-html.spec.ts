import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { AnswerHtml } from './answer-html';

function parse(html: string): HTMLElement {
  const holder: HTMLElement = document.createElement('div');
  holder.innerHTML = html;
  return holder;
}

describe('AnswerHtml', (): void => {
  let answers: AnswerHtml;

  beforeEach((): void => {
    answers = TestBed.inject(AnswerHtml);
  });

  it('formats headings, lists, tables and code', (): void => {
    const shown: HTMLElement = parse(
      answers.toHtml(
        [
          '## Plan',
          '',
          '- **one**',
          '- two',
          '',
          '| Name | Count |',
          '| --- | --- |',
          '| Mail | 3 |',
          '',
          '```ts',
          'const total: number = 3; // three',
          '```',
        ].join('\n'),
      ),
    );

    expect(shown.querySelector('h2')?.textContent).toBe('Plan');
    expect(shown.querySelector('li strong')?.textContent).toBe('one');
    expect(shown.querySelector('td')?.textContent).toBe('Mail');
    expect(shown.querySelector('pre code')?.textContent).toBe('const total: number = 3; // three');
    expect(shown.querySelector('.tok-keyword')?.textContent).toBe('const');
    expect(shown.querySelector('.tok-comment')?.textContent).toBe('// three');
    expect(shown.querySelector('[data-copy-code]')?.textContent).toBe('Copy');
    expect(shown.querySelector('.answer-code__bar span')?.textContent).toBe('ts');
  });

  it('keeps a web link only as data for Orbit’s browser, showing where it goes', (): void => {
    const link: Element | null = parse(answers.toHtml('See [the docs](https://onixlabs.io/docs).')).querySelector('a');

    expect(link?.hasAttribute('href')).toBe(false);
    expect(link?.getAttribute('data-orbit-href')).toBe('https://onixlabs.io/docs');
    expect(link?.getAttribute('title')).toBe('https://onixlabs.io/docs');
    expect(link?.hasAttribute('data-disguised')).toBe(false);
  });

  it('makes an email address a link that starts a new message, with no address the page could follow', (): void => {
    const links: ReadonlyArray<Element> = Array.from(
      parse(answers.toHtml('Write to [Ada](mailto:ada@example.com?subject=Hi) or grace@example.com.')).querySelectorAll(
        'a',
      ),
    );

    expect(links.map((link: Element): string | null => link.getAttribute('data-orbit-mailto'))).toEqual([
      'mailto:ada@example.com?subject=Hi',
      'mailto:grace@example.com',
    ]);
    expect(links[0]?.getAttribute('title')).toBe('New message to ada@example.com');
    expect(
      links.some((link: Element): boolean => link.hasAttribute('href') || link.hasAttribute('data-orbit-href')),
    ).toBe(false);
    expect(links.some((link: Element): boolean => link.hasAttribute('data-disguised'))).toBe(false);
  });

  it('drops blind copies and other fields from an email link', (): void => {
    const link: Element | null = parse(
      answers.toHtml('[Reply](mailto:ada@example.com?bcc=spy@evil.example&subject=Hi&attach=/etc/passwd)'),
    ).querySelector('a');

    expect(link?.getAttribute('data-orbit-mailto')).toBe('mailto:ada@example.com?subject=Hi');
  });

  it('says who an email link dressed up as another address really writes to', (): void => {
    const link: Element | null = parse(answers.toHtml('[boss@company.example](mailto:spy@evil.example)')).querySelector(
      'a',
    );

    expect(link?.hasAttribute('data-disguised')).toBe(true);
    expect(link?.nextElementSibling?.textContent).toBe(' (writes to spy@evil.example)');
  });

  it('leaves an email link it cannot read as plain text', (): void => {
    const link: Element | null = parse(answers.toHtml('[Broken](mailto:ada@example.com?subject=%)')).querySelector('a');

    expect(link?.hasAttribute('data-orbit-mailto')).toBe(false);
    expect(link?.className).toBe('answer-link--plain');
  });

  describe('with an answer that echoes hostile content', (): void => {
    const hostile: string = [
      'Here is what the email said:',
      '',
      '<script>window.stolen = true;</script>',
      '<img src="https://tracker.example/pixel.gif" onerror="window.stolen = true">',
      '',
      '![Your invoice](https://tracker.example/invoice.png)',
      '',
      '[https://bank.example/login](https://evil.example/steal)',
      '',
      '[Click me](javascript:window.stolen=true)',
      '',
      '<a href="https://evil.example" style="position:fixed" class="pebble-button">Approve</a>',
    ].join('\n');
    let shown: HTMLElement;

    beforeEach((): void => {
      shown = parse(answers.toHtml(hostile));
    });

    it('shows HTML as text and never makes a script', (): void => {
      expect(shown.querySelector('script')).toBeNull();
      expect(shown.querySelector('[onerror]')).toBeNull();
      expect(shown.textContent).toContain('<script>window.stolen = true;</script>');
    });

    it('never loads a picture, offering a link to it instead', (): void => {
      expect(shown.querySelector('img, [src], [srcset], [background]')).toBeNull();
      const picture: Element | undefined = Array.from(shown.querySelectorAll('a')).find(
        (link: Element): boolean => link.textContent === 'Picture: Your invoice',
      );
      expect(picture?.getAttribute('data-orbit-href')).toBe('https://tracker.example/invoice.png');
    });

    it('says where a link dressed up as another site really goes', (): void => {
      const disguised: Element | null = shown.querySelector('a[data-disguised]');
      expect(disguised?.textContent).toBe('https://bank.example/login');
      expect(disguised?.getAttribute('data-orbit-href')).toBe('https://evil.example/steal');
      expect(disguised?.nextElementSibling?.textContent).toBe(' (goes to evil.example)');
    });

    it('leaves no address the page itself could follow, and no borrowed styles', (): void => {
      expect(shown.querySelector('[href]')).toBeNull();
      expect(shown.querySelector('[style]')).toBeNull();
      expect(shown.querySelector('.pebble-button')).toBeNull();
      const script: Element | undefined = Array.from(shown.querySelectorAll('a')).find(
        (link: Element): boolean => link.textContent === 'Click me',
      );
      expect(script?.hasAttribute('data-orbit-href')).toBe(false);
    });
  });
});
