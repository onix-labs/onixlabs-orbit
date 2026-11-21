/**
 * Asks to import from Neo: from Neo's own data folder, or from one the user chooses (the main
 * process asks which; a window never names a path).
 */
export interface NeoImportRequest {
  readonly chooseFolder: boolean;
}
