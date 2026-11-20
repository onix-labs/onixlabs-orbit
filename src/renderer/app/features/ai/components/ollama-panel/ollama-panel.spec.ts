import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { flushAsync } from '../../../../../../testing/flush-async';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { OllamaPanel } from './ollama-panel';

describe('OllamaPanel', (): void => {
  let fixture: ComponentFixture<OllamaPanel>;

  beforeEach(async (): Promise<void> => {
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: new PreviewOrbitBridge() }] });
    fixture = TestBed.createComponent(OllamaPanel);
    await flushAsync();
    await fixture.whenStable();
  });

  it('offers to install Ollama, then lists its models', async (): Promise<void> => {
    expect(queryByTestId(fixture, 'ollama-status')?.textContent).toContain('Not running');
    queryByTestId(fixture, 'install-ollama')?.click();
    await flushAsync();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'ollama-status')?.textContent).toContain('Running');
    expect(queryByTestId(fixture, 'ollama-panel')?.textContent).toContain('llama3.2:3b');
    expect(queryByTestId(fixture, 'use-ollama')).toBeDefined();
  });
});
