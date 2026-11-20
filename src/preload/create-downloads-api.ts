import type { DownloadCommandRequest } from '@shared/downloads/download-command-request';
import type { DownloadEntry } from '@shared/downloads/download-entry';
import type { DownloadEntryListener } from '@shared/downloads/download-entry-listener';
import type { DownloadList } from '@shared/downloads/download-list';
import type { DownloadListListener } from '@shared/downloads/download-list-listener';
import type { DownloadSettings } from '@shared/downloads/download-settings';
import type { DownloadSettingsListener } from '@shared/downloads/download-settings-listener';
import type { DownloadSettingsUpdate } from '@shared/downloads/download-settings-update';
import { chooseDownloadFolderContract } from '@shared/ipc/contracts/choose-download-folder-contract';
import { clearFinishedDownloadsContract } from '@shared/ipc/contracts/clear-finished-downloads-contract';
import { downloadDangerDetectedContract } from '@shared/ipc/contracts/download-danger-detected-contract';
import { downloadEntryChangedContract } from '@shared/ipc/contracts/download-entry-changed-contract';
import { downloadListChangedContract } from '@shared/ipc/contracts/download-list-changed-contract';
import { downloadSettingsChangedContract } from '@shared/ipc/contracts/download-settings-changed-contract';
import { getDownloadSettingsContract } from '@shared/ipc/contracts/get-download-settings-contract';
import { listDownloadsContract } from '@shared/ipc/contracts/list-downloads-contract';
import { runDownloadCommandContract } from '@shared/ipc/contracts/run-download-command-contract';
import { takeDownloadResumeOfferContract } from '@shared/ipc/contracts/take-download-resume-offer-contract';
import { updateDownloadSettingsContract } from '@shared/ipc/contracts/update-download-settings-contract';
import type { DownloadsApi } from '@shared/ipc/downloads-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';

import { createInvoker } from './create-invoker';
import { createSubscriber } from './create-subscriber';
import type { Invoker } from './invoker';
import type { IpcRendererPort } from './ipc-renderer-port';
import type { Subscriber } from './subscriber';

/**
 * Builds the downloads part of `window.orbit`.
 * @param port The channel to the main process.
 * @returns Returns the API.
 */
export function createDownloadsApi(port: IpcRendererPort): DownloadsApi {
  const list: Invoker<undefined, DownloadList> = createInvoker(port, listDownloadsContract);
  const run: Invoker<DownloadCommandRequest, DownloadList> = createInvoker(port, runDownloadCommandContract);
  const clearFinished: Invoker<undefined, DownloadList> = createInvoker(port, clearFinishedDownloadsContract);
  const takeResumeOffer: Invoker<undefined, DownloadList> = createInvoker(port, takeDownloadResumeOfferContract);
  const getSettings: Invoker<undefined, DownloadSettings> = createInvoker(port, getDownloadSettingsContract);
  const updateSettings: Invoker<DownloadSettingsUpdate, DownloadSettings> = createInvoker(
    port,
    updateDownloadSettingsContract,
  );
  const chooseFolder: Invoker<undefined, DownloadSettings> = createInvoker(port, chooseDownloadFolderContract);
  const onEntryChanged: Subscriber<DownloadEntry> = createSubscriber(port, downloadEntryChangedContract);
  const onListChanged: Subscriber<DownloadList> = createSubscriber(port, downloadListChangedContract);
  const onDangerDetected: Subscriber<DownloadEntry> = createSubscriber(port, downloadDangerDetectedContract);
  const onSettingsChanged: Subscriber<DownloadSettings> = createSubscriber(port, downloadSettingsChangedContract);
  return {
    list: async (): Promise<DownloadList> => list(undefined),
    run: async (request: DownloadCommandRequest): Promise<DownloadList> => run(request),
    clearFinished: async (): Promise<DownloadList> => clearFinished(undefined),
    takeResumeOffer: async (): Promise<DownloadList> => takeResumeOffer(undefined),
    getSettings: async (): Promise<DownloadSettings> => getSettings(undefined),
    updateSettings: async (update: DownloadSettingsUpdate): Promise<DownloadSettings> => updateSettings(update),
    chooseFolder: async (): Promise<DownloadSettings> => chooseFolder(undefined),
    onEntryChanged: (listener: DownloadEntryListener): Unsubscribe => onEntryChanged(listener),
    onListChanged: (listener: DownloadListListener): Unsubscribe => onListChanged(listener),
    onDangerDetected: (listener: DownloadEntryListener): Unsubscribe => onDangerDetected(listener),
    onSettingsChanged: (listener: DownloadSettingsListener): Unsubscribe => onSettingsChanged(listener),
  };
}
