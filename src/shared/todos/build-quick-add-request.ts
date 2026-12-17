import { addDays } from './add-days';
import type { CreateTodoRequest } from './create-todo-request';
import { localDateOf } from './local-date-of';
import { parseQuickAdd } from './parse-quick-add';
import type { QuickAddPlace } from './quick-add-place';
import { quickAddReminderAt } from './quick-add-reminder-at';
import type { QuickAddResult } from './quick-add-result';
import { SmartListKind } from './smart-list-kind';
import type { TodoDue } from './todo-due';
import type { TodoList } from './todo-list';
import type { TodoListId } from './todo-list-id';

/**
 * The to-do a quick-add line makes, the same wherever it was typed. A `/list` token chooses the
 * list; otherwise it goes to the list it was typed in, or the first list. Typed in Today it is due
 * today, in Tomorrow it is due tomorrow, and in Flagged it is flagged, so it shows where it was typed.
 * @param text What was typed.
 * @param now The current instant.
 * @param lists Every list, in order.
 * @param place Where it was typed.
 * @returns Returns the request, or `undefined` when there is no title or no list.
 */
export function buildQuickAddRequest(
  text: string,
  now: Date,
  lists: ReadonlyArray<TodoList>,
  place: QuickAddPlace,
): CreateTodoRequest | undefined {
  const parsed: QuickAddResult = parseQuickAdd(
    text,
    now,
    lists.map((list: TodoList): string => list.name),
  );
  const named: TodoListId | undefined = lists.find((list: TodoList): boolean => list.name === parsed.list)?.id;
  const listId: TodoListId | undefined = named ?? place.listId ?? lists[0]?.id;
  if (parsed.title.trim() === '' || listId === undefined) {
    return undefined;
  }
  const due: TodoDue | undefined = parsed.due ?? dueIn(place, localDateOf(now));
  const reminderAt: string | null | undefined = quickAddReminderAt(parsed.reminder, due, now);
  return {
    listId,
    todo: {
      title: parsed.title,
      due,
      ...(reminderAt === undefined ? {} : { reminderAt }),
      repeat: parsed.repeat,
      priority: parsed.priority,
      isFlagged: parsed.isFlagged || place.smartList === SmartListKind.Flagged,
      tags: parsed.tags,
    },
  };
}

function dueIn(place: QuickAddPlace, today: string): TodoDue | undefined {
  switch (place.smartList) {
    case SmartListKind.Today:
      return { date: today };
    case SmartListKind.Tomorrow:
      return { date: addDays(today, 1) };
    default:
      return undefined;
  }
}
