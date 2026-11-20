import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { Avatar } from './avatar';
import { initialsOf } from './initials-of';

describe('Avatar', (): void => {
  let fixture: ComponentFixture<Avatar>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(Avatar);
    fixture.componentRef.setInput('name', 'Ada King Lovelace');
    await fixture.whenStable();
  });

  it('is announced by name', (): void => {
    expect(hostElement(fixture).getAttribute('role')).toBe('img');
    expect(hostElement(fixture).getAttribute('aria-label')).toBe('Ada King Lovelace');
  });

  it('shows initials when it has no picture', (): void => {
    expect(hostElement(fixture).querySelector('.avatar__initials')?.textContent).toBe('AL');
  });

  it('shows the picture, and initials if it fails to load', async (): Promise<void> => {
    fixture.componentRef.setInput('src', 'https://example.com/ada.png');
    await fixture.whenStable();
    const image: HTMLImageElement | null = hostElement(fixture).querySelector('img');
    expect(image?.getAttribute('src')).toBe('https://example.com/ada.png');
    image?.dispatchEvent(new Event('error'));
    await fixture.whenStable();
    expect(hostElement(fixture).querySelector('img')).toBeNull();
    expect(hostElement(fixture).querySelector('.avatar__initials')).not.toBeNull();
  });
});

describe('initialsOf', (): void => {
  it('takes the first and last initials', (): void => {
    expect(initialsOf('grace hopper')).toBe('GH');
    expect(initialsOf('  Cher ')).toBe('C');
    expect(initialsOf('')).toBe('');
  });
});
