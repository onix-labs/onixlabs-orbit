import { chooseNotesMirrorFolderContract } from '@shared/ipc/contracts/choose-notes-mirror-folder-contract';
import { getNotesMirrorContract } from '@shared/ipc/contracts/get-notes-mirror-contract';
import { notesMirrorChangedContract } from '@shared/ipc/contracts/notes-mirror-changed-contract';
import { stopNotesMirrorContract } from '@shared/ipc/contracts/stop-notes-mirror-contract';
import type { NotesMirrorStatus } from '@shared/notes/notes-mirror-status';

import type { EventPublisher } from '../../ipc/event-publisher';
import type { IpcInvocation } from '../../ipc/ipc-invocation';
import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { NotesDialogs } from '../dialogs/notes-dialogs';
import type { NotesMirror } from './notes-mirror';

/**
 * Answers the plain-file copy's requests from Settings › Backup, and tells windows how it goes.
 */
export class NotesMirrorHandlers {
  public constructor(
    private readonly mirror: NotesMirror,
    private readonly dialogs: NotesDialogs,
    private readonly events: EventPublisher,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(getNotesMirrorContract, async (): Promise<NotesMirrorStatus> => this.mirror.status());
    registry.handle(
      chooseNotesMirrorFolderContract,
      async (_request: undefined, sender: IpcInvocation): Promise<NotesMirrorStatus> => {
        const folder: string | undefined = await this.dialogs.chooseMirrorFolder(sender.senderId);
        return folder === undefined ? this.mirror.status() : this.mirror.start(folder);
      },
    );
    registry.handle(stopNotesMirrorContract, async (): Promise<NotesMirrorStatus> => this.mirror.stop());
    this.mirror.onChanged((status: NotesMirrorStatus): void => {
      this.events.publish(notesMirrorChangedContract, status);
    });
  }
}
