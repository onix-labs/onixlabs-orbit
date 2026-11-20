/**
 * Who sent a request, as far as the main process can tell: the sending page's id, the address of
 * the sending frame, and whether that frame is the top of its page rather than something embedded
 * in it.
 */
export interface IpcInvocation {
  readonly senderId: number;
  readonly senderUrl: string | undefined;
  readonly isTopFrame: boolean;
}
