import { AttachmentKind } from '@shared/ai/attachment-kind';
import type { ChatAttachment } from '@shared/ai/chat-attachment';
import type { ChatMessage } from '@shared/ai/chat-message';
import { ChatRole } from '@shared/ai/chat-role';

import { sentLine } from '../time/sent-line';

const attachedLeads: ReadonlyMap<AttachmentKind, string> = new Map<AttachmentKind, string>([
  [AttachmentKind.Email, 'The user attached the email they have open; “this” means it:'],
  [AttachmentKind.Page, 'The user attached the web page they are looking at; “this” means it:'],
  [AttachmentKind.Note, 'The user attached the note they have open; “this” means it:'],
  [AttachmentKind.Event, 'The user attached the calendar event they are looking at; “this” means it:'],
  [AttachmentKind.Todo, 'The user attached the to-do they have open; “this” means it:'],
]);

/**
 * Turns a stored conversation into what the model reads. Each of the user's messages (and each wake
 * message) starts with when it was sent: the weekday, date, time and time zone. An item the user
 * attached follows their words, as it was read (and fenced) when they sent it. This is the per-turn
 * part of the request, so the system prompt stays the same and cacheable, and a conversation picked
 * up days later still knows what day it is.
 * @param messages The stored conversation.
 * @param timeZone The user's time zone.
 * @returns Returns the messages for the model.
 */
export function toModelMessages(messages: ReadonlyArray<ChatMessage>, timeZone: string): ReadonlyArray<ChatMessage> {
  return messages.map((message: ChatMessage): ChatMessage => {
    if (message.role !== ChatRole.User) {
      return message;
    }
    const line: string = sentLine(message.at, timeZone);
    const attachment: ChatAttachment | undefined = message.attachment;
    const parts: ReadonlyArray<string> = [
      ...(line === '' ? [] : [line, '\n']),
      message.text,
      ...(attachment === undefined
        ? []
        : ['\n\n', attachedLeads.get(attachment.kind) ?? 'The user attached:', '\n', attachment.content]),
    ];
    return { ...message, text: parts.join('') };
  });
}
