/**
 * A to-do dragged (or moved with the keyboard) from one place in the list to another.
 */
export interface ReorderMove {
  readonly from: number;
  readonly to: number;
}
