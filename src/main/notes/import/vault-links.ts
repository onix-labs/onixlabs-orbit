import { posix } from 'node:path';

import { mapOutsideCode } from '@shared/notes/map-outside-code';
import { titleKey } from '@shared/notes/title-key';

import type { ImportDraft } from './import-draft';

const linkPattern: RegExp = /(!?)\[\[([^[\]\n|]*)(?:\|([^[\]\n]*))?\]\]/g;

/**
 * Turns the links of an Obsidian vault into Orbit's. Obsidian links to a file by its name, its
 * path or an alias, and can point at a heading or a block inside it; Orbit links to a note by its
 * title, which is often its first heading instead. The words a link shows stay the same.
 */
export class VaultLinks {
  private readonly byPath: Map<string, string> = new Map<string, string>();
  private readonly byName: Map<string, Array<string>> = new Map<string, Array<string>>();
  private readonly byAlias: Map<string, string> = new Map<string, string>();

  /**
   * @param drafts The notes being imported.
   * @param titles Each one's title in Orbit, by its path.
   */
  public constructor(
    drafts: ReadonlyArray<ImportDraft>,
    private readonly titles: ReadonlyMap<string, string>,
  ) {
    for (const { path, aliases } of drafts) {
      const extension: string = posix.extname(path);
      const bare: string = path.slice(0, path.length - extension.length);
      for (const key of [path, bare]) {
        if (!this.byPath.has(titleKey(key))) {
          this.byPath.set(titleKey(key), path);
        }
        const name: string = titleKey(posix.basename(key));
        this.byName.set(name, [...(this.byName.get(name) ?? []), path]);
      }
      for (const alias of aliases) {
        if (!this.byAlias.has(titleKey(alias))) {
          this.byAlias.set(titleKey(alias), path);
        }
      }
    }
  }

  /**
   * @param body A note's Markdown source.
   * @param from The note's own path, which decides between files of the same name.
   * @returns Returns the source with the links that lead to an imported note pointing at its title.
   */
  public rewrite(body: string, from: string): string {
    return mapOutsideCode(body, (text: string, line: string): string =>
      text.replace(linkPattern, (whole: string, _bang: string, written: string, label: string | undefined): string => {
        // Inside a table the bar before a label is escaped, so it doesn't end the cell.
        const target: string = written.replace(/\\$/, '').trim();
        const [name = '', ...parts]: ReadonlyArray<string> = target.split('#');
        const path: string | undefined = name.trim() === '' ? from : this.find(name.trim(), posix.dirname(from));
        const title: string | undefined = path === undefined ? undefined : this.titles.get(path);
        // A title with a bracket or a bar in it can't be written as a link.
        if (target === '' || title === undefined || /[[\]|\n]/.test(title)) {
          return whole;
        }
        const shown: string = label?.trim() ?? '';
        const words: string =
          shown === ''
            ? [name.trim(), ...parts.filter((part: string): boolean => !part.startsWith('^'))]
                .map((part: string): string => part.trim())
                .filter((part: string): boolean => part !== '')
                .join(' > ')
            : shown;
        if (words === '' || titleKey(words) === titleKey(title)) {
          return `[[${title}]]`;
        }
        return `[[${title}${line.trimStart().startsWith('|') ? '\\|' : '|'}${words}]]`;
      }),
    );
  }

  /** As Obsidian looks: the path from the top, then beside the note, then the name anywhere, then an alias. */
  private find(name: string, folder: string): string | undefined {
    const relative: string = titleKey(posix.normalize(posix.join(folder, name)));
    if (/^\.\.?\//.test(name)) {
      return this.byPath.get(relative);
    }
    const exact: string | undefined = name.includes('/')
      ? this.byPath.get(titleKey(name.replace(/^\//, '')))
      : undefined;
    if (exact !== undefined) {
      return exact;
    }
    const beside: string | undefined = this.byPath.get(relative);
    if (beside !== undefined) {
      return beside;
    }
    const wanted: string = titleKey(name);
    const matches: ReadonlyArray<string> = (this.byName.get(titleKey(posix.basename(name))) ?? []).filter(
      (path: string): boolean => {
        const full: string = `/${titleKey(path)}`;
        return full.endsWith(`/${wanted}`) || full.slice(0, -posix.extname(full).length).endsWith(`/${wanted}`);
      },
    );
    // Several: the one nearest the top, as Obsidian picks.
    const nearest: string | undefined = [...matches].sort(
      (a: string, b: string): number => a.split('/').length - b.split('/').length || a.localeCompare(b),
    )[0];
    return nearest ?? this.byAlias.get(wanted);
  }
}
