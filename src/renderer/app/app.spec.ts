import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { OptionalPart } from '@shared/models/optional-part';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../testing/host-element';

import { App } from './app';
import { OrbitBridge } from './core/platform/orbit-bridge';
import { PreviewOrbitBridge } from './core/platform/preview-orbit-bridge';
import { SettingsState } from './core/settings/settings-state';

describe('App', (): void => {
  let fixture: ComponentFixture<App>;

  beforeEach(async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: OrbitBridge, useValue: new PreviewOrbitBridge() }],
    });
    fixture = TestBed.createComponent(App);
    await fixture.whenStable();
  });

  it('shows a link to every part of Orbit, and the menu for the rest', (): void => {
    const element: HTMLElement = hostElement(fixture);
    for (const part of ['browser', 'mail', 'calendar', 'todos', 'notes', 'assistant']) {
      expect(element.querySelector(`[data-testid="part-${part}"]`)).not.toBeNull();
    }
    expect(element.querySelector('[data-testid="sidebar-menu"]')).not.toBeNull();
  });

  it('leaves out the parts hidden in settings', async (): Promise<void> => {
    await TestBed.inject(SettingsState).start();
    await TestBed.inject(SettingsState).update({ hiddenParts: [OptionalPart.Mail, OptionalPart.Notes] });
    await fixture.whenStable();
    const element: HTMLElement = hostElement(fixture);
    expect(element.querySelector('[data-testid="part-mail"]')).toBeNull();
    expect(element.querySelector('[data-testid="part-notes"]')).toBeNull();
    expect(element.querySelector('[data-testid="part-calendar"]')).not.toBeNull();
  });

  it('names each link for screen readers', (): void => {
    const element: HTMLElement = hostElement(fixture);
    const mail: Element | null = element.querySelector('[data-testid="part-mail"]');
    expect(mail?.getAttribute('aria-label')).toBe('Mail');
  });
});
