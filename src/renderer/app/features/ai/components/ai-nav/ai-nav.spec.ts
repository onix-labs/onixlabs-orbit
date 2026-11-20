import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { AiNav } from './ai-nav';

describe('AiNav', (): void => {
  let fixture: ComponentFixture<AiNav>;

  beforeEach(async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: OrbitBridge, useValue: new PreviewOrbitBridge() }],
    });
    fixture = TestBed.createComponent(AiNav);
    await fixture.whenStable();
  });

  it('links to every assistant page, counting waiting suggestions', (): void => {
    expect(queryByTestId(fixture, 'ai-nav-chat')?.getAttribute('href')).toBe('/assistant');
    expect(queryByTestId(fixture, 'ai-nav-rules')?.getAttribute('href')).toBe('/assistant/rules');
    expect(queryByTestId(fixture, 'ai-nav-suggestions')?.textContent).toContain('1');
  });
});
