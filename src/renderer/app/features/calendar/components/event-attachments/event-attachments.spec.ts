import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { ChosenEventFiles } from '@shared/calendar/files/chosen-event-files';
import type { SaveAttachmentRequest } from '@shared/calendar/files/save-attachment-request';
import type { SaveAttachmentResult } from '@shared/calendar/files/save-attachment-result';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { EventAttachment } from '@shared/calendar/models/event-attachment';
import { EventAttachmentRisk } from '@shared/calendar/models/event-attachment-risk';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import type { AttachmentRequest } from '@shared/calendar/requests/attachment-request';
import type { EventRequest } from '@shared/calendar/requests/event-request';
import type { OpenAttachmentResult } from '@shared/calendar/requests/open-attachment-result';
import type { ExternalUrlRequest } from '@shared/models/external-url-request';
import { beforeEach, describe, expect, it } from 'vitest';

import { flushAsync } from '../../../../../../testing/flush-async';
import { hostElement } from '../../../../../../testing/host-element';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { EventAttachments } from './event-attachments';

function eventId(): CalendarEventId {
  const id: string = 'event-1';
  if (!isCalendarEventId(id)) {
    throw new Error('Not an event id.');
  }
  return id;
}

const files: ReadonlyArray<EventAttachment> = [
  { id: 'a1', name: 'photo.png', contentType: 'image/png', size: 2048 },
  { id: 'a2', name: 'Plan', contentType: '', size: 0, url: 'https://drive.google.com/file/d/abc' },
];

describe('EventAttachments', (): void => {
  let fixture: ComponentFixture<EventAttachments>;
  let opened: Array<AttachmentRequest>;
  let external: Array<string>;
  let saved: Array<SaveAttachmentRequest>;

  function buttons(): ReadonlyArray<HTMLButtonElement> {
    return Array.from(hostElement(fixture).querySelectorAll<HTMLButtonElement>('[data-testid="event-attachment"]'));
  }

  beforeEach(async (): Promise<void> => {
    const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
    opened = [];
    external = [];
    saved = [];
    bridge.calendar.saveAttachment = async (request: SaveAttachmentRequest): Promise<SaveAttachmentResult> => {
      saved.push(request);
      return Promise.resolve({ isSaved: true });
    };
    bridge.calendar.listAttachments = async (_request: EventRequest): Promise<ReadonlyArray<EventAttachment>> =>
      Promise.resolve(files);
    bridge.calendar.openAttachment = async (request: AttachmentRequest): Promise<OpenAttachmentResult> => {
      opened.push(request);
      return Promise.resolve(
        request.isConfirmed
          ? { isOpened: true, risk: EventAttachmentRisk.Mismatch }
          : { isOpened: false, risk: EventAttachmentRisk.Mismatch },
      );
    };
    bridge.app.openExternal = async (request: ExternalUrlRequest): Promise<boolean> => {
      external.push(request.url);
      return Promise.resolve(true);
    };
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(EventAttachments);
    fixture.componentRef.setInput('eventId', eventId());
    fixture.detectChanges();
    await flushAsync();
    fixture.detectChanges();
  });

  it('lists the files with their sizes', (): void => {
    expect(buttons().map((button: HTMLButtonElement): string => button.textContent.trim())).toEqual([
      'photo.png',
      'Plan',
    ]);
    expect(hostElement(fixture).textContent).toContain('2 KB');
  });

  it('opens a file only after the user agrees when its content isn’t what its name says', async (): Promise<void> => {
    buttons()[0]?.click();
    await flushAsync();
    fixture.detectChanges();
    expect(opened).toEqual([{ eventId: eventId(), attachmentId: 'a1', isConfirmed: false }]);
    expect(hostElement(fixture).querySelector('[data-testid="event-attachment-held"]')?.textContent).toContain(
      'isn’t the kind of file',
    );
    hostElement(fixture).querySelector<HTMLButtonElement>('[data-testid="event-attachment-open-anyway"]')?.click();
    await flushAsync();
    expect(opened[1]).toEqual({ eventId: eventId(), attachmentId: 'a1', isConfirmed: true });
  });

  it('saves a copy of a file, and offers none for a link', async (): Promise<void> => {
    const saves: ReadonlyArray<HTMLButtonElement> = Array.from(
      hostElement(fixture).querySelectorAll<HTMLButtonElement>('[data-testid="event-attachment-save"]'),
    );
    expect(saves).toHaveLength(1);

    saves[0]?.click();
    await flushAsync();

    expect(saved).toEqual([{ eventId: eventId(), attachmentId: 'a1' }]);
  });

  it('offers no adding or removing unless the event takes files', (): void => {
    expect(hostElement(fixture).querySelector('[data-testid="event-attachments-add"]')).toBeNull();
    expect(hostElement(fixture).querySelector('[data-testid="event-attachment-remove"]')).toBeNull();
  });

  it('marks a file to be removed on save, and keeps it again on request', async (): Promise<void> => {
    fixture.componentRef.setInput('canChange', true);
    fixture.detectChanges();
    hostElement(fixture).querySelector<HTMLButtonElement>('[data-testid="event-attachment-remove"]')?.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.componentInstance.removed()).toEqual([files[0]]);
    expect(hostElement(fixture).textContent).toContain('Removed when you save');

    hostElement(fixture).querySelector<HTMLButtonElement>('[data-testid="event-attachment-keep"]')?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.removed()).toEqual([]);
  });

  it('names chosen files it could not add, for being too large', async (): Promise<void> => {
    const bridge: OrbitBridge = TestBed.inject(OrbitBridge);
    bridge.calendar.chooseEventFiles = async (): Promise<ChosenEventFiles> =>
      Promise.resolve({ files: [], refused: ['Video.mov'] });
    fixture.componentRef.setInput('canChange', true);
    fixture.detectChanges();
    hostElement(fixture).querySelector<HTMLButtonElement>('[data-testid="event-attachments-add"]')?.click();
    await flushAsync();
    fixture.detectChanges();

    expect(hostElement(fixture).querySelector('[data-testid="event-attachments-error"]')?.textContent).toContain(
      'Video.mov can’t be added',
    );
  });

  it('opens a link to a file kept elsewhere in the browser', async (): Promise<void> => {
    buttons()[1]?.click();
    await flushAsync();
    expect(external).toEqual(['https://drive.google.com/file/d/abc']);
    expect(opened).toEqual([]);
  });
});
