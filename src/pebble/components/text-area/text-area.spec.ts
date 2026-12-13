import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { TextAreaHarness } from './testing/text-area-harness';
import { TextArea } from './text-area';

describe('TextArea', (): void => {
  let fixture: ComponentFixture<TextArea>;
  let harness: TextAreaHarness;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(TextArea);
    fixture.componentRef.setInput('label', 'Notes');
    harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, TextAreaHarness);
  });

  it('is labelled', async (): Promise<void> => {
    expect(await harness.getLabel()).toBe('Notes');
  });

  it('tells the form what the user types', async (): Promise<void> => {
    const changes: Array<string> = [];
    fixture.componentInstance.registerOnChange((value: string): void => {
      changes.push(value);
    });
    await harness.setValue('Hi');
    expect(changes.at(-1)).toBe('Hi');
  });

  it('shows the value a form writes', async (): Promise<void> => {
    fixture.componentInstance.writeValue('Line one');
    expect(await harness.getValue()).toBe('Line one');
  });

  it('empties when the form clears what was typed before the screen caught up', (): void => {
    fixture.detectChanges();
    const textArea: HTMLTextAreaElement | null = hostElement(fixture).querySelector('textarea');
    if (textArea === null) {
      throw new Error('No text area.');
    }
    textArea.value = 'Line one';
    textArea.dispatchEvent(new Event('input'));
    fixture.componentInstance.writeValue('');
    fixture.detectChanges();
    expect(textArea.value).toBe('');
  });

  it('grows with its text when asked to', async (): Promise<void> => {
    expect(await harness.isAutoGrowing()).toBe(false);
    fixture.componentRef.setInput('autoGrow', true);
    expect(await harness.isAutoGrowing()).toBe(true);
  });

  it('shows its error', async (): Promise<void> => {
    fixture.componentRef.setInput('error', 'Too long.');
    expect(await harness.getError()).toBe('Too long.');
  });
});
