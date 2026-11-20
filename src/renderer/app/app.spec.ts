import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../testing/host-element';

import { App } from './app';
import { OrbitBridge } from './core/platform/orbit-bridge';
import { PreviewOrbitBridge } from './core/platform/preview-orbit-bridge';

describe('App', (): void => {
  let fixture: ComponentFixture<App>;

  beforeEach(async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: OrbitBridge, useValue: new PreviewOrbitBridge() }],
    });
    fixture = TestBed.createComponent(App);
    await fixture.whenStable();
  });

  it('shows a link to every part of Orbit', (): void => {
    const element: HTMLElement = hostElement(fixture);
    for (const part of ['browser', 'mail', 'calendar', 'todos', 'notes', 'settings']) {
      expect(element.querySelector(`[data-testid="part-${part}"]`)).not.toBeNull();
    }
  });

  it('names each link for screen readers', (): void => {
    const element: HTMLElement = hostElement(fixture);
    const mail: Element | null = element.querySelector('[data-testid="part-mail"]');
    expect(mail?.getAttribute('aria-label')).toBe('Mail');
  });
});
