import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { AttachmentImages } from '../../services/attachment-images';
import { NotesStore } from '../../services/notes-store';
import { TemplateSheet } from './template-sheet';

describe('TemplateSheet', (): void => {
  it('lists the templates and shows the first', async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [{ provide: OrbitBridge, useValue: new PreviewOrbitBridge() }, NotesStore, AttachmentImages],
    });
    const store: NotesStore = TestBed.inject(NotesStore);
    await store.start();
    const fixture: ComponentFixture<TemplateSheet> = TestBed.createComponent(TemplateSheet);
    fixture.componentRef.setInput('open', true);
    for (let attempt: number = 0; attempt < 20 && document.querySelector('.sheet__template') === null; attempt++) {
      await new Promise<void>((resolve: () => void): void => {
        setTimeout(resolve, 0);
      });
      await fixture.whenStable();
    }
    const sheet: HTMLElement | null = document.querySelector('[data-testid="template-sheet"]');
    expect(sheet?.querySelectorAll('pebble-list-item')).toHaveLength(2);
    expect(sheet?.querySelector('app-markdown-preview')?.textContent).toContain('Plan');
    fixture.destroy();
  });
});
