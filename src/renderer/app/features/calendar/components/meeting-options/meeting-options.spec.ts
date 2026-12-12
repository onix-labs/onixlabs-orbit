import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { isAccountId } from '@shared/accounts/is-account-id';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { flushAsync } from '../../../../../../testing/flush-async';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { MeetingOptions } from './meeting-options';

function byTestId(fixture: ComponentFixture<MeetingOptions>, testId: string): HTMLElement | null {
  return hostElement(fixture).querySelector(`[data-testid="${testId}"]`);
}

describe('MeetingOptions', (): void => {
  let fixture: ComponentFixture<MeetingOptions>;
  let bridge: PreviewOrbitBridge;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(MeetingOptions);
    await fixture.whenStable();
  });

  it('offers a Teams call on an Outlook calendar, and a Meet call on Google', async (): Promise<void> => {
    fixture.componentRef.setInput('source', CalendarSourceKind.Microsoft);
    await fixture.whenStable();
    expect(byTestId(fixture, 'event-video-call')?.textContent).toContain('Add a Teams call');

    fixture.componentRef.setInput('source', CalendarSourceKind.Google);
    await fixture.whenStable();
    expect(byTestId(fixture, 'event-video-call')?.textContent).toContain('Add a Google Meet call');

    byTestId(fixture, 'event-video-call')?.querySelector('input')?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.addVideoCall()).toBe(true);
    expect(byTestId(fixture, 'event-video-call-hint')?.textContent).toContain('Join button');
  });

  it('offers no call where the service makes none, or once there is a link', async (): Promise<void> => {
    fixture.componentRef.setInput('source', CalendarSourceKind.ICloud);
    await fixture.whenStable();
    expect(byTestId(fixture, 'event-video-call')).toBeNull();

    fixture.componentRef.setInput('source', CalendarSourceKind.Microsoft);
    fixture.componentRef.setInput('hasLink', true);
    await fixture.whenStable();
    expect(byTestId(fixture, 'event-video-call')).toBeNull();
  });

  it('chooses the account a meeting on Orbit’s own calendar is sent from', async (): Promise<void> => {
    const work: string = 'account-work';
    if (!isAccountId(work)) {
      throw new Error(work);
    }
    bridge.calendar.invitationSenders = [{ accountId: work, email: 'me@work.example', name: 'Me' }];
    fixture.componentRef.setInput('source', CalendarSourceKind.Local);
    fixture.componentRef.setInput('hasAttendees', true);
    await fixture.whenStable();
    await flushAsync();
    await fixture.whenStable();

    expect(byTestId(fixture, 'event-invite-from')?.textContent).toContain('Me (me@work.example)');
    expect(fixture.componentInstance.organizerAccountId()).toBe(work);
  });

  it('says how to invite people when no mail account can send the invitations', async (): Promise<void> => {
    fixture.componentRef.setInput('source', CalendarSourceKind.Local);
    fixture.componentRef.setInput('hasAttendees', true);
    await fixture.whenStable();
    await flushAsync();
    await fixture.whenStable();

    expect(byTestId(fixture, 'event-cannot-invite')?.textContent).toContain('Add a mail account');
  });
});
