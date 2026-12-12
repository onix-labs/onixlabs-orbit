import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';

import { InvitationReply } from './invitation-reply';

function field(fixture: ComponentFixture<InvitationReply>, testId: string): HTMLInputElement | HTMLTextAreaElement {
  const element: Element | null = hostElement(fixture).querySelector(
    `[data-testid="${testId}"] input, [data-testid="${testId}"] textarea`,
  );
  if (!(element instanceof HTMLInputElement) && !(element instanceof HTMLTextAreaElement)) {
    throw new Error(`No ${testId}.`);
  }
  return element;
}

async function type(fixture: ComponentFixture<InvitationReply>, testId: string, text: string): Promise<void> {
  const input: HTMLInputElement | HTMLTextAreaElement = field(fixture, testId);
  input.value = text;
  input.dispatchEvent(new Event('input'));
  await fixture.whenStable();
}

describe('InvitationReply', (): void => {
  let fixture: ComponentFixture<InvitationReply>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(InvitationReply);
    fixture.componentRef.setInput('start', { date: '2026-11-24', time: '10:00' });
    fixture.componentRef.setInput('end', { date: '2026-11-24', time: '11:00' });
    fixture.componentRef.setInput('timeZone', 'Europe/London');
    await fixture.whenStable();
  });

  it('keeps a note for the organiser', async (): Promise<void> => {
    await type(fixture, 'invitation-comment', 'I may be late.');

    expect(fixture.componentInstance.comment()).toBe('I may be late.');
  });

  it('offers a new time only where the service takes one', async (): Promise<void> => {
    expect(hostElement(fixture).querySelector('[data-testid="invitation-propose"]')).toBeNull();

    fixture.componentRef.setInput('canPropose', true);
    await fixture.whenStable();

    expect(hostElement(fixture).querySelector('[data-testid="invitation-propose"]')).not.toBeNull();
    expect(fixture.componentInstance.proposal()).toBeUndefined();
  });

  it('proposes the time typed, starting from the meeting’s own', async (): Promise<void> => {
    fixture.componentRef.setInput('canPropose', true);
    await fixture.whenStable();
    hostElement(fixture).querySelector<HTMLInputElement>('[data-testid="invitation-propose"] input')?.click();
    await fixture.whenStable();

    await type(fixture, 'propose-start-time', '14:00');
    await type(fixture, 'propose-end-time', '15:00');

    expect(fixture.componentInstance.proposal()).toEqual({
      start: '2026-11-24T14:00:00.000Z',
      end: '2026-11-24T15:00:00.000Z',
    });
  });

  it('says when the new time ends before it starts', async (): Promise<void> => {
    fixture.componentRef.setInput('canPropose', true);
    await fixture.whenStable();
    hostElement(fixture).querySelector<HTMLInputElement>('[data-testid="invitation-propose"] input')?.click();
    await fixture.whenStable();

    await type(fixture, 'propose-end-time', '09:00');

    expect(fixture.componentInstance.isProposalInvalid()).toBe(true);
    expect(hostElement(fixture).textContent).toContain('must end after it starts');
  });
});
