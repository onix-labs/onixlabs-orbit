import { computed, type Signal, signal, type WritableSignal } from '@angular/core';
import type { StagedAttachment } from '@shared/mail/staged-attachment';
import type { StagedAttachmentId } from '@shared/mail/staged-attachment-id';

import type { ComposeOutbox } from './compose-outbox';
import { FileChangedError } from './file-changed-error';

/**
 * The files on a message being written: each is handed to the main process as soon as it is added,
 * and named by its id from then on. Made by the compose window, one per message.
 */
export class ComposeAttachments {
  public readonly files: Signal<ReadonlyArray<StagedAttachment>>;
  /** How many are still being read and handed over. */
  public readonly adding: Signal<number>;
  /** Why the last file could not be added, in plain words. */
  public readonly problem: Signal<string | undefined>;
  public readonly totalBytes: Signal<number>;

  private readonly list: WritableSignal<ReadonlyArray<StagedAttachment>> = signal<ReadonlyArray<StagedAttachment>>([]);
  private readonly pending: WritableSignal<number> = signal<number>(0);
  private readonly lastProblem: WritableSignal<string | undefined> = signal<string | undefined>(undefined);

  public constructor(private readonly outbox: ComposeOutbox) {
    this.files = this.list.asReadonly();
    this.adding = this.pending.asReadonly();
    this.problem = this.lastProblem.asReadonly();
    this.totalBytes = computed<number>((): number =>
      this.list().reduce((sum: number, file: StagedAttachment): number => sum + file.size, 0),
    );
  }

  public ids(): ReadonlyArray<StagedAttachmentId> {
    return this.list().map((file: StagedAttachment): StagedAttachmentId => file.id);
  }

  /**
   * Adds files, one after another, in the order given.
   * @param files The files the user chose, dropped or pasted.
   */
  public async add(files: ReadonlyArray<File>): Promise<void> {
    this.lastProblem.set(undefined);
    this.pending.update((count: number): number => count + files.length);
    for (const file of files) {
      try {
        const staged: StagedAttachment = await this.outbox.stageAttachment(file);
        this.list.update((list: ReadonlyArray<StagedAttachment>): ReadonlyArray<StagedAttachment> => [...list, staged]);
      } catch (error: unknown) {
        this.lastProblem.set(
          error instanceof FileChangedError
            ? `${file.name} changed while Orbit was reading it. Add it again once it is finished.`
            : `Orbit could not add ${file.name}. It may be too large; files can be up to 150 MB.`,
        );
      } finally {
        this.pending.update((count: number): number => count - 1);
      }
    }
  }

  public async remove(file: StagedAttachment): Promise<void> {
    this.list.update((list: ReadonlyArray<StagedAttachment>): ReadonlyArray<StagedAttachment> =>
      list.filter((candidate: StagedAttachment): boolean => candidate.id !== file.id),
    );
    await this.outbox.discardAttachment(file.id);
  }

  /** Lets go of every file, as when the message is discarded. */
  public async discardAll(): Promise<void> {
    const files: ReadonlyArray<StagedAttachment> = this.list();
    this.list.set([]);
    await Promise.all(
      files.map(async (file: StagedAttachment): Promise<void> => this.outbox.discardAttachment(file.id)),
    );
  }
}
