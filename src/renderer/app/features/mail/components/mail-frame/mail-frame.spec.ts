import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { MailFrame } from './mail-frame';

describe('MailFrame', (): void => {
  let fixture: ComponentFixture<MailFrame>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(MailFrame);
    fixture.componentRef.setInput('document', '<!doctype html><p>Hello</p>');
    await fixture.whenStable();
  });

  it('shows the message in a frame that may not run scripts, submit forms or navigate', (): void => {
    const frame: HTMLIFrameElement | null = hostElement(fixture).querySelector('iframe');
    expect(frame?.getAttribute('sandbox')).toBe('allow-same-origin');
    expect(frame?.srcdoc).toBe('<!doctype html><p>Hello</p>');
    expect(frame?.getAttribute('referrerpolicy')).toBe('no-referrer');
  });
});
