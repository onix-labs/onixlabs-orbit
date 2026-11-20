import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { AiShell } from './ai-shell';

describe('AiShell', (): void => {
  let fixture: ComponentFixture<AiShell>;

  beforeEach(async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: OrbitBridge, useValue: new PreviewOrbitBridge() }],
    });
    fixture = TestBed.createComponent(AiShell);
    await fixture.whenStable();
  });

  it('puts the navigation in the side tile, beside the page tile', (): void => {
    const host: HTMLElement = hostElement(fixture);
    expect(host.querySelector('.shell__side app-ai-nav')).not.toBeNull();
    expect(host.querySelector('.shell__main')).not.toBeNull();
  });
});
