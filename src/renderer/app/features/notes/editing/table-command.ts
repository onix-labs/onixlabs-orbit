/**
 * A change to the Markdown table around the caret.
 */
export enum TableCommand {
  AddRow = 'table-add-row',
  AddColumn = 'table-add-column',
  RemoveRow = 'table-remove-row',
  RemoveColumn = 'table-remove-column',
}
