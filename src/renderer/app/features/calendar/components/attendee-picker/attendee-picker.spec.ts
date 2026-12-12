import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { AttendeeDraft } from '@shared/calendar/models/attendee-draft';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { flushAsync } from '../../../../../../testing/flush-async';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { AttendeePicker } from './attendee-picker';

function inputOf(fixture: ComponentFixture<AttendeePicker>): HTMLInputElement {
  const element: Element | null = hostElement(fixture).querySelector('[data-testid="event-attendee"] input');
  if (!(element instanceof HTMLInputElement)) {
    throw new Error('No field.');
  }
  return element;
}

async function type(fixture: ComponentFixture<AttendeePicker>, text: string): Promise<void> {
  const field: HTMLInputElement = inputOf(fixture);
  field.value = text;
  field.dispatchEvent(new Event('input'));
  await fixture.whenStable();
}

async function press(fixture: ComponentFixture<AttendeePicker>, key: string): Promise<void> {
  inputOf(fixture).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  await fixture.whenStable();
}

async function waitForSuggestions(fixture: ComponentFixture<AttendeePicker>): Promise<void> {
  await new Promise<void>((resolve: () => void): void => {
    setTimeout(resolve, 200);
  });
  await flushAsync();
  await fixture.whenStable();
}

function textOf(fixture: ComponentFixture<AttendeePicker>): string {
  return hostElement(fixture).textContent.replace(/\s+/g, ' ');
}

describe('AttendeePicker', (): void => {
  let fixture: ComponentFixture<AttendeePicker>;
  let latest: ReadonlyArray<AttendeeDraft>;

  beforeEach(async (): Promise<void> => {
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: new PreviewOrbitBridge() }] });
    fixture = TestBed.createComponent(AttendeePicker);
    fixture.componentRef.setInput('attendees', []);
    latest = [];
    fixture.componentInstance.attendees.subscribe((value: ReadonlyArray<AttendeeDraft>): void => {
      latest = value;
    });
    await fixture.whenStable();
  });

  it('adds a person typed with their name', async (): Promise<void> => {
    await type(fixture, 'Sam Jones <Sam@Example.com>');
    await press(fixture, 'Enter');

    expect(latest).toEqual([{ email: 'sam@example.com', name: 'Sam Jones', isOptional: false }]);
    expect(textOf(fixture)).toContain('Sam Jones <sam@example.com>');
    expect(inputOf(fixture).value).toBe('');
  });

  it('says what was typed is not an address, and adds nothing', async (): Promise<void> => {
    await type(fixture, 'sam at example');

    expect(fixture.componentInstance.commit()).toBe(false);
    await fixture.whenStable();

    expect(textOf(fixture)).toContain('That is not an email address.');
    expect(latest).toEqual([]);
  });

  it('suggests the people Mail knows as the user types, and adds the one chosen', async (): Promise<void> => {
    await type(fixture, 'gra');
    await waitForSuggestions(fixture);

    const suggestions: NodeListOf<Element> = hostElement(fixture).querySelectorAll(
      '[data-testid="attendee-suggestion"]',
    );
    expect(suggestions).toHaveLength(1);
    expect(suggestions[0]?.textContent).toContain('Grace Hopper');
    expect(suggestions[0]?.textContent).toContain('grace@example.com');
    await press(fixture, 'Enter');

    expect(latest).toEqual([{ email: 'grace@example.com', name: 'Grace Hopper', isOptional: false }]);
    expect(hostElement(fixture).querySelector('[data-testid="attendee-suggestion"]')).toBeNull();
  });

  it('marks a person optional, and back', async (): Promise<void> => {
    fixture.componentRef.setInput('attendees', [{ email: 'ada@example.com', name: 'Ada', isOptional: false }]);
    await fixture.whenStable();
    const role: HTMLButtonElement | null = hostElement(fixture).querySelector('[data-testid="attendee-role"]');

    role?.click();
    await fixture.whenStable();

    expect(latest).toEqual([{ email: 'ada@example.com', name: 'Ada', isOptional: true }]);
    expect(role?.textContent.trim()).toBe('Optional');
    expect(role?.getAttribute('aria-pressed')).toBe('true');
  });

  it('only lists the people, with their answers, when it cannot be changed', async (): Promise<void> => {
    fixture.componentRef.setInput('isEditable', false);
    fixture.componentRef.setInput('attendees', [{ email: 'ada@example.com', name: '', isOptional: true }]);
    fixture.componentRef.setInput('statuses', new Map<string, string>([['ada@example.com', 'Accepted']]));
    await fixture.whenStable();

    expect(hostElement(fixture).querySelector('[data-testid="event-attendee"]')).toBeNull();
    expect(hostElement(fixture).querySelector('[data-testid="attendee-role"]')).toBeNull();
    expect(textOf(fixture)).toContain('ada@example.com · Accepted');
    expect(textOf(fixture)).toContain('Optional');
  });
});
