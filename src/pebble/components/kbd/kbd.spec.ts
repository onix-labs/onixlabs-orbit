import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { Kbd } from './kbd';

describe('Kbd', (): void => {
  let fixture: ComponentFixture<Kbd>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(Kbd);
    fixture.componentRef.setInput('keys', ['⌘', 'K']);
    await fixture.whenStable();
  });

  it('draws each key', (): void => {
    const keys: Array<string> = Array.from(hostElement(fixture).querySelectorAll('.kbd__key')).map(
      (key: Element): string => key.textContent,
    );
    expect(keys).toEqual(['⌘', 'K']);
  });
});
