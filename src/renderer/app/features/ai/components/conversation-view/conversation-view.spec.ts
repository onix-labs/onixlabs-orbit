import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AttachedItem } from '@shared/ai/attached-item';
import { AttachmentKind } from '@shared/ai/attachment-kind';
import { ChatFileKind } from '@shared/ai/chat-file-kind';
import type { Conversation } from '@shared/ai/conversation';
import type { ConversationSummary } from '@shared/ai/conversation-summary';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import type { ToastMessage } from '@pebble/services/toast-message';
import { describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { ChatStore } from '../../services/chat-store';
import { ConversationView } from './conversation-view';

const email: AttachedItem = { kind: AttachmentKind.Email, id: 'm1', accountId: 'a1', title: 'Quarterly numbers' };

async function settle(fixture: ComponentFixture<ConversationView>): Promise<void> {
  for (let turn: number = 0; turn < 10; turn++) {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
  }
  await fixture.whenStable();
}

async function create(
  bridge: PreviewOrbitBridge,
  attached: AttachedItem | undefined,
): Promise<ComponentFixture<ConversationView>> {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: OrbitBridge, useValue: bridge }, ChatStore],
  });
  await TestBed.inject(ChatStore).start(OrbitPartName.Mail);
  const fixture: ComponentFixture<ConversationView> = TestBed.createComponent(ConversationView);
  fixture.componentRef.setInput('attached', attached);
  await settle(fixture);
  return fixture;
}

function type(fixture: ComponentFixture<ConversationView>, text: string): void {
  const textarea: HTMLTextAreaElement | null | undefined = queryByTestId(fixture, 'composer')?.querySelector(
    'textarea',
  );
  if (textarea === null || textarea === undefined) {
    throw new Error('No message box.');
  }
  textarea.value = text;
  textarea.dispatchEvent(new Event('input'));
}

async function choose(fixture: ComponentFixture<ConversationView>, files: ReadonlyArray<File>): Promise<void> {
  const picker: HTMLElement | undefined = queryByTestId(fixture, 'file-picker');
  if (!(picker instanceof HTMLInputElement)) {
    throw new Error('No file picker.');
  }
  // A test can't fill a real FileList; the view only reads the files from it.
  Object.defineProperty(picker, 'files', { value: files, configurable: true });
  picker.dispatchEvent(new Event('change'));
  await settle(fixture);
}

describe('ConversationView', (): void => {
  it('adds a text file to the question as a chip, and sends it with the question', async (): Promise<void> => {
    const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
    const fixture: ComponentFixture<ConversationView> = await create(bridge, undefined);

    await choose(fixture, [new File(['# Plan'], 'plan.md', { type: 'text/markdown' })]);
    expect(queryByTestId(fixture, 'file-chip')?.textContent).toContain('plan.md');
    type(fixture, 'What is in the plan?');
    queryByTestId(fixture, 'send')?.click();
    await settle(fixture);

    expect(queryByTestId(fixture, 'file-chip')).toBeUndefined();
    expect(queryByTestId(fixture, 'message-file')?.textContent).toContain('plan.md');
    const [summary]: ReadonlyArray<ConversationSummary> = await bridge.ai.listConversations({
      agent: OrbitPartName.Mail,
    });
    if (summary === undefined) {
      throw new Error('No conversation was started.');
    }
    const conversation: Conversation = await bridge.ai.getConversation({ conversationId: summary.id });
    expect(conversation.messages[0]?.files).toEqual([
      { kind: ChatFileKind.Text, name: 'plan.md', mediaType: 'text/markdown', content: '# Plan' },
    ]);
  });

  it('says why a PDF is not added, and leaves the question as it was', async (): Promise<void> => {
    const fixture: ComponentFixture<ConversationView> = await create(new PreviewOrbitBridge(), undefined);

    await choose(fixture, [new File(['%PDF-1.7'], 'report.pdf', { type: 'application/pdf' })]);

    expect(queryByTestId(fixture, 'file-chip')).toBeUndefined();
    expect(
      TestBed.inject(PebbleToasts)
        .toasts()
        .map((toast: ToastMessage): string => toast.message),
    ).toEqual([expect.stringContaining('can’t read the text out of PDFs')]);
  });

  it('lets the user take a file off before asking', async (): Promise<void> => {
    const fixture: ComponentFixture<ConversationView> = await create(new PreviewOrbitBridge(), undefined);
    await choose(fixture, [new File(['a,b'], 'data.csv', { type: 'text/csv' })]);

    queryByTestId(fixture, 'file-chip')?.querySelector('button')?.click();
    await settle(fixture);

    expect(queryByTestId(fixture, 'file-chip')).toBeUndefined();
  });

  it('asks about the attached item, shown as a chip, and lets it go once asked', async (): Promise<void> => {
    const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
    const fixture: ComponentFixture<ConversationView> = await create(bridge, email);
    const changes: Array<AttachedItem | undefined> = [];
    fixture.componentInstance.attached.subscribe((item: AttachedItem | undefined): void => {
      changes.push(item);
    });
    expect(queryByTestId(fixture, 'attachment-chip')?.textContent).toContain('Quarterly numbers');

    type(fixture, 'Summarise this');
    queryByTestId(fixture, 'send')?.click();
    await settle(fixture);

    expect(changes).toEqual([undefined]);
    expect(queryByTestId(fixture, 'attachment-chip')).toBeUndefined();
    expect(queryByTestId(fixture, 'message-attachment')?.textContent).toContain('Quarterly numbers');
    const [summary]: ReadonlyArray<ConversationSummary> = await bridge.ai.listConversations({
      agent: OrbitPartName.Mail,
    });
    if (summary === undefined) {
      throw new Error('No conversation was started.');
    }
    const conversation: Conversation = await bridge.ai.getConversation({ conversationId: summary.id });
    expect(conversation.messages[0]?.attachment).toMatchObject({
      kind: AttachmentKind.Email,
      title: 'Quarterly numbers',
    });
  });

  it('lets the user take the item off before asking', async (): Promise<void> => {
    const fixture: ComponentFixture<ConversationView> = await create(new PreviewOrbitBridge(), email);

    queryByTestId(fixture, 'attachment-chip')?.querySelector('button')?.click();
    await settle(fixture);
    type(fixture, 'What is new?');
    queryByTestId(fixture, 'send')?.click();
    await settle(fixture);

    expect(queryByTestId(fixture, 'attachment-chip')).toBeUndefined();
    expect(queryByTestId(fixture, 'message-user')?.textContent).toBe('What is new?');
    expect(queryByTestId(fixture, 'message-attachment')).toBeUndefined();
  });
});
