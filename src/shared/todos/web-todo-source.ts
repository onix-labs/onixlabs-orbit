import type { TodoSourceKind } from './todo-source-kind';

/**
 * The web page a to-do was made from: an `http` or `https` address, and the page's title.
 */
export interface WebTodoSource {
  readonly kind: TodoSourceKind.Web;
  readonly url: string;
  readonly title: string;
}
