import type { Todo } from '@shared/todos/todo';
import type { TodoSection } from '@shared/todos/todo-section';

import type { TodoGroup } from '../models/todo-group';

/**
 * Groups a list's to-dos under its sections: first the to-dos in no section (without a heading),
 * then each section in order with its own.
 * @param todos The list's to-dos, in order.
 * @param sections The list's sections, in order.
 * @returns Returns the groups to show; one, without a heading, when the list has no sections.
 */
export function groupBySection(
  todos: ReadonlyArray<Todo>,
  sections: ReadonlyArray<TodoSection>,
): ReadonlyArray<TodoGroup> {
  const isFiled: (todo: Todo) => boolean = (todo: Todo): boolean =>
    sections.some((section: TodoSection): boolean => section.id === todo.sectionId);
  return [
    { key: 'all', todos: todos.filter((todo: Todo): boolean => !isFiled(todo)) },
    ...sections.map((section: TodoSection): TodoGroup => ({
      key: section.id,
      heading: section.name,
      section,
      todos: todos.filter((todo: Todo): boolean => todo.sectionId === section.id),
    })),
  ];
}
