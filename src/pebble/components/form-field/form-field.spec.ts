import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { FormField } from './form-field';

describe('FormField', (): void => {
  let fixture: ComponentFixture<FormField>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(FormField);
    fixture.componentRef.setInput('label', 'Colour');
    fixture.componentRef.setInput('for', 'tag-colour');
    await fixture.whenStable();
  });

  it('labels the control it is for', (): void => {
    const label: HTMLLabelElement | null = hostElement(fixture).querySelector('label');
    expect(label?.htmlFor).toBe('tag-colour');
    expect(label?.textContent.trim()).toBe('Colour');
  });

  it('describes the control by its hint, then by its error', async (): Promise<void> => {
    expect(fixture.componentInstance.describedBy()).toBeNull();
    fixture.componentRef.setInput('hint', 'Shown beside the tag.');
    await fixture.whenStable();
    expect(fixture.componentInstance.describedBy()).toBe('tag-colour-hint');
    expect(hostElement(fixture).querySelector('#tag-colour-hint')?.textContent).toBe('Shown beside the tag.');
    fixture.componentRef.setInput('error', 'Pick a colour.');
    await fixture.whenStable();
    expect(fixture.componentInstance.describedBy()).toBe('tag-colour-error');
    expect(hostElement(fixture).querySelector('#tag-colour-hint')).toBeNull();
  });

  it('marks a required field', async (): Promise<void> => {
    fixture.componentRef.setInput('required', true);
    await fixture.whenStable();
    expect(hostElement(fixture).querySelector('.form-field__required')).not.toBeNull();
  });
});
