import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ToolCallStatus } from '@shared/ai/tool-call-status';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { ToolCallCard } from './tool-call-card';

describe('ToolCallCard', (): void => {
  let fixture: ComponentFixture<ToolCallCard>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(ToolCallCard);
    fixture.componentRef.setInput('call', { id: 'c1', name: 'mail.read-message', input: { id: 'm1' } });
    await fixture.whenStable();
  });

  it('shows a running call, then its result', async (): Promise<void> => {
    expect(queryByTestId(fixture, 'tool-status')?.textContent.trim()).toBe('Running');
    fixture.componentRef.setInput('result', {
      callId: 'c1',
      name: 'mail.read-message',
      status: ToolCallStatus.Succeeded,
      content: 'fenced',
      output: '{"from":"sam"}',
      untrusted: true,
    });
    await fixture.whenStable();
    const card: string = queryByTestId(fixture, 'tool-mail.read-message')?.textContent ?? '';
    expect(card).toContain('Done');
    expect(card).toContain('Outside content');
    expect(card).toContain('{"from":"sam"}');
  });
});
