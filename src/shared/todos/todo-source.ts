import type { MailTodoSource } from './mail-todo-source';
import type { WebTodoSource } from './web-todo-source';

/**
 * What a to-do was made from, shown as a chip that opens it again: an email or a web page.
 */
export type TodoSource = MailTodoSource | WebTodoSource;
