import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { AiPreset } from '@shared/ai/ai-preset';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import type { ConnectionFormValue } from './connection-form-value';
import { ConnectionForm } from './connection-form';

function type(fixture: ComponentFixture<ConnectionForm>, testId: string, value: string): void {
  const input: HTMLInputElement | null | undefined = queryByTestId(fixture, testId)?.querySelector('input');
  if (input === null || input === undefined) {
    throw new Error(`No input in ${testId}.`);
  }
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

function choose(fixture: ComponentFixture<ConnectionForm>, testId: string, value: string): void {
  const select: HTMLSelectElement | null | undefined = queryByTestId(fixture, testId)?.querySelector('select');
  if (select === null || select === undefined) {
    throw new Error(`No select in ${testId}.`);
  }
  select.value = value;
  select.dispatchEvent(new Event('change'));
}

describe('ConnectionForm', (): void => {
  let fixture: ComponentFixture<ConnectionForm>;
  const sent: Array<ConnectionFormValue> = [];

  beforeEach(async (): Promise<void> => {
    sent.length = 0;
    fixture = TestBed.createComponent(ConnectionForm);
    fixture.componentInstance.submitted.subscribe((value: ConnectionFormValue): void => {
      sent.push(value);
    });
    await fixture.whenStable();
  });

  it('fills in a preset and refuses to add it without a key', async (): Promise<void> => {
    choose(fixture, 'preset', AiPreset.OpenAi);
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'base-url')?.querySelector('input')?.value).toBe('https://api.openai.com/v1');
    queryByTestId(fixture, 'save-connection')?.click();
    await fixture.whenStable();
    expect(sent).toEqual([]);
    expect(queryByTestId(fixture, 'api-key')?.textContent).toContain('This service needs a key.');
  });

  it('sends the key once, then clears it', async (): Promise<void> => {
    type(fixture, 'api-key', 'sk-ant-test');
    await fixture.whenStable();
    queryByTestId(fixture, 'save-connection')?.click();
    await fixture.whenStable();
    expect(sent[0]).toMatchObject({
      preset: AiPreset.Anthropic,
      baseUrl: 'https://api.anthropic.com',
      apiKey: 'sk-ant-test',
      defaultModel: 'claude-opus-5-5',
    });
    expect(queryByTestId(fixture, 'api-key')?.querySelector('input')?.value).toBe('');
  });

  it('refuses an address that would send the key in the clear', async (): Promise<void> => {
    choose(fixture, 'preset', AiPreset.Custom);
    await fixture.whenStable();
    type(fixture, 'label', 'Mine');
    type(fixture, 'base-url', 'http://example.com/v1');
    type(fixture, 'api-key', 'key');
    queryByTestId(fixture, 'save-connection')?.click();
    await fixture.whenStable();
    expect(sent).toEqual([]);
    expect(queryByTestId(fixture, 'base-url')?.textContent).toContain('HTTPS');
  });
});
