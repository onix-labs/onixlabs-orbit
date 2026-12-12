import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { flushAsync } from '../../../../../../testing/flush-async';
import { hostElement } from '../../../../../../testing/host-element';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { NotesEditor } from './notes-editor';

function pasteEvent(html: string, text: string): Event {
  const event: Event = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'clipboardData', {
    value: {
      getData: (type: string): string => (type === 'text/html' ? html : type === 'text/plain' ? text : ''),
    },
  });
  return event;
}

describe('NotesEditor', (): void => {
  let fixture: ComponentFixture<NotesEditor>;
  let bridge: PreviewOrbitBridge;

  function surface(): HTMLElement {
    const element: HTMLElement | null = hostElement(fixture).querySelector('[data-testid="event-notes-formatted"]');
    if (element === null) {
      throw new Error('No notes.');
    }
    return element;
  }

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(NotesEditor);
    fixture.componentRef.setInput('html', '<p><b>Agenda</b> <a href="https://example.com">plan</a></p>');
    fixture.detectChanges();
    await flushAsync();
  });

  afterEach((): void => {
    fixture.destroy();
  });

  it('shows the notes it is given, formatted', (): void => {
    expect(surface().innerHTML).toBe('<p><b>Agenda</b> <a href="https://example.com">plan</a></p>');
  });

  it('makes pasted HTML safe before it lands, and hands back only safe HTML', (): void => {
    surface().dispatchEvent(
      pasteEvent(
        '<p onmouseover="alert(1)">Pasted <a href="javascript:alert(2)">link</a></p><script>alert(3)</script><img src="https://tracker.example/x.gif"><iframe src="https://evil.example"></iframe>',
        'Pasted link',
      ),
    );
    const html: string = fixture.componentInstance.html();
    expect(surface().innerHTML).not.toMatch(/alert|script|onmouseover|javascript|img|iframe|tracker/i);
    expect(html).not.toMatch(/alert|script|onmouseover|javascript|img|iframe|tracker/i);
    expect(html).toContain('Pasted');
    expect(html).toContain('<b>Agenda</b>');
  });

  it('pastes plain text as text, never as markup', (): void => {
    surface().dispatchEvent(pasteEvent('', '<script>alert(1)</script>'));
    expect(surface().querySelector('script')).toBeNull();
    expect(fixture.componentInstance.html()).toContain('&lt;script&gt;');
  });

  it('never lets a link move the window, and opens one in the browser with ⌘-click', async (): Promise<void> => {
    const opened: Array<string> = [];
    bridge.app.openExternal = async (request: { readonly url: string }): Promise<boolean> => {
      opened.push(request.url);
      return Promise.resolve(true);
    };
    const link: HTMLAnchorElement | null = surface().querySelector('a');
    const plain: MouseEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
    link?.dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(true);
    expect(opened).toEqual([]);
    link?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true }));
    await flushAsync();
    expect(opened).toEqual(['https://example.com']);
  });
  it('makes the selected words italic and hands back the change', (): void => {
    const text: Node | null | undefined = surface().querySelector('b')?.firstChild;
    const range: Range = document.createRange();
    range.setStart(text ?? surface(), 0);
    range.setEnd(text ?? surface(), 3);
    document.getSelection()?.removeAllRanges();
    document.getSelection()?.addRange(range);
    document.querySelector<HTMLButtonElement>('[aria-label="Italic"]')?.click();
    expect(fixture.componentInstance.html()).toContain('<b><i>Age</i>nda</b>');
  });
});
