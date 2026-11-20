import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { AttachmentImages } from '../../services/attachment-images';
import { MarkdownPreview } from './markdown-preview';

describe('MarkdownPreview', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<MarkdownPreview>;
  let toggled: Array<number>;
  let opened: Array<string>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }, AttachmentImages] });
    fixture = TestBed.createComponent(MarkdownPreview);
    fixture.componentRef.setInput(
      'body',
      '# Plan\n\n- [ ] one\n- [x] two\n\nSee [[Budget]] and [site](https://onixlabs.io)',
    );
    toggled = [];
    opened = [];
    fixture.componentInstance.taskToggled.subscribe((index: number): void => {
      toggled.push(index);
    });
    fixture.componentInstance.linkOpened.subscribe((title: string): void => {
      opened.push(title);
    });
    await fixture.whenStable();
  });

  it('renders the Markdown', (): void => {
    expect(queryByTestId(fixture, 'note-preview')?.querySelector('h1')?.textContent).toBe('Plan');
  });

  it('asks to tick the box that was clicked', (): void => {
    const boxes: NodeListOf<HTMLInputElement> = hostElement(fixture).querySelectorAll('input[type="checkbox"]');
    boxes[1]?.click();
    expect(toggled).toEqual([1]);
  });

  it('opens wiki links as notes and web links in the browser', (): void => {
    const element: HTMLElement = hostElement(fixture);
    element.querySelector<HTMLAnchorElement>('a[data-note-link]')?.click();
    element.querySelector<HTMLAnchorElement>('a[href^="https"]')?.click();
    expect(opened).toEqual(['Budget']);
    expect(bridge.openedLinks).toEqual(['https://onixlabs.io']);
  });
});
