// Runs in every web page Orbit shows, in Electron's isolated world, before the page's own scripts.
// It exposes nothing to the page but the `prompt()` Electron lacks, which Orbit asks over the page.
// It answers one question from the main process: what text does the page show? That lets agents
// read a page (browser.read-page) without executeJavaScript, which would run code in the page's own
// world where the page could interfere with it. It also says when the user pressed a key or the
// pointer in the page, so links to other apps follow only from the user. And it watches for sign-in
// forms, to offer saved sign-ins and to save new ones (see `watch-sign-in-forms`), and does what the page
// menu chose to the video or sound right-clicked (see `answer-media-actions`). And it tells Orbit's
// media player what the page plays and presses its buttons (see `install-media-session`).
import { pageReadTextContract } from '@shared/ipc/contracts/page-read-text-contract';
import { pageTextContract } from '@shared/ipc/contracts/page-text-contract';
import type { ReadTextRequest } from '@shared/browser/read-text-request';
import type { PageText } from '@shared/browser/page-text';
import { ipcRenderer, type IpcRendererEvent } from 'electron';
import type { ZodSafeParseResult } from 'zod';

import { reportUserActivation } from './page-activation/report-user-activation';
import { reportTyping } from './page-activation/report-typing';
import { providePrompt } from './page-prompt/provide-prompt';
import { watchSignInForms } from './page-passwords/watch-sign-in-forms';
import { answerArticleRequests } from './page-article/answer-article-requests';
import { reportHistoryButtons } from './page-activation/report-history-buttons';
import { reportHistorySwipes } from './page-activation/report-history-swipes';
import { answerMediaActions } from './page-media/answer-media-actions';
import { installMediaSession } from './page-media/install-media-session';

reportUserActivation();
reportTyping();
providePrompt();
watchSignInForms(ipcRenderer);
answerArticleRequests(ipcRenderer);
reportHistoryButtons(ipcRenderer);
reportHistorySwipes(ipcRenderer);
answerMediaActions(ipcRenderer);
installMediaSession(ipcRenderer);

ipcRenderer.on(pageReadTextContract.channel, (_event: IpcRendererEvent, payload: unknown): void => {
  const request: ZodSafeParseResult<ReadTextRequest> = pageReadTextContract.payload.safeParse(payload);
  if (!request.success || window.top !== window) {
    return;
  }
  const body: HTMLElement | null = document.querySelector('body');
  const visible: string = (body?.innerText ?? '').replace(/\n{3,}/g, '\n\n').trim();
  const answer: PageText = {
    token: request.data.token,
    text: visible.slice(0, request.data.maxLength),
    isTruncated: visible.length > request.data.maxLength,
  };
  ipcRenderer.send(pageTextContract.channel, answer);
});
