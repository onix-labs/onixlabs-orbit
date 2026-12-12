import type { ChatMessage } from '@shared/ai/chat-message';
import { ChatRole } from '@shared/ai/chat-role';

import { sentLine } from '../time/sent-line';

/**
 * Turns a stored conversation into what the model reads. Each of the user's messages (and each wake
 * message) starts with when it was sent: the weekday, date, time and time zone. This is the per-turn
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
    return line === '' ? message : { ...message, text: `${line}\n${message.text}` };
  });
}
