import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { AutoFocus } from './auto-focus';

@Component({
  imports: [AutoFocus],
  templateUrl: './auto-focus.spec.html',
})
class Host {}

describe('AutoFocus', (): void => {
  it('focuses the field and selects its text once drawn', async (): Promise<void> => {
    const fixture: ComponentFixture<Host> = TestBed.createComponent(Host);
    const host: unknown = fixture.nativeElement;
    if (host instanceof HTMLElement) {
      document.body.append(host);
    }
    await fixture.whenStable();
    const input: HTMLInputElement | null = document.querySelector('[data-testid="focused"]');
    expect(document.activeElement).toBe(input);
    expect(input?.selectionStart).toBe(0);
    expect(input?.selectionEnd).toBe(5);
  });
});
