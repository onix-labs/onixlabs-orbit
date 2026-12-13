import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { TextFieldHarness } from './testing/text-field-harness';
import { TextField } from './text-field';
import { TextFieldType } from './text-field-type';

describe('TextField', (): void => {
  let fixture: ComponentFixture<TextField>;
  let harness: TextFieldHarness;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(TextField);
    fixture.componentRef.setInput('label', 'Email');
    harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, TextFieldHarness);
  });

  it('labels its input', async (): Promise<void> => {
    expect(await harness.getLabel()).toBe('Email');
    const input: HTMLInputElement | null = hostElement(fixture).querySelector('input');
    const label: HTMLLabelElement | null = hostElement(fixture).querySelector('label');
    expect(label?.htmlFor).toBe(input?.id);
  });

  it('emits what the user types', async (): Promise<void> => {
    const seen: Array<string> = [];
    fixture.componentInstance.value.subscribe((value: string): void => {
      seen.push(value);
    });
    await harness.setValue('ab');
    expect(seen).toEqual(['a', 'ab']);
  });

  it('shows the value a form writes', async (): Promise<void> => {
    fixture.componentInstance.writeValue('hello@onixlabs.io');
    expect(await harness.getValue()).toBe('hello@onixlabs.io');
    fixture.componentInstance.writeValue(null);
    expect(await harness.getValue()).toBe('');
  });

  it('empties when the form clears what was typed before the screen caught up', (): void => {
    fixture.detectChanges();
    const input: HTMLInputElement | null = hostElement(fixture).querySelector('input');
    if (input === null) {
      throw new Error('No input.');
    }
    input.value = 'Renew the car tax';
    input.dispatchEvent(new Event('input'));
    fixture.componentInstance.writeValue('');
    fixture.detectChanges();
    expect(input.value).toBe('');
  });

  it('tells the form about changes and when it is left', async (): Promise<void> => {
    const changes: Array<string> = [];
    let touched: number = 0;
    fixture.componentInstance.registerOnChange((value: string): void => {
      changes.push(value);
    });
    fixture.componentInstance.registerOnTouched((): void => {
      touched += 1;
    });
    await harness.setValue('x');
    await harness.blur();
    expect(changes.at(-1)).toBe('x');
    expect(touched).toBe(1);
  });

  it('is disabled by its form', async (): Promise<void> => {
    fixture.componentInstance.setDisabledState(true);
    expect(await harness.isDisabled()).toBe(true);
  });

  it('shows the hint, and the error in its place', async (): Promise<void> => {
    fixture.componentRef.setInput('hint', 'We never share it.');
    expect(await harness.getHint()).toBe('We never share it.');
    expect(await harness.isInvalid()).toBe(false);
    fixture.componentRef.setInput('error', 'Enter an email address.');
    expect(await harness.getError()).toBe('Enter an email address.');
    expect(await harness.getHint()).toBeUndefined();
    expect(await harness.isInvalid()).toBe(true);
  });

  it('uses the type it is given', async (): Promise<void> => {
    fixture.componentRef.setInput('type', TextFieldType.Password);
    expect(await harness.getType()).toBe('password');
  });
});
